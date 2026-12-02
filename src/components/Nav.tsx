"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { usePathname } from "next/navigation";
import ThemeSelect from "./ThemeSelect";

const voci = [
  { href: "/", label: "Home" },
  { href: "/su-di-noi", label: "Su di noi" },
  { href: "/progetti", label: "Progetti" },
  { href: "/eventi", label: "Eventi" },
  { href: "/negozio", label: "Negozio" },
  { href: "/avvento", label: "Avvento" },
  { href: "/tessera", label: "Tessera" },
  { href: "/social", label: "Social" },
  { href: "/press", label: "Press" },
  { href: "/statuto", label: "Statuto" },
  { href: "/contatti", label: "Contatti" },
];

export default function Nav() {
  const [menuRoute, setMenuRoute] = useState<string | null>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const path = usePathname();
  const open = menuRoute === path;

  const links = voci.map(({ href, label }) => {
    const active = path === href || (href !== "/" && path.startsWith(`${href}/`));
    return (
      <li key={href}>
        <Link href={href} aria-current={active ? (path === href ? "page" : "location") : undefined}
          className="site-nav-link" onClick={() => setMenuRoute(null)}>
          {label}
        </Link>
      </li>
    );
  });

  return (
    <header className="site-header" onKeyDown={(event) => {
      if (event.key === "Escape" && open) {
        setMenuRoute(null);
        menuButton.current?.focus();
      }
    }}>
      <nav className="site-nav" aria-label="Principale">
        <Link href="/" className="site-brand" onClick={() => setMenuRoute(null)}>
          <img src="/immagini/logo-fvl.png" alt="" width={36} height={36} />
          <span>FerroViaLibera</span>
        </Link>
        <div className="site-nav-actions">
          <ThemeSelect />
          <Link href="/tesseramento" className="btn btn-accento site-nav-join">Tesserati</Link>
          <button ref={menuButton} type="button" className="site-menu-toggle" aria-expanded={open}
            aria-controls="navigazione-sito" onClick={() => setMenuRoute(open ? null : path)}>
            {open ? "Chiudi" : "Menu"}
          </button>
        </div>
        <div id="navigazione-sito" className="site-nav-links" data-open={open}>
          <ul>{links}</ul>
          <Link href="/tesseramento" className="btn btn-accento site-mobile-join"
            onClick={() => setMenuRoute(null)}>Tesserati</Link>
        </div>
      </nav>
    </header>
  );
}
