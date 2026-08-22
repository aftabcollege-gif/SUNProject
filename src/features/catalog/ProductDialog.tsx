"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { catalogService, type ProductRow } from "@/services/catalog-service";
import { ApiClientError } from "@/services/api-client";
import { toEnglishDigits, sanitizeSlug } from "@/utils/persian";
import {
  FormProvider,
  TextField,
  TextAreaField,
  SelectField,
  SubmitButton,
  FormError,
} from "@/components/forms/Form";
import { ProductImagePicker } from "@/features/catalog/ProductImagePicker";

const buildSchema = (mode: "create" | "edit", allowCommission: boolean) =>
  z.object({
    title: z.string().min(2, "عنوان محصول را وارد کنید."),
    description: z.string().min(5, "توضیحات کوتاه است."),
    basePrice: z.coerce
      .number({ error: "قیمت عددی وارد کنید." })
      .positive("قیمت باید مثبت باشد."),
    discountPercent: z.coerce.number().min(0).max(100).optional(),
    stockQty: z.coerce.number().int().min(0, "موجودی عدد صحیح است.").optional(),
    status: mode === "edit" ? z.enum(["draft", "published", "archived"]) : z.enum(["draft", "published", "archived"]).optional(),
    categoryId: z.string().optional(),
    imageUrl: z.string().optional(),
    commissionType: allowCommission ? z.enum(["percent", "fixed"]).optional() : z.literal(undefined).optional(),
    commissionValue: allowCommission ? z.coerce.number().min(0).optional() : z.literal(undefined).optional(),
  });

type FormValues = {
  title: string;
  description: string;
  basePrice: number;
  discountPercent?: number;
  stockQty?: number;
  status?: "draft" | "published" | "archived";
  categoryId?: string;
  imageUrl?: string;
  commissionType?: "percent" | "fixed";
  commissionValue?: number;
};

export function ProductDialog({
  open,
  mode,
  product,
  storeId,
  allowCommission,
  token,
  onClose,
  onSaved,
}: {
  open: boolean;
  mode: "create" | "edit";
  product?: ProductRow | null;
  storeId?: string;
  allowCommission: boolean;
  token: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [categories, setCategories] = useState<Array<{ id: string; name: string }>>([]);

  const form = useForm<FormValues>({
    resolver: zodResolver(buildSchema(mode, allowCommission)),
    defaultValues: {
      title: "",
      description: "",
      basePrice: 0,
      discountPercent: 0,
      stockQty: 0,
      status: "published",
    },
  });

  useEffect(() => {
    if (!open || !token) return;
    let active = true;
    catalogService
      .listCategories(token)
      .then((rows) => {
        if (active) setCategories(rows);
      })
      .catch(() => {
        if (active) setCategories([]);
      });
    return () => {
      active = false;
    };
  }, [open, token]);

  useEffect(() => {
    if (!open) return;
    setServerError(null);
    if (mode === "edit" && product) {
      form.reset({
        title: product.title,
        description: product.description,
        basePrice: Number(product.basePrice),
        discountPercent: Number(product.discountPercent) || 0,
        status: product.status,
        categoryId: product.categoryId ?? undefined,
      });
      setImageUrl(product.imageUrl);
    } else {
      form.reset({
        title: "",
        description: "",
        basePrice: 0,
        discountPercent: 0,
        stockQty: 0,
        status: "published",
        commissionType: "percent",
        commissionValue: 0,
      });
      setImageUrl(null);
    }
  }, [open, mode, product, form]);

  if (!open) return null;

  const onSubmit = async (values: FormValues) => {
    setServerError(null);
    try {
      if (mode === "create") {
        if (!storeId) throw new Error("فروشگاه انتخاب نشده است.");
        const skuBase = sanitizeSlug(values.title) || `SKU-${Date.now()}`;
        await catalogService.createProduct(
          {
            storeId,
            categoryId: values.categoryId || undefined,
            title: values.title.trim(),
            description: values.description.trim(),
            basePrice: values.basePrice,
            discountPercent: values.discountPercent,
            imageUrl: imageUrl ?? undefined,
            commissionType: allowCommission ? values.commissionType : undefined,
            commissionValue: allowCommission ? values.commissionValue : undefined,
            variants: [
              {
                sku: `${skuBase}-${Math.floor(Math.random() * 9000 + 1000)}`.toUpperCase(),
                title: values.title.trim(),
                price: values.basePrice,
                stockQty: Number(toEnglishDigits(String(values.stockQty ?? 0)).replace(/\D/g, "")) || 0,
                isDefault: true,
              },
            ],
          },
          token
        );
      } else if (product) {
        await catalogService.updateProduct(
          product.id,
          {
            title: values.title.trim(),
            description: values.description.trim(),
            basePrice: values.basePrice,
            discountPercent: values.discountPercent,
            status: values.status,
            categoryId: values.categoryId ?? null,
            imageUrl: imageUrl,
            ...(allowCommission
              ? { commissionType: values.commissionType, commissionValue: values.commissionValue }
              : {}),
          },
          token
        );
      }
      onSaved();
      onClose();
    } catch (err) {
      setServerError(err instanceof ApiClientError ? err.message : err instanceof Error ? err.message : "ذخیره ناموفق بود.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/45 p-4" role="dialog" aria-modal="true">
      <div className="surface max-h-[90vh] w-full max-w-2xl overflow-auto rounded-3xl p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold">{mode === "create" ? "افزودن محصول" : "ویرایش محصول"}</h2>
          <button type="button" className="btn-ghost text-sm" onClick={onClose} aria-label="بستن">
            بستن
          </button>
        </div>

        <FormProvider {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <FormError message={serverError} />

            <ProductImagePicker value={imageUrl} onChange={setImageUrl} />

            <TextField name="title" label="عنوان محصول" required placeholder="مثلاً شمع معطر اسطوخودوس" />

            <TextAreaField name="description" label="توضیحات" required rows={3} />

            <SelectField
              name="categoryId"
              label="دسته‌بندی"
              placeholder="— انتخاب دسته‌بندی —"
              options={categories.map((c) => ({ value: c.id, label: c.name }))}
            />

            <div className="grid gap-4 md:grid-cols-3">
              <TextField
                name="basePrice"
                label="قیمت پایه (تومان)"
                required
                type="number"
                inputMode="numeric"
                dir="ltr"
              />
              <TextField
                name="discountPercent"
                label="درصد تخفیف"
                type="number"
                inputMode="numeric"
                dir="ltr"
                hint="۰ تا ۱۰۰"
              />
              <TextField name="stockQty" label="موجودی (در ویرایش فقط ادمین/فروشنده از جدول به‌روز می‌شود)" type="number" inputMode="numeric" dir="ltr" />
              {mode === "edit" ? (
                <SelectField
                  name="status"
                  label="وضعیت"
                  options={[
                    { value: "published", label: "منتشرشده" },
                    { value: "draft", label: "پیش‌نویس" },
                    { value: "archived", label: "بایگانی" },
                  ]}
                />
              ) : null}
            </div>

            {allowCommission ? (
              <div className="grid gap-4 md:grid-cols-2 rounded-2xl border border-[var(--color-border)] p-4">
                <p className="md:col-span-2 text-sm font-semibold">کمیسیون پلتفرم (تنظیم ادمین)</p>
                <SelectField
                  name="commissionType"
                  label="نوع کمیسیون"
                  options={[
                    { value: "percent", label: "درصدی (٪)" },
                    { value: "fixed", label: "مبلغ ثابت (تومان)" },
                  ]}
                />
                <TextField
                  name="commissionValue"
                  label="مقدار کمیسیون"
                  type="number"
                  inputMode="numeric"
                  dir="ltr"
                  hint="برای درصدی: ۰ تا ۱۰۰"
                />
              </div>
            ) : null}

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="btn-ghost" onClick={onClose}>
                انصراف
              </button>
              <SubmitButton loading={form.formState.isSubmitting}>
                {mode === "create" ? "افزودن محصول" : "ذخیره تغییرات"}
              </SubmitButton>
            </div>
          </form>
        </FormProvider>
      </div>
    </div>
  );
}
