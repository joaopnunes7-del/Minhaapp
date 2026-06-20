import React, { useEffect, useState } from "react";
import { useRouter } from "expo-router";
import { api, Account } from "@/src/api";
import { FormShell, Input, PickerChips } from "@/src/form";
import { CategoryPicker } from "@/src/category-picker";
import { todayISO } from "@/src/format";

const DEFAULTS = ["Carro", "Combustível", "Alimentação", "Ginásio", "Casa", "Seguros", "Impostos", "Saúde", "Lazer", "Outros"];

export default function NovaDespesa() {
  const router = useRouter();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [dynamicCats, setDynamicCats] = useState<string[]>([]);
  const [accountId, setAccountId] = useState<string>("");
  const [category, setCategory] = useState("Casa");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(todayISO());
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get<Account[]>("/accounts").then(a => { setAccounts(a); if (a[0]) setAccountId(a[0].id); });
    api.get<string[]>("/categories?type=expense").then(setDynamicCats).catch(() => {});
  }, []);

  const save = async () => {
    const amt = parseFloat(amount.replace(",", "."));
    if (!amt || amt <= 0 || !category.trim()) return;
    setSaving(true);
    try {
      await api.post("/transactions", {
        type: "expense", category: category.trim(), amount: amt, date, description,
        account_id: accountId || null,
      });
      router.back();
    } finally { setSaving(false); }
  };

  return (
    <FormShell title="Nova Despesa" onSave={save} saving={saving}>
      <CategoryPicker label="Categoria" value={category} onChange={setCategory}
        defaults={DEFAULTS} dynamic={dynamicCats} testID="exp-cat" />
      <Input label="Valor (€)" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0,00" testID="exp-amount" />
      <Input label="Data (AAAA-MM-DD)" value={date} onChangeText={setDate} placeholder="2026-05-15" testID="exp-date" />
      {accounts.length > 0 && (
        <PickerChips label="Conta" value={accountId} testID="exp-acc"
          options={accounts.map(a => ({ value: a.id, label: a.name }))} onChange={setAccountId} />
      )}
      <Input label="Observações" value={description} onChangeText={setDescription} placeholder="Opcional" multiline testID="exp-desc" />
    </FormShell>
  );
}
