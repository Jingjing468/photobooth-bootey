import { La_Belle_Aurore, Libre_Caslon_Display, Libre_Caslon_Text, Noto_Serif_Khmer } from "next/font/google";
import type { ReactNode } from "react";

const display = Libre_Caslon_Display({ weight: "400", subsets: ["latin"], variable: "--f-display" });
const text = Libre_Caslon_Text({ weight: ["400", "700"], subsets: ["latin"], variable: "--f-text" });
const pen = La_Belle_Aurore({ weight: "400", subsets: ["latin"], variable: "--f-pen" });
const khmer = Noto_Serif_Khmer({ subsets: ["khmer"], variable: "--f-kserif", preload: false });

/** The cream paper every diary page is written on, and its typefaces. */
export const Sheet = ({ children }: { children: ReactNode }) => <div className={`diary ${[display, text, pen, khmer].map((f) => f.variable).join(" ")}`}>{children}</div>;
