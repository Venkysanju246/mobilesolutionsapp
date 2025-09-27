// src/components/common/FormError.tsx
import React from "react";
import { Text, View } from "react-native";

type Props = { message?: string | null };

export default function FormError({ message }: Props) {
  if (!message) return null;
  return (
    <View style={{ marginTop: 4 }}>
      <Text style={{ color: "#d32f2f", fontSize: 12 }}>{message}</Text>
    </View>
  );
}
