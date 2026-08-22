"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { updateProfileSchema, changePasswordSchema } from "@/API/schemas";
import { authService, type MeResponse } from "@/services/auth-service";
import { ApiClientError } from "@/services/api-client";
import { useAuthStore } from "@/store/auth-store";
import { AppShell } from "@/layouts/AppShell";
import {
  FormProvider,
  TextField,
  PasswordField,
  SubmitButton,
  FormError,
  FormSuccess,
} from "@/components/forms/Form";

type ProfileValues = { fullName: string; email: string };
type PasswordValues = { currentPassword: string; newPassword: string; confirm: string };

const passwordFormSchema = changePasswordSchema
  .extend({ confirm: changePasswordSchema.shape.newPassword })
  .refine((d) => d.newPassword === d.confirm, {
    path: ["confirm"],
    message: "تکرار رمز عبور با رمز عبور جدید یکسان نیست.",
  });

export default function ProfilePage() {
  const { accessToken, isAuthenticated, ready } = useAuthStore();
  const [me, setMe] = useState<MeResponse | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [profileMsg, setProfileMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pwMsg, setPwMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const profileForm = useForm<ProfileValues>({ resolver: zodResolver(updateProfileSchema) });
  const passwordForm = useForm<PasswordValues>({ resolver: zodResolver(passwordFormSchema) });

  useEffect(() => {
    if (!ready || !isAuthenticated || !accessToken) return;
    let active = true;
    setLoadError(null);
    authService
      .me(accessToken)
      .then((data) => {
        if (!active) return;
        setMe(data);
        profileForm.reset({ fullName: data.fullName ?? "", email: data.email ?? "" });
      })
      .catch((err: unknown) => {
        if (!active) return;
        setLoadError(err instanceof ApiClientError ? err.message : "دریافت پروفایل ناموفق بود.");
      });
    return () => {
      active = false;
    };
  }, [ready, isAuthenticated, accessToken, profileForm]);

  const onProfileSubmit = async (values: ProfileValues) => {
    if (!accessToken) return;
    setProfileMsg(null);
    try {
      const updated = await authService.updateProfile(accessToken, {
        fullName: values.fullName.trim(),
        email: values.email.trim() ? values.email.trim() : null,
      });
      setMe(updated);
      setProfileMsg({ ok: true, text: "اطلاعات پروفایل به‌روزرسانی شد." });
    } catch (err) {
      setProfileMsg({
        ok: false,
        text: err instanceof ApiClientError ? err.message : "به‌روزرسانی ناموفق بود.",
      });
    }
  };

  const onPasswordSubmit = async (values: PasswordValues) => {
    if (!accessToken) return;
    setPwMsg(null);
    try {
      await authService.changePassword(accessToken, {
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      setPwMsg({ ok: true, text: "رمز عبور با موفقیت تغییر کرد." });
      passwordForm.reset({ currentPassword: "", newPassword: "", confirm: "" });
    } catch (err) {
      setPwMsg({
        ok: false,
        text: err instanceof ApiClientError ? err.message : "تغییر رمز ناموفق بود.",
      });
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <section className="surface rounded-3xl p-6">
          <h1 className="text-2xl font-bold">پروفایل مشتری</h1>
          <p className="mt-1 text-sm text-muted">
            مدیریت اطلاعات شخصی، امنیت حساب و ترجیحات.
          </p>
        </section>

        {ready && !isAuthenticated ? (
          <section className="surface rounded-3xl p-6">
            <FormError message="برای مشاهده‌ی پروفایل ابتدا وارد شوید." />
            <div className="mt-4">
              <Link href="/login" className="btn-primary inline-flex">
                رفتن به ورود
              </Link>
            </div>
          </section>
        ) : null}

        {loadError ? <FormError message={loadError} /> : null}

        {me ? (
          <section className="surface rounded-3xl p-6">
            <div className="flex flex-wrap items-center gap-x-8 gap-y-2 text-sm">
              <span className="text-muted">شماره موبایل:</span>
              <span className="font-medium" dir="ltr">{me.phone}</span>
              <span className="text-muted">وضعیت:</span>
              <span className="font-medium">{me.status === "active" ? "فعال" : me.status}</span>
              {me.roles?.length ? (
                <>
                  <span className="text-muted">نقش‌ها:</span>
                  <span className="font-medium">{me.roles.join("، ")}</span>
                </>
              ) : null}
            </div>
          </section>
        ) : null}

        {isAuthenticated ? (
          <section className="surface rounded-3xl p-6">
            <h2 className="text-lg font-bold">ویرایش اطلاعات</h2>
            <FormProvider {...profileForm}>
              <form
                onSubmit={profileForm.handleSubmit(onProfileSubmit)}
                className="mt-4 grid gap-4 md:grid-cols-2"
                noValidate
              >
                {profileMsg?.ok ? <FormSuccess message={profileMsg.text} /> : null}
                {!profileMsg?.ok && profileMsg ? <FormError message={profileMsg.text} /> : null}
                <TextField
                  name="fullName"
                  label="نام و نام خانوادگی"
                  required
                  autoComplete="name"
                  className="md:col-span-2"
                />
                <TextField
                  name="email"
                  label="ایمیل"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  dir="ltr"
                  className="md:col-span-2"
                />
                <div className="md:col-span-2">
                  <SubmitButton loading={profileForm.formState.isSubmitting}>
                    ذخیره تغییرات
                  </SubmitButton>
                </div>
              </form>
            </FormProvider>
          </section>
        ) : null}

        {isAuthenticated ? (
          <section className="surface rounded-3xl p-6">
            <h2 className="text-lg font-bold">تغییر رمز عبور</h2>
            <FormProvider {...passwordForm}>
              <form
                onSubmit={passwordForm.handleSubmit(onPasswordSubmit)}
                className="mt-4 grid gap-4 md:grid-cols-2"
                noValidate
              >
                {pwMsg?.ok ? <FormSuccess message={pwMsg.text} /> : null}
                {!pwMsg?.ok && pwMsg ? <FormError message={pwMsg.text} /> : null}
                <PasswordField
                  name="currentPassword"
                  label="رمز عبور فعلی"
                  required
                  autoComplete="current-password"
                  className="md:col-span-2"
                />
                <PasswordField
                  name="newPassword"
                  label="رمز عبور جدید"
                  required
                  autoComplete="new-password"
                  hint="حداقل ۸ کاراکتر."
                />
                <PasswordField
                  name="confirm"
                  label="تکرار رمز عبور جدید"
                  required
                  autoComplete="new-password"
                />
                <div className="md:col-span-2">
                  <SubmitButton loading={passwordForm.formState.isSubmitting}>
                    تغییر رمز عبور
                  </SubmitButton>
                </div>
              </form>
            </FormProvider>
          </section>
        ) : null}
      </div>
    </AppShell>
  );
}
