"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { event } from "@/content/event";
import { setLang, useLang } from "@/lib/i18n";

export const links = [
  ["/", "Home"],
  ["/studio", "Photobooth"],
  ["/gallery", "Gallery"],
  ["/stories", "Stories"],
  ["/about", "About"],
] as const;

/** the name in light vintage script */
export const Logo = () => (
  <span className="whitespace-nowrap px-1 text-[23px] leading-none text-accent [font-family:var(--f-sign),cursive] sm:text-[25px]">{event.name}</span>
);

export function SiteHeader() {
  const path = usePathname();
  const { lang, t } = useLang();
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  return (
    <header className="relative z-30 px-3 pt-3 sm:px-5 sm:pt-5">
      <div className="mx-auto flex max-w-[1120px] flex-wrap items-center justify-between gap-x-4 rounded-3xl bg-white/75 px-4 py-2 shadow-[0_8px_30px_-12px_rgb(120_40_60/.3)] backdrop-blur-md sm:px-5">
        <Link href="/" aria-label={`${event.name}, home`} className="flex min-h-11 items-center gap-1"><img src="/me/bootey-sticker.webp" alt="" width={586} height={547} className="h-auto w-11 shrink-0 max-[374px]:hidden sm:w-12" /><Logo /></Link>
        <nav aria-label={t("Main")} className="max-lg:order-3 max-lg:w-full">
          <ul className="flex justify-between gap-1 font-label text-[15px] font-bold">
            {links.map(([href, name]) => (
              <li key={href}><Link href={href} aria-current={path === href ? "page" : href === "/stories" && /^\/(stories|letters)\//.test(path) ? "true" : undefined} className="flex min-h-11 items-center whitespace-nowrap rounded-2xl px-2 transition-colors hover:bg-blush [&[aria-current]]:bg-blush [&[aria-current]]:text-accent sm:max-lg:px-4 lg:px-4">{t(name)}</Link></li>
            ))}
          </ul>
        </nav>
        <div role="group" aria-label={t("Language")} className="flex rounded-full bg-blush p-1 font-label text-sm font-bold">
          {([["en", "EN"], ["km", "ខ្មែរ"]] as const).map(([id, name]) => (
            <button key={id} lang={id} aria-pressed={lang === id} onClick={() => setLang(id)} className="h-9 min-w-11 rounded-full px-3 leading-none text-muted transition-colors aria-pressed:bg-white aria-pressed:text-accent aria-pressed:shadow-sm">{name}</button>
          ))}
        </div>
      </div>
    </header>
  );
}
