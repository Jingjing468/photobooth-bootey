import type { Metadata } from "next";
import { connection } from "next/server";
import { About } from "@/components/pages/About";
import { reviews } from "@/lib/server/diary";
export const metadata: Metadata = { title: "About" };
export default async function Page() { await connection(); return <About reviews={(await reviews("published").catch((e) => { console.error(e); return []; })).slice(0, 60)} />; }
