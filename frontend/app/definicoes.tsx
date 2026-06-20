import React, { useState, useCallback } from "react";
import { View, Text, Pressable, ScrollView, Switch } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter, useFocusEffect } from "expo-router";

import { useTheme, spacing, radius, ThemeMode } from "@/src/theme";
import { api } from "@/src/api";
import { Card } from "@/src/ui";

export default function Definicoes() {
  const { c, mode, setMode } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [seeding, setSeeding] = useState(false);
  const [clearing, setClearing] = useState(false);

  const seedDemo = async () => {
    setSeeding(true);
    try { await api.post("/seed-demo"); router.back(); }
    finally { setSeeding(false); }
  };

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: c.surface }}>
      <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: spacing.lg, paddingVertical: spacing.sm }}>
        <Pressable testID="settings-back" onPress={() => router.back()} hitSlop={12}
          style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: c.surfaceSecondary, alignItems: "center", justifyContent: "center" }}>
          <Ionicons name="chevron-back" size={22} color={c.onSurface} />
        </Pressable>
        <Text style={{ flex: 1, textAlign: "center", color: c.onSurface, fontSize: 17, fontWeight: "700" }}>Definições</Text>
        <View style={{ width: 40 }} />
      </View>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: insets.bottom + 24, gap: spacing.lg }}>
        <Card>
          <Text style={{ color: c.onSurface, fontSize: 16, fontWeight: "700", marginBottom: spacing.md }}>Aparência</Text>
          {(["light", "dark", "system"] as ThemeMode[]).map(m => (
            <Pressable key={m} testID={`theme-${m}`} onPress={() => setMode(m)}
              style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 12 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                <Ionicons name={m === "light" ? "sunny" : m === "dark" ? "moon" : "phone-portrait"} size={20} color={c.onSurfaceSecondary} />
                <Text style={{ color: c.onSurface, fontSize: 15 }}>
                  {m === "light" ? "Tema Claro" : m === "dark" ? "Tema Escuro" : "Sistema"}
                </Text>
              </View>
              {mode === m && <Ionicons name="checkmark-circle" size={22} color={c.brandPrimary} />}
            </Pressable>
          ))}
        </Card>

        <Card>
          <Text style={{ color: c.onSurface, fontSize: 16, fontWeight: "700", marginBottom: spacing.md }}>Dados</Text>
          <Pressable testID="seed-demo" onPress={seedDemo} disabled={seeding}
            style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 12 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <Ionicons name="cloud-download" size={20} color={c.brandPrimary} />
              <Text style={{ color: c.onSurface, fontSize: 15 }}>{seeding ? "A carregar…" : "Carregar dados demo"}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={c.onSurfaceTertiary} />
          </Pressable>
        </Card>

        <Card>
          <Text style={{ color: c.onSurface, fontSize: 16, fontWeight: "700", marginBottom: 4 }}>Sobre</Text>
          <Text style={{ color: c.onSurfaceSecondary, fontSize: 13 }}>Saldo+ · v1.0</Text>
          <Text style={{ color: c.onSurfaceTertiary, fontSize: 12, marginTop: 4 }}>Gestão financeira pessoal e gestão automóvel.</Text>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}
