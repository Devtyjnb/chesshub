import { createContext, useContext, useEffect, useState } from "react";

// Site themes (each also has its own board colours)
export const THEMES = {
  walnut: { label: "Royal Walnut", light: "#f0d9b5", dark: "#b58863" },
  obsidian: { label: "Obsidian Gold", light: "#efe3c8", dark: "#9c7a4d" },
    sapphire: { label: "Sapphire Night", light: "#dfe6f2", dark: "#5f7fae" },
  ivory: { label: "Ivory Marble", light: "#f0ede4", dark: "#8aa38f" },
  rose: { label: "Midnight Rose", light: "#f2dde0", dark: "#b27b8a" },
  emerald: { label: "Emerald Study", light: "#efe2bd", dark: "#5d8a68" },
};

// Board styles the player can choose
export const BOARDS = {
  theme: { label: "Board: match theme" },
  green: { label: "Board: Green", light: "#eeeed2", dark: "#769656" },
  brown: { label: "Board: Brown", light: "#f0d9b5", dark: "#b58863" },
  ice: { label: "Board: Ice Blue", light: "#dee3e6", dark: "#8ca2ad" },
  purple: { label: "Board: Purple", light: "#efe6f7", dark: "#8877b7" },
  coral: { label: "Board: Coral", light: "#f8e1d4", dark: "#d9825e" },
  marble: { label: "Board: Marble", light: "#f3f1ec", dark: "#7f9c96" },
};

const ThemeContext = createContext();

const read = (key, allowed, fallback) => {
  try {
    const saved = localStorage.getItem(key);
    return saved && allowed[saved] ? saved : fallback;
  } catch {
    return fallback;
  }
};

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => read("theme", THEMES, "walnut"));
  const [boardKey, setBoardKey] = useState(() => read("board", BOARDS, "theme"));

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem("theme", theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem("board", boardKey);
    } catch {
      // ignore
    }
  }, [boardKey]);

  const board = boardKey === "theme" ? THEMES[theme] : BOARDS[boardKey];

  return (
    <ThemeContext.Provider
      value={{ theme, setTheme, boardKey, setBoardKey, board }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}