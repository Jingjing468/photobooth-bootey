import type { Metadata } from "next";
import { Gallery } from "@/components/pages/Gallery";
export const metadata: Metadata = { title: "Gallery" };
export default function Page() { return <Gallery />; }
