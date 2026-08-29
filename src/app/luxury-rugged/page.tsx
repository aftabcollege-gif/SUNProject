import type { Metadata } from "next";
import "@/features/luxury/luxury-rugged.css";
import { LuxuryRuggedTemplate } from "@/features/luxury/LuxuryRuggedTemplate";

export const metadata: Metadata = {
  title: "SUN | قالب لوکس‌رگد — Luxury Rugged",
  description:
    "قالب سینمایی لوکس‌رگد پلتفرم SUN؛ تجربه‌ای اصیل و پریمیوم از شمع، رایحه و لوازم جشن با پارالاکس، درخشش طلایی و داستان‌پردازی اسکرولی.",
};

export default function LuxuryRuggedPage() {
  return <LuxuryRuggedTemplate />;
}
