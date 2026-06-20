import React, { useCallback, useState } from "react";
import { ScrollView, View, Text, RefreshControl, Dimensions, Pressable } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

import { useTheme, spacing, radius } from "@/src/theme";
import { api, Vehicle } from "@/src/api";
import { formatEUR, MONTHS_PT_SHORT, currentMonthKey } from "@/src/format";
import { Card, SectionTitle, EmptyState, StickyHeader } from "@/src/ui";

type MonthRow = { month: string; income: number; expense: number };
type CatRow = { category: string; total: number };
type VehReport = {
  fuel_total: number; fuel_liters: number; maintenance_total: number;
  annual_expenses_total: number; total_year: number;
  consumo_l_100km: number; cost_per_km: number;
  fuel_entries_count: number; maintenance_count: number;
};

const PALETTE = ["#2E5A44", "#D97736", "#488A6A", "#E58E55", "#1F9D55", "#FF9F0A", "#6B6B6D", "#A5D6BE"];

export default function Relatorios() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const [monthly, setMonthly] = useState<MonthRow[]>([]);
  const [cats, setCats] = useState<CatRow[]>([]);
  const [vehReport, setVehReport] = useState<VehReport | null>(null);
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [loading, setLoading] = useState(false);
  const [scope, setScope] = useState<"mes" | "ano">("ano");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const year = new Date().getFullYear();
      const m = await api.get<MonthRow[]>(`/reports/monthly?year=${year}`);
      setMonthly(m);
      const mk = scope === "mes" ? currentMonthKey() : "";
      const cat = await api.get<CatRow[]>(`/reports/expenses-by-category${mk ? `?month=${mk}` : ""}`);
      setCats(cat);
      const vs = await api.get<Vehicle[]>("/vehicles");
      if (vs[0]) {
        setVehicle(vs[0]);
        const r = await api.get<VehReport>(`/reports/vehicle/${vs[0].id}`);
        setVehReport(r);
      } else { setVehicle(null); setVehReport(null); }
    } finally { setLoading(false); }
  }, [scope]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const maxMonth = Math.max(1, ...monthly.flatMap(m => [m.income, m.expense]));
  const totalCats = cats.reduce((s, x) => s + x.total, 0) || 1;
  const width = Dimensions.get("window").width - spacing.lg * 2 - spacing.lg * 2;
  const barWidth = width / 12 - 2;

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: c.surface }}>
      <StickyHeader title="Relatórios" />

      <View style={{ height: 56, justifyContent: "center" }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingHorizontal: spacing.lg, alignItems: "center" }}>
          {(["mes", "ano"] as const).map(k => (
            <Pressable key={k} testID={`scope-${k}`} onPress={() => setScope(k)}
              style={{
                height: 36, paddingHorizontal: 14, borderRadius: 18,
                backgroundColor: scope === k ? c.brandPrimary : c.surfaceSecondary,
                borderWidth: 1, borderColor: scope === k ? c.brandPrimary : c.border,
                alignItems: "center", justifyContent: "center", flexShrink: 0,
              }}>
              <Text style={{ color: scope === k ? c.onBrandPrimary : c.onSurfaceSecondary, fontWeight: "600", fontSize: 13 }}>
                {k === "mes" ? "Este Mês" : "Ano Atual"}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 100 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={c.brandPrimary} />}
      >
        {/* Receitas vs Despesas */}
        <SectionTitle>Receitas vs Despesas ({new Date().getFullYear()})</SectionTitle>
        <View style={{ paddingHorizontal: spacing.lg }}>
          <Card>
            <View style={{ height: 180, flexDirection: "row", alignItems: "flex-end", gap: 2, paddingTop: spacing.md }}>
              {monthly.map((m, i) => {
                const incH = (m.income / maxMonth) * 150;
                const expH = (m.expense / maxMonth) * 150;
                return (
                  <View key={i} style={{ flex: 1, alignItems: "center", gap: 1 }}>
                    <View style={{ flexDirection: "row", alignItems: "flex-end", height: 150, gap: 1 }}>
                      <View style={{ width: barWidth / 2, height: incH, backgroundColor: c.success, borderTopLeftRadius: 3, borderTopRightRadius: 3 }} />
                      <View style={{ width: barWidth / 2, height: expH, backgroundColor: c.error, borderTopLeftRadius: 3, borderTopRightRadius: 3 }} />
                    </View>
                    <Text style={{ color: c.onSurfaceTertiary, fontSize: 9, marginTop: 4 }}>{MONTHS_PT_SHORT[i].slice(0, 1)}</Text>
                  </View>
                );
              })}
            </View>
            <View style={{ flexDirection: "row", gap: spacing.lg, marginTop: spacing.md }}>
              <Legend color={c.success} label="Receitas" />
              <Legend color={c.error} label="Despesas" />
            </View>
          </Card>
        </View>

        {/* Despesas por categoria */}
        <SectionTitle>Despesas por Categoria</SectionTitle>
        <View style={{ paddingHorizontal: spacing.lg }}>
          <Card>
            {cats.length === 0 ? (
              <EmptyState icon="pie-chart-outline" title="Sem dados" hint="Registe despesas para ver gráficos." />
            ) : cats.map((cat, i) => {
              const pct = (cat.total / totalCats) * 100;
              return (
                <View key={cat.category} style={{ paddingVertical: 8 }}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 4 }}>
                    <Text style={{ color: c.onSurface, fontWeight: "600" }}>{cat.category}</Text>
                    <Text style={{ color: c.onSurface, fontWeight: "700" }}>{formatEUR(cat.total)}</Text>
                  </View>
                  <View style={{ height: 8, backgroundColor: c.surfaceTertiary, borderRadius: 4, overflow: "hidden" }}>
                    <View style={{ width: `${pct}%`, height: "100%", backgroundColor: PALETTE[i % PALETTE.length] }} />
                  </View>
                  <Text style={{ color: c.onSurfaceTertiary, fontSize: 11, marginTop: 4 }}>{pct.toFixed(1)}%</Text>
                </View>
              );
            })}
          </Card>
        </View>

        {/* Vehicle annual cost */}
        {vehicle && vehReport && (
          <>
            <SectionTitle>Automóvel · {vehicle.brand} {vehicle.model}</SectionTitle>
            <View style={{ paddingHorizontal: spacing.lg }}>
              <Card>
                <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: spacing.md }}>
                  <View>
                    <Text style={{ color: c.onSurfaceSecondary, fontSize: 12, fontWeight: "600" }}>Custo total ({new Date().getFullYear()})</Text>
                    <Text style={{ color: c.brandPrimary, fontSize: 28, fontWeight: "800", marginTop: 2 }}>{formatEUR(vehReport.total_year)}</Text>
                  </View>
                  <View style={{ alignItems: "flex-end" }}>
                    <Text style={{ color: c.onSurfaceTertiary, fontSize: 12 }}>Consumo</Text>
                    <Text style={{ color: c.onSurface, fontSize: 16, fontWeight: "700" }}>{vehReport.consumo_l_100km.toFixed(1)} l/100km</Text>
                    <Text style={{ color: c.onSurfaceTertiary, fontSize: 12, marginTop: 4 }}>Custo/km</Text>
                    <Text style={{ color: c.onSurface, fontSize: 16, fontWeight: "700" }}>{formatEUR(vehReport.cost_per_km)}</Text>
                  </View>
                </View>
                <View style={{ height: 1, backgroundColor: c.divider, marginVertical: spacing.sm }} />
                <BreakdownRow label="Combustível" value={vehReport.fuel_total} color={c.brandSecondary} />
                <BreakdownRow label="Manutenção" value={vehReport.maintenance_total} color={c.warning} />
                <BreakdownRow label="Despesas Anuais (Seguro, IUC, etc)" value={vehReport.annual_expenses_total} color={c.brandPrimary} />
              </Card>
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color }} />
      <Text style={{ color: c.onSurfaceSecondary, fontSize: 12 }}>{label}</Text>
    </View>
  );
}

function BreakdownRow({ label, value, color }: { label: string; value: number; color: string }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 6 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} />
        <Text style={{ color: c.onSurface, fontSize: 14 }}>{label}</Text>
      </View>
      <Text style={{ color: c.onSurface, fontWeight: "700" }}>{formatEUR(value)}</Text>
    </View>
  );
}
