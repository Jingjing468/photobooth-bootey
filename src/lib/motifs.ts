/**
 * Khmer motifs as plain SVG strings. The room, the stickers and the PNG export all draw
 * from here, so a flower or temple only ever has to be changed in one place.
 * Palm, monument and Angkor stand on 0,0.
 */
const n1 = (v: number) => Math.round(v * 10) / 10;
/** the red and white check of a krama scarf */
export const KRAMA = `<pattern id="p-krama" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="16" height="16" fill="#FFF8E6"/><rect width="8" height="16" fill="#B8351F" opacity=".55"/><rect width="16" height="8" fill="#B8351F" opacity=".55"/><path d="M12 0V16M0 12H16" stroke="#B8351F" stroke-width="1" opacity=".6"/></pattern>`;

const both = (fn: (d: 1 | -1) => string) => fn(-1) + fn(1);

/** Romduol, the national flower: three thick cream petals round a small bud */
export const romduol = (x = 0, y = 0, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})">${[0, 120, 240].map((r) => `<path transform="rotate(${r})" d="M0 2C-20-6-22-30 0-40C22-30 20-6 0 2Z" fill="#F6DD8C" stroke="#C99A3A" stroke-width="2"/>`).join("")}${[60, 180, 300].map((r) => `<path transform="rotate(${r})" d="M0 2C-12-4-13-18 0-24C13-18 12-4 0 2Z" fill="#FFF2BF" stroke="#D9AE52" stroke-width="1.500"/>`).join("")}<circle r="6" fill="#C2512B"/></g>`;

/** Lotus in bloom. Origin: base of the petals */
export const lotus = (x = 0, y = 0, s = 1) => {
  const petal = (r: number, l: number, w: number, c: string) => `<path transform="rotate(${r})" d="M0 0C${-w} ${-l * 0.35} ${-w * 0.8} ${-l * 0.75} 0 ${-l}C${w * 0.8} ${-l * 0.75} ${w} ${-l * 0.35} 0 0Z" fill="${c}"/>`;
  return `<g transform="translate(${x} ${y}) scale(${s})">${petal(-68, 44, 15, "#D9688A")}${petal(68, 44, 15, "#D9688A")}${petal(-42, 52, 17, "#E88AA4")}${petal(42, 52, 17, "#E88AA4")}${petal(-19, 58, 17, "#F2A9BB")}${petal(19, 58, 17, "#F2A9BB")}${petal(0, 60, 17, "#FBD3DA")}<path d="M-18-1Q0 9 18-1Q0-9-18-1Z" fill="#5F8A4E"/></g>`;
};

/** Things to wear, drawn to sit on a head about 126 x 106 centred on 0,0 */
const hats = {
  krama: `<path d="M50-26C66-24 78-10 76 10L66 4L58 12C58-4 54-14 44-20Z" fill="url(#p-krama)" stroke="#8F2F1B" stroke-width="1.500"/><path d="M-60-15C-62-68 62-68 60-15C32-36-32-36-60-15Z" fill="url(#p-krama)" stroke="#8F2F1B" stroke-width="2"/><path d="M-52-28C-30-52 28-54 52-28" stroke="#8F2F1B" stroke-opacity=".35" stroke-width="3" fill="none"/><circle cx="54" cy="-24" r="10" fill="url(#p-krama)" stroke="#8F2F1B" stroke-width="2"/>`,
  mokot: `<g stroke="#9A6A1E" stroke-width="1.500" stroke-linejoin="round"><path d="M0-142L6-112H-6Z" fill="#F0C968"/><path d="M-9-112H9L13-98H-13Z" fill="#E3B04B"/><path d="M-15-98H15L20-82H-20Z" fill="#F0C968"/><path d="M-23-82H23L29-64H-29Z" fill="#E3B04B"/><path d="M-33-64H33L42-42H-42Z" fill="#F0C968"/>${both((d) => `<path transform="scale(${d} 1)" d="M36-46C46-66 44-80 58-94C58-74 68-62 60-34Z" fill="#E3B04B"/>`)}<path d="M-60-24C-44-52 44-52 60-24C36-40-36-40-60-24Z" fill="#E3B04B"/></g>${[-36, -18, 0, 18, 36].map((x) => `<circle cx="${x}" cy="${n1(-41 + (x * x) / 170)}" r="3.600" fill="${x % 36 ? "#1F7F82" : "#C2512B"}"/>`).join("")}<path d="M0-58L6-51L0-44L-6-51Z" fill="#C2512B"/>`,
};

export const hatSvg = (hat: keyof typeof hats) => hats[hat];

/** Krama tied in a knot, seen from the front */
export const knot = (x = 0, y = 0, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})" stroke="#8F2F1B" stroke-width="1.500"><path d="M-3 3C-14 16-22 28-25 46L-15 41L-8 48C-3 30 0 16 3 5Z" fill="url(#p-krama)"/><path d="M3 3C14 16 22 28 25 46L15 41L8 48C3 30 0 16-3 5Z" fill="url(#p-krama)"/><path d="M0 0C-15-17-36-17-40-6C-42 6-32 16-20 14C-12 12-5 6 0 0Z" fill="url(#p-krama)"/><path d="M0 0C15-17 36-17 40-6C42 6 32 16 20 14C12 12 5 6 0 0Z" fill="url(#p-krama)"/><rect x="-9" y="-9" width="18" height="18" rx="6" fill="#B8351F"/></g>`;

/** Sugar palm (thnaot), 300 tall */
export const palm = () => {
  const fan = (deg: number, dist: number, r: number, c: string) => {
    const a = (deg * Math.PI) / 180, cx = Math.cos(a) * dist, cy = Math.sin(a) * dist;
    let d = `M${n1(cx)} ${n1(cy)}`;
    for (let i = 0; i <= 14; i++) { const t = a - 1.75 + (3.5 * i) / 14, q = i % 2 ? r : r * 0.66; d += `L${n1(cx + Math.cos(t) * q)} ${n1(cy + Math.sin(t) * q)}`; }
    return `<path d="M0 0L${n1(cx)} ${n1(cy)}" stroke="#4B6B33" stroke-width="4"/><path d="${d}Z" fill="${c}"/>`;
  };
  return `<path d="M-13 0C-9-80-10-160-7-238H8C9-160 10-80 15 0Q1 6-13 0Z" fill="#6E5138"/><path d="M2-238H8C9-160 10-80 15 0Q9 3 4 3Z" fill="#4C3523"/>${Array.from({ length: 11 }, (_, i) => `<path d="M${n1(-12.500 + i * 0.4)} ${-14 - i * 20}q12 6 25 0" stroke="#3E2A1B" stroke-width="2" fill="none" opacity=".55"/>`).join("")}<g transform="translate(0 -244)">${[[150, "#A8834B"], [30, "#96703C"], [100, "#A8834B"]].map(([r, c]) => fan(r as number, 26, 38, c as string)).join("")}${[180, 0, 215, -35, 250, -70].map((r, i) => fan(r, 36, 50, i % 2 ? "#4F7A3A" : "#416A33")).join("")}${[200, -20, 270].map((r) => fan(r, 20, 44, "#7BA04C")).join("")}${[[-12, 14], [4, 19], [17, 11]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8" fill="#4A2A2E"/><circle cx="${x - 2}" cy="${y - 3}" r="2.500" fill="#8A5A58"/>`).join("")}</g>`;
};

/** Independence Monument, Phnom Penh, 290 tall */
export const monument = () => {
  let s = `<path d="M-104 0H104V-12H-104Z" fill="#7A2A18"/><path d="M-90-12H90V-24H-90Z" fill="#A5452A"/><path d="M-76-24H76V-34H-76Z" fill="#C2603A"/><path d="M-62-34H62V-112H-62Z" fill="#B24E2E"/><path d="M-22-34V-86Q0-108 22-86V-34Z" fill="#F4D9A2"/><path d="M8-34V-97Q18-92 22-86V-34Z" fill="#D9A765"/>${[-56, -40, 30, 46].map((x) => `<path d="M${x}-34h10V-112h-10Z" fill="#D0714A"/>`).join("")}<path d="M34-34H62V-112H34Z" fill="#5A1D10" opacity=".28"/>`;
  let y = -112;
  [[78, 18, 62], [66, 17, 52], [54, 16, 42], [42, 15, 32], [30, 14, 22]].forEach(([w, h, b]) => {
    s += `<path d="M${-w} ${y}H${w}L${w - 7} ${y - 8}H${-w + 7}Z" fill="#7A2A18"/><path d="M${-b} ${y - 8}H${b}V${y - 8 - h}H${-b}Z" fill="#B24E2E"/><path d="M${n1(b * 0.3)} ${y - 8}H${b}V${y - 8 - h}H${n1(b * 0.3)}Z" fill="#5A1D10" opacity=".28"/><path d="M0 ${y - 8 - h}L9 ${y - 8}H-9Z" fill="#E08A5C"/>` +
      both((d) => `<path transform="translate(${d * w} ${y}) scale(${d} 1)" d="M-9 0C2-1 5-8 2-17C10-10 11-1 5 4Z" fill="#A5452A"/><path transform="translate(${d * w * 0.55} ${y}) scale(${d} 1)" d="M-6 0C1-1 3-6 1-12C7-7 8-1 4 0Z" fill="#C2603A"/>`);
    y -= 8 + h;
  });
  return s + `<path d="M-17 ${y}H17L11 ${y - 12}H-11Z" fill="#7A2A18"/><path d="M-10 ${y - 12}C-13 ${y - 26}-3 ${y - 32} 0 ${y - 50}C3 ${y - 32} 13 ${y - 26} 10 ${y - 12}Z" fill="#C2603A"/>`;
};

/** Angkor Wat in silhouette, 260 wide */
export const angkor = (c = "#D99A34", dark = "#A86C1C") => {
  const tower = (x: number, h: number, w: number) => {
    const y0 = -44;
    return `<g transform="translate(${x} ${y0})"><path d="M${-w} 0C${n1(-w * 1.15)} ${n1(-h * 0.45)} ${n1(-w * 0.55)} ${n1(-h * 0.8)} 0 ${-h}C${n1(w * 0.55)} ${n1(-h * 0.8)} ${n1(w * 1.15)} ${n1(-h * 0.45)} ${w} 0Z" fill="${c}"/><path d="M${n1(w * 0.25)} 0C${n1(w * 0.45)} ${n1(-h * 0.45)} ${n1(w * 0.3)} ${n1(-h * 0.8)} 0 ${-h}C${n1(w * 0.55)} ${n1(-h * 0.8)} ${n1(w * 1.15)} ${n1(-h * 0.45)} ${w} 0Z" fill="${dark}" opacity=".6"/>${[0.18, 0.36, 0.54, 0.7].map((t) => `<path d="M${n1(-w * (1.02 - t * 0.55))} ${n1(-h * t)}Q0 ${n1(-h * t + 5)} ${n1(w * (1.02 - t * 0.55))} ${n1(-h * t)}" stroke="${dark}" stroke-width="2.500" fill="none"/>`).join("")}</g>`;
  };
  return `${tower(-92, 48, 14)}${tower(92, 48, 14)}${tower(-48, 68, 17)}${tower(48, 68, 17)}${tower(0, 100, 21)}<path d="M-122-44H122V-28H-122Z" fill="${c}"/><path d="M-130-28H130V-12H-130Z" fill="${dark}"/><path d="M-138-12H138V0H-138Z" fill="${c}"/>${Array.from({ length: 17 }, (_, i) => `<path d="M${-119 + i * 14}-28v-9q5-6 10 0v9Z" fill="${dark}"/>`).join("")}<path d="M-14 0V-32L0-46L14-32V0Z" fill="${c}"/><path d="M-6 0V-24Q0-31 6-24V0Z" fill="${dark}"/>`;
};
