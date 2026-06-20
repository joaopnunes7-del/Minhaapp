import React, { useEffect, useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { api, Vehicle } from "@/src/api";
import { FormShell, Input, PickerChips } from "@/src/form";
import { todayISO } from "@/src/format";

export default function NovoAbastecimento() {
  const router = useRouter();
  const params = useLocalSearchParams<{ vehicle?: string }>();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [vehicleId, setVehicleId] = useState<string>("");
  const [date, setDate] = useState(todayISO());
  const [km, setKm] = useState("");
  const [liters, setLiters] = useState("");
  const [price, setPrice] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get<Vehicle[]>("/vehicles").then(vs => {
      setVehicles(vs);
      const initial = params.vehicle || vs[0]?.id || "";
      setVehicleId(initial);
      const v = vs.find(x => x.id === initial);
      if (v) setKm(String(v.current_km));
    });
  }, []);

  const save = async () => {
    const k = parseFloat(km.replace(",", "."));
    const l = parseFloat(liters.replace(",", "."));
    const p = parseFloat(price.replace(",", "."));
    if (!vehicleId || !k || !l || !p) return;
    setSaving(true);
    try {
      await api.post("/fuel-entries", {
        vehicle_id: vehicleId, date, km: k, liters: l, total_price: p,
      });
      router.back();
    } finally { setSaving(false); }
  };

  return (
    <FormShell title="Novo Abastecimento" onSave={save} saving={saving}>
      {vehicles.length > 1 && (
        <PickerChips label="Veículo" value={vehicleId} testID="f-vehicle"
          options={vehicles.map(v => ({ value: v.id, label: `${v.brand} ${v.model}` }))}
          onChange={setVehicleId} />
      )}
      <Input label="Data" value={date} onChangeText={setDate} placeholder="AAAA-MM-DD" testID="f-date" />
      <Input label="Quilometragem" value={km} onChangeText={setKm} keyboardType="decimal-pad" testID="f-km" />
      <Input label="Litros" value={liters} onChangeText={setLiters} keyboardType="decimal-pad" placeholder="42,5" testID="f-liters" />
      <Input label="Preço total (€)" value={price} onChangeText={setPrice} keyboardType="decimal-pad" placeholder="68,50" testID="f-price" />
    </FormShell>
  );
}
