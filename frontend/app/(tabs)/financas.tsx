import React, { useCallback, useState } from "react";
import { ScrollView, View, Text, RefreshControl, Pressable } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";

import { useTheme, spacing, radius } from "@/src/theme";
import { api, Account, Transaction, AnnualExpense, Goal } from "@/src/api";
import { formatEUR, MONTHS_PT_SHORT, formatDatePT, currentMonthKey } from "@/src/format";
import { Card, SectionTitle, EmptyState, PrimaryButton, ProgressBar, Row, StickyHeader } from "@/src/ui";

type TabKey = "contas" | "movimentos" | "anual" | "objetivos";

export default function Financas() {
  const { c } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<TabKey>("contas");

  const [accounts, setAccounts] = useState<Account[]>([]);
  const [txs, setTxs] = useState<Transaction[]>([]);
  const [annuals, setAnnuals] = useState<AnnualExpense[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [a, t, an, g] = await Promise.all([
        api.get<Account[]>("/accounts"),
        api.get<Transaction[]>(`/transactions?month=${currentMonthKey()}`),
        api.get<AnnualExpense[]>("/annual-expenses"),
        api.get<Goal[]>("/goals"),
      ]);
      setAccounts(a); setTxs(t); setAnnuals(an); setGoals(g);
    } finally { setLoading(false); }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: c.surface }}>
      <StickyHeader title="Finanças" right={
        <Pressable testID="add-finance" onPress={() => router.push(addRouteFor(tab))}>
          <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: c.brandPrimary, alignItems: "center", justifyContent: "center" }}>
            <Ionicons name="add" size={22} color={c.onBrandPrimary} />
          </View>
        </Pressable>
      } />

      {/* Filter chip row (horizontal, no wrap) */}
      <View style={{ height: 56, justifyContent: "center" }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingHorizontal: spacing.lg, alignItems: "center" }}>
          {([
            { k: "contas", label: "Contas", icon: "card" },
            { k: "movimentos", label: "Movimentos", icon: "swap-vertical" },
            { k: "anual", label: "Planeamento Anual", icon: "calendar" },
            { k: "objetivos", label: "Objetivos", icon: "flag" },
          ] as const).map(item => (
            <Pressable
              key={item.k}
              testID={`chip-${item.k}`}
              onPress={() => setTab(item.k)}
              style={{
                height: 36,
                paddingHorizontal: 14,
                borderRadius: 18,
                backgroundColor: tab === item.k ? c.brandPrimary : c.surfaceSecondary,
                borderWidth: 1,
                borderColor: tab === item.k ? c.brandPrimary : c.border,
                flexDirection: "row",
                alignItems: "center",
                gap: 6,
                flexShrink: 0,
              }}>
              <Ionicons name={item.icon as any} size={14} color={tab === item.k ? c.onBrandPrimary : c.onSurfaceSecondary} />
              <Text style={{ color: tab === item.k ? c.onBrandPrimary : c.onSurfaceSecondary, fontWeight: "600", fontSize: 13 }}>{item.label}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 100, paddingTop: spacing.sm }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={c.brandPrimary} />}
      >
        {tab === "contas" && (
          <View style={{ paddingHorizontal: spacing.lg }}>
            {accounts.length === 0 ? (
              <Card><EmptyState icon="card-outline" title="Sem contas"
                hint="Adicione a sua primeira conta corrente ou poupança."
                action={<PrimaryButton title="Adicionar Conta" icon="add" testID="add-conta" onPress={() => router.push("/nova-conta")} />} /></Card>
            ) : accounts.map(a => (
              <View key={a.id} style={{ backgroundColor: c.surfaceSecondary, borderRadius: radius.lg, padding: spacing.lg, borderWidth: 1, borderColor: c.border, marginBottom: spacing.md }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: c.onSurfaceSecondary, fontSize: 12, fontWeight: "600", textTransform: "uppercase" }}>
                      {a.type === "corrente" ? "Conta Corrente" : "Poupança"}
                    </Text>
                    <Text style={{ color: c.onSurface, fontSize: 17, fontWeight: "700", marginTop: 2 }}>{a.name}</Text>
                    {!!a.bank && <Text style={{ color: c.onSurfaceTertiary, fontSize: 13, marginTop: 2 }}>{a.bank}</Text>}
                  </View>
                  <Text style={{ color: c.onSurface, fontSize: 22, fontWeight: "800" }}>{formatEUR(a.balance)}</Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {tab === "movimentos" && (
          <View style={{ paddingHorizontal: spacing.lg }}>
            <Card>
              {txs.length === 0 ? (
                <EmptyState icon="swap-vertical-outline" title="Sem movimentos este mês" hint="Adicione receitas e despesas para acompanhar." />
              ) : txs.map(t => (
                <Row key={t.id}
                  left={
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                      <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: (t.type === "income" ? c.success : c.error) + "22", alignItems: "center", justifyContent: "center" }}>
                        <Ionicons name={t.type === "income" ? "arrow-down" : "arrow-up"} size={16} color={t.type === "income" ? c.success : c.error} />
                      </View>
                      <View>
                        <Text style={{ color: c.onSurface, fontWeight: "600" }}>{t.category}</Text>
                        <Text style={{ color: c.onSurfaceTertiary, fontSize: 12, marginTop: 2 }}>
                          {formatDatePT(t.date)}{t.description ? ` · ${t.description}` : ""}
                        </Text>
                      </View>
                    </View>
                  }
                  right={<Text style={{ color: t.type === "income" ? c.success : c.error, fontWeight: "700" }}>
                    {t.type === "income" ? "+" : "−"}{formatEUR(t.amount)}
                  </Text>}
                />
              ))}
            </Card>
          </View>
        )}

        {tab === "anual" && (
          <View style={{ paddingHorizontal: spacing.lg }}>
            <Card style={{ marginBottom: spacing.md }}>
              <Text style={{ color: c.onSurfaceSecondary, fontSize: 13, fontWeight: "600" }}>Reserva mensal necessária</Text>
              <Text style={{ color: c.brandPrimary, fontSize: 28, fontWeight: "800", marginTop: 4 }}>
                {formatEUR(annuals.reduce((s, a) => s + a.amount, 0) / 12)}
              </Text>
              <Text style={{ color: c.onSurfaceTertiary, fontSize: 12, marginTop: 4 }}>
                Total anual: {formatEUR(annuals.reduce((s, a) => s + a.amount, 0))}
              </Text>
            </Card>
            <Card>
              {annuals.length === 0 ? (
                <EmptyState icon="calendar-outline" title="Sem despesas anuais"
                  hint="Adicione seguros, IUC, revisão, etc."
                  action={<PrimaryButton title="Adicionar" icon="add" testID="add-anual" onPress={() => router.push("/nova-despesa-anual")} />} />
              ) : annuals.map(a => (
                <Row key={a.id}
                  left={
                    <View>
                      <Text style={{ color: c.onSurface, fontWeight: "600" }}>{a.name}</Text>
                      <Text style={{ color: c.onSurfaceTertiary, fontSize: 12, marginTop: 2 }}>
                        {a.day} de {MONTHS_PT_SHORT[a.month - 1]}{a.category ? ` · ${a.category}` : ""}
                      </Text>
                    </View>
                  }
                  right={<Text style={{ color: c.onSurface, fontWeight: "700" }}>{formatEUR(a.amount)}</Text>}
                />
              ))}
            </Card>
          </View>
        )}

        {tab === "objetivos" && (
          <View style={{ paddingHorizontal: spacing.lg }}>
            {goals.length === 0 ? (
              <Card><EmptyState icon="flag-outline" title="Sem objetivos"
                hint="Defina objetivos de poupança."
                action={<PrimaryButton title="Criar Objetivo" icon="add" testID="add-objetivo" onPress={() => router.push("/novo-objetivo")} />} /></Card>
            ) : goals.map(g => {
              const pct = Math.min(100, (g.current_amount / g.target_amount) * 100);
              return (
                <View key={g.id} style={{ backgroundColor: c.surfaceSecondary, borderRadius: radius.lg, padding: spacing.lg, borderWidth: 1, borderColor: c.border, marginBottom: spacing.md }}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                    <Text style={{ color: c.onSurface, fontSize: 16, fontWeight: "700" }}>{g.name}</Text>
                    <Text style={{ color: c.brandPrimary, fontSize: 16, fontWeight: "800" }}>{pct.toFixed(0)}%</Text>
                  </View>
                  <Text style={{ color: c.onSurfaceSecondary, fontSize: 13, marginTop: 4 }}>
                    {formatEUR(g.current_amount)} de {formatEUR(g.target_amount)}
                  </Text>
                  <View style={{ marginTop: spacing.md }}>
                    <ProgressBar value={pct} tone="brand" />
                  </View>
                  <Text style={{ color: c.onSurfaceTertiary, fontSize: 12, marginTop: 8 }}>
                    Falta {formatEUR(Math.max(0, g.target_amount - g.current_amount))}
                    {g.monthly_contribution > 0 ? ` · ${formatEUR(g.monthly_contribution)}/mês` : ""}
                  </Text>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function addRouteFor(tab: TabKey): any {
  switch (tab) {
    case "contas": return "/nova-conta";
    case "movimentos": return "/nova-despesa";
    case "anual": return "/nova-despesa-anual";
    case "objetivos": return "/novo-objetivo";
  }
}
