"use client";

import { useEffect, useState } from "react";
import { isManualTheme, themeStorageKey, type ThemePreference } from "@/lib/theme";

export default function ThemeSelect() {
  const [theme, setTheme] = useState<ThemePreference>("system");

  useEffect(() => {
    const current = document.documentElement.getAttribute("data-theme");
    if (isManualTheme(current)) setTheme(current);

    function syncTheme(event: StorageEvent) {
      if (event.key !== themeStorageKey && event.key !== null) return;
      const next = isManualTheme(event.newValue) ? event.newValue : "system";
      setTheme(next);
      applyTheme(next);
    }

    window.addEventListener("storage", syncTheme);
    return () => window.removeEventListener("storage", syncTheme);
  }, []);

  function changeTheme(value: string) {
    const next = isManualTheme(value) ? value : "system";
    setTheme(next);
    applyTheme(next);
    try {
      if (next === "system") localStorage.removeItem(themeStorageKey);
      else localStorage.setItem(themeStorageKey, next);
    } catch {
      // The selected theme remains active during this visit.
    }
  }

  return (
    <select value={theme} aria-label="Tema del sito" className="theme-select"
      onChange={(event) => changeTheme(event.target.value)}>
      <option value="system">Auto</option>
      <option value="light">Chiaro</option>
      <option value="dark">Scuro</option>
    </select>
  );
}

function applyTheme(theme: ThemePreference) {
  if (theme === "system") delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = theme;
}
