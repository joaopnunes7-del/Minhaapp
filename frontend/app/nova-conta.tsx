import React, { useState } from "react";
import { useRouter } from "expo-router";
import { api } from "@/src/api";
import { FormShell, Input, PickerChips } from "@/src/form";

export default function NovaConta() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [bank, setBank] = useState("");
  const [type, setType] = useState<"corrente" | "poupanca">("corrente");
  const [balance, setBalance] = useState("");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!name.trim()) return;
    setSaving(true);
    try {
      await api.post("/accounts", {
        name, bank, type,
        balance: parseFloat(balance.replace(",", ".")) || 0,
      });
      router.back();
    } finally { setSaving(false); }
  };

  return (
    <FormShell title="Nova Conta" onSave={save} saving={saving}>
      <PickerChips label="Tipo" value={type} testID="acc-type"
        options={[{ value: "corrente", label: "Corrente" }, { value: "poupanca", label: "Poupança" }]}
        onChange={(v) => setType(v as any)} />
      <Input label="Nome" value={name} onChangeText={setName} placeholder="Ex: Conta Principal" testID="acc-name" />
      <Input label="Banco (opcional)" value={bank} onChangeText={setBank} placeholder="Ex: Millennium" testID="acc-bank" />
      <Input label="Saldo inicial (€)" value={balance} onChangeText={setBalance} keyboardType="decimal-pad" placeholder="0,00" testID="acc-balance" />
    </FormShell>
  );
}
