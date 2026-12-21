import { Image } from "react-native";

const logo = require("../../assets/images/logo.png");

type LogoProps = {
  width?: number;
};

export function Logo({ width = 160 }: LogoProps) {
  return (
    <Image
      source={logo}
      resizeMode="contain"
      style={{ width, height: width * 0.45 }}
      accessible
      accessibilityRole="image"
      accessibilityLabel="Phonix"
    />
  );
}
