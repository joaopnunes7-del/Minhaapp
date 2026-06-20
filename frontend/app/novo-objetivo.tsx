import React, { useState } from "react";
import { useRouter } from "expo-router";
import { api } from "@/src/api";
import { FormShell, Input } from "@/src/form";

export default function NovoObjetivo() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [target, setTarget] = useState("");
  const [current, setCurrent] = useState("0");
  const [monthly, setMonthly] = useState("");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    const t = parseFloat(target.replace(",", "."));
    if (!name.trim() || !t) return;
    setSaving(true);
    try {
      await api.post("/goals", {
        name,
        target_amount: t,
        current_amount: parseFloat(current.replace(",", ".")) || 0,
        monthly_contribution: parseFloat(monthly.replace(",", ".")) || 0,
      });
      router.back();
    } finally { setSaving(false); }
  };

  return (
    <FormShell title="Novo Objetivo" onSave={save} saving={saving}>
      <Input label="Nome" value={name} onChangeText={setName} placeholder="Ex: Fundo de Emergência" testID="g-name" />
      <Input label="Valor objetivo (€)" value={target} onChangeText={setTarget} keyboardType="decimal-pad" placeholder="6000,00" testID="g-target" />
      <Input label="Valor atual (€)" value={current} onChangeText={setCurrent} keyboardType="decimal-pad" placeholder="0,00" testID="g-current" />
      <Input label="Contribuição mensal (€)" value={monthly} onChangeText={setMonthly} keyboardType="decimal-pad" placeholder="200,00" testID="g-monthly" />
    </FormShell>
  );
}
