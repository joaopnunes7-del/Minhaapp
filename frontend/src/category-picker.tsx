import React, { useEffect, useState } from "react";
import { View, Pressable, Text, ScrollView } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { useTheme, spacing, radius } from "@/src/theme";
import { Input } from "@/src/form";

/**
 * Category picker with default options + user-created ones from backend.
 * If user picks "+ Nova", a text input appears to type a custom category name.
 */
export function CategoryPicker({
  label, value, onChange, defaults, dynamic, testID,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  defaults: string[];
  dynamic: string[]; // categories already used (from backend)
  testID: string;
}) {
  const { c } = useTheme();
  // merge unique: defaults first, then any dynamic not in defaults
  const merged: string[] = [
    ...defaults,
    ...dynamic.filter(d => !defaults.includes(d)),
  ];
  const [customMode, setCustomMode] = useState(false);
  const [custom, setCustom] = useState("");

  useEffect(() => {
    // If current value isn't in the list, switch to custom mode
    if (value && !merged.includes(value) && !customMode) {
      setCustom(value);
      setCustomMode(true);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <View style={{ marginBottom: spacing.md }}>
      <Text style={{ color: c.onSurfaceSecondary, fontSize: 13, fontWeight: "600", marginBottom: 6 }}>{label}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {merged.map(opt => {
          const active = !customMode && opt === value;
          return (
            <Pressable key={opt} testID={`${testID}-${opt}`} onPress={() => { setCustomMode(false); onChange(opt); }}
              style={{
                height: 36, paddingHorizontal: 14, borderRadius: 18,
                backgroundColor: active ? c.brandPrimary : c.surfaceSecondary,
                borderWidth: 1, borderColor: active ? c.brandPrimary : c.border,
                alignItems: "center", justifyContent: "center", flexShrink: 0,
              }}>
              <Text style={{ color: active ? c.onBrandPrimary : c.onSurfaceSecondary, fontWeight: "600", fontSize: 13 }}>{opt}</Text>
            </Pressable>
          );
        })}
        <Pressable testID={`${testID}-new`} onPress={() => { setCustomMode(true); onChange(custom); }}
          style={{
            height: 36, paddingHorizontal: 14, borderRadius: 18,
            backgroundColor: customMode ? c.brandSecondary : c.surfaceSecondary,
            borderWidth: 1, borderColor: customMode ? c.brandSecondary : c.border,
            borderStyle: customMode ? "solid" : "dashed",
            flexDirection: "row", alignItems: "center", gap: 4, flexShrink: 0,
          }}>
          <Ionicons name="add" size={14} color={customMode ? c.onBrandSecondary : c.onSurfaceSecondary} />
          <Text style={{ color: customMode ? c.onBrandSecondary : c.onSurfaceSecondary, fontWeight: "600", fontSize: 13 }}>Nova</Text>
        </Pressable>
      </ScrollView>
      {customMode && (
        <View style={{ marginTop: spacing.md }}>
          <Input
            label="Nome da nova categoria"
            value={custom}
            onChangeText={(v) => { setCustom(v); onChange(v); }}
            placeholder="Ex: Educação, Pet, Viagens…"
            testID={`${testID}-input`}
          />
        </View>
      )}
    </View>
  );
}
