import type { ReactNode } from "react";
import { Sheet } from "@/components/diary/Sheet";
export default function Layout({ children }: { children: ReactNode }) { return <Sheet>{children}</Sheet>; }
