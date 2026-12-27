"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { THEME_STORAGE_KEY } from "@/lib/theme";

function snapshot() {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function subscribe(update: () => void) {
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const syncPreference = () => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(THEME_STORAGE_KEY);
    } catch {
      /* Keep the control usable when storage is blocked. */
    }
    const theme =
      saved === "dark" || saved === "light"
        ? saved
        : media.matches
          ? "dark"
          : "light";
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    update();
  };
  window.addEventListener("portfolio-theme-change", update);
  window.addEventListener("storage", syncPreference);
  media.addEventListener("change", syncPreference);
  return () => {
    window.removeEventListener("portfolio-theme-change", update);
    window.removeEventListener("storage", syncPreference);
    media.removeEventListener("change", syncPreference);
  };
}

export default function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, snapshot, () => "light");
  const toggle = () => {
    const next = snapshot() === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    document.documentElement.style.colorScheme = next;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      /* The current page still changes theme. */
    }
    window.dispatchEvent(new Event("portfolio-theme-change"));
  };
  return (
    <button
      className="theme-toggle"
      type="button"
      onClick={toggle}
      aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
      aria-pressed={theme === "dark"}
    >
      <Sun size={20} className="theme-sun" aria-hidden="true" />
      <Moon size={20} className="theme-moon" aria-hidden="true" />
    </button>
  );
}
