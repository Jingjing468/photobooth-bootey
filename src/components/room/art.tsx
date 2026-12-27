/* Illustrations for the snap room. Every object is drawn in its own local coordinates. */
import { knot, KRAMA, lotus, romduol } from "@/lib/motifs";

export const C = {
  sky: "#CFE8DF", teal: "#1F7F82", tealDeep: "#14595C", straw: "#F3DDA4", clay: "#D9A066", cream: "#FFF8E6", bark: "#6B4428",
  ink: "#3A2217", brick: "#C2512B", lacquer: "#8F2F1B", lacquerDeep: "#5E1C10", leaf: "#5F8A4E", leafDeep: "#36592F", gold: "#E3B04B", goldDeep: "#B9822B",
};

const n1 = (v: number) => Math.round(v * 10) / 10;

/** Places one of the shared motif strings inside the JSX artwork. */
export const Motif = ({ svg, x = 0, y = 0, s = 1, r = 0 }: { svg: string; x?: number; y?: number; s?: number; r?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} dangerouslySetInnerHTML={{ __html: svg }} />
);
export const Knot = ({ x = 0, y = 0, s = 1 }: { x?: number; y?: number; s?: number }) => <Motif svg={knot(x, y, s)} />;
export const Romduol = ({ x = 0, y = 0, s = 1 }: { x?: number; y?: number; s?: number }) => <Motif svg={romduol(x, y, s)} />;
export const Lotus = ({ x = 0, y = 0, s = 1 }: { x?: number; y?: number; s?: number }) => <Motif svg={lotus(x, y, s)} />;

export function Defs() {
  const lin = (id: string, stops: [number, string][], v = true) => (
    <linearGradient id={id} x1="0" y1="0" x2={v ? 0 : 1} y2={v ? 1 : 0}>
      {stops.map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}
    </linearGradient>
  );
  const rad = (id: string, stops: [number, string, number?][], cx = 0.4, cy = 0.3, r = 0.8) => (
    <radialGradient id={id} cx={cx} cy={cy} r={r}>
      {stops.map(([o, c, a]) => <stop key={o} offset={o} stopColor={c} stopOpacity={a ?? 1} />)}
    </radialGradient>
  );
  return (
    <svg width="0" height="0" aria-hidden style={{ position: "absolute" }}>
      <defs>
        {lin("g-lacquer", [[0, "#A63A20"], [1, "#742414"]])}
        {lin("g-wood", [[0, "#B87A45"], [1, "#7E4C28"]])}
        {lin("g-gold", [[0, "#F5D27C"], [1, "#C8902F"]])}
        {lin("g-basket", [[0, "#E2B96C"], [1, "#B07F38"]])}
        {rad("g-lens", [[0, "#6FA6AD"], [0.45, "#1F4A50"], [1, "#0E2226"]], 0.35, 0.3, 0.75)}
        {rad("g-glow", [[0, "#FFF0BF", 0.95], [0.4, "#FFE3A8", 0.4], [1, "#FFE3A8", 0]], 0.5, 0.5, 0.5)}
        {rad("g-shadow", [[0, "#3A1D0E", 0.42], [0.6, "#3A1D0E", 0.18], [1, "#3A1D0E", 0]], 0.5, 0.5, 0.5)}
        <pattern id="p-weave" width="24" height="16" patternUnits="userSpaceOnUse">
          <rect width="24" height="16" fill="#D6A85A" /><path d="M0 0h12v8h-12zM12 8h12v8h-12z" fill="#E8C47E" /><path d="M0 4H12M12 12H24" stroke="#C08F42" strokeWidth="1" /><path d="M0 8H24M0 0H24" stroke="#A87633" strokeWidth=".8" opacity=".6" />
        </pattern>
        <g dangerouslySetInnerHTML={{ __html: KRAMA }} />
      </defs>
    </svg>
  );
}

export const Shadow = ({ x = 0, y = 0, rx, ry = 14 }: { x?: number; y?: number; rx: number; ry?: number }) => (
  <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="url(#g-shadow)" />
);

/** A framed painting for the story book, 400 by 300 */
export const Painting = ({ src }: { src: string }) => (
  <svg viewBox="-14 -14 428 328" aria-hidden><rect x="-14" y="-14" width="428" height="328" rx="18" fill="#fff" /><image href={src} width="400" height="300" preserveAspectRatio="xMidYMid slice" /></svg>
);

/** The Bayon tower, 300 wide. Origin: bottom centre */
export const Bayon = () => (
  <g><Shadow rx={176} ry={22} y={-6} /><image href="/art/bayon.webp" x="-150" y="-429" width="300" height="429" />
    {[[-138, -14, 30], [-98, -8, 24], [-60, -4, 18], [70, -4, 18], [104, -9, 25], [140, -14, 30], [0, 0, 14], [-28, -2, 14], [36, -2, 15]].map(([x, y, r], i) => (
      <g key={i} transform={`translate(${x} ${y + 6})`}>{[-70, -35, 0, 35, 70].map((t) => <path key={t} transform={`rotate(${t})`} d={`M0 0C${-r * 0.4} ${-r * 0.5} ${-r * 0.25} ${-r} 0 ${-r * 1.4}C${r * 0.25} ${-r} ${r * 0.4} ${-r * 0.5} 0 0Z`} fill={(i + t / 35) % 2 ? "#5F8A4E" : "#446F35"} />)}</g>
    ))}
  </g>
);

/* ---------------- camera ---------------- */
export function CameraTripod() {
  return (
    <g>
      <Shadow rx={112} ry={18} y={-6} />
      <g strokeWidth="11" strokeLinecap="round"><path d="M0-206L.1-22" stroke="#6A3D1E" /><path d="M-8-206L-76-4" stroke="#A56A39" /><path d="M8-206L76-4" stroke="#8A5529" /></g>
      <path d="M-46-92H46" stroke={C.goldDeep} strokeWidth="5" /><rect x="-30" y="-218" width="60" height="18" rx="4" fill={C.bark} />
      <path d="M-92-300C-134-250-124-184-88-168" stroke={C.lacquer} strokeWidth="16" fill="none" strokeLinecap="round" /><path d="M-92-300C-134-250-124-184-88-168" stroke="url(#p-krama)" strokeWidth="13" fill="none" strokeLinecap="round" />
      <path d="M-44-346L-34-372H34L44-346Z" fill="url(#g-wood)" /><rect x="-25" y="-367" width="50" height="18" rx="3" fill="#FFF2CC" stroke={C.goldDeep} strokeWidth="2" /><path d="M-18-364L-6-351M-4-364L8-351" stroke="#fff" strokeWidth="3" />
      <rect x="-78" y="-359" width="26" height="15" rx="4" fill={C.brick} /><rect x="52" y="-357" width="28" height="13" rx="4" fill={C.goldDeep} />
      <rect x="-104" y="-346" width="208" height="130" rx="12" fill="url(#g-wood)" /><path d="M-104-318H104V-240H-104Z" fill={C.teal} />
      <path d={`M-104-318${Array.from({ length: 16 }, () => "l6.5 9l6.5-9").join("")}ZM-104-240${Array.from({ length: 16 }, () => "l6.5-9l6.5 9").join("")}Z`} fill={C.gold} />
      <rect x="-102" y="-344" width="204" height="126" rx="11" fill="none" stroke={C.gold} strokeWidth="3" />
      {/* the lens sits in a lotus */}
      {Array.from({ length: 16 }, (_, i) => <path key={i} transform={`translate(0 -277) rotate(${i * 22.5})`} d="M0-46C-13-52-12-62 0-72C12-62 13-52 0-46Z" fill={i % 2 ? "#F5D27C" : C.gold} stroke={C.goldDeep} strokeWidth="1.5" />)}
      <circle cy="-277" r="51" fill={C.goldDeep} /><circle cy="-277" r="45" fill="#2B1A12" /><circle cy="-277" r="36" fill="url(#g-lens)" />
      <path d="M-22-291A26 26 0 0 1-4-303" stroke="#fff" strokeWidth="7" strokeLinecap="round" fill="none" opacity=".85" /><circle cx="13" cy="-264" r="6" fill="#F5D27C" opacity=".5" />
      <circle cx="86" cy="-331" r="5" fill="#F0573A" className="twinkle" />
    </g>
  );
}

/** Lotus flowers in a brass bowl. Origin: bottom centre */
export const LotusVase = () => (
  <g>
    <g stroke={C.leaf} strokeWidth="5" fill="none"><path d="M-4-50Q-14-90-28-104" /><path d="M0-50V-124" /><path d="M5-50Q16-82 32-92" /></g>
    <path d="M36-60C58-78 74-66 72-52C58-46 46-50 36-60Z" fill={C.leaf} /><path d="M-34-58C-58-72-70-58-66-46C-54-42-44-48-34-58Z" fill="#7BA04C" />
    <Lotus x={-28} y={-98} s={0.72} /><Lotus x={34} y={-86} s={0.66} /><Lotus y={-118} s={0.86} />
    <path d="M-34-56H34C38-30 24-14 14-10L18 0H-18L-14-10C-24-14-38-30-34-56Z" fill="url(#g-gold)" stroke={C.goldDeep} strokeWidth="1.5" /><path d="M-35-46H35M-30-26H30" stroke={C.goldDeep} strokeWidth="2.5" />
  </g>
);
/** Young coconut with a straw. Origin: bottom centre */
export const Coconut = () => (
  <g><path d="M8-58L26-104L40-108" stroke={C.brick} strokeWidth="6" fill="none" strokeLinejoin="round" /><path d="M-36-34C-36-58-22-66 0-66C22-66 36-58 36-34C36-12 20 0 0 0C-20 0-36-12-36-34Z" fill="#7BA04C" /><path d="M8-65C26-62 36-54 36-34C36-12 20 0 0 0C22-16 24-46 8-65Z" fill={C.leaf} /><ellipse cy="-59" rx="21" ry="8" fill={C.cream} /><ellipse cy="-58" rx="14" ry="4.500" fill="#D8E9E2" /></g>
);
/** Lidded basket tied with a krama. Origin: bottom centre. `lid` is separate so the surprise can lift it. */
export const BasketBody = ({ w = 150, h = 86 }: { w?: number; h?: number }) => (
  <g><path d={`M${-w / 2} ${-h}H${w / 2}L${w * 0.42} -6Q0 6 ${-w * 0.42} -6Z`} fill="url(#p-weave)" stroke="#8A5A2C" strokeWidth="2.500" /><path d={`M${w * 0.16} ${-h}H${w / 2}L${w * 0.42} -6Q${w * 0.3} -1 ${w * 0.12} 0Z`} fill="#5A3117" opacity=".2" /><path d={`M${-w * 0.09} ${-h}H${w * 0.09}V1H${-w * 0.09}Z`} fill="url(#p-krama)" stroke={C.lacquer} strokeWidth="1.500" /></g>
);
export const BasketLid = ({ w = 150 }: { w?: number }) => (
  <g><path d={`M${-w * 0.55} 0C${-w * 0.5} ${-w * 0.26} ${-w * 0.2} ${-w * 0.36} 0 ${-w * 0.36}C${w * 0.2} ${-w * 0.36} ${w * 0.5} ${-w * 0.26} ${w * 0.55} 0Z`} fill="url(#p-weave)" stroke="#8A5A2C" strokeWidth="2.500" /><path d={`M${-w * 0.09} 0V${-w * 0.35}H${w * 0.09}V0Z`} fill="url(#p-krama)" stroke={C.lacquer} strokeWidth="1.500" /><rect x={-w * 0.57} y="-8" width={w * 1.14} height="14" rx="7" fill="url(#g-basket)" stroke="#8A5A2C" strokeWidth="2" /><Knot y={-w * 0.37} s={w / 150} /></g>
);
export const Basket = ({ w = 150, h = 86 }: { w?: number; h?: number }) => <g><Shadow rx={w * 0.66} ry={13} y={-2} /><BasketBody w={w} h={h} /><g transform={`translate(0 ${-h})`}><BasketLid w={w} /></g></g>;

