"use client";

import { useContext } from "react";
import { ThemeContext } from "./ThemeProvider";

export default function ThemeToggle() {
  const { theme, setTheme } = useContext(ThemeContext);

  const next = theme === "light" ? "dark" : "light";

  return (
    <></>
    // <button
    //   className="px-4 py-2 rounded shadow bg-gray-800 text-white dark:bg-gray-200 dark:text-black text-sm"
    //   onClick={() => setTheme(next)}
    //   suppressHydrationWarning
    // >
    //   {theme === "light" ? "Dark Mode" : "Light Mode"}
    // </button>
  );
}
