"use client";
import { T } from "@/lib/i18n";
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return <main id="main" className="px-4 py-12 text-center"><img src="/me/bootey-sticker.webp" alt="" width={586} height={547} className="mx-auto mb-5 h-auto w-40" /><h1 className="font-swash text-4xl font-bold"><T>{"Something fell off the shelf"}</T></h1><p className="my-4 text-lg"><T>{"Photos you saved to the gallery are safe."}</T></p><button className="btn" onClick={reset}><T>{"Try again"}</T></button></main>;
}
