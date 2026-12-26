import { Text, type ThemedTextProps } from "./Themed";
type TextProps = ThemedTextProps;

export function MonoText(props: TextProps) {
  return <Text {...props} style={[props.style, { fontFamily: 'SpaceMono' }]} />;
}
