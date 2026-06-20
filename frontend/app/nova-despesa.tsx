import React, { useEffect, useState } from "react";
import { useRouter } from "expo-router";
import { api, Account } from "@/src/api";
import { FormShell, Input, PickerChips } from "@/src/form";
import { todayISO } from "@/src/format";

const CATEGORIES = ["Carro", "Combustível", "Alimentação", "Ginásio", "Casa", "Seguros", "Impostos", "Saúde", "Lazer", "Outros"];

export default function NovaDespesa() {
  const router = useRouter();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [accountId, setAccountId] = useState<string>("");
  const [category, setCategory] = useState("Casa");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(todayISO());
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get<Account[]>("/accounts").then(a => { setAccounts(a); if (a[0]) setAccountId(a[0].id); });
  }, []);

  const save = async () => {
    const amt = parseFloat(amount.replace(",", "."));
    if (!amt || amt <= 0) return;
    setSaving(true);
    try {
      await api.post("/transactions", {
        type: "expense", category, amount: amt, date, description,
        account_id: accountId || null,
      });
      router.back();
    } finally { setSaving(false); }
  };

  return (
    <FormShell title="Nova Despesa" onSave={save} saving={saving}>
      <PickerChips label="Categoria" value={category} testID="exp-cat"
        options={CATEGORIES.map(c => ({ value: c, label: c }))} onChange={setCategory} />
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
