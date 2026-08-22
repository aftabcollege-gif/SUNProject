"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { registerSchema } from "@/API/schemas";
import { authService } from "@/services/auth-service";
import { ApiClientError } from "@/services/api-client";
import { normalizePhone } from "@/utils/persian";
import { AppShell } from "@/layouts/AppShell";
import {
  FormProvider,
  TextField,
  PasswordField,
  SubmitButton,
  FormError,
} from "@/components/forms/Form";

type FormValues = {
  fullName: string;
  phone: string;
  email?: string;
  password: string;
  confirm: string;
};

// Extend the shared schema with a confirm-password check on the client.
const registerFormSchema = registerSchema
  .extend({
    confirm: registerSchema.shape.password,
  })
  .refine((data) => data.password === data.confirm, {
    path: ["confirm"],
    message: "تکرار رمز عبور با رمز عبور یکسان نیست.",
  });

export default function RegisterPage() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(registerFormSchema),
    defaultValues: { fullName: "", phone: "", email: "", password: "", confirm: "" },
  });
  const { handleSubmit, formState } = form;

  const onSubmit = async (values: FormValues) => {
    setServerError(null);
    try {
      await authService.register({
        fullName: values.fullName.trim(),
        phone: normalizePhone(values.phone),
        email: values.email?.trim() ? values.email.trim() : undefined,
        password: values.password,
      });
      setDone(true);
      setTimeout(() => router.push("/login"), 900);
    } catch (err) {
      setServerError(
        err instanceof ApiClientError
          ? err.message
          : "ثبت‌نام ناموفق بود. لطفاً دوباره تلاش کنید."
      );
    }
  };

  return (
    <AppShell>
      <section className="surface mx-auto w-full max-w-md rounded-3xl p-6 md:p-8">
        <header className="text-center">
          <h2 className="text-2xl font-bold">ایجاد حساب کاربری</h2>
          <p className="mt-1 text-sm text-muted">
            به شبکه‌ی لوکس شمع و ملزومات جشن SUN بپیوندید.
          </p>
        </header>

        <FormProvider {...form}>
          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
            <FormError message={serverError} />
            <TextField
              name="fullName"
              label="نام و نام خانوادگی"
              required
              autoComplete="name"
              placeholder="مثال: نگار محمدی"
            />
            <TextField
              name="phone"
              label="شماره موبایل"
              required
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              dir="ltr"
              placeholder="0912 345 6789"
            />
            <TextField
              name="email"
              label="ایمیل (اختیاری)"
              type="email"
              inputMode="email"
              autoComplete="email"
              dir="ltr"
              placeholder="you@example.com"
            />
            <PasswordField
              name="password"
              label="رمز عبور"
              required
              autoComplete="new-password"
              hint="حداقل ۸ کاراکتر؛ ترکیب حرف و عدد توصیه می‌شود."
            />
            <PasswordField
              name="confirm"
              label="تکرار رمز عبور"
              required
              autoComplete="new-password"
            />
            <SubmitButton loading={formState.isSubmitting} className="w-full">
              ثبت‌نام
            </SubmitButton>
          </form>
        </FormProvider>

        {done ? (
          <p className="mt-4 form-banner form-banner--success">
            ثبت‌نام موفق بود. در حال انتقال به صفحه‌ی ورود…
          </p>
        ) : null}

        <footer className="mt-6 text-center text-sm text-muted">
          قبلاً ثبت‌نام کرده‌اید؟{" "}
          <Link href="/login" className="font-semibold text-[var(--color-secondary)] underline">
            وارد شوید
          </Link>
        </footer>
      </section>
    </AppShell>
  );
}
