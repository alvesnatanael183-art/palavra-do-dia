import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { trpc } from "@/lib/trpc";
import { isGithubPagesStatic } from "@/lib/deployment";

export type Theme =
  | "purple-light"
  | "purple-dark"
  | "sky-light"
  | "sky-dark"
  | "platinum-light"
  | "platinum-dark";

export const themeOptions: Array<{ value: Theme; label: string; tone: string }> = [
  { value: "purple-light", label: "Roxo suave claro", tone: "#f0ebff" },
  { value: "purple-dark", label: "Roxo suave escuro", tone: "#44385c" },
  { value: "sky-light", label: "Azul-céu claro", tone: "#e5f5ff" },
  { value: "sky-dark", label: "Azul-céu escuro", tone: "#244b62" },
  { value: "platinum-light", label: "Cinza-platinado claro", tone: "#eef1f4" },
  { value: "platinum-dark", label: "Cinza-platinado escuro", tone: "#3c444d" },
];

function isTheme(value: unknown): value is Theme {
  return typeof value === "string" && themeOptions.some(option => option.value === value);
}

interface ThemeContextType {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme?: () => void;
  switchable: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

interface ThemeProviderProps {
  children: React.ReactNode;
  defaultTheme?: Theme;
  switchable?: boolean;
}

export function ThemeProvider({
  children,
  defaultTheme = "purple-light",
  switchable = false,
}: ThemeProviderProps) {
  const meQuery = trpc.auth.me.useQuery(undefined, {
    enabled: switchable && !isGithubPagesStatic,
    retry: false,
    refetchOnWindowFocus: false,
  });
  const updateThemeMutation = trpc.auth.updateTheme.useMutation();
  const hydratedUserRef = useRef<string | null>(null);
  const skipNextPersistRef = useRef(false);
  const lastPersistedRef = useRef<string | null>(null);
  const [theme, setTheme] = useState<Theme>(() => {
    if (switchable) {
      const stored = localStorage.getItem("theme");
      if (stored === "light") return "purple-light";
      if (stored === "dark") return "purple-dark";
      return themeOptions.some(option => option.value === stored)
        ? (stored as Theme)
        : defaultTheme;
    }
    return defaultTheme;
  });

  useEffect(() => {
    const root = document.documentElement;
    const [palette, mode] = theme.split("-");
    root.classList.toggle("dark", mode === "dark");
    root.classList.toggle("theme-sky", palette === "sky");
    root.classList.toggle("theme-platinum", palette === "platinum");

    if (switchable) {
      localStorage.setItem("theme", theme);
    }
  }, [theme, switchable]);

  useEffect(() => {
    const user = meQuery.data;
    if (!user) {
      hydratedUserRef.current = null;
      lastPersistedRef.current = null;
      return;
    }
    if (hydratedUserRef.current === user.openId) return;

    hydratedUserRef.current = user.openId;
    if (isTheme(user.themePreference)) {
      skipNextPersistRef.current = true;
      setTheme(user.themePreference);
    } else {
      lastPersistedRef.current = `${user.openId}:${theme}`;
      updateThemeMutation.mutate({ theme });
    }
  }, [meQuery.data, theme, updateThemeMutation]);

  useEffect(() => {
    const user = meQuery.data;
    if (!user || hydratedUserRef.current !== user.openId) return;
    if (skipNextPersistRef.current) {
      skipNextPersistRef.current = false;
      return;
    }

    const key = `${user.openId}:${theme}`;
    if (lastPersistedRef.current === key) return;
    lastPersistedRef.current = key;
    updateThemeMutation.mutate({ theme });
  }, [theme, meQuery.data, updateThemeMutation]);

  const toggleTheme = switchable
    ? () => {
        setTheme(prev => (prev.endsWith("-light") ? `${prev.split("-")[0]}-dark` : `${prev.split("-")[0]}-light`) as Theme);
      }
    : undefined;

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme, switchable }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within ThemeProvider");
  }
  return context;
}
