import React from "react";
import { View, Text, StyleSheet, Pressable, ViewStyle, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme, spacing, radius, cardShadow, type as t } from "./theme";

export function Card({ children, style, testID, elevated }: { children: React.ReactNode; style?: ViewStyle; testID?: string; elevated?: boolean }) {
  const { c, isDark } = useTheme();
  return (
    <View testID={testID} style={[
      {
        backgroundColor: isDark ? c.surfaceSecondary : c.surfaceElevated,
        borderRadius: radius.lg,
        padding: spacing.lg,
        borderWidth: isDark ? 1 : 0,
        borderColor: c.border,
      },
      elevated || !isDark ? cardShadow(c, "soft") : null,
      style,
    ]}>
      {children}
    </View>
  );
}

export function SectionTitle({ children, action, testID }: { children: string; action?: React.ReactNode; testID?: string }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: spacing.xl, marginBottom: spacing.md, paddingHorizontal: spacing.lg }}>
      <Text testID={testID} style={{ color: c.onSurface, ...t.h2 }}>{children}</Text>
      {action}
    </View>
  );
}

export function PrimaryButton({
  title, onPress, icon, loading, testID, variant = "primary", disabled,
}: {
  title: string; onPress: () => void; icon?: keyof typeof Ionicons.glyphMap;
  loading?: boolean; testID?: string; variant?: "primary" | "secondary" | "ghost" | "danger"; disabled?: boolean;
}) {
  const { c } = useTheme();
  let bg = c.brandPrimary, fg = c.onBrandPrimary;
  if (variant === "secondary") { bg = c.surfaceTertiary; fg = c.onSurface; }
  if (variant === "ghost") { bg = "transparent"; fg = c.onSurface; }
  if (variant === "danger") { bg = c.error; fg = c.onError; }
  return (
    <Pressable
      testID={testID} onPress={onPress} disabled={disabled || loading}
      style={({ pressed }) => ({
        backgroundColor: bg,
        opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
        paddingVertical: 14, paddingHorizontal: spacing.lg, borderRadius: radius.md,
        flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
      })}
    >
      {loading ? <ActivityIndicator color={fg} /> : (
        <>
          {icon && <Ionicons name={icon} size={18} color={fg} />}
          <Text style={{ color: fg, ...t.bodyBold }}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

export function ProgressBar({
  value, max = 100, tone = "auto", height = 8, testID,
}: { value: number; max?: number; tone?: "auto" | "success" | "warning" | "error" | "brand"; height?: number; testID?: string }) {
  const { c } = useTheme();
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  let color = c.brandPrimary;
  if (tone === "auto") {
    if (pct <= 10) color = c.error;
    else if (pct <= 25) color = c.warning;
    else color = c.success;
  } else if (tone === "success") color = c.success;
  else if (tone === "warning") color = c.warning;
  else if (tone === "error") color = c.error;

  return (
    <View testID={testID} style={{ width: "100%", height, backgroundColor: c.surfaceTertiary, borderRadius: radius.pill, overflow: "hidden" }}>
      <View style={{ width: `${pct}%`, height: "100%", backgroundColor: color, borderRadius: radius.pill }} />
    </View>
  );
}

export function EmptyState({ icon = "wallet-outline", title, hint, action }: { icon?: keyof typeof Ionicons.glyphMap; title: string; hint?: string; action?: React.ReactNode }) {
  const { c } = useTheme();
  return (
    <View style={{ alignItems: "center", justifyContent: "center", padding: spacing.xl, gap: spacing.sm }}>
      <View style={{ width: 80, height: 80, borderRadius: 24, backgroundColor: c.brandTertiary, alignItems: "center", justifyContent: "center" }}>
        <Ionicons name={icon} size={34} color={c.brandPrimary} />
      </View>
      <Text style={{ color: c.onSurface, ...t.h3, marginTop: 8 }}>{title}</Text>
      {hint && <Text style={{ color: c.onSurfaceSecondary, ...t.caption, textAlign: "center", lineHeight: 20 }}>{hint}</Text>}
      {action && <View style={{ marginTop: spacing.md }}>{action}</View>}
    </View>
  );
}

export function StickyHeader({ title, right, left, subtitle }: { title: string; right?: React.ReactNode; left?: React.ReactNode; subtitle?: string }) {
  const { c } = useTheme();
  return (
    <View style={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.md, paddingTop: spacing.sm, backgroundColor: c.surface, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm, flex: 1 }}>
        {left}
        <View style={{ flex: 1 }}>
          {subtitle && <Text style={{ color: c.onSurfaceTertiary, ...t.caption }}>{subtitle}</Text>}
          <Text style={{ color: c.onSurface, ...t.h1 }}>{title}</Text>
        </View>
      </View>
      {right}
    </View>
  );
}

export function Row({ left, right, onPress, onLongPress, testID }: { left: React.ReactNode; right?: React.ReactNode; onPress?: () => void; onLongPress?: () => void; testID?: string }) {
  const { c } = useTheme();
  const content = (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: spacing.md, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.divider }}>
      <View style={{ flex: 1 }}>{left}</View>
      {right}
    </View>
  );
  if (onPress || onLongPress) return <Pressable testID={testID} onPress={onPress} onLongPress={onLongPress} delayLongPress={400}>{content}</Pressable>;
  return <View testID={testID}>{content}</View>;
}

export function Badge({ label, tone = "brand" }: { label: string; tone?: "brand" | "success" | "warning" | "error" | "neutral" }) {
  const { c } = useTheme();
  const map: any = {
    brand: { bg: c.brandTertiary, fg: c.onBrandTertiary },
    success: { bg: c.success + "22", fg: c.success },
    warning: { bg: c.warning + "22", fg: c.warning },
    error: { bg: c.error + "22", fg: c.error },
    neutral: { bg: c.surfaceTertiary, fg: c.onSurfaceSecondary },
  };
  const { bg, fg } = map[tone];
  return (
    <View style={{ paddingHorizontal: 8, paddingVertical: 3, backgroundColor: bg, borderRadius: radius.pill, alignSelf: "flex-start" }}>
      <Text style={{ color: fg, fontSize: 11, fontWeight: "700" }}>{label}</Text>
    </View>
  );
}
