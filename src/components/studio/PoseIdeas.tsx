"use client";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { POSES, POSE_TABS, poseUrl, type PoseSet } from "@/content/poses";
import { useLang } from "@/lib/i18n";

/** The small picture in the corner of the camera: the pose to copy for this photo. */
export function PoseCard({ set, at, busy, onTurn, onOpen }: { set: PoseSet; at: number; busy: boolean; onTurn: (by: number) => void; onOpen: () => void }) {
  const { t } = useLang();
  const arrow = "flex h-9 w-9 items-center justify-center rounded-full hover:bg-blush hover:text-accent";
  return (
    <div className="w-fit rounded-2xl bg-white/95 p-1.5 text-ink shadow-[0_8px_22px_-8px_rgb(60_10_25/.6)]">
      <button onClick={onOpen} disabled={busy} className="block !cursor-pointer disabled:!cursor-default" aria-label={t("Choose other poses")} title={busy ? undefined : t("Choose other poses")}>
        <img key={poseUrl(set, at)} src={poseUrl(set, at)} alt={t("Pose {n}: {name}", { n: (at % set.count) + 1, name: t(set.name) })} className="mx-auto h-[clamp(84px,27cqh,170px)] w-auto max-w-[38cqw] rounded-xl object-cover" />
      </button>
      {busy
        ? <p className="pb-0.5 pt-1 text-center font-label text-[13px] font-bold text-accent">{t("Copy me!")}</p>
        : <div className="flex items-center justify-between pt-0.5 font-label text-[13px] font-bold">
            <button className={arrow} onClick={() => onTurn(-1)} aria-label={t("Pose before")}><ChevronLeft size={18} /></button>
            <span>{(at % set.count) + 1}/{set.count}</span>
            <button className={arrow} onClick={() => onTurn(1)} aria-label={t("Next pose")}><ChevronRight size={18} /></button>
          </div>}
    </div>
  );
}

/** All the pose sets, in a window over the camera. */
export function PosePicker({ value, onPick, onClose }: { value: PoseSet | null; onPick: (s: PoseSet | null) => void; onClose: () => void }) {
  const { t } = useLang();
  const box = useRef<HTMLDialogElement>(null);
  const [tab, setTab] = useState<PoseSet["who"]>(value?.who ?? "solo");
  useEffect(() => { const d = box.current!; if (!d.open) d.showModal(); return () => d.close(); }, []);
  return (
    <dialog ref={box} aria-labelledby="poses" className="pose-window" onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => e.target === box.current && onClose()}>
      <div className="flex max-h-[88dvh] flex-col">
        <div className="flex items-start justify-between gap-4 px-5 pt-5 sm:px-7 sm:pt-6">
          <div><h2 id="poses" className="font-label text-2xl font-bold">{t("Pose ideas")}</h2><p className="mt-1 text-muted">{t("Pick one. We'll show you a pose for every photo.")}</p></div>
          <button className="icon-btn shrink-0 !bg-blush" onClick={onClose} aria-label={t("Close")}><X size={20} /></button>
        </div>
        <div role="group" aria-label={t("Pose ideas")} className="mx-5 mt-4 flex shrink-0 rounded-full bg-blush p-1 sm:mx-7 sm:max-w-md">
          {POSE_TABS.map(([id, name]) => <button key={id} aria-pressed={tab === id} onClick={() => setTab(id)} className="min-h-10 flex-1 whitespace-nowrap rounded-full px-2 font-label text-sm font-bold text-muted aria-pressed:bg-white aria-pressed:text-accent aria-pressed:shadow-sm">{t(name)}</button>)}
        </div>
        <ul className="mt-4 grid min-h-0 grid-cols-2 gap-3 overflow-y-auto px-5 pb-2 sm:grid-cols-3 sm:gap-4 sm:px-7">
          {POSES.filter((s) => s.who === tab).map((s) => (
            <li key={s.id}>
              <button aria-pressed={value?.id === s.id} onClick={() => onPick(s)} className="h-full w-full rounded-[22px] border-2 border-transparent bg-blush/60 p-2 text-left transition-colors hover:bg-blush aria-pressed:border-accent aria-pressed:bg-blush">
                <span className="grid grid-cols-2 gap-1 overflow-hidden rounded-2xl">{[0, 1, 2, 3].map((i) => <img key={i} src={poseUrl(s, i)} alt="" loading="lazy" className={`w-full object-cover ${tab === "solo" ? "aspect-[4/5]" : "aspect-[4/3]"} ${i === 3 && s.count === 3 ? "opacity-40" : ""}`} />)}</span>
                <span className="block px-1 pt-2 font-label font-bold leading-tight">{t(s.name)}</span>
                <span className="block px-1 pb-1 text-[13px] text-muted">{t("{n} poses", { n: s.count })}{s.by && <span className="break-all"> · {s.by}</span>}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="px-5 pb-4 pt-3 text-center sm:px-7"><button className="min-h-11 font-label text-sm font-bold underline underline-offset-4" onClick={() => onPick(null)}>{t("No thanks, I'll do my own poses")}</button></div>
      </div>
    </dialog>
  );
}
