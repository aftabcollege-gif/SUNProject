"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { updateProfileSchema, changePasswordSchema } from "@/API/schemas";
import { authService, type MeResponse } from "@/services/auth-service";
import { adminService } from "@/services/admin-service";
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
import { Input, Checkbox } from "@/components/forms/Fields";
import { formatToman } from "@/utils/persian";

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

  // ── Addresses + orders (customer portal) ─────────────────────
  const [addresses, setAddresses] = useState<
    Array<{ id: string; province: string; city: string; line1: string; postalCode: string; isDefault: boolean }>
  >([]);
  const [orders, setOrders] = useState<
    Array<{ id: string; orderNo: string; status: string; totalAmount: string; createdAt: string }>
  >([]);
  const [addressForm, setAddressForm] = useState({ province: "", city: "", line1: "", postalCode: "", isDefault: true });
  const [portalError, setPortalError] = useState<string | null>(null);
  const [portalMsg, setPortalMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [addressBusy, setAddressBusy] = useState(false);

  const loadPortal = useCallback(async () => {
    if (!accessToken) return;
    try {
      const [addr, ords] = await Promise.all([
        adminService.addresses(accessToken),
        adminService.myOrders(accessToken),
      ]);
      setAddresses(addr as typeof addresses);
      setOrders(ords as typeof orders);
    } catch (err) {
      setPortalError(err instanceof ApiClientError ? err.message : "دریافت اطلاعات مشتری ناموفق بود.");
    }
  }, [accessToken]);

  useEffect(() => {
    if (ready && isAuthenticated && accessToken) loadPortal();
  }, [ready, isAuthenticated, accessToken, loadPortal]);

  const submitAddress = async () => {
    if (!accessToken) return;
    if (!addressForm.province.trim() || !addressForm.city.trim() || addressForm.line1.trim().length < 5 || addressForm.postalCode.trim().length < 5) {
      setPortalError("استان، شهر، آدرس و کد پستی را کامل وارد کنید.");
      return;
    }
    setAddressBusy(true);
    setPortalError(null);
    try {
      if (editingAddressId) {
        await adminService.updateAddress(editingAddressId, { ...addressForm }, accessToken);
        setPortalMsg({ ok: true, text: "آدرس ویرایش شد." });
      } else {
        await adminService.createAddress({ ...addressForm }, accessToken);
        setPortalMsg({ ok: true, text: "آدرس جدید ثبت شد." });
      }
      setEditingAddressId(null);
      setAddressForm({ province: "", city: "", line1: "", postalCode: "", isDefault: true });
      await loadPortal();
      setTimeout(() => setPortalMsg(null), 2500);
    } catch (err) {
      setPortalError(err instanceof ApiClientError ? err.message : "ذخیره آدرس ناموفق بود.");
    } finally {
      setAddressBusy(false);
    }
  };

  const editAddress = (addr: (typeof addresses)[number]) => {
    setEditingAddressId(addr.id);
    setAddressForm({ province: addr.province, city: addr.city, line1: addr.line1, postalCode: addr.postalCode, isDefault: addr.isDefault });
  };

  const removeAddress = async (id: string) => {
    if (!accessToken) return;
    if (!confirm("این آدرس حذف شود؟")) return;
    try {
      await adminService.deleteAddress(id, accessToken);
      await loadPortal();
    } catch (err) {
      setPortalError(err instanceof ApiClientError ? err.message : "حذف آدرس ناموفق بود.");
    }
  };

  const orderStatusLabel: Record<string, string> = {
    created: "ایجادشده",
    confirmed: "تاییدشده",
    processing: "در حال پردازش",
    shipping: "ارسال‌شده",
    completed: "تکمیل‌شده",
    cancelled: "لغوشده",
  };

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
            <h2 className="text-lg font-bold" id="addresses">آدرس‌های من</h2>
            {portalError ? <FormError message={portalError} /> : null}
            {portalMsg ? (
              portalMsg.ok ? <FormSuccess message={portalMsg.text} /> : <FormError message={portalMsg.text} />
            ) : null}

            <div className="mt-4 grid gap-2">
              {addresses.length === 0 ? (
                <p className="text-sm text-muted">آدرسی ثبت نشده است.</p>
              ) : (
                addresses.map((a) => (
                  <div key={a.id} className="grid grid-cols-1 items-center gap-2 rounded-2xl border border-[var(--color-border)] p-3 md:grid-cols-[2fr_1fr_auto]">
                    <div className="text-sm">
                      <div className="font-medium">{a.province} — {a.city}</div>
                      <div className="text-xs text-muted">{a.line1}</div>
                      <div className="text-xs text-muted" dir="ltr">{a.postalCode}</div>
                    </div>
                    <div className="text-xs">
                      {a.isDefault ? <span className="font-semibold text-[var(--color-success)]">پیش‌فرض</span> : <span className="text-muted">عادی</span>}
                    </div>
                    <div className="flex justify-end gap-2">
                      <button className="btn-ghost text-xs" onClick={() => editAddress(a)}>ویرایش</button>
                      <button className="btn-ghost text-xs text-[var(--color-error)]" onClick={() => removeAddress(a.id)}>حذف</button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <h3 className="mt-5 font-semibold">{editingAddressId ? "ویرایش آدرس" : "آدرس جدید"}</h3>
            <div className="mt-2 grid gap-3 md:grid-cols-2">
              <Input
                placeholder="استان"
                value={addressForm.province}
                onChange={(e) => setAddressForm({ ...addressForm, province: e.target.value })}
              />
              <Input
                placeholder="شهر"
                value={addressForm.city}
                onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })}
              />
              <Input
                placeholder="نشانی کامل"
                className="md:col-span-2"
                value={addressForm.line1}
                onChange={(e) => setAddressForm({ ...addressForm, line1: e.target.value })}
              />
              <Input
                placeholder="کد پستی"
                dir="ltr"
                value={addressForm.postalCode}
                onChange={(e) => setAddressForm({ ...addressForm, postalCode: e.target.value })}
              />
              <Checkbox
                label="آدرس پیش‌فرض"
                checked={addressForm.isDefault}
                onChange={(e) => setAddressForm({ ...addressForm, isDefault: e.target.checked })}
              />
            </div>
            <div className="mt-3 flex gap-2">
              <button className="btn-secondary text-sm" disabled={addressBusy} onClick={submitAddress}>
                {addressBusy ? "در حال ذخیره…" : "ذخیره آدرس"}
              </button>
              {editingAddressId ? (
                <button className="btn-ghost text-sm" onClick={() => { setEditingAddressId(null); setAddressForm({ province: "", city: "", line1: "", postalCode: "", isDefault: true }); }}>
                  انصراف
                </button>
              ) : null}
            </div>
          </section>
        ) : null}

        {isAuthenticated ? (
          <section className="surface rounded-3xl p-6">
            <h2 className="text-lg font-bold" id="orders">سفارش‌های من</h2>
            {orders.length === 0 ? (
              <p className="mt-3 text-sm text-muted">سفارشی ثبت نشده است.</p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[36rem] text-sm">
                  <thead>
                    <tr className="border-b border-[var(--color-border)] text-right text-muted">
                      <th className="p-2">شماره سفارش</th>
                      <th className="p-2">مبلغ</th>
                      <th className="p-2">وضعیت</th>
                      <th className="p-2">تاریخ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((o) => (
                      <tr key={o.id} className="border-b border-[var(--color-border)] last:border-0">
                        <td className="p-2 font-medium" dir="ltr">{o.orderNo}</td>
                        <td className="p-2" dir="ltr">{formatToman(o.totalAmount)}</td>
                        <td className="p-2">{orderStatusLabel[o.status] ?? o.status}</td>
                        <td className="p-2 text-xs text-muted">{new Date(o.createdAt).toLocaleString("fa-IR")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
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
