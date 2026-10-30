"use client";

import { View } from "@react-three/drei";
import { HeroContent, type HeroContentProps } from "./hero-scene";

/** Vista del hero sobre el escenario compartido. Se importa diferido: arrastra three. */
export default function HeroView({
  className,
  ...props
}: HeroContentProps & { className: string }) {
  return (
    <View className={className}>
      <HeroContent {...props} />
    </View>
  );
}
