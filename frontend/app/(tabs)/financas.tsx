import React, { useCallback, useState } from "react";
import { ScrollView, View, Text, RefreshControl, Pressable } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter, useLocalSearchParams } from "expo-router";

import { useTheme, spacing, radius, cardShadow } from "@/src/theme";
import { api, Account, Transaction, AnnualExpense, Goal } from "@/src/api";
import { formatEUR, MONTHS_PT_SHORT, formatDatePT, currentMonthKey } from "@/src/format";
import { Card, EmptyState, PrimaryButton, ProgressBar, Row, StickyHeader } from "@/src/ui";
import { confirm } from "@/src/confirm";

type TabKey = "corrente" | "poupanca" | "prazo" | "movimentos" | "anual" | "objetivos";

const CHIPS: { k: TabKey; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { k: "corrente", label: "Corrente", icon: "card" },
  { k: "poupanca", label: "Poupança", icon: "wallet" },
  { k: "prazo", label: "A Prazo", icon: "lock-closed" },
  { k: "movimentos", label: "Movimentos", icon: "swap-vertical" },
  { k: "anual", label: "Anual", icon: "calendar" },
  { k: "objetivos", label: "Objetivos", icon: "flag" },
];

export default function Financas() {
  const { c } = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ chip?: string }>();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<TabKey>("corrente");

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

  const removeAccount = async (a: Account) => {
    const ok = await confirm({ title: `Eliminar ${a.name}?`, message: "Esta conta e todos os movimentos associados serão apagados.", destructive: true });
    if (!ok) return;
    await api.del(`/accounts/${a.id}`); load();
  };
  const removeTx = async (t: Transaction) => {
    const ok = await confirm({ title: "Eliminar movimento?", message: `${t.category} · ${formatEUR(t.amount)}. Esta ação não pode ser revertida.`, destructive: true });
    if (!ok) return;
    await api.del(`/transactions/${t.id}`); load();
  };
  const removeAnnual = async (a: AnnualExpense) => {
    const ok = await confirm({ title: "Eliminar despesa anual?", message: `${a.name} · ${formatEUR(a.amount)}.`, destructive: true });
    if (!ok) return;
    await api.del(`/annual-expenses/${a.id}`); load();
  };
  const removeGoal = async (g: Goal) => {
    const ok = await confirm({ title: "Eliminar objetivo?", message: `${g.name}. O histórico de contribuições não é afetado.`, destructive: true });
    if (!ok) return;
    await api.del(`/goals/${g.id}`); load();
  };

  useFocusEffect(useCallback(() => {
    load();
    if (params.chip && CHIPS.some(x => x.k === params.chip)) setTab(params.chip as TabKey);
  }, [load, params.chip]));

  const addRoute: Record<TabKey, string> = {
    corrente: "/nova-conta?tipo=corrente",
    poupanca: "/nova-conta?tipo=poupanca",
    prazo: "/nova-conta?tipo=prazo",
    movimentos: "/nova-despesa",
    anual: "/nova-despesa-anual",
    objetivos: "/novo-objetivo",
  };

  const filtered = accounts.filter(a => a.type === tab);

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: c.surface }}>
      <StickyHeader title="Finanças" right={
        <Pressable testID="add-finance" onPress={() => router.push(addRoute[tab] as any)}>
          <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: c.brandPrimary, alignItems: "center", justifyContent: "center" }}>
            <Ionicons name="add" size={22} color={c.onBrandPrimary} />
          </View>
        </Pressable>
      } />

      <View style={{ height: 56, justifyContent: "center" }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingHorizontal: spacing.lg, alignItems: "center" }}>
          {CHIPS.map(item => {
            const active = item.k === tab;
            return (
              <Pressable key={item.k} testID={`chip-${item.k}`} onPress={() => setTab(item.k)}
                style={{
                  height: 36, paddingHorizontal: 14, borderRadius: 18,
                  backgroundColor: active ? c.brandPrimary : c.surfaceSecondary,
                  borderWidth: 1, borderColor: active ? c.brandPrimary : c.border,
                  flexDirection: "row", alignItems: "center", gap: 6, flexShrink: 0,
                }}>
                <Ionicons name={item.icon} size={14} color={active ? c.onBrandPrimary : c.onSurfaceSecondary} />
                <Text style={{ color: active ? c.onBrandPrimary : c.onSurfaceSecondary, fontWeight: "600", fontSize: 13 }}>{item.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 100, paddingTop: spacing.sm }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={c.brandPrimary} />}
      >
        {(tab === "corrente" || tab === "poupanca" || tab === "prazo") && (
          <View style={{ paddingHorizontal: spacing.lg }}>
            {/* total card */}
            <View style={{ backgroundColor: c.brandTertiary, borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.md }}>
              <Text style={{ color: c.onBrandTertiary, fontSize: 12, fontWeight: "700", textTransform: "uppercase" }}>
                Total {tab === "corrente" ? "Corrente" : tab === "poupanca" ? "Poupança" : "A Prazo"}
              </Text>
              <Text style={{ color: c.onBrandTertiary, fontSize: 28, fontWeight: "800", marginTop: 4 }}>
                {formatEUR(filtered.reduce((s, a) => s + a.balance, 0))}
              </Text>
              <Text style={{ color: c.onBrandTertiary, fontSize: 12, marginTop: 4, opacity: 0.7 }}>
                {filtered.length} {filtered.length === 1 ? "conta" : "contas"}
              </Text>
            </View>

            {filtered.length === 0 ? (
              <Card><EmptyState
                icon={tab === "prazo" ? "lock-closed-outline" : tab === "poupanca" ? "wallet-outline" : "card-outline"}
                title={`Sem contas ${tab === "corrente" ? "correntes" : tab === "poupanca" ? "de poupança" : "a prazo"}`}
                hint={tab === "prazo" ? "Depósitos a prazo com data de vencimento e taxa de juro." : "Adicione a sua primeira conta."}
                action={<PrimaryButton title="Adicionar Conta" icon="add" testID={`add-${tab}`} onPress={() => router.push(addRoute[tab] as any)} />} /></Card>
            ) : filtered.map(a => (
              <Pressable key={a.id} onLongPress={() => removeAccount(a)} delayLongPress={400}
                testID={`account-${a.id}`}
                style={({ pressed }) => [{
                  backgroundColor: c.surfaceSecondary, borderRadius: radius.lg, padding: spacing.lg,
                  borderWidth: 1, borderColor: c.border, marginBottom: spacing.md,
                  opacity: pressed ? 0.85 : 1,
                }, cardShadow(c, "soft")]}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: c.onSurface, fontSize: 17, fontWeight: "700" }}>{a.name}</Text>
                    {!!a.bank && <Text style={{ color: c.onSurfaceTertiary, fontSize: 13, marginTop: 2 }}>{a.bank}</Text>}
                  </View>
                  <Text style={{ color: c.onSurface, fontSize: 20, fontWeight: "800" }}>{formatEUR(a.balance)}</Text>
                </View>
                {a.type === "prazo" && (
                  <View style={{ flexDirection: "row", gap: spacing.md, marginTop: spacing.md, paddingTop: spacing.md, borderTopWidth: 0.5, borderTopColor: c.divider }}>
                    {!!a.interest_rate && (
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: c.onSurfaceTertiary, fontSize: 11, fontWeight: "600", textTransform: "uppercase" }}>Taxa</Text>
                        <Text style={{ color: c.onSurface, fontSize: 15, fontWeight: "700", marginTop: 2 }}>{a.interest_rate.toFixed(2)}%</Text>
                      </View>
                    )}
                    {!!a.maturity_date && (
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: c.onSurfaceTertiary, fontSize: 11, fontWeight: "600", textTransform: "uppercase" }}>Vencimento</Text>
                        <Text style={{ color: c.onSurface, fontSize: 15, fontWeight: "700", marginTop: 2 }}>{formatDatePT(a.maturity_date)}</Text>
                      </View>
                    )}
                  </View>
                )}
              </Pressable>
            ))}
          </View>
        )}

        {tab === "movimentos" && (
          <View style={{ paddingHorizontal: spacing.lg }}>
            <View style={{ flexDirection: "row", gap: spacing.md, marginBottom: spacing.md }}>
              <Pressable testID="qa-new-income" onPress={() => router.push("/nova-receita")} style={({ pressed }) => ({ flex: 1, opacity: pressed ? 0.8 : 1 })}>
                <View style={{ backgroundColor: c.surfaceSecondary, borderRadius: radius.lg, padding: spacing.md, alignItems: "center", borderWidth: 1, borderColor: c.border }}>
                  <Ionicons name="trending-up" size={20} color={c.success} />
                  <Text style={{ color: c.onSurface, marginTop: 6, fontWeight: "600", fontSize: 13 }}>Receita</Text>
                </View>
              </Pressable>
              <Pressable testID="qa-new-expense" onPress={() => router.push("/nova-despesa")} style={({ pressed }) => ({ flex: 1, opacity: pressed ? 0.8 : 1 })}>
                <View style={{ backgroundColor: c.surfaceSecondary, borderRadius: radius.lg, padding: spacing.md, alignItems: "center", borderWidth: 1, borderColor: c.border }}>
                  <Ionicons name="trending-down" size={20} color={c.error} />
                  <Text style={{ color: c.onSurface, marginTop: 6, fontWeight: "600", fontSize: 13 }}>Despesa</Text>
                </View>
              </Pressable>
            </View>
            <Card>
              {txs.length === 0 ? (
                <EmptyState icon="swap-vertical-outline" title="Sem movimentos este mês" hint="Adicione receitas e despesas." />
              ) : txs.map(t => (
                <Row key={t.id} testID={`tx-${t.id}`} onLongPress={() => removeTx(t)}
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
                <Row key={a.id} testID={`an-${a.id}`} onLongPress={() => removeAnnual(a)}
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
                <Pressable key={g.id} onLongPress={() => removeGoal(g)} delayLongPress={400}
                  testID={`goal-${g.id}`}
                  style={({ pressed }) => [{
                    backgroundColor: c.surfaceSecondary, borderRadius: radius.lg, padding: spacing.lg,
                    borderWidth: 1, borderColor: c.border, marginBottom: spacing.md,
                    opacity: pressed ? 0.85 : 1,
                  }, cardShadow(c, "soft")]}>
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
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
