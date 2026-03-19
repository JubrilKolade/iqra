import React from "react";
import { Text, TextProps } from "react-native";
import { FONTS, C } from "@/utils/theme";

interface Props extends TextProps { bold?: boolean; size?: number; color?: string; }

export function ArabicText({ bold, size = 24, color = C.textPrimary, style, ...props }: Props) {
  return (
    <Text
      style={[{ fontFamily: bold ? FONTS.arabicBold : FONTS.arabic, fontSize: size, color, writingDirection: "rtl", textAlign: "right" }, style]}
      {...props}
    />
  );
}
