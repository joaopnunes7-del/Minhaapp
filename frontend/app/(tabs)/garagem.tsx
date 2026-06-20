import React, { useCallback, useMemo, useState } from "react";
import { ScrollView, View, Text, RefreshControl, Pressable } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter, useLocalSearchParams } from "expo-router";

import { useTheme, spacing, radius, cardShadow } from "@/src/theme";
import { api, Vehicle, MaintenanceRecord, FuelEntry, Tire } from "@/src/api";
import { formatEUR, formatKm, COMPONENTS_PT, formatDatePT } from "@/src/format";
import { Card, SectionTitle, EmptyState, PrimaryButton, ProgressBar, Row, StickyHeader } from "@/src/ui";
import { confirm } from "@/src/confirm";

const CAR_HERO = "https://images.pexels.com/photos/11039663/pexels-photo-11039663.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940";

type Sub = "geral" | "manutencao" | "combustivel" | "pneus";
const CHIPS: { k: Sub; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { k: "geral", label: "Geral", icon: "speedometer" },
  { k: "manutencao", label: "Manutenção", icon: "construct" },
  { k: "combustivel", label: "Combustível", icon: "water" },
  { k: "pneus", label: "Pneus", icon: "ellipse" },
];

export default function Garagem() {
  const { c } = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ chip?: string }>();
  const insets = useSafeAreaInsets();
  const [sub, setSub] = useState<Sub>("geral");

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [maint, setMaint] = useState<MaintenanceRecord[]>([]);
  const [fuel, setFuel] = useState<FuelEntry[]>([]);
  const [tires, setTires] = useState<Tire[]>([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const vs = await api.get<Vehicle[]>("/vehicles");
      setVehicles(vs);
      const sid = selectedId && vs.find(v => v.id === selectedId) ? selectedId : (vs[0]?.id ?? null);
      setSelectedId(sid);
      if (sid) {
        const [m, f, t] = await Promise.all([
          api.get<MaintenanceRecord[]>(`/maintenance?vehicle_id=${sid}`),
          api.get<FuelEntry[]>(`/fuel-entries?vehicle_id=${sid}`),
          api.get<Tire[]>(`/tires?vehicle_id=${sid}`),
        ]);
        setMaint(m); setFuel(f); setTires(t);
      } else { setMaint([]); setFuel([]); setTires([]); }
    } finally { setLoading(false); }
  }, [selectedId]);

  useFocusEffect(useCallback(() => {
    load();
    if (params.chip && CHIPS.some(x => x.k === params.chip)) setSub(params.chip as Sub);
  }, [load, params.chip]));

  const removeVehicle = async () => {
    if (!selected) return;
    const ok = await confirm({ title: `Eliminar ${selected.brand} ${selected.model}?`, message: "Todos os dados associados (manutenção, combustível, pneus) serão apagados.", destructive: true });
    if (!ok) return;
    await api.del(`/vehicles/${selected.id}`);
    setSelectedId(null); load();
  };
  const removeMaint = async (m: MaintenanceRecord) => {
    const ok = await confirm({ title: "Eliminar manutenção?", message: `${COMPONENTS_PT[m.component] || m.component} · ${formatDatePT(m.date)}`, destructive: true });
    if (!ok) return;
    await api.del(`/maintenance/${m.id}`); load();
  };
  const removeFuel = async (f: FuelEntry) => {
    const ok = await confirm({ title: "Eliminar abastecimento?", message: `${f.liters.toFixed(2)} L · ${formatEUR(f.total_price)} · ${formatDatePT(f.date)}`, destructive: true });
    if (!ok) return;
    await api.del(`/fuel-entries/${f.id}`); load();
  };
  const removeTire = async (t: Tire) => {
    const ok = await confirm({ title: "Eliminar pneus?", message: `${t.brand} ${t.model}`, destructive: true });
    if (!ok) return;
    await api.del(`/tires/${t.id}`); load();
  };

  const selected = vehicles.find(v => v.id === selectedId);

  const latestByComponent = useMemo(() => {
    const map = new Map<string, MaintenanceRecord>();
    maint.forEach(m => {
      const existing = map.get(m.component);
      if (!existing || m.km > existing.km) map.set(m.component, m);
    });
    return map;
  }, [maint]);

  const fuelStats = useMemo(() => {
    const sorted = [...fuel].sort((a, b) => a.km - b.km);
    if (sorted.length < 2) return { consumo: 0, costPerKm: 0, lastPrice: sorted[0]?.price_per_liter || 0, totalCost: sorted.reduce((s,f)=>s+f.total_price,0) };
    const kmRange = sorted[sorted.length - 1].km - sorted[0].km;
    const litersUsed = sorted.slice(1).reduce((s, f) => s + f.liters, 0);
    const costRange = sorted.slice(1).reduce((s, f) => s + f.total_price, 0);
    return {
      consumo: kmRange > 0 ? (litersUsed / kmRange) * 100 : 0,
      costPerKm: kmRange > 0 ? costRange / kmRange : 0,
      lastPrice: sorted[sorted.length - 1].price_per_liter,
      totalCost: sorted.reduce((s,f)=>s+f.total_price,0),
    };
  }, [fuel]);

  const addRoute: Record<Sub, string> = {
    geral: "/novo-veiculo",
    manutencao: `/nova-manutencao?vehicle=${selectedId || ""}`,
    combustivel: `/novo-abastecimento?vehicle=${selectedId || ""}`,
    pneus: `/novo-pneu?vehicle=${selectedId || ""}`,
  };

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: c.surface }}>
      <StickyHeader title="Garagem" right={
        <Pressable testID="add-garage" onPress={() => router.push(addRoute[sub] as any)}>
          <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: c.brandPrimary, alignItems: "center", justifyContent: "center" }}>
            <Ionicons name="add" size={22} color={c.onBrandPrimary} />
          </View>
        </Pressable>
      } />

      {vehicles.length > 0 && (
        <View style={{ height: 56, justifyContent: "center" }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: spacing.lg, alignItems: "center" }}>
            {CHIPS.map(item => {
              const active = item.k === sub;
              return (
                <Pressable key={item.k} testID={`chip-${item.k}`} onPress={() => setSub(item.k)}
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
      )}

      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 100 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={c.brandPrimary} />}
      >
        {vehicles.length === 0 ? (
          <View style={{ paddingHorizontal: spacing.lg, marginTop: spacing.xl }}>
            <Card>
              <EmptyState icon="car-outline" title="Garagem vazia"
                hint="Adicione o seu primeiro veículo para começar a gerir."
                action={<PrimaryButton title="Adicionar Veículo" icon="add" testID="add-first-vehicle" onPress={() => router.push("/novo-veiculo")} />} />
            </Card>
          </View>
        ) : (
          <>
            {vehicles.length > 1 && (
              <View style={{ paddingHorizontal: spacing.lg, marginBottom: spacing.sm }}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                  {vehicles.map(v => {
                    const active = v.id === selectedId;
                    return (
                      <Pressable key={v.id} testID={`veh-${v.id}`} onPress={() => setSelectedId(v.id)}
                        style={{
                          height: 32, paddingHorizontal: 12, borderRadius: 16,
                          backgroundColor: active ? c.surfaceInverse : c.surfaceSecondary,
                          flexDirection: "row", alignItems: "center", gap: 4, flexShrink: 0,
                        }}>
                        <Text style={{ color: active ? c.onSurfaceInverse : c.onSurfaceSecondary, fontWeight: "600", fontSize: 12 }}>
                          {v.brand} {v.model}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
            )}

            {selected && (
              <View style={{ paddingHorizontal: spacing.lg }}>
                <Pressable onLongPress={removeVehicle} delayLongPress={500} testID={`vehicle-card-${selected.id}`}>
                  <View style={[{ borderRadius: radius.lg, overflow: "hidden", height: 180, backgroundColor: c.surfaceTertiary }, cardShadow(c, "medium")]}>
                    <Image source={{ uri: CAR_HERO }} style={{ width: "100%", height: "100%" }} contentFit="cover" />
                    <LinearGradient colors={["transparent", "rgba(0,0,0,0.85)"]} style={{ position: "absolute", left: 0, right: 0, bottom: 0, top: 0 }} />
                    <View style={{ position: "absolute", left: spacing.lg, right: spacing.lg, bottom: spacing.lg }}>
                      <Text style={{ color: "#fff", fontSize: 22, fontWeight: "800", letterSpacing: -0.3 }}>{selected.brand} {selected.model}</Text>
                      <View style={{ flexDirection: "row", gap: 8, marginTop: 6, alignItems: "center" }}>
                        <View style={{ backgroundColor: "rgba(255,255,255,0.2)", paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 }}>
                          <Text style={{ color: "#fff", fontSize: 12, fontWeight: "700" }}>{selected.plate}</Text>
                        </View>
                        <Text style={{ color: "rgba(255,255,255,0.85)", fontSize: 13 }}>{selected.year} · {selected.fuel_type}</Text>
                      </View>
                      <Text style={{ color: "#fff", fontSize: 14, fontWeight: "600", marginTop: 4 }}>{formatKm(selected.current_km)}</Text>
                    </View>
                  </View>
                </Pressable>
              </View>
            )}

            {/* GERAL */}
            {sub === "geral" && selected && (
              <>
                <SectionTitle>Resumo</SectionTitle>
                <View style={{ paddingHorizontal: spacing.lg }}>
                  <Card>
                    <View style={{ flexDirection: "row", gap: spacing.md }}>
                      <Stat label="Consumo" value={`${fuelStats.consumo.toFixed(1)} l/100km`} />
                      <Stat label="Custo/km" value={formatEUR(fuelStats.costPerKm)} />
                      <Stat label="Combust." value={formatEUR(fuelStats.totalCost)} />
                    </View>
                  </Card>
                </View>
                <SectionTitle>Estado de Componentes</SectionTitle>
                <View style={{ paddingHorizontal: spacing.lg, gap: spacing.md }}>
                  {Array.from(latestByComponent.entries()).slice(0, 4).map(([comp, m]) => {
                    const used = Math.max(0, selected.current_km - m.km);
                    const lifespan = m.lifespan_km || 1;
                    const pct = Math.max(0, Math.min(100, ((lifespan - used) / lifespan) * 100));
                    return <ComponentBar key={comp} comp={comp} pct={pct} remainingKm={Math.max(0, lifespan - used)} brand={m.brand} model={m.model} />;
                  })}
                  {latestByComponent.size === 0 && (
                    <Card><EmptyState icon="construct-outline" title="Sem manutenções" hint="Adicione na tab Manutenção." /></Card>
                  )}
                </View>
              </>
            )}

            {/* MANUTENÇÃO */}
            {sub === "manutencao" && selected && (
              <View style={{ paddingHorizontal: spacing.lg, marginTop: spacing.md }}>
                <SectionTitle>Estado dos Componentes</SectionTitle>
                <View style={{ gap: spacing.md }}>
                  {Object.keys(COMPONENTS_PT).map(comp => {
                    const m = latestByComponent.get(comp);
                    if (!m) return null;
                    const used = Math.max(0, selected.current_km - m.km);
                    const lifespan = m.lifespan_km || 1;
                    const pct = Math.max(0, Math.min(100, ((lifespan - used) / lifespan) * 100));
                    return <ComponentBar key={comp} comp={comp} pct={pct} remainingKm={Math.max(0, lifespan - used)} brand={m.brand} model={m.model} date={m.date} km={m.km} />;
                  })}
                </View>
                <SectionTitle>Histórico</SectionTitle>
                <Card>
                  {maint.length === 0 ? (
                    <EmptyState icon="construct-outline" title="Sem registos"
                      action={<PrimaryButton title="Registar" icon="add" testID="add-maint" onPress={() => router.push(`/nova-manutencao?vehicle=${selectedId}`)} />} />
                  ) : maint.map(m => (
                    <Row key={m.id} testID={`maint-${m.id}`} onLongPress={() => removeMaint(m)}
                      left={
                        <View>
                          <Text style={{ color: c.onSurface, fontWeight: "600" }}>
                            {COMPONENTS_PT[m.component] || m.component}
                            {m.brand ? ` · ${m.brand}` : ""}
                          </Text>
                          <Text style={{ color: c.onSurfaceTertiary, fontSize: 12, marginTop: 2 }}>
                            {formatDatePT(m.date)} · {formatKm(m.km)}{m.model ? ` · ${m.model}` : ""}
                          </Text>
                        </View>
                      }
                      right={<Text style={{ color: c.onSurface, fontWeight: "700" }}>{formatEUR(m.cost)}</Text>}
                    />
                  ))}
                </Card>
              </View>
            )}

            {/* COMBUSTÍVEL */}
            {sub === "combustivel" && selected && (
              <View style={{ paddingHorizontal: spacing.lg, marginTop: spacing.md }}>
                <Card style={{ marginBottom: spacing.md }}>
                  <View style={{ flexDirection: "row", gap: spacing.md }}>
                    <Stat label="Consumo" value={`${fuelStats.consumo.toFixed(1)} l/100km`} />
                    <Stat label="Custo/km" value={formatEUR(fuelStats.costPerKm)} />
                    <Stat label="Último €/L" value={`${fuelStats.lastPrice.toFixed(3)} €`} />
                  </View>
                </Card>
                <Card>
                  {fuel.length === 0 ? (
                    <EmptyState icon="water-outline" title="Sem abastecimentos"
                      action={<PrimaryButton title="Registar" icon="add" testID="add-fuel" onPress={() => router.push(`/novo-abastecimento?vehicle=${selectedId}`)} />} />
                  ) : fuel.map(f => (
                    <Row key={f.id} testID={`fuel-${f.id}`} onLongPress={() => removeFuel(f)}
                      left={
                        <View>
                          <Text style={{ color: c.onSurface, fontWeight: "600" }}>{f.liters.toFixed(2)} L · {formatKm(f.km)}</Text>
                          <Text style={{ color: c.onSurfaceTertiary, fontSize: 12, marginTop: 2 }}>{formatDatePT(f.date)} · {f.price_per_liter.toFixed(3)} €/L</Text>
                        </View>
                      }
                      right={<Text style={{ color: c.onSurface, fontWeight: "700" }}>{formatEUR(f.total_price)}</Text>}
                    />
                  ))}
                </Card>
              </View>
            )}

            {/* PNEUS */}
            {sub === "pneus" && selected && (
              <View style={{ paddingHorizontal: spacing.lg, marginTop: spacing.md, gap: spacing.md }}>
                {tires.length === 0 ? (
                  <Card><EmptyState icon="ellipse-outline" title="Sem pneus registados"
                    action={<PrimaryButton title="Registar Pneus" icon="add" testID="add-tires" onPress={() => router.push(`/novo-pneu?vehicle=${selectedId}`)} />} /></Card>
                ) : tires.map(t => {
                  const used = Math.max(0, selected.current_km - t.install_km);
                  const pct = Math.max(0, Math.min(100, ((t.lifespan_km - used) / t.lifespan_km) * 100));
                  return (
                    <Pressable key={t.id} onLongPress={() => removeTire(t)} delayLongPress={400}
                      testID={`tire-${t.id}`}
                      style={({ pressed }) => [{
                        backgroundColor: c.surfaceSecondary, borderRadius: radius.lg, padding: spacing.lg,
                        borderWidth: 1, borderColor: c.border, opacity: pressed ? 0.85 : 1,
                      }, cardShadow(c, "soft")]}>
                      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                        <Text style={{ color: c.onSurface, fontWeight: "700" }}>{t.brand} {t.model}</Text>
                        <Text style={{ color: c.onSurface, fontWeight: "700" }}>{pct.toFixed(0)}%</Text>
                      </View>
                      <Text style={{ color: c.onSurfaceTertiary, fontSize: 12, marginTop: 4 }}>
                        {formatKm(used)} percorridos · instalados {formatDatePT(t.install_date)}
                      </Text>
                      <View style={{ marginTop: spacing.md }}><ProgressBar value={pct} /></View>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function ComponentBar({ comp, pct, remainingKm, brand, model, date, km }: {
  comp: string; pct: number; remainingKm: number; brand?: string; model?: string; date?: string; km?: number;
}) {
  const { c } = useTheme();
  return (
    <View style={{ backgroundColor: c.surfaceSecondary, borderRadius: radius.lg, padding: spacing.lg, borderWidth: 1, borderColor: c.border }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Text style={{ color: c.onSurface, fontSize: 15, fontWeight: "700" }}>
          {COMPONENTS_PT[comp] || comp}
          {brand ? ` · ${brand}` : ""}
        </Text>
        <Text style={{ color: c.onSurface, fontSize: 14, fontWeight: "700" }}>{pct.toFixed(0)}%</Text>
      </View>
      <Text style={{ color: c.onSurfaceTertiary, fontSize: 12, marginTop: 4 }}>
        {remainingKm > 0 ? `Faltam ${formatKm(remainingKm)}` : "Necessita substituição"}
        {model ? ` · ${model}` : ""}
        {date && km ? ` · ${formatDatePT(date)} aos ${formatKm(km)}` : ""}
      </Text>
      <View style={{ marginTop: spacing.md }}><ProgressBar value={pct} /></View>
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  const { c } = useTheme();
  return (
    <View style={{ flex: 1 }}>
      <Text style={{ color: c.onSurfaceTertiary, fontSize: 11, fontWeight: "600", textTransform: "uppercase" }}>{label}</Text>
      <Text style={{ color: c.onSurface, fontSize: 16, fontWeight: "800", marginTop: 4 }}>{value}</Text>
    </View>
  );
}
