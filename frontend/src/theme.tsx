import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useColorScheme } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

export const lightTokens = {
  surface: "#FFFFFF",
  onSurface: "#111111",
  surfaceSecondary: "#F5F5F7",
  onSurfaceSecondary: "#4B4B4D",
  surfaceTertiary: "#EAEAEB",
  onSurfaceTertiary: "#6B6B6D",
  surfaceInverse: "#1C1C1E",
  onSurfaceInverse: "#F5F5F7",
  brand: "#2E5A44",
  brandPrimary: "#2E5A44",
  onBrandPrimary: "#FFFFFF",
  brandSecondary: "#D97736",
  onBrandSecondary: "#FFFFFF",
  brandTertiary: "#E5EFE9",
  onBrandTertiary: "#1C382A",
  success: "#1F9D55",
  onSuccess: "#FFFFFF",
  warning: "#FF9F0A",
  onWarning: "#111111",
  error: "#FF453A",
  onError: "#FFFFFF",
  border: "#E5E5EA",
  borderStrong: "#C7C7CC",
  divider: "#E5E5EA",
};

export const darkTokens = {
  surface: "#000000",
  onSurface: "#FFFFFF",
  surfaceSecondary: "#1C1C1E",
  onSurfaceSecondary: "#EBEBF5",
  surfaceTertiary: "#2C2C2E",
  onSurfaceTertiary: "#D1D1D6",
  surfaceInverse: "#FFFFFF",
  onSurfaceInverse: "#000000",
  brand: "#488A6A",
  brandPrimary: "#488A6A",
  onBrandPrimary: "#FFFFFF",
  brandSecondary: "#E58E55",
  onBrandSecondary: "#111111",
  brandTertiary: "#243D30",
  onBrandTertiary: "#A5D6BE",
  success: "#32D74B",
  onSuccess: "#111111",
  warning: "#FF9F0A",
  onWarning: "#111111",
  error: "#FF453A",
  onError: "#FFFFFF",
  border: "#38383A",
  borderStrong: "#545458",
  divider: "#38383A",
};

export type ThemeMode = "light" | "dark" | "system";
export type Tokens = typeof lightTokens;

interface ThemeCtx {
  mode: ThemeMode;
  setMode: (m: ThemeMode) => void;
  isDark: boolean;
  c: Tokens;
}

const Ctx = createContext<ThemeCtx>({
  mode: "system",
  setMode: () => {},
  isDark: false,
  c: lightTokens,
});

const STORAGE_KEY = "saldoplus.theme";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const sys = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>("system");

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((v) => {
      if (v === "light" || v === "dark" || v === "system") setModeState(v);
    });
  }, []);

  const setMode = (m: ThemeMode) => {
    setModeState(m);
    AsyncStorage.setItem(STORAGE_KEY, m).catch(() => {});
  };

  const isDark = mode === "dark" || (mode === "system" && sys === "dark");
  const c = isDark ? darkTokens : lightTokens;

  const value = useMemo(() => ({ mode, setMode, isDark, c }), [mode, isDark]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useTheme = () => useContext(Ctx);

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 };
export const radius = { sm: 6, md: 12, lg: 20, pill: 999 };
