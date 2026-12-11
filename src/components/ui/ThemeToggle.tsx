"use client";

import { Moon, Sun } from "lucide-react";
import { Button } from "./Button";

function toggleTheme() {
  const root = document.documentElement;
  const next = root.classList.contains("light") ? "dark" : "light";
  root.classList.toggle("light", next === "light");
  try {
    localStorage.setItem("theme", next);
  } catch {
    return;
  }
}

export function ThemeToggle() {
  return (
    <Button variant="subtle" size="icon" onClick={toggleTheme}>
      <Sun aria-hidden="true" className="size-5 light:hidden" />
      <Moon aria-hidden="true" className="hidden size-5 light:block" />
      <span className="sr-only light:hidden">Switch to light theme</span>
      <span className="sr-only hidden light:inline">Switch to dark theme</span>
    </Button>
  );
}
