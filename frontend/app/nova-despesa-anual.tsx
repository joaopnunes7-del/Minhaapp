import React, { useEffect, useState } from "react";
import { useRouter } from "expo-router";
import { api } from "@/src/api";
import { FormShell, Input, PickerChips } from "@/src/form";
import { CategoryPicker } from "@/src/category-picker";
import { MONTHS_PT_SHORT } from "@/src/format";

const DEFAULTS = ["Carro", "Casa", "Seguros", "Impostos", "Saúde", "Educação", "Outros"];

export default function NovaDespesaAnual() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [month, setMonth] = useState(1);
  const [day, setDay] = useState("1");
  const [category, setCategory] = useState("Carro");
  const [dynamicCats, setDynamicCats] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get<string[]>("/categories?type=expense").then(setDynamicCats).catch(() => {});
  }, []);

  const save = async () => {
    const amt = parseFloat(amount.replace(",", "."));
    const d = parseInt(day) || 1;
    if (!name.trim() || !amt) return;
    setSaving(true);
    try {
      await api.post("/annual-expenses", { name, amount: amt, month, day: d, category });
      router.back();
    } finally { setSaving(false); }
  };

  return (
    <FormShell title="Despesa Anual" onSave={save} saving={saving}>
      <Input label="Nome" value={name} onChangeText={setName} placeholder="Ex: Seguro Automóvel" testID="an-name" />
      <Input label="Valor (€)" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0,00" testID="an-amount" />
      <PickerChips label="Mês" value={month} testID="an-month"
        options={MONTHS_PT_SHORT.map((m, i) => ({ value: i + 1, label: m }))} onChange={setMonth} />
      <Input label="Dia" value={day} onChangeText={setDay} keyboardType="numeric" placeholder="15" testID="an-day" />
      <CategoryPicker label="Categoria" value={category} onChange={setCategory}
        defaults={DEFAULTS} dynamic={dynamicCats} testID="an-cat" />
    </FormShell>
  );
}
