import React, { useState } from "react";
import { useRouter } from "expo-router";
import { api } from "@/src/api";
import { FormShell, Input, PickerChips } from "@/src/form";

export default function NovoVeiculo() {
  const router = useRouter();
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [year, setYear] = useState(`${new Date().getFullYear()}`);
  const [plate, setPlate] = useState("");
  const [fuelType, setFuelType] = useState("Gasolina");
  const [km, setKm] = useState("0");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!brand.trim() || !model.trim() || !plate.trim()) return;
    setSaving(true);
    try {
      await api.post("/vehicles", {
        brand, model, year: parseInt(year) || new Date().getFullYear(),
        plate, fuel_type: fuelType, current_km: parseFloat(km.replace(",", ".")) || 0,
      });
      router.back();
    } finally { setSaving(false); }
  };

  return (
    <FormShell title="Novo Veículo" onSave={save} saving={saving}>
      <Input label="Marca" value={brand} onChangeText={setBrand} placeholder="Volkswagen" testID="v-brand" />
      <Input label="Modelo" value={model} onChangeText={setModel} placeholder="Golf" testID="v-model" />
      <Input label="Ano" value={year} onChangeText={setYear} keyboardType="numeric" testID="v-year" />
      <Input label="Matrícula" value={plate} onChangeText={setPlate} placeholder="AA-12-BB" testID="v-plate" />
      <PickerChips label="Combustível" value={fuelType} testID="v-fuel"
        options={["Gasolina", "Diesel", "Híbrido", "Elétrico", "GPL"].map(o => ({ value: o, label: o }))}
        onChange={setFuelType} />
      <Input label="Quilometragem atual" value={km} onChangeText={setKm} keyboardType="decimal-pad" testID="v-km" />
    </FormShell>
  );
}
