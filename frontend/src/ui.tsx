import React from "react";
import { View, Text, StyleSheet, Pressable, ViewStyle, TextStyle, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme, spacing, radius } from "./theme";

export function Card({ children, style, testID }: { children: React.ReactNode; style?: ViewStyle; testID?: string }) {
  const { c } = useTheme();
  return (
    <View testID={testID} style={[
      { backgroundColor: c.surfaceSecondary, borderRadius: radius.lg, padding: spacing.lg, borderWidth: 1, borderColor: c.border },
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
      <Text testID={testID} style={{ color: c.onSurface, fontSize: 18, fontWeight: "700" }}>{children}</Text>
      {action}
    </View>
  );
}

export function PrimaryButton({
  title, onPress, icon, loading, testID, variant = "primary", disabled,
}: {
  title: string; onPress: () => void; icon?: keyof typeof Ionicons.glyphMap;
  loading?: boolean; testID?: string; variant?: "primary" | "secondary" | "ghost"; disabled?: boolean;
}) {
  const { c } = useTheme();
  const bg = variant === "primary" ? c.brandPrimary : variant === "secondary" ? c.surfaceTertiary : "transparent";
  const fg = variant === "primary" ? c.onBrandPrimary : c.onSurface;
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => ({
        backgroundColor: bg,
        opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
        paddingVertical: 14,
        paddingHorizontal: spacing.lg,
        borderRadius: radius.lg,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
      })}
    >
      {loading ? <ActivityIndicator color={fg} /> : (
        <>
          {icon && <Ionicons name={icon} size={18} color={fg} />}
          <Text style={{ color: fg, fontWeight: "700", fontSize: 15 }}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

export function Field({
  label, value, onChangeText, placeholder, keyboardType, testID, multiline,
}: {
  label: string; value: string; onChangeText: (v: string) => void;
  placeholder?: string; keyboardType?: "default" | "numeric" | "decimal-pad" | "email-address";
  testID?: string; multiline?: boolean;
}) {
  const { c } = useTheme();
  return (
    <View style={{ marginBottom: spacing.md }}>
      <Text style={{ color: c.onSurfaceSecondary, fontSize: 13, fontWeight: "600", marginBottom: 6 }}>{label}</Text>
      <View style={{
        backgroundColor: c.surfaceSecondary, borderWidth: 1, borderColor: c.border, borderRadius: radius.md,
        paddingHorizontal: spacing.md, paddingVertical: 10,
      }}>
        <TextInputAuto value={value} onChangeText={onChangeText} placeholder={placeholder}
          placeholderTextColor={c.onSurfaceTertiary} keyboardType={keyboardType}
          color={c.onSurface} multiline={multiline} testID={testID} />
      </View>
    </View>
  );
}

// Wrap TextInput to allow dynamic color/style props clearly
import { TextInput } from "react-native";
function TextInputAuto({ color, ...rest }: any) {
  return <TextInput {...rest} style={{ color, fontSize: 16, minHeight: rest.multiline ? 60 : 24 }} />;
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

export function StatPill({ label, value, tone }: { label: string; value: string; tone?: "success" | "error" | "warning" | "neutral" }) {
  const { c } = useTheme();
  const map = {
    success: c.success, error: c.error, warning: c.warning, neutral: c.onSurfaceSecondary,
  } as const;
  const color = map[tone || "neutral"];
  return (
    <View style={{ paddingVertical: 4, paddingHorizontal: 10, backgroundColor: c.surfaceTertiary, borderRadius: radius.pill, alignSelf: "flex-start" }}>
      <Text style={{ color, fontSize: 12, fontWeight: "700" }}>{label}: {value}</Text>
    </View>
  );
}

export function EmptyState({ icon = "wallet-outline", title, hint, action }: { icon?: keyof typeof Ionicons.glyphMap; title: string; hint?: string; action?: React.ReactNode }) {
  const { c } = useTheme();
  return (
    <View style={{ alignItems: "center", justifyContent: "center", padding: spacing.xl, gap: spacing.sm }}>
      <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: c.brandTertiary, alignItems: "center", justifyContent: "center" }}>
        <Ionicons name={icon} size={32} color={c.brandPrimary} />
      </View>
      <Text style={{ color: c.onSurface, fontSize: 17, fontWeight: "700", marginTop: 8 }}>{title}</Text>
      {hint && <Text style={{ color: c.onSurfaceSecondary, fontSize: 14, textAlign: "center" }}>{hint}</Text>}
      {action && <View style={{ marginTop: spacing.md }}>{action}</View>}
    </View>
  );
}

export function StickyHeader({ title, right, left }: { title: string; right?: React.ReactNode; left?: React.ReactNode }) {
  const { c } = useTheme();
  return (
    <View style={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.md, paddingTop: spacing.sm, backgroundColor: c.surface, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
        {left}
        <Text style={{ color: c.onSurface, fontSize: 28, fontWeight: "800", letterSpacing: -0.5 }}>{title}</Text>
      </View>
      {right}
    </View>
  );
}

export function Row({ left, right, onPress, testID }: { left: React.ReactNode; right?: React.ReactNode; onPress?: () => void; testID?: string }) {
  const { c } = useTheme();
  const content = (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: spacing.md, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.divider }}>
      <View style={{ flex: 1 }}>{left}</View>
      {right}
    </View>
  );
  if (onPress) return <Pressable testID={testID} onPress={onPress}>{content}</Pressable>;
  return <View testID={testID}>{content}</View>;
}
