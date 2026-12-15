"use client";

import { useEffect } from "react";
import { Languages } from "lucide-react";
import { dirOf, useLang, useT } from "@/lib/i18n";
import { cx } from "@/lib/format";

/** Loads the saved language and keeps <html lang dir> in step with it. */
export function LangSync() {
  useEffect(() => {
    const apply = (lang: "en" | "ar") => {
      const html = document.documentElement;
      html.lang = lang;
      html.dir = dirOf(lang);
    };
    const unsub = useLang.subscribe((s) => apply(s.lang));
    void useLang.persist.rehydrate();
    apply(useLang.getState().lang);
    return unsub;
  }, []);
  return null;
}

/** English / العربية toggle. */
export function LangSwitch({ className, tone = "light" }: { className?: string; tone?: "light" | "dark" }) {
  const { t, lang } = useT();
  const setLang = useLang((s) => s.setLang);
  const next = lang === "en" ? "ar" : "en";
  return (
    <button
      type="button"
      onClick={() => setLang(next)}
      aria-label={t("lang.aria")}
      lang={next}
      className={cx(
        "inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-[13.5px] font-semibold transition-colors",
        tone === "light" ? "border border-line bg-white text-ink-2 hover:text-ink" : "border border-white/10 bg-[#0d0f1a]/60 text-white backdrop-blur-xl hover:bg-white/10",
        className,
      )}
    >
      <Languages className="h-4 w-4" aria-hidden="true" />
      {t("lang.toggle")}
    </button>
  );
}
