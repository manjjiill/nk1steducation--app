import React, { useRef } from "react";
import { GestureResponderEvent, Image, Pressable, View } from "react-native";
import { useRouter } from "expo-router";
import { H2, P } from "@/components/ui/Typography";

const comboImage = require("@/assets/images/combo-offer-background-mobile.png");

const { width, height } = Image.resolveAssetSource(comboImage);

const SCROLL_THRESHOLD = 10;

export default function ComboOffer() {
  const router = useRouter();

  const touchStart = useRef<{
    x: number;
    y: number;
  } | null>(null);

  const didMove = useRef(false);

  const handleTouchStart = (event: GestureResponderEvent) => {
    touchStart.current = {
      x: event.nativeEvent.pageX,
      y: event.nativeEvent.pageY,
    };

    didMove.current = false;
  };

  const handleTouchMove = (event: GestureResponderEvent) => {
    if (!touchStart.current) {
      return;
    }

    const distanceX = Math.abs(event.nativeEvent.pageX - touchStart.current.x);

    const distanceY = Math.abs(event.nativeEvent.pageY - touchStart.current.y);

    if (distanceX > SCROLL_THRESHOLD || distanceY > SCROLL_THRESHOLD) {
      didMove.current = true;
    }
  };

  const handlePress = () => {
    const shouldIgnorePress = didMove.current;

    touchStart.current = null;
    didMove.current = false;

    if (shouldIgnorePress) {
      return;
    }

    router.push("/(tabs)/comboOffers" as never);
  };

  return (
    <View className="w-full px-5">
      <View className="mb-[1.5rem] items-center">
        <H2 className="text-center tracking-tighter font-editorialRegular">
          Explore Combo Offers
        </H2>

        <P className="text-center text-lg tracking-tight opacity-60">
          Learn more and save more
        </P>
      </View>

      <Pressable
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onPress={handlePress}
        accessibilityRole="button"
        accessibilityLabel="Explore combo offers"
        className="w-full overflow-hidden rounded-[17px] bg-white border border-light-primary/20"
        style={({ pressed }) => ({
          opacity: pressed && !didMove.current ? 0.95 : 1,

          transform: [
            {
              scale: pressed && !didMove.current ? 0.99 : 1,
            },
          ],
        })}
      >
        <Image
          source={comboImage}
          resizeMode="contain"
          className="scale-110"
          style={{
            width: "100%",
            height: undefined,
            aspectRatio: width / height,
          }}
        />
      </Pressable>
    </View>
  );
}
