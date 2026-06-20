import React, { useState } from "react";
import { Modal, View, Text, Pressable } from "react-native";
import { useTheme, spacing, radius, cardShadow } from "./theme";

interface State {
  open: boolean;
  title: string;
  message: string;
  destructive: boolean;
  resolve?: (v: boolean) => void;
}

let setterRef: ((s: State) => void) | null = null;

export function confirm(opts: { title: string; message: string; destructive?: boolean }): Promise<boolean> {
  return new Promise(resolve => {
    if (!setterRef) { resolve(false); return; }
    setterRef({ open: true, title: opts.title, message: opts.message, destructive: !!opts.destructive, resolve });
  });
}

export function ConfirmHost() {
  const { c } = useTheme();
  const [s, setS] = useState<State>({ open: false, title: "", message: "", destructive: false });
  setterRef = setS;

  const close = (v: boolean) => {
    s.resolve?.(v);
    setS({ ...s, open: false, resolve: undefined });
  };

  return (
    <Modal transparent visible={s.open} animationType="fade" onRequestClose={() => close(false)}>
      <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "center", padding: spacing.xl }}>
        <View style={[
          { backgroundColor: c.surface, borderRadius: radius.lg, padding: spacing.xl },
          cardShadow(c, "strong"),
        ]}>
          <Text style={{ color: c.onSurface, fontSize: 18, fontWeight: "800", letterSpacing: -0.3 }}>{s.title}</Text>
          <Text style={{ color: c.onSurfaceSecondary, fontSize: 14, marginTop: spacing.sm, lineHeight: 20 }}>{s.message}</Text>
          <View style={{ flexDirection: "row", gap: spacing.md, marginTop: spacing.xl }}>
            <Pressable testID="confirm-cancel" onPress={() => close(false)}
              style={({ pressed }) => ({
                flex: 1, paddingVertical: 12, borderRadius: radius.md,
                backgroundColor: c.surfaceSecondary, alignItems: "center", opacity: pressed ? 0.8 : 1,
              })}>
              <Text style={{ color: c.onSurface, fontWeight: "700" }}>Cancelar</Text>
            </Pressable>
            <Pressable testID="confirm-ok" onPress={() => close(true)}
              style={({ pressed }) => ({
                flex: 1, paddingVertical: 12, borderRadius: radius.md,
                backgroundColor: s.destructive ? c.error : c.brandPrimary,
                alignItems: "center", opacity: pressed ? 0.85 : 1,
              })}>
              <Text style={{ color: "#fff", fontWeight: "700" }}>{s.destructive ? "Eliminar" : "Confirmar"}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
