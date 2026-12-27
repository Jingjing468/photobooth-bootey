import type { Metadata } from "next";
import { connection } from "next/server";
import { Admin } from "@/components/diary/Admin";
import { adminReady } from "@/lib/server/guard";
export const metadata: Metadata = { title: "The studio desk", robots: { index: false, follow: false } };
export default async function Page() { await connection(); return <Admin ready={adminReady()} />; }
