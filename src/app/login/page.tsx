"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { loginSchema } from "@/API/schemas";
import { authService } from "@/services/auth-service";
import { ApiClientError } from "@/services/api-client";
import { useAuthStore } from "@/store/auth-store";
import { normalizePhone } from "@/utils/persian";
import { AppShell } from "@/layouts/AppShell";
import {
  FormProvider,
  TextField,
  PasswordField,
  SubmitButton,
  FormError,
} from "@/components/forms/Form";

type FormValues = { phone: string; password: string };

export default function LoginPage() {
  const { setAuth } = useAuthStore();
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { phone: "", password: "" },
  });
  const { handleSubmit, formState } = form;

  const onSubmit = async (values: FormValues) => {
    setServerError(null);
    try {
      const data = await authService.login({
        phone: normalizePhone(values.phone),
        password: values.password,
      });
      setAuth(data);
      router.push("/profile");
      router.refresh();
    } catch (err) {
      setServerError(
        err instanceof ApiClientError
          ? err.message
          : "ورود ناموفق بود. لطفاً دوباره تلاش کنید."
      );
    }
  };

  return (
    <AppShell>
      <section className="surface mx-auto w-full max-w-md rounded-3xl p-6 md:p-8">
        <header className="text-center">
          <h2 className="text-2xl font-bold">ورود به حساب</h2>
          <p className="mt-1 text-sm text-muted">
            برای تجربه‌ی کامل خرید و پیگیری سفارش وارد شوید.
          </p>
        </header>

        <FormProvider {...form}>
          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
            <FormError message={serverError} />
            <TextField
              name="phone"
              label="شماره موبایل"
              required
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              dir="ltr"
              placeholder="0912 345 6789"
              hint="شماره موبایل به‌صورت 09xxxxxxxxx وارد شود."
            />
            <PasswordField
              name="password"
              label="رمز عبور"
              required
              autoComplete="current-password"
              hint="حداقل ۸ کاراکتر."
            />
            <SubmitButton loading={formState.isSubmitting} className="w-full">
              ورود به حساب
            </SubmitButton>
          </form>
        </FormProvider>

        <footer className="mt-6 text-center text-sm text-muted">
          حساب کاربری ندارید؟{" "}
          <Link href="/register" className="font-semibold text-[var(--color-secondary)] underline">
            ثبت‌نام کنید
          </Link>
        </footer>
      </section>
    </AppShell>
  );
}
