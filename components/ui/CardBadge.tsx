import React from "react";
import { Text, View } from "react-native";
import Svg, {
  Defs,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from "react-native-svg";

/*
 * The batch card's "ONLINE" badge (assets/icons/online-badge.png), redrawn
 * so it can carry any label: same 480×185 artwork box, gradient band with a
 * rounded top-left and a notch on the right, the dark tail curling behind
 * the card, and a soft shadow. Like the website's CardRibbon.
 */
const ART_WIDTH = 480;
const ART_HEIGHT = 185;

/** The band, in artwork coordinates. */
const BAND = { left: 33, top: 13, right: 445, bottom: 113, notch: 410 };

/** Rendered like the batch card's image: 9rem wide. */
export const CARD_BADGE_WIDTH = 144;
export const CARD_BADGE_HEIGHT = (CARD_BADGE_WIDTH * ART_HEIGHT) / ART_WIDTH;

/**
 * Where the batch card puts its badge image (`-left-[.95rem] -top-[2.25rem]`
 * in a 9rem × 5rem box, the image letterboxed to the middle), so a CardBadge
 * placed here lines up with it exactly.
 */
export const CARD_BADGE_POSITION = {
  left: -15.2,
  top: -36 + (80 - CARD_BADGE_HEIGHT) / 2,
};

export default function CardBadge({ label }: { label: string }) {
  const scale = CARD_BADGE_WIDTH / ART_WIDTH;

  return (
    <View
      pointerEvents="none"
      style={{ width: CARD_BADGE_WIDTH, height: CARD_BADGE_HEIGHT }}
    >
      <Svg
        width={CARD_BADGE_WIDTH}
        height={CARD_BADGE_HEIGHT}
        viewBox={`0 0 ${ART_WIDTH} ${ART_HEIGHT}`}
      >
        <Defs>
          <LinearGradient id="band" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#5250c9" />
            <Stop offset="1" stopColor="#4579c8" />
          </LinearGradient>
          <LinearGradient id="shadow" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#140f46" stopOpacity="0.12" />
            <Stop offset="1" stopColor="#140f46" stopOpacity="0" />
          </LinearGradient>
          <LinearGradient id="tail" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#2a2168" />
            <Stop offset="1" stopColor="#3b2f8f" />
          </LinearGradient>
        </Defs>

        {/* Soft shadow under the band */}
        <Rect
          x={BAND.left + 17}
          y={BAND.bottom}
          width={BAND.notch - BAND.left - 40}
          height={22}
          fill="url(#shadow)"
        />

        {/* The tail, folding behind the card's edge */}
        <Path
          d={`M${BAND.left} ${BAND.bottom - 6} H${BAND.left + 17} V${BAND.bottom + 44} Q${BAND.left + 2} ${BAND.bottom + 42} ${BAND.left} ${BAND.bottom + 24} Z`}
          fill="url(#tail)"
        />

        {/* The band */}
        <Path
          d={`M${BAND.left + 26} ${BAND.top} H${BAND.right} L${BAND.notch} ${(BAND.top + BAND.bottom) / 2} L${BAND.right} ${BAND.bottom} H${BAND.left} V${BAND.top + 26} Q${BAND.left} ${BAND.top} ${BAND.left + 26} ${BAND.top} Z`}
          fill="url(#band)"
        />
      </Svg>

      <View
        style={{
          position: "absolute",
          left: BAND.left * scale,
          width: (BAND.notch - BAND.left) * scale,
          top: BAND.top * scale,
          height: (BAND.bottom - BAND.top) * scale,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Text
          style={{
            letterSpacing: 3,
            textShadowColor: "rgba(15,10,60,0.35)",
            textShadowOffset: { width: 0, height: 1 },
            textShadowRadius: 2,
          }}
          className="font-saansBold text-[15px] text-white"
        >
          {label.toUpperCase()}
        </Text>
      </View>
    </View>
  );
}
