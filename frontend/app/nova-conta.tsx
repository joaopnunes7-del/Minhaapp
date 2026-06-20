import React, { useState } from "react";
import { useRouter, useLocalSearchParams } from "expo-router";
import { api } from "@/src/api";
import { FormShell, Input, PickerChips } from "@/src/form";

export default function NovaConta() {
  const router = useRouter();
  const params = useLocalSearchParams<{ tipo?: string }>();
  const initialType = (params.tipo === "poupanca" || params.tipo === "prazo") ? params.tipo : "corrente";
  const [name, setName] = useState("");
  const [bank, setBank] = useState("");
  const [type, setType] = useState<"corrente" | "poupanca" | "prazo">(initialType as any);
  const [balance, setBalance] = useState("");
  const [rate, setRate] = useState("");
  const [maturity, setMaturity] = useState("");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!name.trim()) return;
    setSaving(true);
    try {
      await api.post("/accounts", {
        name, bank, type,
        balance: parseFloat(balance.replace(",", ".")) || 0,
        interest_rate: parseFloat(rate.replace(",", ".")) || 0,
        maturity_date: maturity || null,
      });
      router.back();
    } finally { setSaving(false); }
  };

  return (
    <FormShell title="Nova Conta" onSave={save} saving={saving}>
      <PickerChips label="Tipo" value={type} testID="acc-type"
        options={[
          { value: "corrente", label: "Corrente" },
          { value: "poupanca", label: "Poupança" },
          { value: "prazo", label: "A Prazo" },
        ]}
        onChange={(v) => setType(v as any)} />
      <Input label="Nome" value={name} onChangeText={setName} placeholder="Ex: Conta Principal" testID="acc-name" />
      <Input label="Banco (opcional)" value={bank} onChangeText={setBank} placeholder="Ex: Millennium" testID="acc-bank" />
      <Input label="Saldo inicial (€)" value={balance} onChangeText={setBalance} keyboardType="decimal-pad" placeholder="0,00" testID="acc-balance" />
      {type === "prazo" && (
        <>
          <Input label="Taxa de juro (% anual)" value={rate} onChangeText={setRate} keyboardType="decimal-pad" placeholder="2,85" testID="acc-rate" />
          <Input label="Data de vencimento (AAAA-MM-DD)" value={maturity} onChangeText={setMaturity} placeholder="2027-03-15" testID="acc-maturity" />
        </>
      )}
    </FormShell>
  );
}
