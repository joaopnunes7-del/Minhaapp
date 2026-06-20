import React, { useCallback, useState } from "react";
import { ScrollView, View, Text, RefreshControl, Pressable, StyleSheet } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect, useRouter } from "expo-router";

import { useTheme, spacing, radius } from "@/src/theme";
import { api, Dashboard } from "@/src/api";
import { formatEUR, MONTHS_PT, formatDatePT } from "@/src/format";
import { Card, SectionTitle, EmptyState, PrimaryButton, Row } from "@/src/ui";

export default function Inicio() {
  const { c, isDark } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [data, setData] = useState<Dashboard | null>(null);
  const [loading, setLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const d = await api.get<Dashboard>("/dashboard");
      setData(d);
    } catch (e) {
      console.warn(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const handleSeed = async () => {
    setSeeding(true);
    try { await api.post("/seed-demo"); await load(); }
    finally { setSeeding(false); }
  };

  const now = new Date();
  const monthLabel = `${MONTHS_PT[now.getMonth()]} ${now.getFullYear()}`;
  const isEmpty = !data || data.patrimonio === 0 && data.receitas_mes === 0 && data.despesas_mes === 0;

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: c.surface }}>
      <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.md, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <View>
          <Text style={{ color: c.onSurfaceSecondary, fontSize: 13, fontWeight: "600" }}>Olá 👋</Text>
          <Text style={{ color: c.onSurface, fontSize: 28, fontWeight: "800", letterSpacing: -0.5 }}>Saldo+</Text>
        </View>
        <Pressable testID="open-settings" onPress={() => router.push("/definicoes")} hitSlop={10}>
          <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: c.surfaceSecondary, alignItems: "center", justifyContent: "center" }}>
            <Ionicons name="settings-outline" size={20} color={c.onSurface} />
          </View>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 100 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={c.brandPrimary} />}
      >
        {/* HERO: Patrimonio */}
        <View style={{ paddingHorizontal: spacing.lg }}>
          <LinearGradient
            colors={isDark ? ["#1F3A2C", "#0F1E16"] : ["#2E5A44", "#1C382A"]}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
            style={{ borderRadius: radius.lg, padding: spacing.xl }}
          >
            <Text style={{ color: "rgba(255,255,255,0.75)", fontSize: 13, fontWeight: "600" }}>Património Total</Text>
            <Text testID="patrimonio-total" style={{ color: "#fff", fontSize: 38, fontWeight: "800", marginTop: 4, letterSpacing: -1 }}>
              {formatEUR(data?.patrimonio || 0)}
            </Text>
            <View style={{ flexDirection: "row", marginTop: spacing.lg, gap: spacing.md }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: "rgba(255,255,255,0.65)", fontSize: 11, fontWeight: "600", textTransform: "uppercase" }}>Corrente</Text>
                <Text style={{ color: "#fff", fontSize: 15, fontWeight: "700", marginTop: 2 }}>{formatEUR(data?.corrente_total || 0)}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: "rgba(255,255,255,0.65)", fontSize: 11, fontWeight: "600", textTransform: "uppercase" }}>Poupança</Text>
                <Text style={{ color: "#fff", fontSize: 15, fontWeight: "700", marginTop: 2 }}>{formatEUR(data?.poupanca_total || 0)}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: "rgba(255,255,255,0.65)", fontSize: 11, fontWeight: "600", textTransform: "uppercase" }}>A Prazo</Text>
                <Text style={{ color: "#fff", fontSize: 15, fontWeight: "700", marginTop: 2 }}>{formatEUR(data?.prazo_total || 0)}</Text>
              </View>
            </View>
          </LinearGradient>
        </View>

        {/* Quick actions */}
        <View style={{ flexDirection: "row", gap: spacing.md, paddingHorizontal: spacing.lg, marginTop: spacing.lg }}>
          <QuickAction icon="trending-up" label="Receita" tone={c.success} onPress={() => router.push("/nova-receita")} testID="qa-income" />
          <QuickAction icon="trending-down" label="Despesa" tone={c.error} onPress={() => router.push("/nova-despesa")} testID="qa-expense" />
          <QuickAction icon="water" label="Combustível" tone={c.brandSecondary} onPress={() => router.push("/novo-abastecimento")} testID="qa-fuel" />
        </View>

        {/* Estado mês */}
        <SectionTitle>Estado de {monthLabel}</SectionTitle>
        <View style={{ paddingHorizontal: spacing.lg }}>
          <Card>
            <MonthRow label="Receitas" value={data?.receitas_mes || 0} color={c.success} />
            <MonthRow label="Despesas" value={data?.despesas_mes || 0} color={c.error} negative />
            <MonthRow label="Reserva anual mensal" value={data?.reserva_mensal || 0} color={c.warning} negative />
            <MonthRow label="Objetivo poupança" value={data?.objetivo_poupanca_mensal || 0} color={c.brandSecondary} negative />
            <View style={{ height: 1, backgroundColor: c.divider, marginVertical: spacing.md }} />
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={{ color: c.onSurface, fontSize: 15, fontWeight: "700" }}>Disponível para gastar</Text>
              <Text testID="disponivel" style={{ color: (data?.disponivel || 0) >= 0 ? c.success : c.error, fontSize: 20, fontWeight: "800" }}>
                {formatEUR(data?.disponivel || 0)}
              </Text>
            </View>
          </Card>
        </View>

        {/* Próximas despesas */}
        <SectionTitle>Próximas Despesas Anuais</SectionTitle>
        <View style={{ paddingHorizontal: spacing.lg }}>
          <Card>
            {!data?.upcoming_expenses?.length ? (
              <Text style={{ color: c.onSurfaceSecondary, fontSize: 14, padding: spacing.sm }}>
                Sem despesas próximas. Adicione em Finanças → Planeamento Anual.
              </Text>
            ) : (
              data.upcoming_expenses.map((e, i) => (
                <Row key={e.id}
                  left={
                    <View>
                      <Text style={{ color: c.onSurface, fontSize: 15, fontWeight: "600" }}>{e.name}</Text>
                      <Text style={{ color: c.onSurfaceSecondary, fontSize: 12, marginTop: 2 }}>
                        {formatDatePT(e.date)} · {e.days_left <= 0 ? "vence hoje" : `em ${e.days_left} dias`}
                      </Text>
                    </View>
                  }
                  right={<Text style={{ color: c.onSurface, fontSize: 15, fontWeight: "700" }}>{formatEUR(e.amount)}</Text>}
                />
              ))
            )}
          </Card>
        </View>

        {isEmpty && (
          <View style={{ marginTop: spacing.xl, paddingHorizontal: spacing.lg }}>
            <Card>
              <EmptyState
                icon="rocket-outline"
                title="Começar com dados demo"
                hint="Carregue dados de exemplo para explorar a app rapidamente."
                action={<PrimaryButton testID="seed-btn" title={seeding ? "A carregar…" : "Carregar dados demo"} icon="cloud-download-outline" loading={seeding} onPress={handleSeed} />}
              />
            </Card>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function MonthRow({ label, value, color, negative }: { label: string; value: number; color: string; negative?: boolean }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 6 }}>
      <Text style={{ color: c.onSurfaceSecondary, fontSize: 14 }}>{label}</Text>
      <Text style={{ color, fontSize: 15, fontWeight: "700" }}>{negative && value > 0 ? "−" : ""}{formatEUR(value)}</Text>
    </View>
  );
}

function QuickAction({ icon, label, tone, onPress, testID }: { icon: keyof typeof Ionicons.glyphMap; label: string; tone: string; onPress: () => void; testID?: string }) {
  const { c } = useTheme();
  return (
    <Pressable testID={testID} onPress={onPress} style={({ pressed }) => ({ flex: 1, opacity: pressed ? 0.8 : 1 })}>
      <View style={{ backgroundColor: c.surfaceSecondary, borderRadius: radius.lg, padding: spacing.md, alignItems: "center", borderWidth: 1, borderColor: c.border }}>
        <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: tone + "22", alignItems: "center", justifyContent: "center" }}>
          <Ionicons name={icon} size={20} color={tone} />
        </View>
        <Text style={{ color: c.onSurface, fontSize: 13, fontWeight: "600", marginTop: 6 }}>{label}</Text>
      </View>
    </Pressable>
  );
}
