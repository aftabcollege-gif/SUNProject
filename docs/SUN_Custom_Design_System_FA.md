# SUN Custom Design System — اختصاصی (Phase 3.5 / UI/UX Pro Max)

> **مبنای فناوری:** Next.js 16 + TypeScript + Tailwind v4 (CSS-first) + CSS Variables
> **مرجع طراحی:** UI/UX Pro Max Design Intelligence (متد PATTERN → STYLE → COLORS → TYPOGRAPHY → EFFECTS → AVOID → CHECKLIST)
> **وضعیت:** جایگزین نسخه‌ی قبلیِ ۴۸خطی؛ این نسخه‌ی مرجعِ کامل و اجرایی است.

---

## ۰. خلاصه‌ی اجرایی Design System

این سند یک Design System **از برند بیرون‌آمده** (نه یک تم Tailwind عمومی) برای مارکت‌پلیس لوکس شمع و ملزومات جشن SUN است. كلید آن سه اصل است:

1. **Brand DNA اول** — هر تصمیم بصری باید از DNA برند (لوکس/دست‌ساز/پریمیوم/اعتماد/مدرن) استنتاج شود، نه از یک الگوی آماده.
2. **هویت واحد، شش شخصیت** — یک هویت اصلی (گرم، کرم، طلایی کهنه، زغالی) + ۶ تم با شخصیت مستقل برای فروشگاه‌های مختلف (پلتفرم چندفروشگاهی).
3. **Conversion + Trust** — هر صفحه برای کاهش تردید خرید و اعتماد‌سازی مهندسی می‌شود، نه صرفاً زیبا.

---

## ۱. Brand DNA

| ویژگی | معنای عملی در طراحی |
|---|---|
| **Luxury (لوکس)** | فضای سفید سخاوتمندانه، تایپوگرافی سریفِ نمایشی، متریال طلا/برنز، سایه‌های نرم و چندلایه |
| **Handmade (دست‌ساز)** | بافت کاغذ/موم، شعاع گوشه‌ی متوسط (نه تندِ تکنولوژیک)، رنگ‌های گرمِ ارگانیک |
| **Premium (پریمیوم)** | کنتراست بالا، ریتم تایپوگرافی منظم، انیمیشن‌های ظریف و کند، بدون شلوغی |
| **Trust (اعتماد)** | بَج‌های تأیید، ستاره، وضعیت موجودی شفاف، چیدمان قابل‌پیش‌بینی، نشانه‌های امنیت پرداخت |
| **Modern (مدرن)**| ساختار CSS Variable-driven، RTL-first، Responsive 375→1440، respect برای `prefers-reduced-motion` |

**توصیف برند (نوشته‌ی مرجع برای سنجش طرح‌ها):**
> «SUN کارگاه لوکسِ دست‌ساز شمع و جشن است: گرما‌ی شعله‌ی موم، اعتمادِ بسته‌بندی هدیه، ظرافتِ یک برند جهانی. تاریکِ زغالیِ آرام، روی زمینه‌ی کرمِ گرم، با اکسنتِ طلاییِ کهنه.»

---

## ۲. Color System

### ۲.۱ هویت اصلی SUN (SUN Master Identity)
این پالت، «DNA رنگی» برند است و مبنای تم `minimalism` (تم پیش‌فرض) است:

| Token | Hex | نقش |
|---|---|---|
| `--color-primary` | `#151515` | زغالیِ آرام — متن اصلی، دکمه‌ی اصلی، اَکسنت‌های ساختاری |
| `--color-secondary` | `#A48A57` | طلای کهنه/مومی — خطوط، بَج‌های دسته، روایت |
| `--color-accent` | `#CAA45E` | طلای روشن — هایلایت قیمت، CTA ثانوی، شعله‌محو |
| `--color-background` | `#F5F3EF` | کرم گرم — بستر، حسِ بسته‌بندی کاغذی |
| `--color-surface` | `#FFFFFF` | سطوح کارت (روی بستر) |
| `--color-border` | `#DFD9CD` | حاشیه‌ی نرم |
| `--color-text` | `#151515` | متن |
| `--color-muted-text` | `#6F6B63` | متن کم‌رنگ |
| `--color-success` | `#2D8A4C` | موجود / پرداخت موفق |
| `--color-warning` | `#C57B08` | موجودی محدود / در انتظار |
| `--color-error` | `#BC2D2D` | ناموجود / خطا |

**قاعده‌ی طلایی رنگ:** فقط این ۳ رنگ برند (زغالی + دو طلایی) «رنگ برند» هستند؛ بقیه رنگ‌ها فقط پیام وضعیت (success/warning/error) می‌رسانند. هرگز گرادیان بنفش/صورتی AI استفاده نمی‌شود.

### ۲.۲ مقیاس رنگ برند (برای سایه/حالت‌های روی‌هم)
برای انسجام، هر رنگ برند به‌صورت تونال تعریف می‌شود (با `color-mix` روی همان پایه، نه رنگ جدید):
- primary تیره‌تر/روشن‌تر: `color-mix(in srgb, var(--color-primary) 88%, #000)` ↔ `+12% #fff`
- accent halo (هاله‌ی شعله): `radial-gradient(circle, accent/35%, transparent 68%)`

### ۲.۳ پالت هر تم (خلاصه — جزئیات در Theme Validation)
هر تم همان ۱۱ توکن بالا را با شخصیت متفاوت بازتعریف می‌کند (نه فقط رنگ):
- **Minimalism** = هویت اصلی (گرم/طلایی/زغالی)
- **Glassmorphism** = شیشه‌ای مایل به آبی روشن، blur + surface نیمه‌شفاف
- **Neomorphism** = soft-UI، سایه‌ی دوطرفه، طیف آبی-خاکستری کم‌رنگ
- **Skeuomorphism** = مومی/قهوه‌ای، برجستگی فیزیکی، سایه‌ی سختِ پایین‌دسته
- **Spatial** = تیره‌ی فضامحور (visionOS-گونه)، اَکسنت بنفش/فیروزه‌ای، گرادیان شعاعی
- **Liquid Glass** = گلس سیال، تعامل الاستیک، اَکسنت فیروزه‌ای

---

## ۳. Typography System

### ۳.۱ استراتژی فونت
| نقش | فونت | چرا |
|---|---|---|
| **Persian (بدنه و نمایش)** | `Vazirmatn` (Variable) | مدرن، RTL بی‌نقص، رایگان، متغیر (وزن 100–900) |
| **Persian fallback** | `IRANSansX`, `Tahoma`, `Arial` | پشتیبان |
| **Latin Display (لوکس/سریف)** | `Fraunces` (یا `Cormorant Garamond`) | حس ویراستاریِ لوکس برای تیترهای لاتین (Explore Collection و...) |
| **Latin Body** | `Inter` | خوانایی بالا در کنار Vazirmatn |

**قاعده:** نمایشگرِ سریف لاتین فقط برای عناوین انگلیسیِ برندینگ؛ کل متن فارسی با Vazirmatn می‌ماند تا یکپارچگی RTL حفظ شود.

### ۳.۲ مقیاس تایپوگرافی (Modular, RTL)
| توکن | اندازه | کاربرد |
|---|---|---|
| `--fs-display` | `3.5rem` (56px) | تیتر بزرگ صفحه‌ی اصلی |
| `--fs-h1` | `2.5rem` (40px) | تیتر صفحه |
| `--fs-h2` | `2rem` (32px) | بخش‌ها |
| `--fs-h3` | `1.5rem` (24px) | کارت‌ها/زیربخش |
| `--fs-h4` | `1.25rem` (20px) | زیرعنوان |
| `--fs-body-lg` | `1.125rem` (18px) | متن راهنمای مهم |
| `--fs-body` | `1rem` (16px) | بدنه |
| `--fs-body-sm` | `0.875rem` (14px) | توضیح محصول |
| `--fs-caption` | `0.75rem` (12px) | بَج/کپشن |

**Line-height:** display 1.15، heading 1.25، body 1.6. **Letter-spacing لاتین:** display `-0.02em`، caption `+0.04em`.

---

## ۴. Spacing / Radius / Elevation Tokens

```
--space-1: 4px   --space-2: 8px   --space-3: 12px  --space-4: 16px
--space-5: 20px  --space-6: 24px  --space-8: 32px  --space-10: 40px
--space-12: 48px --space-16: 64px --space-20: 80px

--radius-sm: 8px   --radius-md: 14px   --radius-lg: 20px
--radius-xl: 28px  --radius-pill: 999px
(تم می‌تواند --radius اصلی را override کند)

--shadow-card / --shadow-soft : per-theme (در themes.ts تعریف‌شده)
```

**Container:** `.container-main` = `min(1200px, 100% - 2rem)`؛ موبایل `- 1rem`.

---

## ۵. Motion System

| توکن | مقدار | کاربرد |
|---|---|---|
| `--ease-brand` | `cubic-bezier(0.2, 0, 0, 1)` | کلی (خروج آرام) |
| `--ease-elastic` | `cubic-bezier(0.22, 0.8, 0.28, 1)` | تعاملات gles/elastic |
| `--dur-fast` | 140ms | hover کوچک |
| `--dur-base` | 220ms | کارت/دکمه |
| `--dur-slow` | 320ms | ورود بخش/مودال |

**قواعد اجباری:**
- تمام عناصر تعاملی `cursor: pointer`.
- `@media (prefers-reduced-motion: reduce)` همه‌ی انیمیشن‌ها را به ≤120ms یا none تبدیل می‌کند (هم‌اکنون در globals.css رعایت شده).
- هیچ انیمیشن «پرش/لرزشِ آزاردهنده» نیست؛ حرکت همیشه «با هدف راهنمایی توجه» است.

---

## ۶. Component Rules

> ممنوع: Default Card عمومی، Navbar Bootstrap‌گونه، Dashboard تکراری، Layout تکراری.
> هر کامپوننت باید: **Unique + Premium + Consistent + Accessible** باشد.

### ۶.۱ ProductCard (قلب تجارت)
- سه‌لایه: تصویر/گرادیان محصول → بدنه‌ی کارت → نوار اعتماد (رتبه + موجودی).
- سلسله‌مراتب قیمت واضح: قیمت فعلی (primary/accent، درشت) + قیمت خط‌خورده (muted) + بَج تخفیف (error روی گوشه).
- `RatingStars`، `InventoryStatus` (موجود/محدود/ناموجود با رنگ status) و `PriceTag` به‌عنوان اتم‌های سازنده.
- hover: `translateY(-2px)` + شدیدتر شدن سایه (نه scale بی‌هدف)؛ در `liquid-glass` فقط scale مجاز است.

### ۶.۲ Button
- سه واریانت: `btn-primary` (primary/طلایی)، `btn-secondary` (سطح + حاشیه)، `btn-ghost` (شفاف + حاشیه).
- وضعیت‌ها: default / hover / focus-visible (حلقه‌ی فوکوس با `--color-secondary`) / active / disabled / loading (اسپینر، نه فقط تغییر متن).
- همیشه `cursor-pointer` و `aria-busy` هنگام loading.

### ۶.۳ Form Fields
- `.input-base`، لیبل همیشه بالای فیلد (RTL)، متن راهنما و متن خطا با رنگ status.
- اعتبارسنجی زنده با تأخیر (debounce)؛ پیام خطا زیر فیلد، با آیکن SVG (نه ایموجی).

### ۶.۴ Navigation (Header)
- لوگو + جستجوی هوشمند (پرامپت فارسی) + سبد + حساب.
- هدر چسبان (sticky) با رفتار شیشه‌ای در اسکرول (تم‌های گلس).
- MegaMenu دسته‌بندی به‌صگرته‌ای (نه منوی افقی خام).

### ۶.۵ Enterprise Control Center (Admin Dashboard)
- الگوی «کاکپیت»، نه جدول خام: KPIهای برند + نمودار + صف اقدامات معلق + آلارم‌ها.
- چگالی اطلاعات بالا اما با سلسله‌مراتب؛ رنگ فقط برای status.

### ۶.۶ Vendor Brand Cockpit
- حس «برند مستقل»: پنل فروشنده باید احساس داشبورد اختصاصی بدهد، نه کپیِ ادمین.

---

## ۷. Premium E-Commerce UI Patterns (هر صفحه با کدام Pattern)

| صفحه | Pattern | هدف تجاری | اقدام کلیدی |
|---|---|---|---|
| **Homepage** | Storytelling + Hero-Centric + Conversion Blocks | برندسازی لوکس + کشف + اعتماد همزمان | مشاهده‌ی کالکشن |
| **Product Page** | Hero Product View + 3D + Trust + Decision Support | کاهش تردید خرید | افزودن به سبد |
| **Vendor Store** | Independent Brand Store | اعتماد به فروشنده | ورود به محصولات فروشگاه |
| **Admin** | Enterprise Control Center | کنترل کلان + اقدام سریع | رسیدگی به اقدامات معلق |
| **Vendor** | Brand Cockpit | تصمیم فروش/موجودی | مدیریت روزانه |
| **Cart/Checkout** | Linear Trust Flow | تکمیل بدون اصطکاک | پرداخت |

---

## ۸. AVOID (ضدالگوها) — برگرفته از UI/UX Pro Max

❌ گرادیان بنفش/صورتیِ AI (`AI purple/pink gradients`)
❌ ایموجی به‌جای آیکن (استفاده از SVG: Lucide / Heroicons)
❌ رنگ‌نورِ نئونی بی‌هدف
❌ کارت/نَوبار/داشبوردِ عمومیِ «Bootstrap‌گونه»
❌ layout تکراری بین صفحات
❌ فاقد `cursor-pointer` روی کلیک‌پذیرها
❌ کنتراست زیر ۴.۵:۱ در حالت روشن
❌ فاقد حالت فوکوس برای کیبورد
❌ بی‌توجهی به `prefers-reduced-motion`
❌ بَج/چیپ که بریده یا بدون لیبل می‌شکند (reflow)

---

## ۹. Pre-Delivery Checklist (چک‌لیست پیش از تحویل هر صفحه)

- [ ] آیکن‌ها SVG هستند (نه ایموجی)
- [ ] `cursor-pointer` روی همه‌ی عناصر قابل‌کلیک
- [ ] زمان‌بندی تعامل منطبق بر پلتفرم/کامپوننت/ترجیح کاربر
- [ ] کنتراست متن ≥ ۴.۵:۱ در حالت روشن
- [ ] حالت‌های فوکوس برای ناوبری کیبورد کاملاً مرئی‌اند
- [ ] `prefers-reduced-motion` رعایت شده
- [ ] متن/چیپ/بَج بدون بریدگی reflow می‌شوند
- [ ] واکنش‌گرا در نقاط شکست: **375 / 768 / 1024 / 1440**
- [ ] هر صفحه حداقل ۳ Direction طراحی بررسی شده و بهترین انتخاب شده
- [ ] سنجش کیفیت بصری با بنچ‌مارک (Apple / Awwwards / Shopify Premium) پاس شده

---

## ۱۰. Benchmark کیفی (معیار پذیرش)

هر صفحه باید بتواند با رقابت کند: **Apple Design Quality · Shopify Premium Themes · Awwwards · Luxury E-commerce Brands**. اگر پاسخ منفی است → بازطراحی.

---

*نسخه ۲.۰ — مبتنی بر UI/UX Pro Max v2.0 Design System Generator*
