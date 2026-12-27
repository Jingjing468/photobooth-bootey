import Link from "next/link";
import { T } from "@/lib/i18n";
export default function NotFound() {
  return <main id="main" className="px-4 py-12 text-center"><img src="/me/bootey-sticker.webp" alt="" width={586} height={547} className="mx-auto mb-5 h-auto w-40" /><h1 className="font-swash text-4xl font-bold"><T>{"There's no room behind this door"}</T></h1><p className="my-4 text-lg"><T>{"We looked behind every palm tree."}</T></p><Link href="/" className="btn"><T>{"Back home"}</T></Link></main>;
}
