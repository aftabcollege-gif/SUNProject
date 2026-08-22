# تحلیل گپ (Gap Analysis): Master Prompt Enterprise در برابر مخزن فعلی

**مستند مرجع:** Master Prompt Enterprise (نسخه ۱.۰.۰ — ۱۴ بخش)
**مخزن فعلی:** `aftabcollege-gif/SUNProject` — شاخه `arena/01a02839-sunproject`
**تاریخ تحلیل:** ۱۴۰۵/۰۵/۳۱ (۲۰۲۶-۰۸-۲۲)

---

## ۱. نتیجه‌گیری اجرایی (مهم‌ترین بخش)

> ⚠️ **تضاد بنیادین در پشته‌ی فناوری:** مسترپرومپت یک پلتفرم **Laravel 11 (PHP) + Next.js 14** با معماری Monorepo چند‌اپلیکیشنی می‌خواهد، اما مخزن فعلی یک **اپلیکیشن تک‌پارچه‌ی Next.js 16 + TypeScript + Drizzle ORM** است. **هیچ خط PHP/Laravel، هیچ `composer.json` و هیچ پوشه‌ی `apps/` در مخزن وجود ندارد.**

بنابراین مخزن فعلی **ادامه‌ی همان مسیر نیست** که مسترپرومپت ترسیم می‌کند؛ بلکه یک پیاده‌سازی **مستقل و جایگزین** با پایه‌ی فناوری متفاوت است. دو راه‌حل فقط یکی از این دو را می‌تواند مبنای کار قرار دهد — این تصمیم قبل از هر کدنویسی باید گرفته شود.

| بُعد | مسترپرومپت می‌خواهد | مخزن فعلی دارد | تطابق |
|---|---|---|---|
| Backend | Laravel 11 (PHP) | Next.js Route Handlers (TS) | ❌ متفاوت |
| Frontend | Next.js 14 (Monorepo جدا) | Next.js 16 (تک‌اپ) | ⚠️ نسخه + ساختار |
| ORM | Eloquent | Drizzle ORM | ❌ متفاوت |
| تعداد جدول | ۸۰+ جدول (۱۴ دامین) | **۴۴ جدول** (۳۳ + ۱۱ AI) | ⚠️ ~۵۵٪ |
| AI | OpenAI GPT-4 / Claude + pgvector | **هیچ LLM واقعی** — اکتشاف فارسی محلی | ❌ متفاوت |
| تست | ۸۰٪+ پوشش + E2E/k6/ZAP | **۶ فایل / ۱۰۶ خط / ~۱۶ تست** | ❌ بسیار کم |

---

## ۲. مقایسه‌ی پشته‌ی فناوری (بخش ۲ مسترپرومپت)

| مورد مسترپرومپت | وضعیت در مخزن | توضیح |
|---|---|---|
| Laravel 11.x + Eloquent + Sanctum/Horizon/Telescope | ❌ وجود ندارد | صفر کد PHP؛ بک‌اند همان Next.js است |
| Next.js 14 App Router | ⚠️ نسخه بالاتر | Next.js **16.2.6** نصب است |
| PostgreSQL 16 | ✅ هست | با Drizzle / node-postgres |
| Redis 7 (cache/queue/session) | ❌ نیست | session/queue بدون Redis؛ JWT stateless |
| Meilisearch (جستجو) | ❌ نیست | جستجوی فارسی با Jaccard similarity روی DB |
| MinIO (ذخیره‌سازی S3) | ❌ نیست | ممیزی فاز ۵: «File Storage: NOT VERIFIED» |
| RabbitMQ / Laravel Queue | ❌ نیست | صف/Job وجود ندارد |
| AI: OpenAI/Claude/Ollama + Python FastAPI | ❌ نیست | NLP محلی TS (`nlp.ts` = ۶۸ خط) |
| Kubernetes / Terraform / Prometheus / Grafana / Sentry | ❌ نیست | فقط Dockerfile + docker-compose + CI ساده |

---

## ۳. معماری (بخش ۲.۲ مسترپرومپت)

| الزام مسترپرومپت | وضعیت مخزن |
|---|---|
| Clean Architecture (۴ لایه) | ✅ تا حدی — پوشه‌های `Domain / Application / Infrastructure / Shared` در TS وجود دارد |
| ۱۴ Bounded Context (DDD) | ⚠️ تقریباً ۶ دامین (Identity, Catalog, Vendor, Commerce, Customer/CRM, AI) |
| CQRS (Command/Query جدا) | ❌ پیاده‌سازی نشده — سرویس‌های Application ترکیبی‌اند |
| Event-Driven + Event Sourcing | ❌ نیست (فقط `writeAuditLog` به‌عنوان لاگ رخداد) |
| الگوهای Repository/Strategy/Factory/Builder/Observer/Specification | ⚠️ فقط **Repository** پیاده‌سازی شده (۶ ریپازیتوری) |
| SOLID / DI | ⚠️ بخشی؛ وابستگی‌ها عمدتاً `new` مستقیم در سرویس‌هاست (نه کانتینر DI) |

**لایه‌ی Domain بسیار نازک است:** کل لایه‌ی Domain فقط **۱۱۲ خط** کد (قواعد قیمت، موجودی، وضعیت سفارش، NLP). منطق اصلی در Application Service‌هاست (۲۲۰۷ خط).

---

## ۴. دیتابیس (بخش ۴ مسترپرومپت)

- **مسترپرومپت:** ۸۰+ جدول، Partitioning، Full-Text Search فارسی، Nested Set برای دسته‌ها، Composite Index.
- **مخزن:** ۴۴ جدول در دو مهاجرت Drizzle (`0000_initial.sql` = ۳۳ جدول، `0001_ai_phase4.sql` = ۱۱ جدول).
- **نبودهای مهم:** Partitioning ❌، Full-Text index فارسی ❌، جداول مستقل Shipping/Carrier/Loyalty/Wallet/Settlement/Coupon/Blog/Page/Ticket/Push ❌.

جداول کلیدی که **هستند** (نمونه): users, roles, permissions, vendors, stores, tenants, products, product_variants, categories, brands, carts, cart_items, orders, order_items, invoices, payments, reviews, wishlists, customers, customer_segments, crm_interactions, inventory_movements, audit_logs, + ۱۱ جدول AI (instagram_connections, instagram_messages, ai_model_registry, ai_inferences, ...).

---

## ۵. ماژول‌ها (بخش ۵ و چک‌لیست بخش ۱۴)

| ماژول / قابلیت | پیاده‌سازی واقعی | توضیح |
|---|---|---|
| Identity / Auth | ✅ | JWT + refresh + session + RBAC + bcrypt |
| 2FA / OTP | ❌ | فقط یک اشاره متنی، کد واقعی نیست |
| Catalog (محصول/دسته/برند/واریانت) | ✅ | CRUD از طریق API |
| جستجوی هوشمند | ⚠️ | جستجوی معنایی محلی، بدون Meilisearch |
| Cart / Checkout / Order | ✅ | جریان کامل سبد→سفارش→فاکتور + کسر اتمیک موجودی |
| Payment Gateway واقعی | ❌ | **شبیه‌سازی‌شده** — `gatewayRedirectUrl: "https://gateway.example/..."` ؛ فقط callback با امضای HMAC واقعی است |
| Wallet / Commission / Settlement | ❌ | جداول/منطق وجود ندارد |
| Inventory / Warehouse | ⚠️ | فقط موجودی و حرکت موجودی؛ انبار/زون/حمل‌ونقل نیست |
| Shipping / Carrier (Post/Tipax/...) | ❌ | هیچ یکپارچگی واقعی |
| CRM (مشتری/سگمنت/لید) | ⚠️ | مشتری + سگمنت + تعامل هست؛ لید/اسکورینگ نیست |
| Loyalty / Coupon / Campaign | ❌ | جداول نیست (فقط `marketing_automation_*` برای AI) |
| Blog / Page Builder | ⚠️ | صفحه‌ی `/blog` UI دارد ولی دیتابیس/ماژول محتوای واقعی نه |
| Ticketing / FAQ | ⚠️ | صفحه‌ی `/faq` و `/help-center` UI دارد؛ ماژول تیکت نیست |
| Notification (Email/SMS/Push) | ❌ | کانال و سرویس ارسال نیست |
| Analytics | ⚠️ | داشبورد/ویجت UI؛ اَنباشت رویداد جزئی |

**خلاصه‌ی چک‌لیست ۳۰تایی فاز ۱۴ مسترپرومپت:** حدود **۱۰ مورد واقعاً پیاده‌سازی**، ~۸ مورد ناقص/اسکفولد، ~۱۲ مورد غایب.

---

## ۶. Instagram AI Commerce (بخش ۶ مسترپرومپت) — نمونه‌ی عینی گپ

| الزام | وضعیت |
|---|---|
| Meta Graph API + OAuth واقعی | ❌ `.env.example` هیچ کلید Meta ندارد؛ فقط جدول `instagram_connections` + route `connect` |
| Webhook امضاسنجی‌شده | ❌ webhook واقعی نیست |
| همگام‌سازی کامنت زنده | ❌ |
| AI پاسخگو (GPT-4) | ❌ پردازش پیام با **هیوریستیک محلی** (`messages/process`) |
| Sentiment / Intent | ⚠️ طبقه‌بندی قصد مبتنی‌بر کلیدواژه (نه ML) |
| Analytics اینستاگرام | ❌ |

---

## ۷. نقض صریحِ «قوانین کیفیت» مسترپرومپت (بخش ۱۳.۱)

مسترپرومپت صراحتاً می‌نویسد: ❌ No Fake APIs — ❌ No Dummy Data — ❌ No Placeholders. مخزن نقض می‌کند:

1. **Dummy Data در فرانت‌اند:** صفحه‌ی خانه و لیست محصولات از آرایه‌های ثابتِ درون‌کد استفاده می‌کنند (`HomeLanding.tsx`، `ProductDiscovery.tsx`، `CartClient.tsx`) — محصولات واقعیِ دیتابیس نادیده گرفته شده‌اند.
2. **Fake Payment Gateway:** آدرس بازگشت `https://gateway.example/redirect/...` و `transactionRef` تصادفی است (شبیه‌سازی کامل).
3. **Fake Instagram:** اتصال/پردازش بدون API واقعی Meta.
4. **AI بدون مدل واقعی:** «هوش مصنوعی» یک سری تابع تطبیق متن فارسی است.

---

## ۸. امنیت (بخش ۹) — نقطه‌قوت نسبی

| مورد | وضعیت |
|---|---|
| JWT access + refresh + revoke | ✅ |
| bcrypt | ✅ |
| Rate limiting (auth/payment/ai) | ✅ |
| CSP سخت‌گیرانه + nonce + هدرهای امنیتی | ✅ |
| امضای HMAC کال‌بک پرداخت + Idempotency | ✅ |
| Audit log + Tenant isolation | ✅ (با چند WARNING در ممیزی فاز ۵) |
| 2FA | ❌ |
| Account lockout پایدار | ❌ (هشدار در ممیزی) |

---

## ۹. تست / DevOps / Frontend

- **تست:** مسترپرومپت → هرم تست + ۸۰٪ پوشش + Playwright + k6 + ZAP. مخزن → **۶ فایل، ۱۰۶ خط، ~۱۶ تست** تنها. E2E/Barگذاری/امنیت نیست.
- **DevOps:** Dockerfile + docker-compose + یک CI (`ci.yml`) هست؛ Kubernetes/Terraform/Prometheus/Sentry نیست.
- **Frontend:** مسترپرومپت → ۴ اپ جدا (frontend / admin / vendor / mobile). مخزن → **یک اپ Next.js** که ادمین (۱۵ صفحه) و فروشنده (۱۰ صفحه) را به‌صورت route group در همان اپ می‌آورد. کامپوننت‌ها، Design System با متغیرهای CSS، ۶ تم، RTL و انیمیشن‌ها هست.

---

## ۱۰. جمع‌بندی: کجا منطبق / کجا کوتاه / کجا متناقض

✅ **منطبق:** ایده‌ی محصول (مارکت‌پلیس چندفروشنده‌ی شمع/جشن)، دامنه‌های کسب‌وکار، RTL/فارسی، پوستره (storefront)، چندتم، لایه‌بندی ساده، امنیت middleware، وجود UI پنل ادمین/فروشنده.

⚠️ **کوتاه (ناقص):** تعداد جداول/ماژول‌ها، تست‌ها، مانیتورینگ، Notify، Loyalty/Wallet/Settlement، Blog/Ticket واقعی، یکپارچگی Instagram/Meilisearch واقعی.

❌ **متناقض (تضاد بنیادین):** کل پشته‌ی بک‌اند (Laravel/PHP ↔ Next.js/TS)، AI واقعی (LLM ↔ هیوریستیک)، درگاه پرداخت واقعی، معماری Monorepo چنداپ.

---

## ۱۱. گزینه‌های پیش رو

۱. **تطبیق مسترپرومپت با واقعیت:** سند را بازنویسی کنیم تا مبنا را Next.js/Drizzle/TS بگذارد (نه Laravel) و گپ‌های عملکردی را فهرست راه‌اندازی کند.
۲. **بسط مخزن فعلی به سمت نیازمندی‌ها:** بدون تغییر پشته، ماژول‌ها/جداول/تست‌ها/درگاه واقعی/LLM واقعی را اضافه کنیم.
۳. **مهاجرت به Laravel (مسترپرومپت اصلی):** بازنویسی بک‌اند از صفر — متناقض با کد فعلی و بسیار بزرگ.
۴. **فقط ممیزی همین گزارش:** بدون کدنویسی، همین تحلیل کافی است.
