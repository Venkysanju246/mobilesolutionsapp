// src/components/common/ErrorBanner.tsx
import React from "react";
import { Text, View } from "react-native";

type Props = { message?: string | null };

export default function ErrorBanner({ message }: Props) {
  if (!message) return null;
  return (
    <View
      style={{
        backgroundColor: "#fdecea",
        borderColor: "#f5c2c0",
        borderWidth: 1,
        padding: 10,
        borderRadius: 8,
        marginBottom: 12,
      }}
    >
      <Text style={{ color: "#b42318" }}>{message}</Text>
    </View>
  );
}
