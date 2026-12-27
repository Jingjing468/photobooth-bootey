import type { Metadata } from "next";
import { connection } from "next/server";
import { Studio } from "@/components/studio/Studio";
import { piecesOrNone } from "@/lib/server/shop";
export const metadata: Metadata = { title: "Photo Studio" };
export default async function Page() { await connection(); return <Studio pieces={await piecesOrNone()} />; }
