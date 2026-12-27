"use client";

import { sendGAEvent } from "@next/third-parties/google";

const stores = {
  athletics: ["Great Call Athletics", "https://www.greatcallathletics.com/"],
  pets: ["Great Call Pets", "https://greatcallpets.com/"],
} as const;

export function RetailLink({ store }: { store: keyof typeof stores }) {
  const [name, url] = stores[store];
  return <a href={url} className="whitespace-nowrap decoration-current/50 underline underline-offset-4" referrerPolicy="strict-origin-when-cross-origin"
    onClick={() => sendGAEvent("event", "retail_referral", { store, placement: "about" })}>
    {name}
  </a>;
}
