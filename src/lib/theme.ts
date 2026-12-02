export const themeStorageKey = "fvl-theme";

export type ThemePreference = "system" | "light" | "dark";

export function isManualTheme(value: string | null): value is "light" | "dark" {
  return value === "light" || value === "dark";
}

export const themeInitScript = `
  try {
    var theme = localStorage.getItem(${JSON.stringify(themeStorageKey)});
    if (theme === "light" || theme === "dark") {
      document.documentElement.dataset.theme = theme;
    }
  } catch {}
`;
