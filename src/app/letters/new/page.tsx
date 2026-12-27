import type { Metadata } from "next";
import { WriteLetter } from "@/components/diary/Write";
export const metadata: Metadata = { title: "Write a memory letter" };
export default function Page() { return <WriteLetter />; }
