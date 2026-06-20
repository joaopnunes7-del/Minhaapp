import React, { useState } from "react";
import { ScrollView, View, Text, Pressable, KeyboardAvoidingView, Platform, TextInput } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";

import { useTheme, spacing, radius } from "@/src/theme";

export function FormShell({ title, children, onSave, saving, saveLabel = "Guardar" }: {
  title: string; children: React.ReactNode; onSave: () => void; saving?: boolean; saveLabel?: string;
}) {
  const { c } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: c.surface }}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: spacing.lg, paddingVertical: spacing.sm }}>
          <Pressable testID="form-back" onPress={() => router.back()} hitSlop={12}
            style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: c.surfaceSecondary, alignItems: "center", justifyContent: "center" }}>
            <Ionicons name="chevron-back" size={22} color={c.onSurface} />
          </Pressable>
          <Text style={{ flex: 1, textAlign: "center", color: c.onSurface, fontSize: 17, fontWeight: "700" }}>{title}</Text>
          <View style={{ width: 40 }} />
        </View>
        <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: insets.bottom + 100 }} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
        <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: spacing.lg, paddingBottom: insets.bottom + spacing.md, backgroundColor: c.surface, borderTopWidth: 1, borderTopColor: c.border }}>
          <Pressable testID="form-save" onPress={onSave} disabled={saving}
            style={({ pressed }) => ({
              backgroundColor: c.brandPrimary, borderRadius: radius.lg, paddingVertical: 14,
              alignItems: "center", opacity: saving ? 0.6 : pressed ? 0.85 : 1,
            })}>
            <Text style={{ color: c.onBrandPrimary, fontWeight: "700", fontSize: 16 }}>{saving ? "A guardar…" : saveLabel}</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function Input({ label, value, onChangeText, placeholder, keyboardType, multiline, testID }: {
  label: string; value: string; onChangeText: (v: string) => void;
  placeholder?: string; keyboardType?: "default" | "numeric" | "decimal-pad"; multiline?: boolean; testID?: string;
}) {
  const { c } = useTheme();
  return (
    <View style={{ marginBottom: spacing.md }}>
      <Text style={{ color: c.onSurfaceSecondary, fontSize: 13, fontWeight: "600", marginBottom: 6 }}>{label}</Text>
      <TextInput
        testID={testID}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={c.onSurfaceTertiary}
        keyboardType={keyboardType}
        multiline={multiline}
        style={{
          backgroundColor: c.surfaceSecondary, borderWidth: 1, borderColor: c.border, borderRadius: radius.md,
          paddingHorizontal: spacing.md, paddingVertical: 12, color: c.onSurface, fontSize: 16,
          minHeight: multiline ? 80 : undefined,
        }}
      />
    </View>
  );
}

export function PickerChips<T extends string | number>({ label, value, options, onChange, testID }: {
  label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; testID?: string;
}) {
  const { c } = useTheme();
  return (
    <View style={{ marginBottom: spacing.md }}>
      <Text style={{ color: c.onSurfaceSecondary, fontSize: 13, fontWeight: "600", marginBottom: 6 }}>{label}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {options.map(o => {
          const active = o.value === value;
          return (
            <Pressable key={String(o.value)} testID={`${testID}-${o.value}`} onPress={() => onChange(o.value)}
              style={{
                height: 36, paddingHorizontal: 14, borderRadius: 18,
                backgroundColor: active ? c.brandPrimary : c.surfaceSecondary,
                borderWidth: 1, borderColor: active ? c.brandPrimary : c.border,
                alignItems: "center", justifyContent: "center", flexShrink: 0,
              }}>
              <Text style={{ color: active ? c.onBrandPrimary : c.onSurfaceSecondary, fontWeight: "600", fontSize: 13 }}>{o.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
