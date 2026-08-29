# SUN — Enterprise Multi-Vendor Social Commerce

## Project Overview
SUN یک پلتفرم Enterprise برای Marketplace چندفروشندگی، Social Commerce و AI Commerce در بازار ایران است.

## Architecture
- Backend: Next.js Route Handlers + Clean Architecture layers
- Database: PostgreSQL + Drizzle ORM
- Frontend: Next.js App Router + Design System + 6 Theme Engine
- AI: Model-agnostic AI service layer with explainable outputs

## Luxury-Rugged Template (قالب لوکس‌رگد)
قالب سینمایی «لوکس و اصیل» با الهام از الگوی Luxury-Rugged (چرم کهنه، چوب پیر، فلز دست‌ساز،
طلای گرم) روی موضوع SUN — مرجع لوکس شمع، رایحه و لوازم جشن:

- مسیر قالب: `/luxury-rugged`
- تم جدید موتور تم: `luxury-rugged` (قابل انتخاب با `?theme=luxury-rugged` در هر مسیر)
- بخش‌ها: Hero سینمایی با پارالاکس و درخشش طلایی روی لوگو، داستان برند، فرآیند ساخت،
  آتلیه رایحه (دستورهای رایحه)، ویترین تعاملی فروشندگان، افتخارات (مارکی حکاکی‌شده)، باشگاه مشتریان.
- توکن‌های تم به‌صورت scoped روی ریشه قالب اعمال می‌شوند و به تم سراسری وابسته نیستند.

## Requirements
- Node.js 22+
- PostgreSQL 16+
- npm 10+

## Installation
```bash
npm ci
cp .env.example .env
```

## Configuration
متغیرهای کلیدی:
- DATABASE_URL
- JWT_ACCESS_SECRET
- JWT_REFRESH_SECRET
- PAYMENT_CALLBACK_SECRET
- ACCESS_TOKEN_TTL_MINUTES
- REFRESH_TOKEN_TTL_DAYS
- CORS_ALLOWED_ORIGIN

## Database Setup
```bash
npx drizzle-kit push
psql "$DATABASE_URL" -f drizzle/0001_seed.sql
```

### Zero-setup local dev (embedded database)
When `DATABASE_URL` is **not** set, the app automatically uses an embedded
local Postgres (PGlite) stored in `.pglite-data/` — no external service needed:

```bash
npm run db:migrate   # migrations + demo seed (idempotent)
npm run dev          # fully working app on http://localhost:3000
```

Production (Neon/Render/Supabase) keeps using `DATABASE_URL` exactly as before.

## Demo Accounts (seeded)
| نقش | موبایل | رمز عبور |
| --- | --- | --- |
| ادمین | `09120000000` | `Admin@1403` |
| فروشنده suncandel.ir | `09120000001` | `Suncandel@1403` |
| مشتری نمونه | `09120000002` | `Customer@1403` |

## Development
```bash
npm run dev
```

## Testing
```bash
node --import tsx --test src/Tests/*.ts
```

## Production Build
```bash
npx next typegen
npm exec tsc -- --noEmit --pretty false
npm run build
```

## Deployment
- Docker:
```bash
docker compose up --build -d
```

## Environment Variables
الگوی کامل در `.env.example` موجود است.

## Troubleshooting
- خطای DB: بررسی DATABASE_URL و دسترسی PostgreSQL
- خطای Auth: بررسی JWT secretها
- خطای Callback پرداخت: بررسی PAYMENT_CALLBACK_SECRET و `x-callback-signature`
- خطای Rate Limit: بررسی تعداد درخواست در بازه زمانی
