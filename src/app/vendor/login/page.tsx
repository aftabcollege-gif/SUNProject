"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { loginSchema } from "@/API/schemas";
import { authService } from "@/services/auth-service";
import { ApiClientError } from "@/services/api-client";
import { useAuthStore } from "@/store/auth-store";
import { normalizePhone } from "@/utils/persian";
import { FormProvider, TextField, PasswordField, SubmitButton, FormError } from "@/components/forms/Form";

type FormValues = { phone: string; password: string };

export default function VendorLoginPage() {
  const { setAuth } = useAuthStore();
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { phone: "", password: "" },
  });

  const onSubmit = async (values: FormValues) => {
    setServerError(null);
    try {
      const data = await authService.login({ phone: normalizePhone(values.phone), password: values.password });
      setAuth(data);
      router.push("/vendor/dashboard");
      router.refresh();
    } catch (err) {
      setServerError(err instanceof ApiClientError ? err.message : "ورود ناموفق بود.");
    }
  };

  return (
    <main className="grid min-h-screen place-items-center bg-[var(--color-background)] p-6">
      <section className="surface w-full max-w-md rounded-3xl p-6">
        <p className="text-xs uppercase tracking-[0.08em] text-muted">Vendor Access</p>
        <h1 className="mt-2 text-2xl font-bold">ورود فروشنده</h1>
        <p className="mt-1 text-sm text-muted">دسترسی به فروش، سفارش‌ها، انبار و AI Copilot فروشگاه</p>

        <FormProvider {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="mt-4 space-y-3" noValidate>
            <FormError message={serverError} />
            <TextField
              name="phone"
              label="شماره موبایل"
              required
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              dir="ltr"
              placeholder="09120000001"
              hint="حساب پیش‌فرض: 09120000001 / Suncandel@1403"
            />
            <PasswordField
              name="password"
              label="رمز عبور"
              required
              autoComplete="current-password"
              placeholder="Suncandel@1403"
            />
            <SubmitButton loading={form.formState.isSubmitting} className="w-full">ورود فروشنده</SubmitButton>
          </form>
        </FormProvider>
      </section>
    </main>
  );
}
