import type { Layout } from "@/lib/layouts";

/** A small paper mock of a layout; fills with photos as they are taken. */
export function LayoutPaper({ layout, shots, current, small, className = "" }: { layout: Layout; /** use the light preview picture */ small?: boolean; shots?: ({ url: string } | null)[]; current?: number; className?: string }) {
  return (
    <svg viewBox={`0 0 ${layout.w} ${layout.h}`} className={`drop-shadow-md ${className}`} aria-hidden>
      {!layout.frame && <rect width={layout.w} height={layout.h} rx={layout.w * 0.012} fill="#FFFFFF" />}
      {layout.slots.map((s, i) => (
        <g key={i} transform={`rotate(${s.r ?? 0} ${s.x + s.w / 2} ${s.y + s.h / 2})`}>
          <rect x={s.x} y={s.y} width={s.w} height={s.h} rx={layout.frame ? 0 : 14} fill={layout.frame ? "#FDF1F5" : i % 2 ? "#F9E6EC" : "#F3D3DD"} />
          {shots?.[i] && <image href={shots[i].url} x={s.x} y={s.y} width={s.w} height={s.h} preserveAspectRatio="xMidYMid slice" />}
          {!layout.frame && current === i && <rect x={s.x} y={s.y} width={s.w} height={s.h} rx="14" fill="none" stroke="#8E1F2F" strokeWidth={layout.w * 0.022} />}
        </g>
      ))}
      {layout.frame && <image href={small ? layout.preview ?? layout.frame.replace("/frames/", "/frames/small/") : layout.frame} width={layout.w} height={layout.h} />}
      {layout.frame && current !== undefined && layout.slots[current] && (({ x, y, w, h, r }) => <rect x={x} y={y} width={w} height={h} transform={`rotate(${r ?? 0} ${x + w / 2} ${y + h / 2})`} fill="none" stroke="#D85C86" strokeWidth={layout.w * 0.022} />)(layout.slots[current])}
      {!layout.frame && <rect x={layout.w * 0.3} y={(layout.footer + layout.h) / 2 - layout.w * 0.02} width={layout.w * 0.4} height={layout.w * 0.035} rx={layout.w * 0.018} fill="#EBC9D4" />}
    </svg>
  );
}
