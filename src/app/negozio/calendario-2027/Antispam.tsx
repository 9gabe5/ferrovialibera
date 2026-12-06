"use client";
import Script from "next/script";
import { useEffect, useRef, useState } from "react";

type Widget = {
  render(el: HTMLElement, options: Record<string, unknown>): string;
  remove(id: string): void;
};
export default function Antispam({ onToken }: { onToken: (token: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [pronto, setPronto] = useState(false);
  useEffect(() => {
    const api = (window as Window & { turnstile?: Widget }).turnstile;
    if (!api || !pronto || !box.current) return;
    const id = api.render(box.current, { sitekey: process.env.NEXT_PUBLIC_CALENDARIO_TURNSTILE_SITE_KEY,
      action: "preordine", callback: onToken, "expired-callback": () => onToken(""), "error-callback": () => onToken("") });
    return () => api.remove(id);
  }, [onToken, pronto]);
  return <><Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" onReady={() => setPronto(true)} />
    <div ref={box} /></>;
}
