# راهنمای استقرار روی Vercel — پروژه‌ی SUN

> این پروژه با **Next.js 16 + Turbopack + PostgreSQL/Drizzle** ساخته شده است و روی Vercel به‌خوبی بیلد می‌شود (بیلد بدون نیاز به متغیرهای محیطی هم موفق است؛ اما برای اجرای واقعیِ بک‌اند به دیتابیس نیاز است).

---

## ۰) وضعیت فعلی (مهم)

- کد کامل روی شاخه‌ی `arena/01a02839-sunproject` در GitHub کامیت و پوش شده است.
- مخزن `aftabcollege-gif/SUNProject` **هنوز به Vercel متصل نیست** (سایت زنده‌ی `suncandel-beta.vercel.app` مربوط به یک مخزن/پروژه‌ی جدا است).
- در محیط اجریِ من (sandbox) به Vercel دسترسی/توکنی وجود ندارد؛ به همین دلیل استقرار نهایی باید از طرف شما تکمیل شود. دو مسیر زیر هر کدام کمتر از ۵ دقیقه است.

---

## ۱) پیش‌نیازها

1. یک حساب **Vercel**.
2. یک **پایگاه داده PostgreSQL** (یکی از موارد):
   - Vercel Postgres (ساده‌ترین — از داخل داشبورد Vercel ساخته می‌شود)
   - یا Neon / Supabase / یک PostgreSQL خارجی
3. (اختیاری) دامنه‌ی اختصاصی برای CORS.

---

## ۲) مسیر A — Import از GitHub (پیشنهادی، خودکار)

1. به `vercel.com` → **Add New… → Project** بروید.
2. مخزن **`aftabcollege-gif/SUNProject`** را Import کنید.
3. در مرحله‌ی **Configure Project**:
   - **Framework Preset:** Next.js (خودکار تشخیص داده می‌شود)
   - **Root Directory:** مسیر ریشه‌ی پروژه (پیش‌فرض)
   - **Production Branch:** `main` (یا شاخه‌ی دلخواه)
4. در بخش **Environment Variables** مقادیر جدول بخش ۴ را وارد کنید (حداقل `DATABASE_URL`).
5. **Deploy** را بزنید. از این پس هر push به شاخه‌ی Production به‌صورت خودکار دیپلوی می‌شود و هر push به شاخه‌های دیگر یک Preview می‌سازد.

> نکته: شاخه‌ی فعلی کار `arena/01a02839-sunproject` است. برای انتشار نهایی می‌توانید آن را با `main` ادغام (merge) کنید یا در تنظیمات Vercel این شاخه را به‌عنوان Production/Branch انتخاب کنید.

---

## ۳) مسیر B — Vercel CLI (با توکن)

```bash
# نصب
npm i -g vercel

# احراز هویت (توکن را از vercel.com → Settings → Tokens بسازید)
vercel login            # یا: vercel --token <YOUR_TOKEN>

# اولین دیپلوی (Preview)
vercel --token <YOUR_TOKEN> --yes

# استقرار نهایی Production
vercel --token <YOUR_TOKEN> --prod

# تنظیم متغیرهای محیطی (یا از داشبورد)
vercel env add DATABASE_URL
vercel env add JWT_ACCESS_SECRET
vercel env add JWT_REFRESH_SECRET
vercel env add PAYMENT_CALLBACK_SECRET
```

---

## ۴) متغیرهای محیطی موردنیاز

> ⚠️ این مقادیر را در **Vercel → Project → Settings → Environment Variables** وارد کنید، نه در کد (امنیت).

| متغیر | ضروری؟ | توضیح |
|---|---|---|
| `DATABASE_URL` | ✅ بله | رشته‌ی اتصال PostgreSQL واقعی (مثلاً `postgresql://user:pass@host:5432/db`) |
| `JWT_ACCESS_SECRET` | ✅ بله | حداقل ۱۶ کاراکتر؛ رشته‌ی تصادفی قوی |
| `JWT_REFRESH_SECRET` | ✅ بله | حداقل ۱۶ کاراکتر؛ رشته‌ی تصادفی متفاوت از بالا |
| `PAYMENT_CALLBACK_SECRET` | ✅ بله | حداقل ۱۶ کاراکتر؛ برای تأیید امضای کال‌بک پرداخت |
| `CORS_ALLOWED_ORIGIN` | توصیه | آدرس سایت دیپلوی‌شده (مثلاً `https://your-project.vercel.app`) |
| `ACCESS_TOKEN_TTL_MINUTES` | اختیاری | پیش‌فرض ۱۵ |
| `REFRESH_TOKEN_TTL_DAYS` | اختیاری | پیش‌فرض ۳۰ |

> بدون `DATABASE_URL` سایت بیلد می‌شود و واجهه (storefront + فرم‌ها) نمایش داده می‌شود، اما API‌ها در زمان اجرا خطا می‌دهند (دیتابیس وصل نیست).

---

## ۵) راه‌اندازی پایگاه داده (پس از اولین دیپلوی)

پس از ساخت دیتابیس و تنظیم `DATABASE_URL`، اسکیمای دیتابیس و داده‌های اولیه را اعمال کنید. دو راه:

**راه ۱ — اجرای SQL مستقیم** (با psql یا کنسول Vercel Postgres):
```bash
# اعمال اسکیما
psql "$DATABASE_URL" -f drizzle/0000_initial.sql
psql "$DATABASE_URL" -f drizzle/0001_ai_phase4.sql
# داده‌های اولیه (نقش‌ها، دسته‌ها، تنظیمات)
psql "$DATABASE_URL" -f drizzle/0001_seed.sql
```

**راه ۲ — Drizzle Kit:**
```bash
npx drizzle-kit push
```

---

## ۶) تنظیمات فایل `vercel.json`

پروژه شامل `vercel.json` زیر است:
```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "framework": "nextjs",
  "buildCommand": "next build",
  "installCommand": "npm ci",
  "regions": ["fra1"]
}
```
- منطقه‌ی `fra1` (فرانکفورت) برای کاربران ایران/اروپا مناسب است.

---

## ۷) چک‌لیست نهایی استقرار

- [ ] مخزن به Vercel متصل شد
- [ ] `DATABASE_URL` (Postgres واقعی) تنظیم شد
- [ ] سه رازِ JWT/Payment تنظیم شدند
- [ ] مهاجرت‌های دیتابیس (`0000_initial`، `0001_ai_phase4`) اعمال شد
- [ ] Seed (`0001_seed`) اجرا شد
- [ ] سایت باز شد و صفحه‌ی اصلی و فرم‌ها (ورود/ثبت‌نام/پروفایل/تسویه‌حساب) کار کردند
- [ ] تست ورود/ثبت‌نام واقعی انجام شد
