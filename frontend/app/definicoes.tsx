import React, { useState } from "react";
import { View, Text, Pressable, ScrollView, Modal } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";

import { useTheme, spacing, radius, ThemeMode } from "@/src/theme";
import { api } from "@/src/api";
import { Card } from "@/src/ui";

export default function Definicoes() {
  const { c, mode, setMode } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [clearing, setClearing] = useState(false);
  const [confirm, setConfirm] = useState(false);

  const clearAll = async () => {
    setClearing(true);
    try { await api.post("/reset"); setConfirm(false); router.back(); }
    finally { setClearing(false); }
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
          <Pressable testID="clear-data" onPress={() => setConfirm(true)} disabled={clearing}
            style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 12 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <Ionicons name="trash" size={20} color={c.error} />
              <View>
                <Text style={{ color: c.error, fontSize: 15, fontWeight: "600" }}>Limpar todos os dados</Text>
                <Text style={{ color: c.onSurfaceTertiary, fontSize: 12, marginTop: 2 }}>Repõe a app a zeros</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color={c.onSurfaceTertiary} />
          </Pressable>
        </Card>

        <Card>
          <Text style={{ color: c.onSurface, fontSize: 16, fontWeight: "700", marginBottom: 4 }}>Sobre</Text>
          <Text style={{ color: c.onSurfaceSecondary, fontSize: 13 }}>Saldo+ · v1.2</Text>
          <Text style={{ color: c.onSurfaceTertiary, fontSize: 12, marginTop: 4 }}>Gestão financeira pessoal e gestão automóvel.</Text>
        </Card>
      </ScrollView>

      <Modal transparent visible={confirm} animationType="fade" onRequestClose={() => setConfirm(false)}>
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "center", padding: spacing.xl }}>
          <View style={{ backgroundColor: c.surface, borderRadius: radius.lg, padding: spacing.xl }}>
            <Text style={{ color: c.onSurface, fontSize: 18, fontWeight: "800" }}>Limpar todos os dados?</Text>
            <Text style={{ color: c.onSurfaceSecondary, fontSize: 14, marginTop: spacing.sm, lineHeight: 20 }}>
              Esta ação apaga todas as contas, movimentos, objetivos, veículos, manutenções, pneus e abastecimentos. Não pode ser revertida.
            </Text>
            <View style={{ flexDirection: "row", gap: spacing.md, marginTop: spacing.xl }}>
              <Pressable testID="confirm-cancel" onPress={() => setConfirm(false)} style={({ pressed }) => ({
                flex: 1, paddingVertical: 12, borderRadius: radius.md,
                backgroundColor: c.surfaceSecondary, alignItems: "center", opacity: pressed ? 0.8 : 1,
              })}>
                <Text style={{ color: c.onSurface, fontWeight: "700" }}>Cancelar</Text>
              </Pressable>
              <Pressable testID="confirm-clear" onPress={clearAll} disabled={clearing} style={({ pressed }) => ({
                flex: 1, paddingVertical: 12, borderRadius: radius.md,
                backgroundColor: c.error, alignItems: "center", opacity: clearing ? 0.6 : pressed ? 0.85 : 1,
              })}>
                <Text style={{ color: "#fff", fontWeight: "700" }}>{clearing ? "A limpar…" : "Limpar"}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
