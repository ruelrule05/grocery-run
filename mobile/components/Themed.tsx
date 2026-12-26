import { Text as DefaultText, View as DefaultView, type TextProps, type ViewProps } from "react-native";
import Colors from "@/constants/Colors";
import { useColorScheme } from "./useColorScheme";

type ThemeProps = {
  lightColor?: string;
  darkColor?: string;
};

export type ThemedTextProps = ThemeProps & TextProps;
export type ThemedViewProps = ThemeProps & ViewProps;

export function useThemeColor(props: ThemeProps, colorName: keyof typeof Colors.light) {
  const scheme = useColorScheme() ?? "light";
  const colorFromProps = props[scheme === "dark" ? "darkColor" : "lightColor"];
  return colorFromProps ?? Colors[scheme][colorName];
}

export function Text(props: ThemedTextProps) {
  const { style, lightColor, darkColor, ...rest } = props;
  const color = useThemeColor({ lightColor, darkColor }, "text");
  return <DefaultText style={[{ color }, style]} {...rest} />;
}

export function View(props: ThemedViewProps) {
  const { style, lightColor, darkColor, ...rest } = props;
  const backgroundColor = useThemeColor({ lightColor, darkColor }, "background");
  return <DefaultView style={[{ backgroundColor }, style]} {...rest} />;
}