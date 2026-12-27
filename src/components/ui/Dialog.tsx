"use client";
import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { useLang } from "@/lib/i18n";

/** Native modal dialog: focus trapping, Escape and focus return come for free. */
export function Dialog({ label, onClose, children, className = "", bare = false }: { label: string; onClose: () => void; children: ReactNode; className?: string; bare?: boolean }) {
  const { t } = useLang();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    document.body.style.overflow = "hidden";
    return () => { d?.close(); document.body.style.overflow = ""; };
  }, []);
  return (
    <dialog ref={ref} aria-label={label} onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => e.target === ref.current && onClose()}
      className={`m-auto max-h-[94svh] max-w-[94vw] overflow-auto backdrop:bg-[#3b1219]/45 backdrop:backdrop-blur-sm ${bare ? "bg-transparent" : "paper shadow-2xl"} ${className}`}>
      <button className="icon-btn absolute right-3 top-3 z-20" onClick={onClose} aria-label={t("Close")}><X size={20} /></button>
      {children}
    </dialog>
  );
}
