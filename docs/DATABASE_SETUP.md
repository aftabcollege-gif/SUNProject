# راه‌اندازی دیتابیس (Neon)

پروژه از PostgreSQL استفاده می‌کند و مایگریشن‌ها به‌صورت فایل‌های SQL خام در پوشه‌ی `drizzle/` نگهداری می‌شوند. دو دستور کافی است: مایگریشن schema، سپس seed داده‌ها.

## ۱) آماده‌کردن `.env`

یک فایل `.env` در ریشه‌ی پروژه بسازید (از `.env.example` کپی کنید) و `DATABASE_URL` را با **Connection string از پنل Neon** جایگزین کنید:

```bash
DATABASE_URL="postgresql://USER:PASSWORD@ep-xxxx-pooler.REGION.aws.neon.app/dbname?sslmode=require"
JWT_ACCESS_SECRET="یک-رشته‌ی-تصادفی-طولانی"
JWT_REFRESH_SECRET="یک-رشته‌ی-تصادفی-طولانی-دیگر"
PAYMENT_CALLBACK_SECRET="یک-رشته‌ی-تصادفی"
```

> از پنل Neon زبانه‌ی **Connection Details** رشته‌ی «Pooled connection» را بردارید. `?sslmode=require` را نگه دارید — migrator و seed به‌صورت خودکار TLS را فعال می‌کنند.

## ۲) اعمال مایگریشن + seed (یک دستور)

```bash
npm run db:setup
```

این دستور معادل اجرای این دو مرحله پشت سر هم است:

```bash
npm run db:migrate   # 0000_initial → 0001_ai_phase4 → 0002_catalog_commission_images
npm run db:seed      # tenant + نقش‌ها + دسترسی‌ها + فروشنده/فروشگاه/محصولات سان‌کندل
```

اگر فقط می‌خواهید داده‌ها را دوباره seed کنید (بدون تغییر schema):

```bash
npm run db:seed
```

> هر دو دستور idempotent نیستند برای schema (دوبار اجرای `db:migrate` روی یک DB خطای «already exists» می‌دهد؛ طبیعی است). ولی `db:seed` امن است و با `ON CONFLICT DO NOTHING` قابل تکرار است.

## ۳) اعتباری برای تست

پس از seed، با حساب فروشنده‌ی سان‌کندل می‌توانید وارد شوید:

- تلفن: `09120000001`
- رمز: `Suncandel@1403`

این کاربر نقش `vendor` دارد، مالک فروشنده/فروشگاه `suncandel` است و ۶ محصول اولیه (با کمیسیون درصدی و مبلغ ثابت) برایش ساخته شده.

## ۴) روی Vercel

همان `DATABASE_URL` (رشته‌ی Neon) و رازهای JWT/Payment را به‌عنوان Environment Variables در پروژه‌ی Vercel اضافه کنید. مایگریشن را یک‌بار به‌صورت دستی (محلی یا با GitHub Action) روی همان دیتابیس اجرا کنید — Vercel به‌صورت خودکار schema را نمی‌سازد.
