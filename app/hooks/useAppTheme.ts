import { useColorScheme } from "nativewind";
import { LIGHT_COLORS, DARK_COLORS } from "@/utils/theme";

export function useAppTheme() {
  const { colorScheme, setColorScheme, toggleColorScheme } = useColorScheme();
  const isDarkMode = colorScheme === "dark";
  const colors = isDarkMode ? DARK_COLORS : LIGHT_COLORS;

  return {
    colorScheme,
    isDarkMode,
    colors,
    setColorScheme,
    toggleColorScheme,
  };
}
