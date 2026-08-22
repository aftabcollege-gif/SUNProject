"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { commerceService } from "@/services/commerce-service";
import { ApiClientError } from "@/services/api-client";
import { useAuthStore } from "@/store/auth-store";
import { toEnglishDigits } from "@/utils/persian";
import { AppShell } from "@/layouts/AppShell";
import {
  FormProvider,
  TextField,
  SelectField,
  TextAreaField,
  SubmitButton,
  FormError,
} from "@/components/forms/Form";

const IRAN_PROVINCES = [
  "تهران", "اصفهان", "فارس", "خراسان رضوی", "آذربایجان شرقی", "گیلان", "مازندران",
  "البرز", "خوزستان", "کرمان", "یزد", "قم", "سمنان", "هرمزگان", "بوشهر", "کردستان",
  "کرمانشاه", "همدان", "مرکزی", "زنجان", "قزوین", "اردبیل", "گلستان", "لرستان",
  "چهارمحال و بختیاری", "ایلام", "کهگیلویه و بویراحمد", "سیستان و بلوچستان",
  "آذربایجان غربی", "خراسان شمالی", "خراسان جنوبی",
];

const checkoutSchema = z.object({
  recipientName: z.string().min(2, "نام گیرنده را وارد کنید."),
  recipientPhone: z
    .string()
    .min(10, "شماره تماس معتبر وارد کنید.")
    .refine((v) => /^09\d{9}$/.test(toEnglishDigits(v).replace(/\D/g, "")), {
      message: "شماره موبایل باید 09xxxxxxxxx باشد.",
    }),
  province: z.string().min(2, "استان را انتخاب کنید."),
  city: z.string().min(2, "شهر را وارد کنید."),
  line1: z.string().min(5, "نشانی کامل را وارد کنید."),
  postalCode: z
    .string()
    .min(10, "کد پستی ۱۰ رقمی را وارد کنید.")
    .refine((v) => /^\d{10}$/.test(toEnglishDigits(v).replace(/\D/g, "")), {
      message: "کد پستی باید دقیقاً ۱۰ رقم باشد.",
    }),
  notes: z.string().max(500).optional(),
});

type CheckoutValues = z.infer<typeof checkoutSchema>;

type CartLine = {
  id?: string;
  variantId: string;
  quantity: number;
  unitPriceSnapshot?: string | number;
};

export default function CheckoutPage() {
  return (
    <Suspense fallback={<CheckoutFallback />}>
      <CheckoutInner />
    </Suspense>
  );
}

function CheckoutFallback() {
  return (
    <AppShell>
      <section className="surface rounded-3xl p-6">
        <p className="text-sm text-muted">در حال بارگذاری تسویه‌حساب…</p>
      </section>
    </AppShell>
  );
}

function CheckoutInner() {
  const searchParams = useSearchParams();
  const storeId = searchParams.get("store");
  const { accessToken, isAuthenticated, ready } = useAuthStore();

  const [lines, setLines] = useState<CartLine[] | null>(null);
  const [cartError, setCartError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [placed, setPlaced] = useState<{ orderNo?: string; redirectUrl?: string } | null>(null);

  const form = useForm<CheckoutValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: { province: "", notes: "" } as unknown as CheckoutValues,
  });
  const { handleSubmit, formState } = form;

  useEffect(() => {
    if (!ready || !isAuthenticated || !accessToken || !storeId) return;
    let active = true;
    setCartError(null);
    commerceService
      .getCart(storeId, accessToken)
      .then((cart) => {
        if (!active) return;
        const items = (cart as { items?: CartLine[] }).items ?? [];
        setLines(items);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setCartError(err instanceof ApiClientError ? err.message : "دریافت سبد خرید ناموفق بود.");
      });
    return () => {
      active = false;
    };
  }, [ready, isAuthenticated, accessToken, storeId]);

  const subtotal =
    lines?.reduce((sum, l) => sum + Number(l.unitPriceSnapshot ?? 0) * l.quantity, 0) ?? 0;

  const onSubmit = async (values: CheckoutValues) => {
    if (!accessToken || !storeId) return;
    setServerError(null);
    try {
      const created = await commerceService.createOrder(
        {
          storeId,
          shippingAddress: {
            recipientName: values.recipientName.trim(),
            recipientPhone: toEnglishDigits(values.recipientPhone).replace(/\D/g, ""),
            province: values.province,
            city: values.city.trim(),
            line1: values.line1.trim(),
            postalCode: toEnglishDigits(values.postalCode).replace(/\D/g, ""),
            notes: values.notes?.trim() || undefined,
          },
        },
        accessToken
      );

      const order = (created as { order?: { id: string; orderNo?: string } }).order;
      const orderId = order?.id;
      if (!orderId) throw new Error("سفارش ایجاد نشد.");

      const pay = await commerceService.initiatePayment({ orderId, gateway: "zarinpal" }, accessToken);
      setPlaced({ orderNo: order?.orderNo, redirectUrl: pay.gatewayRedirectUrl });
      setTimeout(() => {
        if (pay.gatewayRedirectUrl) window.location.href = pay.gatewayRedirectUrl;
      }, 800);
    } catch (err) {
      setServerError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "ثبت سفارش ناموفق بود."
      );
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <section className="surface rounded-3xl p-6">
          <h1 className="text-2xl font-bold">تسویه‌حساب</h1>
          <p className="mt-1 text-sm text-muted">
            ثبت آدرس گیرنده و تکمیل سفارش با پرداخت امن.
          </p>
        </section>

        {ready && !isAuthenticated ? (
          <section className="surface rounded-3xl p-6">
            <FormError message="برای تکمیل خرید ابتدا وارد شوید." />
            <div className="mt-4">
              <Link href="/login" className="btn-primary inline-flex">
                رفتن به ورود
              </Link>
            </div>
          </section>
        ) : null}

        {ready && isAuthenticated && !storeId ? (
          <section className="surface rounded-3xl p-6">
            <FormError message="هیچ فروشگاهی برای تسویه‌حساب انتخاب نشده است. ابتدا محصولی را به سبد اضافه کنید." />
          </section>
        ) : null}

        {cartError ? <FormError message={cartError} /> : null}

        {ready && isAuthenticated && storeId ? (
          <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
            <section className="surface rounded-3xl p-6">
              <h2 className="text-lg font-bold">نشانی ارسال</h2>
              <FormProvider {...form}>
                <form onSubmit={handleSubmit(onSubmit)} className="mt-4 grid gap-4 md:grid-cols-2" noValidate>
                  {serverError ? (
                    <div className="md:col-span-2">
                      <FormError message={serverError} />
                    </div>
                  ) : null}
                  <TextField
                    name="recipientName"
                    label="نام و نام خانوادگی گیرنده"
                    required
                    autoComplete="name"
                    className="md:col-span-2"
                  />
                  <TextField
                    name="recipientPhone"
                    label="شماره تماس گیرنده"
                    required
                    type="tel"
                    inputMode="tel"
                    dir="ltr"
                    placeholder="0912 345 6789"
                  />
                  <SelectField
                    name="province"
                    label="استان"
                    required
                    placeholder="انتخاب استان"
                    options={IRAN_PROVINCES.map((p) => ({ value: p, label: p }))}
                  />
                  <TextField name="city" label="شهر" required />
                  <TextField
                    name="postalCode"
                    label="کد پستی"
                    required
                    inputMode="numeric"
                    dir="ltr"
                    placeholder="کد پستی ۱۰ رقمی"
                  />
                  <TextAreaField
                    name="line1"
                    label="نشانی کامل"
                    required
                    rows={3}
                    placeholder="خیابان، کوچه، پلاک، واحد"
                    className="md:col-span-2"
                  />
                  <TextAreaField
                    name="notes"
                    label="توضیحات ارسال (اختیاری)"
                    rows={2}
                    placeholder="زنگ خالی نزنید، تحویل به درب‌بان و..."
                    className="md:col-span-2"
                  />
                  <div className="md:col-span-2">
                    <SubmitButton loading={formState.isSubmitting} className="w-full md:w-auto">
                      ثبت سفارش و پرداخت
                    </SubmitButton>
                  </div>
                </form>
              </FormProvider>
            </section>

            <aside className="surface rounded-3xl p-6 lg:sticky lg:top-6 lg:self-start">
              <h3 className="text-lg font-bold">خلاصه‌ی سفارش</h3>
              {lines === null ? (
                <p className="mt-3 text-sm text-muted">در حال بارگذاری سبد…</p>
              ) : lines.length === 0 ? (
                <p className="mt-3 text-sm text-muted">سبد خرید شما خالی است.</p>
              ) : (
                <>
                  <ul className="mt-3 space-y-2 text-sm">
                    {lines.map((l) => (
                      <li key={l.variantId} className="flex items-center justify-between gap-2">
                        <span className="text-muted">
                          {l.quantity} عدد — {l.variantId.slice(0, 8)}
                        </span>
                        <span>{Number(l.unitPriceSnapshot ?? 0).toLocaleString("fa-IR")}</span>
                      </li>
                    ))}
                  </ul>
                  <hr className="my-4 border-[var(--color-border)]" />
                  <div className="flex items-center justify-between font-bold">
                    <span>مجموع</span>
                    <span>{subtotal.toLocaleString("fa-IR")} تومان</span>
                  </div>
                  <p className="mt-4 text-xs text-muted">
                    پرداخت از طریق درگاه امن انجام می‌شود. مبلغ پس از تأیید درگاه کسر می‌گردد.
                  </p>
                </>
              )}
            </aside>
          </div>
        ) : null}

        {placed ? (
          <section className="surface rounded-3xl p-6">
            <div className="form-banner form-banner--success">
              سفارش {placed.orderNo ? placed.orderNo : ""} ثبت شد. در حال انتقال به درگاه پرداخت…
            </div>
          </section>
        ) : null}
      </div>
    </AppShell>
  );
}
