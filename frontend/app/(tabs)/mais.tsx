import React from "react";
import { View, Text, ScrollView, Pressable } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";

import { useTheme, spacing, radius } from "@/src/theme";
import { StickyHeader } from "@/src/ui";

type Item = {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  hint: string;
  route: string;
  tone?: string;
};

export default function Mais() {
  const { c } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const sections: { title: string; items: Item[] }[] = [
    {
      title: "Finanças",
      items: [
        { icon: "card", label: "Conta Corrente", hint: "Saldos e movimentos", route: "/(tabs)/financas?chip=corrente" },
        { icon: "wallet", label: "Poupança", hint: "Contas de poupança", route: "/(tabs)/financas?chip=poupanca" },
        { icon: "lock-closed", label: "Depósitos a Prazo", hint: "Vencimento e juros", route: "/(tabs)/financas?chip=prazo" },
        { icon: "swap-vertical", label: "Movimentos", hint: "Receitas e despesas do mês", route: "/(tabs)/financas?chip=movimentos" },
        { icon: "calendar", label: "Planeamento Anual", hint: "Seguros, IUC, revisão", route: "/(tabs)/financas?chip=anual" },
        { icon: "flag", label: "Objetivos", hint: "Metas de poupança", route: "/(tabs)/financas?chip=objetivos" },
      ],
    },
    {
      title: "Veículo",
      items: [
        { icon: "car-sport", label: "Veículos", hint: "Gerir os seus veículos", route: "/(tabs)/garagem?chip=geral" },
        { icon: "construct", label: "Manutenção", hint: "Histórico e estado", route: "/(tabs)/garagem?chip=manutencao" },
        { icon: "water", label: "Combustível", hint: "Consumos e custos", route: "/(tabs)/garagem?chip=combustivel" },
        { icon: "ellipse", label: "Pneus", hint: "Vida útil e desgaste", route: "/(tabs)/garagem?chip=pneus" },
      ],
    },
    {
      title: "Sistema",
      items: [
        { icon: "notifications", label: "Alertas", hint: "Próximos vencimentos", route: "/alertas" },
        { icon: "settings", label: "Definições", hint: "Tema, dados, sobre", route: "/definicoes" },
      ],
    },
  ];

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: c.surface }}>
      <StickyHeader title="Mais" />
      <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: insets.bottom + 100, gap: spacing.xl }}>
        {sections.map(s => (
          <View key={s.title}>
            <Text style={{ color: c.onSurfaceTertiary, fontSize: 12, fontWeight: "700", textTransform: "uppercase", marginBottom: spacing.sm, letterSpacing: 0.5 }}>
              {s.title}
            </Text>
            <View style={{ backgroundColor: c.surfaceSecondary, borderRadius: radius.lg, borderWidth: 1, borderColor: c.border }}>
              {s.items.map((it, i) => (
                <Pressable
                  key={it.label}
                  testID={`mais-${it.label}`}
                  onPress={() => router.push(it.route as any)}
                  style={({ pressed }) => ({
                    flexDirection: "row", alignItems: "center", padding: spacing.md,
                    borderBottomWidth: i < s.items.length - 1 ? 0.5 : 0, borderBottomColor: c.divider,
                    opacity: pressed ? 0.7 : 1,
                  })}
                >
                  <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: c.brandTertiary, alignItems: "center", justifyContent: "center" }}>
                    <Ionicons name={it.icon} size={18} color={c.brandPrimary} />
                  </View>
                  <View style={{ flex: 1, marginLeft: spacing.md }}>
                    <Text style={{ color: c.onSurface, fontSize: 15, fontWeight: "600" }}>{it.label}</Text>
                    <Text style={{ color: c.onSurfaceTertiary, fontSize: 12, marginTop: 2 }}>{it.hint}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={c.onSurfaceTertiary} />
                </Pressable>
              ))}
            </View>
          </View>
        ))}
        <View style={{ alignItems: "center", marginTop: spacing.md }}>
          <Text style={{ color: c.onSurfaceTertiary, fontSize: 12 }}>Saldo+ · v1.1</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
