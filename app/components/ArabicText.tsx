import React from "react";
import { Text, TextProps } from "react-native";
import { FONTS, C } from "@/utils/theme";
import { useAppTheme } from "@/hooks/useAppTheme";

interface Props extends TextProps { bold?: boolean; size?: number; color?: string; }

export function ArabicText({ bold, size = 24, color, style, ...props }: Props) {
  const { colors } = useAppTheme();
  return (
    <Text
      style={[{ fontFamily: bold ? FONTS.arabicBold : FONTS.arabic, fontSize: size, color: color || colors.textPrimary, writingDirection: "rtl", textAlign: "right" } as any, style]}
      {...props}
    />
  );
}