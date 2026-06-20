import React, { useCallback, useMemo, useState } from "react";
import { ScrollView, View, Text, RefreshControl, Pressable } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";

import { useTheme, spacing, radius } from "@/src/theme";
import { api, Account, AnnualExpense, Vehicle, MaintenanceRecord, Tire, Dashboard } from "@/src/api";
import { formatEUR, formatDatePT, formatKm, COMPONENTS_PT } from "@/src/format";
import { Card, EmptyState, StickyHeader } from "@/src/ui";

type Alert = {
  id: string;
  type: "anual" | "manutencao" | "pneu" | "prazo";
  title: string;
  subtitle: string;
  severity: "info" | "warn" | "danger";
  icon: keyof typeof Ionicons.glyphMap;
  amount?: number;
};

export default function Alertas() {
  const { c } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(false);
  const [alerts, setAlerts] = useState<Alert[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [dash, accounts, vehicles] = await Promise.all([
        api.get<Dashboard>("/dashboard"),
        api.get<Account[]>("/accounts"),
        api.get<Vehicle[]>("/vehicles"),
      ]);
      const out: Alert[] = [];

      // Annual expenses upcoming
      dash.upcoming_expenses.forEach(e => {
        const sev: Alert["severity"] = e.days_left <= 7 ? "danger" : e.days_left <= 30 ? "warn" : "info";
        out.push({
          id: `an-${e.id}`, type: "anual",
          title: e.name,
          subtitle: `${formatDatePT(e.date)} · ${e.days_left <= 0 ? "vence hoje" : `em ${e.days_left} dias`}`,
          severity: sev, icon: "calendar", amount: e.amount,
        });
      });

      // Term deposits maturing
      accounts.filter(a => a.type === "prazo" && a.maturity_date).forEach(a => {
        const md = new Date(a.maturity_date!);
        const daysLeft = Math.ceil((md.getTime() - Date.now()) / 86400000);
        if (daysLeft <= 180 && daysLeft >= 0) {
          out.push({
            id: `dp-${a.id}`, type: "prazo",
            title: `Vencimento DP · ${a.name}`,
            subtitle: `${formatDatePT(a.maturity_date!)} · em ${daysLeft} dias`,
            severity: daysLeft <= 30 ? "warn" : "info",
            icon: "lock-closed", amount: a.balance,
          });
        }
      });

      // Vehicle maintenance + tires
      for (const v of vehicles) {
        const [maint, tires] = await Promise.all([
          api.get<MaintenanceRecord[]>(`/maintenance?vehicle_id=${v.id}`),
          api.get<Tire[]>(`/tires?vehicle_id=${v.id}`),
        ]);
        // latest by component
        const latest = new Map<string, MaintenanceRecord>();
        maint.forEach(m => {
          const ex = latest.get(m.component);
          if (!ex || m.km > ex.km) latest.set(m.component, m);
        });
        latest.forEach((m, comp) => {
          if (!m.lifespan_km) return;
          const used = Math.max(0, v.current_km - m.km);
          const pct = ((m.lifespan_km - used) / m.lifespan_km) * 100;
          if (pct <= 25) {
            out.push({
              id: `m-${m.id}`, type: "manutencao",
              title: `${COMPONENTS_PT[comp] || comp} · ${v.brand} ${v.model}`,
              subtitle: pct <= 0 ? "Substituição necessária" : `${pct.toFixed(0)}% · faltam ${formatKm(m.lifespan_km - used)}`,
              severity: pct <= 0 ? "danger" : pct <= 10 ? "danger" : "warn",
              icon: "construct",
            });
          }
        });
        tires.forEach(t => {
          const used = Math.max(0, v.current_km - t.install_km);
          const pct = ((t.lifespan_km - used) / t.lifespan_km) * 100;
          if (pct <= 25) {
            out.push({
              id: `t-${t.id}`, type: "pneu",
              title: `Pneus ${t.brand} ${t.model}`,
              subtitle: pct <= 0 ? "Necessitam substituição" : `${pct.toFixed(0)}% restantes`,
              severity: pct <= 0 ? "danger" : pct <= 10 ? "danger" : "warn",
              icon: "ellipse",
            });
          }
        });
      }
      setAlerts(out);
    } finally { setLoading(false); }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const counts = useMemo(() => ({
    danger: alerts.filter(a => a.severity === "danger").length,
    warn: alerts.filter(a => a.severity === "warn").length,
    info: alerts.filter(a => a.severity === "info").length,
  }), [alerts]);

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: c.surface }}>
      <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: spacing.lg, paddingVertical: spacing.sm }}>
        <Pressable testID="alerts-back" onPress={() => router.back()} hitSlop={12}
          style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: c.surfaceSecondary, alignItems: "center", justifyContent: "center" }}>
          <Ionicons name="chevron-back" size={22} color={c.onSurface} />
        </Pressable>
        <Text style={{ flex: 1, textAlign: "center", color: c.onSurface, fontSize: 17, fontWeight: "700" }}>Alertas</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: insets.bottom + 24 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={c.brandPrimary} />}
      >
        <View style={{ flexDirection: "row", gap: spacing.md, marginBottom: spacing.lg }}>
          <Pill label="Urgentes" value={counts.danger} tone={c.error} />
          <Pill label="Em breve" value={counts.warn} tone={c.warning} />
          <Pill label="Info" value={counts.info} tone={c.brandPrimary} />
        </View>

        {alerts.length === 0 ? (
          <Card>
            <EmptyState icon="checkmark-done-circle-outline" title="Tudo em dia"
              hint="Sem alertas urgentes neste momento." />
          </Card>
        ) : (
          <View style={{ gap: spacing.sm }}>
            {alerts.map(a => {
              const tone = a.severity === "danger" ? c.error : a.severity === "warn" ? c.warning : c.brandPrimary;
              return (
                <View key={a.id} style={{
                  flexDirection: "row", alignItems: "center", gap: spacing.md,
                  backgroundColor: c.surfaceSecondary, borderRadius: radius.lg, padding: spacing.md,
                  borderWidth: 1, borderColor: c.border, borderLeftWidth: 3, borderLeftColor: tone,
                }}>
                  <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: tone + "22", alignItems: "center", justifyContent: "center" }}>
                    <Ionicons name={a.icon} size={18} color={tone} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: c.onSurface, fontSize: 14, fontWeight: "700" }}>{a.title}</Text>
                    <Text style={{ color: c.onSurfaceTertiary, fontSize: 12, marginTop: 2 }}>{a.subtitle}</Text>
                  </View>
                  {a.amount != null && (
                    <Text style={{ color: c.onSurface, fontSize: 14, fontWeight: "700" }}>{formatEUR(a.amount)}</Text>
                  )}
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function Pill({ label, value, tone }: { label: string; value: number; tone: string }) {
  const { c } = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: c.surfaceSecondary, borderRadius: radius.md, padding: spacing.md, borderWidth: 1, borderColor: c.border }}>
      <Text style={{ color: tone, fontSize: 24, fontWeight: "800" }}>{value}</Text>
      <Text style={{ color: c.onSurfaceTertiary, fontSize: 11, fontWeight: "600", marginTop: 2, textTransform: "uppercase" }}>{label}</Text>
    </View>
  );
}
