import Link from "next/link";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="filetto-sottile" aria-hidden="true" />
      <div className="site-footer-panel">
        <div className="max-w-6xl mx-auto px-4 py-10 grid gap-8 md:grid-cols-3">
          <div>
            <p className="font-marchio font-extrabold text-xl">FerroViaLibera APS</p>
            <p className="footer-muted text-sm mt-2">
              Per un settore ferroviario libero da discriminazioni e pienamente inclusivo.
            </p>
            <a href="mailto:info@ferrovialibera.it" className="block mt-3 underline text-sm">
              info@ferrovialibera.it
            </a>
          </div>
          <div>
            <p className="font-display font-bold uppercase text-sm tracking-wide mb-2">Esplora</p>
            <ul className="space-y-1 text-sm footer-muted">
              <li><Link href="/tesseramento" className="hover:text-white">Tesseramento</Link></li>
              <li><Link href="/rinnovo" className="hover:text-white">Rinnovo tessera</Link></li>
              <li><Link href="/tessera" className="hover:text-white">La mia tessera</Link></li>
              <li><Link href="/eventi" className="hover:text-white">Eventi</Link></li>
              <li><Link href="/statuto" className="hover:text-white">Statuto</Link></li>
              <li><Link href="/negozio" className="hover:text-white">Negozio</Link></li>
            </ul>
          </div>
          <div>
            <p className="font-display font-bold uppercase text-sm tracking-wide mb-2">Seguici</p>
            <ul className="space-y-1 text-sm footer-muted">
              <li><a href="https://instagram.com/ferrovialibera" className="hover:text-white">Instagram</a></li>
              <li><a href="https://www.facebook.com/profile.php?id=61551609314307" className="hover:text-white">Facebook</a></li>
              <li><a href="https://www.linkedin.com/company/ferrovialibera" className="hover:text-white">LinkedIn</a></li>
              <li><a href="https://www.tiktok.com/@ferrovialibera" className="hover:text-white">TikTok</a></li>
              <li><a href="https://chat.whatsapp.com/FV2NFHRpmF38fSZi4ffXGi" className="hover:text-white">Gruppo WhatsApp</a></li>
            </ul>
          </div>
        </div>
        <div className="border-t footer-border">
          <p className="max-w-6xl mx-auto px-4 py-4 text-xs footer-muted">
            © {new Date().getFullYear()} FerroViaLibera APS · <Link href="/privacy" className="underline hover:text-white">Privacy</Link> · <Link href="/cookie" className="underline hover:text-white">Cookie</Link> · Sito realizzato in casa, senza piattaforme terze 🏳️‍🌈
          </p>
        </div>
      </div>
    </footer>
  );
}
