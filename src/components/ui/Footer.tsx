"use client";
import { Mail, MapPin, Phone } from "lucide-react";
import Link from "next/link";
import { contact, event, social } from "@/content/event";
import { useLang } from "@/lib/i18n";
import { links, Logo } from "./SiteHeader";

const ICONS: Record<string, React.ReactNode> = {
  Facebook: <path fill="currentColor" d="M13.6 21v-7.700h2.600l.4-3h-3V8.400c0-.9.3-1.500 1.500-1.500h1.600V4.200c-.3 0-1.200-.1-2.300-.1-2.300 0-3.900 1.400-3.900 4v2.200H7.900v3h2.600V21z" />,
  Instagram: <g fill="none" stroke="currentColor" strokeWidth="1.900"><rect x="3.700" y="3.700" width="16.600" height="16.600" rx="5" /><circle cx="12" cy="12" r="3.900" /><circle cx="16.700" cy="7.300" r=".6" fill="currentColor" /></g>,
  TikTok: <path fill="currentColor" d="M16.300 3c.3 2.300 1.600 3.700 3.800 3.900v2.700c-1.400.1-2.600-.3-3.800-1.100v6c0 7.100-9.500 7.700-10.900 2-.9-3.700 1.800-6.800 5.900-6.200v2.900c-2-.5-3.500.7-3.100 2.300.5 2.200 5 1.900 5-1.400V3z" />,
};

export const Socials = () => (
  <ul className="mt-3 flex gap-3">{social.map(({ name, href }) => (
    <li key={name}><a href={href} target="_blank" rel="noopener noreferrer" aria-label={name} title={name} className="icon-btn !text-accent transition-colors hover:!bg-accent hover:!text-white"><svg viewBox="0 0 24 24" className="h-[21px] w-[21px]" aria-hidden>{ICONS[name]}</svg></a></li>
  ))}</ul>
);

export function Footer() {
  const { t } = useLang();
  const ways = [
    [Mail, "Email", contact.email, `mailto:${contact.email}`],
    [Phone, "Phone", contact.phone, `tel:${contact.phoneLink}`],
    [MapPin, "Location", t(contact.location), undefined],
  ] as const;
  const h = "font-label text-[15px] font-bold";
  return (
    <footer className="mt-6 px-3 pb-3 sm:px-5 sm:pb-5">
      <div className="mx-auto max-w-[1120px] rounded-[28px] bg-white px-6 pb-6 pt-10 shadow-[0_8px_30px_-12px_rgb(120_40_60/.3)] sm:px-10">
        <div className="grid gap-x-10 gap-y-9 sm:grid-cols-2 lg:grid-cols-[1.5fr_.8fr_1.3fr_1fr]">
          <div className="flex items-center gap-4 sm:col-span-2 lg:col-span-1 lg:items-start">
            <img src="/me/bootey-sticker.webp" alt="" width={586} height={547} className="h-auto w-20 shrink-0" />
            <div><Logo /><p className="mt-2 max-w-56 px-1 text-muted">{t(event.tagline)}</p></div>
          </div>
          <nav aria-label={t("Explore")}>
            <h2 className={h}>{t("Explore")}</h2>
            <ul className="mt-2">{links.map(([href, name]) => <li key={href}><Link href={href} className="inline-flex min-h-9 items-center text-muted hover:text-accent">{t(name)}</Link></li>)}</ul>
          </nav>
          <div>
            <h2 className={h}>{t("Get in touch")}</h2>
            <ul className="mt-2">{ways.map(([Icon, name, text, href]) => (
              <li key={name} className="flex min-h-9 items-center gap-3 text-muted">
                <Icon size={17} className="shrink-0 text-accent" aria-hidden /><span className="sr-only">{t(name)}: </span>
                {href ? <a href={href} className="break-all py-1 hover:text-accent">{text}</a> : <span>{text}</span>}
              </li>
            ))}</ul>
          </div>
          <div>
            <h2 className={h}>{t("Follow me")}</h2>
            <Socials />
          </div>
        </div>
        <p className="mt-9 border-t border-line pt-5 text-center text-sm text-muted">© {new Date().getFullYear()} {event.name}</p>
      </div>
    </footer>
  );
}
