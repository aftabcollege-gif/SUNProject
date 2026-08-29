"use client";

import Link from "next/link";
import Image from "next/image";
import { useMemo, useRef, useState } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { themes } from "@/themes/themes";
import type { ThemeName } from "@/themes/theme-types";

/* ------------------------------------------------------------------ */
/*  helpers                                                            */
/* ------------------------------------------------------------------ */

const FA_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];

function faNum(value: number): string {
  const grouped = value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, "٬");
  return grouped.replace(/\d/g, (d) => FA_DIGITS[Number(d)]);
}

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 32 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-70px" }}
      transition={{ duration: 0.8, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/*  data                                                               */
/* ------------------------------------------------------------------ */

const stats = [
  { value: "+۴۵۰", label: "استادکار و برند دست‌ساز" },
  { value: "+۱۲٬۰۰۰", label: "سفارش لوکس تحویل‌شده" },
  { value: "۲۴", label: "استان زیر پوشش ارسال" },
  { value: "۱۰۰٪", label: "موم طبیعی، بدون افزودنی" },
];

const processSteps = [
  {
    no: "۰۱",
    title: "برداشت موم طبیعی",
    text: "موم سویا و زنبور از مزارع آفتاب‌خیز و زنبورستان‌های کوهستانی، بدون حتی یک افزودنی مصنوعی.",
  },
  {
    no: "۰۲",
    title: "ریخته‌گری دستی",
    text: "در کارگاه‌های سنگی، موم در دمایی دقیق و با دست استادکار در ظرف‌های دم‌خوره سرامیکی و شیشه کهنه می‌نشیند.",
  },
  {
    no: "۰۳",
    title: "کهنه‌سازی رایحه",
    text: "هر ترکیب عطری ۴۸ ساعت در تاریکی و آرامش می‌ماند تا عمق نت‌های چوب، عسل و گل به بلوغ برسد.",
  },
  {
    no: "۰۴",
    title: "مهر طلایی و غلاف چرمی",
    text: "هر شمع با موم مهر طلایی «SUN» و غلاف چرم‌نمای دست‌دوز، مثل یک سند میراث بسته‌بندی می‌شود.",
  },
];

const recipes = [
  {
    img: "/images/luxury/recipe-citrus.jpg",
    title: "شب‌بو و مرکبات ترش",
    mood: "عطر غروبِ دم‌گیرِ شمال؛ خنک، تلخ‌وشیرین و روشن",
    notes: [
      { k: "نت آغازین", v: "ترنج و پوست پرتقال خشک" },
      { k: "نت میانی", v: "شب‌بو و برگ سدر" },
      { k: "نت پایانی", v: "چوب گاوزبان و کهربا" },
    ],
    burn: "دو ساعت اول را بدون خاموش‌کردن بسوزانید تا حافظه رایحه شکل بگیرد.",
  },
  {
    img: "/images/luxury/recipe-honey.jpg",
    title: "عسل، تنباکو و دارچین",
    mood: "شب‌های کنار شومینه؛ گرم، تیره و مخملی",
    notes: [
      { k: "نت آغازین", v: "پوست پرتقال کاراملی" },
      { k: "نت میانی", v: "عسل خام و دارچین" },
      { k: "نت پایانی", v: "تنباکوی شیرین و چوب صندل" },
    ],
    burn: "برای فضاهای بزرگ، دو شمع را فاصله‌دار روشن کنید تا لایه رایحه کامل شود.",
  },
  {
    img: "/images/luxury/recipe-blossom.jpg",
    title: "بهارنارنج و یاس",
    mood: "حیاط خانه‌های قدیمی اصفهان؛ نرم، سفید و نوستالژیک",
    notes: [
      { k: "نت آغازین", v: "برگ سبز و رطوبت صبح" },
      { k: "نت میانی", v: "بهارنارنج و یاس شب" },
      { k: "نت پایانی", v: "مشک سفید و بادل" },
    ],
    burn: "فتیله را هر بار به ۵ میلی‌متر کوتاه کنید؛ شعله آرام، رایحه ماندگارتر است.",
  },
];

const vendors = [
  { key: "all", label: "همه آتلیه‌ها" },
  { key: "candle-lab", label: "Candle Lab" },
  { key: "party-craft", label: "Party Craft House" },
  { key: "sun-originals", label: "SUN Originals" },
] as const;

type VendorKey = (typeof vendors)[number]["key"];

const showcaseProducts: {
  vendor: Exclude<VendorKey, "all">;
  title: string;
  price: number;
  tag?: string;
  tagTone?: "gold" | "agave" | "clay";
  img: string;
}[] = [
  {
    vendor: "candle-lab",
    title: "شمع مِهر و چرم — اسطوخودوس کوهی",
    price: 489000,
    tag: "پرفروش",
    tagTone: "gold",
    img: "/images/luxury/recipe-citrus.jpg",
  },
  {
    vendor: "candle-lab",
    title: "شمع شیشه دودی — عسل و تنباکو",
    price: 549000,
    tag: "جدید",
    tagTone: "agave",
    img: "/images/luxury/recipe-honey.jpg",
  },
  {
    vendor: "party-craft",
    title: "ست جشن کلاسیک طلایی",
    price: 398000,
    tag: "محبوب",
    tagTone: "clay",
    img: "/images/luxury/collection.jpg",
  },
  {
    vendor: "party-craft",
    title: "پکیج تولد مینیمال — نغمه آگاو",
    price: 452000,
    img: "/images/luxury/recipe-blossom.jpg",
  },
  {
    vendor: "sun-originals",
    title: "شمعدان دست‌ساز مسی — نسخه محدود",
    price: 790000,
    tag: "نسخه محدود",
    tagTone: "gold",
    img: "/images/luxury/atelier.jpg",
  },
  {
    vendor: "sun-originals",
    title: "شمع Artisan — بهارنارنج و یاس",
    price: 618000,
    img: "/images/luxury/hero.jpg",
  },
];

const accolades = [
  "برگزیده جایزه وب و موبایل ایران ۱۴۰۳",
  "انتخاب سردبیر مجله دیجیاتو",
  "سکوی برتر چندفروشندگی سال ۱۴۰۲",
  "نماد اعتماد الکترونیکی دوستاره",
  "برترین تجربه خرید لوکس ایرانی",
  "پیشتاز AI Commerce در منطقه",
  "حافظ صنایع‌دستی و استادکاران ایران",
  "+۱۲٬۰۰۰ مشتری وفادار",
];

const mediaLogos = ["دیجیاتو", "زومیت", "همشهری آنلاین", "دنیای اقتصاد", "ایسنا"];

/* ------------------------------------------------------------------ */
/*  template                                                           */
/* ------------------------------------------------------------------ */

export function LuxuryRuggedTemplate() {
  const themeName: ThemeName = "luxury-rugged";
  const tokens = themes[themeName];

  // توکن‌های تم به‌صورت scoped روی ریشه قالب اعمال می‌شوند تا بدون
  // دست‌زدن به تم سراسری، همه کلاس‌های سیستم طراحی درست کار کنند.
  const tokenStyle = {
    "--color-primary": tokens.colors.primary,
    "--color-secondary": tokens.colors.secondary,
    "--color-accent": tokens.colors.accent,
    "--color-background": tokens.colors.background,
    "--color-surface": tokens.colors.surface,
    "--color-border": tokens.colors.border,
    "--color-text": tokens.colors.text,
    "--color-muted-text": tokens.colors.mutedText,
    "--color-success": tokens.colors.success,
    "--color-warning": tokens.colors.warning,
    "--color-error": tokens.colors.error,
    "--radius": tokens.radius,
    "--shadow-card": tokens.cardShadow,
    "--shadow-soft": tokens.softShadow,
  } as React.CSSProperties;

  return (
    <div className="lux-root lux-grain" style={tokenStyle}>
      <LuxNav />
      <Hero />
      <StatsStrip />
      <StorySection />
      <ProcessSection />
      <ScentRecipes />
      <ShowcaseSection />
      <AwardsSection />
      <JoinBand />
      <LuxFooter />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  nav                                                                */
/* ------------------------------------------------------------------ */

function LuxNav() {
  return (
    <header
      className="sticky top-0 z-50 border-b backdrop-blur-md"
      style={{
        borderColor: "rgba(201,162,75,.25)",
        background: "rgba(23,14,8,.78)",
      }}
    >
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-5">
        <Link href="/" className="flex items-center gap-3">
          <span className="lux-shimmer text-2xl font-black tracking-[0.18em]" style={{ fontFamily: "var(--font-display)" }}>
            SUN
          </span>
          <span className="hidden text-[11px] tracking-widest text-[var(--lux-cream-muted)] sm:inline">
            LUXURY · RUGGED
          </span>
        </Link>
        <nav className="hidden items-center gap-6 text-sm text-[var(--lux-cream-muted)] md:flex">
          <a href="#story" className="transition-colors hover:text-[var(--lux-gold-bright)]">داستان</a>
          <a href="#process" className="transition-colors hover:text-[var(--lux-gold-bright)]">فرآیند</a>
          <a href="#scents" className="transition-colors hover:text-[var(--lux-gold-bright)]">آتلیه رایحه</a>
          <a href="#showcase" className="transition-colors hover:text-[var(--lux-gold-bright)]">شاهکارها</a>
          <a href="#awards" className="transition-colors hover:text-[var(--lux-gold-bright)]">افتخارات</a>
        </nav>
        <Link href="/vendor/dashboard" className="lux-btn-outline !px-4 !py-2 text-xs">
          ورود فروشندگان
        </Link>
      </div>
    </header>
  );
}

/* ------------------------------------------------------------------ */
/*  hero — پرده اول سینمایی با پارالاکس                                */
/* ------------------------------------------------------------------ */

function Hero() {
  const ref = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const bgY = useTransform(scrollYProgress, [0, 1], ["0%", "20%"]);
  const contentY = useTransform(scrollYProgress, [0, 1], ["0%", "42%"]);
  const fade = useTransform(scrollYProgress, [0, 0.8], [1, 0]);

  return (
    <section ref={ref} className="relative flex min-h-[92svh] items-end overflow-hidden">
      {/* پس‌زمینه پارالاکس */}
      <motion.div style={{ y: bgY }} className="absolute inset-0 -z-10 scale-[1.14]">
        <Image
          src="/images/luxury/hero.jpg"
          alt="کلکسیون شمع‌های لوکس SUN در نور غروب"
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#120a05] via-[#120a05]/55 to-[#120a05]/35" />
        <div className="absolute inset-0 bg-[radial-gradient(900px_500px_at_50%_115%,rgba(201,162,75,.28),transparent_65%)]" />
      </motion.div>

      {/* درخشش شمع‌ها */}
      <div className="lux-glow bottom-24 right-[12%] h-56 w-56" />
      <div className="lux-glow bottom-40 left-[16%] h-40 w-40 [animation-delay:1.2s]" />

      <motion.div style={{ y: contentY, opacity: fade }} className="relative mx-auto w-full max-w-6xl px-5 pb-20 pt-36">
        <Reveal>
          <p className="lux-kicker">Sun Marketplace — Social · Multi-Vendor · AI Commerce</p>
        </Reveal>
        <Reveal delay={0.08}>
          <h1 className="mt-5 text-4xl font-black leading-[1.25] md:text-6xl md:leading-[1.2]">
            <span className="lux-shimmer block text-5xl md:text-7xl" style={{ fontFamily: "var(--font-display)" }}>
              SUN
            </span>
            جایی که نور، <span className="text-[var(--lux-gold-bright)]">میراث</span> می‌شود
          </h1>
        </Reveal>
        <Reveal delay={0.16}>
          <p className="mt-6 max-w-2xl text-base leading-8 text-[var(--lux-cream-muted)] md:text-lg md:leading-9">
            مرجع لوکسِ شمع، رایحه و لوازم جشن ایران؛ جایی که دستِ استادکاران، مومِ طبیعی و طلای
            گرم به هم می‌رسند تا هر خرید، تجربه‌ای اصیل و مدرن باشد — مثل قدم‌زدن در یک آتلیه‌ی
            چراغ‌شب‌سوز در قلب تهران.
          </p>
        </Reveal>
        <Reveal delay={0.24}>
          <div className="mt-9 flex flex-wrap items-center gap-4">
            <Link href="/products" className="lux-btn-gold">
              کاوش کلکسیون
              <span aria-hidden>→</span>
            </Link>
            <a href="#story" className="lux-btn-outline">
              داستان SUN
            </a>
          </div>
        </Reveal>
      </motion.div>

      {/* نشانگر اسکرول */}
      <motion.div
        style={{ opacity: fade }}
        className="absolute bottom-6 left-1/2 -translate-x-1/2 text-[var(--lux-gold)]"
      >
        <motion.div
          animate={{ y: [0, 8, 0] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
          className="flex flex-col items-center gap-1 text-[11px] tracking-[0.3em]"
        >
          <span>اسکرول</span>
          <span aria-hidden>▾</span>
        </motion.div>
      </motion.div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  نوار آمار طلایی                                                    */
/* ------------------------------------------------------------------ */

function StatsStrip() {
  return (
    <div className="lux-marquee">
      <div className="lux-marquee__track">
        {[...stats, ...stats].map((s, i) => (
          <div key={i} className="flex shrink-0 items-baseline gap-3">
            <span className="lux-embossed text-2xl font-black">{s.value}</span>
            <span className="text-sm text-[var(--lux-cream-muted)]">{s.label}</span>
            <span className="ms-10 text-[var(--lux-gold)]" aria-hidden>✦</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  داستان برند                                                        */
/* ------------------------------------------------------------------ */

function StorySection() {
  return (
    <section id="story" className="relative mx-auto w-full max-w-6xl scroll-mt-20 px-5 py-24">
      <div className="grid items-center gap-12 lg:grid-cols-2">
        <Reveal>
          <div className="lux-kicker">Our Heritage</div>
          <h2 className="mt-4 text-3xl font-black leading-snug md:text-4xl">
            از آفتابِ مزرعه تا گرمای <span className="text-[var(--lux-gold-bright)]">خانه شما</span>
          </h2>
          <p className="mt-5 leading-8 text-[var(--lux-cream-muted)]">
            SUN با یک باور ساده متولد شد: محصول لوکس، محصولِ صبوری است. در مزارع آفتاب‌خیز، موم
            گیاهی جان می‌گیرد؛ در آتلیه‌های سنگی، دست استادکاران آن را به قلب هر خانه می‌برد؛ و در
            سکوت، رایحه‌ها کهنه می‌شوند — همان‌طور که یک مشروب اصیل در تونلِ چوبی زمان، پخته می‌شود.
          </p>
          <p className="mt-4 leading-8 text-[var(--lux-cream-muted)]">
            ما پلتفرم چندفروشندگی SUN را ساختیم تا این آتلیه‌ها بدون واسطه، مستقیم به ویترین خانه
            شما برسند؛ با روایتِ واقعی، قیمتِ منصفانه و بسته‌بندی‌ای که خودش هدیه است.
          </p>
          <div className="mt-8 flex flex-wrap gap-3 text-xs">
            {["بدون افزودنی", "موم طبیعی", "ریخته‌گری دستی", "بسته‌بندی میراثی"].map((chip) => (
              <span
                key={chip}
                className="rounded-full border px-4 py-1.5"
                style={{ borderColor: "rgba(201,162,75,.4)", color: "var(--lux-gold-bright)" }}
              >
                ✦ {chip}
              </span>
            ))}
          </div>
        </Reveal>

        <Reveal delay={0.12}>
          <div className="relative">
            <div className="lux-pour right-8 h-24" aria-hidden />
            <div className="lux-card aspect-[4/3]">
              <Image
                src="/images/luxury/atelier.jpg"
                alt="آتلیه ریخته‌گری شمع SUN؛ دست استادکار و موم طلایی"
                fill
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="lux-card__img object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#120a05]/85 via-transparent to-transparent" />
              <div className="absolute bottom-5 right-5 left-5 flex items-end justify-between gap-3">
                <div>
                  <p className="text-xs text-[var(--lux-gold)]">آتلیه مرکزی SUN — تهران</p>
                  <p className="mt-1 text-lg font-bold">ریخته‌گری در دمای ۵۴ درجه</p>
                </div>
                <span className="lux-embossed text-3xl font-black" aria-hidden>✦</span>
              </div>
            </div>
            <div className="lux-glow -top-6 right-10 h-28 w-28" aria-hidden />
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  فرآیند ساخت                                                        */
/* ------------------------------------------------------------------ */

function ProcessSection() {
  return (
    <section id="process" className="lux-wood relative scroll-mt-20 border-y" style={{ borderColor: "rgba(201,162,75,.22)" }}>
      <div className="mx-auto w-full max-w-6xl px-5 py-24">
        <Reveal className="text-center">
          <div className="lux-kicker justify-center">The Craft</div>
          <h2 className="mt-4 text-3xl font-black md:text-4xl">چهار پرده از یک صنعتگری</h2>
          <p className="mx-auto mt-4 max-w-xl leading-8 text-[var(--lux-cream-muted)]">
            از مزرعه تا مهرِ طلایی، هر مرحله با وسواسِ یک صنعتکارِ کهن انجام می‌شود.
          </p>
        </Reveal>

        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {processSteps.map((step, i) => (
            <Reveal key={step.no} delay={i * 0.1}>
              <div className="lux-card lux-leather h-full p-6">
                <div className="flex items-center justify-between">
                  <span className="lux-embossed text-4xl font-black" style={{ fontFamily: "var(--font-display)" }}>
                    {step.no}
                  </span>
                  <span className="text-[var(--lux-agave)]" aria-hidden>❦</span>
                </div>
                <h3 className="mt-5 text-lg font-bold text-[var(--lux-cream)]">{step.title}</h3>
                <p className="mt-3 text-sm leading-7 text-[var(--lux-cream-muted)]">{step.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  آتلیه رایحه (الگوی «دستور کوکتل»)                                  */
/* ------------------------------------------------------------------ */

function ScentRecipes() {
  return (
    <section id="scents" className="mx-auto w-full max-w-6xl scroll-mt-20 px-5 py-24">
      <Reveal className="text-center">
        <div className="lux-kicker justify-center">Scent Atelier</div>
        <h2 className="mt-4 text-3xl font-black md:text-4xl">آتلیه رایحه؛ دستورهای خانه‌ی نور</h2>
        <p className="mx-auto mt-4 max-w-xl leading-8 text-[var(--lux-cream-muted)]">
          هر ترکیب مثل یک دستور کوکتل نوشته شده است: نت آغازین، قلب و پایه؛ برای هر حال‌وهوایی از
          شب‌های ایران.
        </p>
      </Reveal>

      <div className="mt-14 grid gap-6 md:grid-cols-3">
        {recipes.map((recipe, i) => (
          <Reveal key={recipe.title} delay={i * 0.1}>
            <article className="lux-card group h-full">
              <div className="relative aspect-[4/3] overflow-hidden">
                <Image
                  src={recipe.img}
                  alt={recipe.title}
                  fill
                  sizes="(min-width: 768px) 33vw, 100vw"
                  className="lux-card__img object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#120a05]/90 via-transparent to-transparent" />
                <span
                  className="absolute top-4 right-4 rounded-full border px-3 py-1 text-[11px] tracking-wide"
                  style={{
                    borderColor: "rgba(201,162,75,.5)",
                    background: "rgba(23,14,8,.72)",
                    color: "var(--lux-gold-bright)",
                  }}
                >
                  دستور {faNum(i + 1)}
                </span>
              </div>
              <div className="p-6">
                <h3 className="text-xl font-bold text-[var(--lux-cream)]">{recipe.title}</h3>
                <p className="mt-2 text-sm text-[var(--lux-gold)]">{recipe.mood}</p>
                <dl className="mt-5 space-y-2 text-sm">
                  {recipe.notes.map((note) => (
                    <div key={note.k} className="flex items-baseline justify-between gap-3 border-b border-dashed pb-2" style={{ borderColor: "rgba(201,162,75,.18)" }}>
                      <dt className="shrink-0 text-xs text-[var(--lux-agave)]">{note.k}</dt>
                      <dd className="text-left text-[var(--lux-cream-muted)]">{note.v}</dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-4 text-xs leading-6 text-[var(--lux-cream-muted)]">
                  ☗ {recipe.burn}
                </p>
                <Link href="/products" className="mt-5 inline-flex text-sm font-bold text-[var(--lux-gold-bright)] transition-colors hover:text-white">
                  سفارش این ترکیب
                  <span className="ms-2" aria-hidden>←</span>
                </Link>
              </div>
            </article>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  ویترین تعاملی فروشندگان                                            */
/* ------------------------------------------------------------------ */

function ShowcaseSection() {
  const [vendor, setVendor] = useState<VendorKey>("all");
  const products = useMemo(
    () => (vendor === "all" ? showcaseProducts : showcaseProducts.filter((p) => p.vendor === vendor)),
    [vendor],
  );

  const toneClass: Record<string, string> = {
    gold: "text-[#e8c877] border-[#c9a24b80] bg-[#c9a24b1f]",
    agave: "text-[#a9bd7e] border-[#7d8c5c80] bg-[#7d8c5c1f]",
    clay: "text-[#e08a6a] border-[#a44a2f80] bg-[#a44a2f1f]",
  };

  return (
    <section id="showcase" className="relative scroll-mt-20 border-y" style={{ borderColor: "rgba(201,162,75,.22)", background: "linear-gradient(180deg, rgba(36,22,16,.65), rgba(23,14,8,.9))" }}>
      <div className="lux-glow top-10 left-[8%] h-40 w-40" aria-hidden />
      <div className="mx-auto w-full max-w-6xl px-5 py-24">
        <Reveal className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <div className="lux-kicker">Vendor Portfolio</div>
            <h2 className="mt-4 text-3xl font-black md:text-4xl">شاهکارهای آتلیه‌های SUN</h2>
            <p className="mt-4 max-w-xl leading-8 text-[var(--lux-cream-muted)]">
              هر فروشنده در SUN، یک آتلیه است؛ با روایت، امضا و شاهکارهای خودش. انتخاب کنید.
            </p>
          </div>
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="فیلتر فروشندگان">
            {vendors.map((v) => {
              const active = vendor === v.key;
              return (
                <button
                  key={v.key}
                  role="tab"
                  aria-selected={active}
                  onClick={() => setVendor(v.key)}
                  className="rounded-full border px-4 py-2 text-sm transition-all"
                  style={
                    active
                      ? { borderColor: "var(--lux-gold)", background: "linear-gradient(180deg,#ecd196,#c9a24b)", color: "#241407", fontWeight: 700 }
                      : { borderColor: "rgba(201,162,75,.35)", color: "var(--lux-cream-muted)" }
                  }
                >
                  {v.label}
                </button>
              );
            })}
          </div>
        </Reveal>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product, i) => (
            <motion.article
              key={product.title}
              layout
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: i * 0.06, ease: EASE }}
              whileHover={{ y: -6 }}
              className="lux-card"
            >
              <div className="relative aspect-[16/10] overflow-hidden">
                <Image
                  src={product.img}
                  alt={product.title}
                  fill
                  sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                  className="lux-card__img object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#120a05]/75 via-transparent to-transparent" />
                {product.tag ? (
                  <span className={`absolute top-3 right-3 rounded-full border px-3 py-1 text-[11px] ${toneClass[product.tagTone ?? "gold"]}`}>
                    {product.tag}
                  </span>
                ) : null}
                <span className="absolute bottom-3 right-3 rounded-full px-3 py-1 text-[11px]" style={{ background: "rgba(23,14,8,.8)", color: "var(--lux-cream-muted)" }}>
                  {vendors.find((v) => v.key === product.vendor)?.label}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 p-5">
                <h3 className="text-sm font-bold leading-7 text-[var(--lux-cream)]">{product.title}</h3>
                <div className="shrink-0 text-left">
                  <p className="lux-embossed text-lg font-black">{faNum(product.price)}</p>
                  <p className="text-[11px] text-[var(--lux-cream-muted)]">تومان</p>
                </div>
              </div>
            </motion.article>
          ))}
        </div>

        <Reveal className="mt-10 text-center">
          <Link href="/products" className="lux-btn-outline">
            مشاهده تمام محصولات آتلیه‌ها
            <span aria-hidden>←</span>
          </Link>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  افتخارات                                                           */
/* ------------------------------------------------------------------ */

function AwardsSection() {
  return (
    <section id="awards" className="relative scroll-mt-20 overflow-hidden py-24">
      <div className="mx-auto w-full max-w-6xl px-5">
        <Reveal className="text-center">
          <div className="lux-kicker justify-center">Awards & Accolades</div>
          <h2 className="mt-4 text-3xl font-black md:text-4xl">افتخاراتی که با طلا حک شده‌اند</h2>
          <p className="mx-auto mt-4 max-w-xl leading-8 text-[var(--lux-cream-muted)]">
            اعتماد رسانه‌ها و جوایز ملی، گواهِ راهی است که با عشق ادامه داده‌ایم.
          </p>
        </Reveal>
      </div>

      <Reveal className="mt-12">
        <div className="lux-marquee">
          <div className="lux-marquee__track">
            {[...accolades, ...accolades].map((item, i) => (
              <span key={i} className="lux-embossed flex shrink-0 items-center gap-3 text-lg font-bold">
                {item}
                <span className="text-[var(--lux-gold)]" aria-hidden>✦</span>
              </span>
            ))}
          </div>
        </div>
      </Reveal>

      <div className="mx-auto mt-12 w-full max-w-6xl px-5">
        <Reveal>
          <div className="lux-card lux-leather flex flex-wrap items-center justify-center gap-x-10 gap-y-4 p-8 text-center">
            <span className="w-full text-xs tracking-[0.3em] text-[var(--lux-agave)]">حضور در رسانه‌ها</span>
            {mediaLogos.map((logo) => (
              <span key={logo} className="text-xl font-black text-[var(--lux-cream-muted)] transition-colors hover:text-[var(--lux-gold-bright)]">
                {logo}
              </span>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  دعوت به باشگاه                                                     */
/* ------------------------------------------------------------------ */

function JoinBand() {
  const [email, setEmail] = useState("");
  const [joined, setJoined] = useState(false);

  return (
    <section className="relative overflow-hidden border-t" style={{ borderColor: "rgba(201,162,75,.22)" }}>
      <div
        className="absolute inset-0 -z-10"
        style={{ background: "radial-gradient(700px 320px at 50% 120%, rgba(201,162,75,.22), transparent 70%)" }}
      />
      <div className="lux-glow bottom-0 left-1/2 h-48 w-72 -translate-x-1/2" aria-hidden />
      <div className="mx-auto w-full max-w-2xl px-5 py-24 text-center">
        <Reveal>
          <span className="text-4xl" aria-hidden>🕯️</span>
          <h2 className="mt-4 text-3xl font-black md:text-4xl">به باشگاه SUN بپیوندید</h2>
          <p className="mt-4 leading-8 text-[var(--lux-cream-muted)]">
            اولین نفری باشید که از کلکسیون‌های محدود، دستورهای رایحه‌ی فصلی و رویدادهای آتلیه‌ها
            باخبر می‌شود.
          </p>
          {joined ? (
            <p className="mx-auto mt-8 max-w-md rounded-xl border px-6 py-4 text-[var(--lux-gold-bright)]" style={{ borderColor: "rgba(201,162,75,.5)" }}>
              ✦ خوش آمدید! نخستین نامه‌ی آتلیه به‌زودی برای شما ارسال می‌شود.
            </p>
          ) : (
            <form
              className="mx-auto mt-8 flex max-w-md flex-col gap-3 sm:flex-row"
              onSubmit={(e) => {
                e.preventDefault();
                if (email.trim()) setJoined(true);
              }}
            >
              <input
                type="email"
                required
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="input-base flex-1 text-left"
                style={{ background: "rgba(23,14,8,.7)", color: "var(--lux-cream)" }}
              />
              <button type="submit" className="lux-btn-gold shrink-0">
                عضویت
              </button>
            </form>
          )}
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  فوتر قالب                                                          */
/* ------------------------------------------------------------------ */

function LuxFooter() {
  return (
    <footer className="border-t" style={{ borderColor: "rgba(201,162,75,.22)", background: "rgba(18,10,5,.85)" }}>
      <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-6 px-5 py-10 md:flex-row">
        <div className="text-center md:text-right">
          <span className="lux-shimmer text-2xl font-black tracking-[0.18em]" style={{ fontFamily: "var(--font-display)" }}>
            SUN
          </span>
          <p className="mt-2 text-xs text-[var(--lux-cream-muted)]">
            تجارت اجتماعی نسل جدید ایران — شمع، رایحه و لوازم جشن لوکس
          </p>
        </div>
        <nav className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-[var(--lux-cream-muted)]">
          <Link href="/products" className="transition-colors hover:text-[var(--lux-gold-bright)]">محصولات</Link>
          <Link href="/vendor/dashboard" className="transition-colors hover:text-[var(--lux-gold-bright)]">پنل فروشنده</Link>
          <Link href="/help-center" className="transition-colors hover:text-[var(--lux-gold-bright)]">مرکز راهنما</Link>
          <Link href="/" className="transition-colors hover:text-[var(--lux-gold-bright)]">بازگشت به خانه</Link>
        </nav>
        <p className="text-xs text-[var(--lux-cream-muted)]">
          © ۱۴۰۴ SUN · قالب <span className="text-[var(--lux-gold)]">Luxury-Rugged</span>
        </p>
      </div>
    </footer>
  );
}
