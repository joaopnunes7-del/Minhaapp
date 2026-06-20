import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { Platform, useColorScheme } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

// Refined premium palette — emerald brand, warm neutrals, OLED-friendly dark mode
export const lightTokens = {
  surface: "#F4F5F7",
  onSurface: "#0B1220",
  surfaceSecondary: "#FFFFFF",
  onSurfaceSecondary: "#4B5563",
  surfaceTertiary: "#ECEEF2",
  onSurfaceTertiary: "#6B7280",
  surfaceElevated: "#FFFFFF",
  surfaceInverse: "#0B1220",
  onSurfaceInverse: "#F6F7F9",

  brand: "#0B6E4F",
  brandPrimary: "#0B6E4F",
  onBrandPrimary: "#FFFFFF",
  brandSecondary: "#C75B2A",
  onBrandSecondary: "#FFFFFF",
  brandTertiary: "#E6F1EC",
  onBrandTertiary: "#063B2A",
  brandSoft: "#F1F8F4",

  success: "#16A34A",
  onSuccess: "#FFFFFF",
  warning: "#F59E0B",
  onWarning: "#0B1220",
  error: "#DC2626",
  onError: "#FFFFFF",
  info: "#0E7490",

  border: "#E5E7EB",
  borderStrong: "#D1D5DB",
  divider: "#EEF0F4",

  shadowColor: "#0B1220",
  shadowOpacity: 0.06,
};

export const darkTokens = {
  surface: "#070A12",
  onSurface: "#F8FAFC",
  surfaceSecondary: "#10141C",
  onSurfaceSecondary: "#CBD5E1",
  surfaceTertiary: "#1A2030",
  onSurfaceTertiary: "#94A3B8",
  surfaceElevated: "#141826",
  surfaceInverse: "#FFFFFF",
  onSurfaceInverse: "#0B1220",

  brand: "#10B981",
  brandPrimary: "#10B981",
  onBrandPrimary: "#04150F",
  brandSecondary: "#F59E5B",
  onBrandSecondary: "#1A0F08",
  brandTertiary: "#0F2B22",
  onBrandTertiary: "#A7F3D0",
  brandSoft: "#0B1F1A",

  success: "#22C55E",
  onSuccess: "#04150F",
  warning: "#FBBF24",
  onWarning: "#1A0F08",
  error: "#F87171",
  onError: "#FFFFFF",
  info: "#22D3EE",

  border: "#1F2632",
  borderStrong: "#2A3344",
  divider: "#161B26",

  shadowColor: "#000000",
  shadowOpacity: 0.4,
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
export const radius = { sm: 8, md: 14, lg: 20, xl: 28, pill: 999 };

// Card shadow helper (Platform-aware)
export function cardShadow(c: Tokens, intensity: "soft" | "medium" | "strong" = "soft") {
  if (Platform.OS === "ios") {
    const o = c.shadowOpacity * (intensity === "strong" ? 2 : intensity === "medium" ? 1.5 : 1);
    return {
      shadowColor: c.shadowColor,
      shadowOffset: { width: 0, height: intensity === "strong" ? 8 : 4 },
      shadowOpacity: o,
      shadowRadius: intensity === "strong" ? 16 : intensity === "medium" ? 12 : 8,
    };
  }
  return { elevation: intensity === "strong" ? 8 : intensity === "medium" ? 4 : 2 };
}

// Typography scale (system fonts; semibold/bold are platform defaults)
export const type = {
  display: { fontSize: 32, fontWeight: "800" as const, letterSpacing: -0.8 },
  h1: { fontSize: 26, fontWeight: "800" as const, letterSpacing: -0.5 },
  h2: { fontSize: 20, fontWeight: "700" as const, letterSpacing: -0.3 },
  h3: { fontSize: 17, fontWeight: "700" as const, letterSpacing: -0.2 },
  body: { fontSize: 15, fontWeight: "500" as const },
  bodyBold: { fontSize: 15, fontWeight: "700" as const },
  caption: { fontSize: 13, fontWeight: "500" as const },
  micro: { fontSize: 11, fontWeight: "700" as const, textTransform: "uppercase" as const, letterSpacing: 0.4 },
};
