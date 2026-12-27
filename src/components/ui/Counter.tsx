"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { count } from "@/lib/visits";

/** Tells the counter that somebody is here: on every page, and every two minutes while the page is being looked at. */
export function Counter() {
  const path = usePathname(), skip = path.startsWith("/admin");
  useEffect(() => {
    if (skip) return;
    count("here");
    const again = setInterval(() => { if (document.visibilityState === "visible") count("here"); }, 120_000);
    return () => clearInterval(again);
  }, [path, skip]);
  return null;
}
