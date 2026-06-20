import React, { useEffect, useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { api, Vehicle } from "@/src/api";
import { FormShell, Input, PickerChips } from "@/src/form";
import { todayISO } from "@/src/format";

export default function NovoPneu() {
  const router = useRouter();
  const params = useLocalSearchParams<{ vehicle?: string }>();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [vehicleId, setVehicleId] = useState("");
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [installDate, setInstallDate] = useState(todayISO());
  const [installKm, setInstallKm] = useState("");
  const [price, setPrice] = useState("");
  const [lifespan, setLifespan] = useState("40000");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get<Vehicle[]>("/vehicles").then(vs => {
      setVehicles(vs);
      const initial = params.vehicle || vs[0]?.id || "";
      setVehicleId(initial);
      const v = vs.find(x => x.id === initial);
      if (v) setInstallKm(String(v.current_km));
    });
  }, []);

  const save = async () => {
    if (!vehicleId || !brand.trim() || !model.trim()) return;
    setSaving(true);
    try {
      await api.post("/tires", {
        vehicle_id: vehicleId, brand, model,
        install_date: installDate,
        install_km: parseFloat(installKm.replace(",", ".")) || 0,
        price: parseFloat(price.replace(",", ".")) || 0,
        lifespan_km: parseFloat(lifespan.replace(",", ".")) || 40000,
      });
      router.back();
    } finally { setSaving(false); }
  };

  return (
    <FormShell title="Novos Pneus" onSave={save} saving={saving}>
      {vehicles.length > 1 && (
        <PickerChips label="Veículo" value={vehicleId} testID="p-vehicle"
          options={vehicles.map(v => ({ value: v.id, label: `${v.brand} ${v.model}` }))} onChange={setVehicleId} />
      )}
      <Input label="Marca" value={brand} onChangeText={setBrand} placeholder="Michelin" testID="p-brand" />
      <Input label="Modelo" value={model} onChangeText={setModel} placeholder="Primacy 4" testID="p-model" />
      <Input label="Data de instalação" value={installDate} onChangeText={setInstallDate} placeholder="AAAA-MM-DD" testID="p-date" />
      <Input label="Km na instalação" value={installKm} onChangeText={setInstallKm} keyboardType="decimal-pad" testID="p-km" />
      <Input label="Preço (€)" value={price} onChangeText={setPrice} keyboardType="decimal-pad" placeholder="480,00" testID="p-price" />
      <Input label="Vida útil estimada (km)" value={lifespan} onChangeText={setLifespan} keyboardType="numeric" testID="p-life" />
    </FormShell>
  );
}
