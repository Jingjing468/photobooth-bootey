"use client";
import { Closed } from "@/components/diary/Closed";
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) { return <Closed title="The diary won't open" text="Something went wrong on our side. Your pages and photos are safe." retry={reset} />; }
