import React, { useEffect, useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { api, Vehicle } from "@/src/api";
import { FormShell, Input, PickerChips } from "@/src/form";
import { todayISO, COMPONENT_KEYS, COMPONENTS_PT, DEFAULT_LIFESPAN_KM } from "@/src/format";

export default function NovaManutencao() {
  const router = useRouter();
  const params = useLocalSearchParams<{ vehicle?: string }>();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [vehicleId, setVehicleId] = useState<string>("");
  const [component, setComponent] = useState("oleo");
  const [date, setDate] = useState(todayISO());
  const [km, setKm] = useState("");
  const [cost, setCost] = useState("");
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [lifespan, setLifespan] = useState(String(DEFAULT_LIFESPAN_KM["oleo"]));
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get<Vehicle[]>("/vehicles").then(vs => {
      setVehicles(vs);
      const initial = params.vehicle || vs[0]?.id || "";
      setVehicleId(initial);
      const v = vs.find(x => x.id === initial);
      if (v) setKm(String(v.current_km));
    });
  }, [params.vehicle]);

  useEffect(() => {
    setLifespan(String(DEFAULT_LIFESPAN_KM[component] || 0));
  }, [component]);

  const save = async () => {
    const k = parseFloat(km.replace(",", "."));
    if (!vehicleId || !k) return;
    setSaving(true);
    try {
      await api.post("/maintenance", {
        vehicle_id: vehicleId, component, date, km: k,
        cost: parseFloat(cost.replace(",", ".")) || 0,
        lifespan_km: parseFloat(lifespan.replace(",", ".")) || 0,
        brand, model, notes,
      });
      router.back();
    } finally { setSaving(false); }
  };

  return (
    <FormShell title="Nova Manutenção" onSave={save} saving={saving}>
      {vehicles.length > 1 && (
        <PickerChips label="Veículo" value={vehicleId} testID="m-vehicle"
          options={vehicles.map(v => ({ value: v.id, label: `${v.brand} ${v.model}` }))} onChange={setVehicleId} />
      )}
      <PickerChips label="Componente" value={component} testID="m-comp"
        options={COMPONENT_KEYS.map(k => ({ value: k, label: COMPONENTS_PT[k] }))} onChange={setComponent} />
      <Input label="Data" value={date} onChangeText={setDate} placeholder="AAAA-MM-DD" testID="m-date" />
      <Input label="Quilometragem" value={km} onChangeText={setKm} keyboardType="decimal-pad" testID="m-km" />
      <Input label="Marca da peça/produto" value={brand} onChangeText={setBrand} placeholder="Ex: Castrol, Brembo" testID="m-brand" />
      <Input label="Modelo / Referência" value={model} onChangeText={setModel} placeholder="Ex: Edge 5W-30" testID="m-model" />
      <Input label="Custo (€)" value={cost} onChangeText={setCost} keyboardType="decimal-pad" placeholder="85,00" testID="m-cost" />
      <Input label="Vida útil estimada (km)" value={lifespan} onChangeText={setLifespan} keyboardType="numeric" testID="m-life" />
      <Input label="Observações" value={notes} onChangeText={setNotes} multiline testID="m-notes" />
    </FormShell>
  );
}
