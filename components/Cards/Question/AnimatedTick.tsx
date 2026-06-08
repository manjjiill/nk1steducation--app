import React, { useEffect } from "react";
import Svg, { Path } from "react-native-svg";
import Animated, {
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

const AnimatedPath = Animated.createAnimatedComponent(Path);

type Props = {
  size?: number;
  color?: string;
};

const AnimatedTick: React.FC<Props> = ({ size = 18, color = "#fff" }) => {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = 0;
    progress.value = withTiming(1, { duration: 420 });
  }, [progress]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: 1600 * (1 - progress.value),
  }));

  return (
    <Svg width={size} height={size} viewBox="0 0 512 512" fill="none">
      <AnimatedPath
        d="M506.231 75.5082C498.542 67.8182 486.073 67.8182 478.382 75.5082L159.172 394.719L33.6175 269.163C25.9285 261.472 13.4595 261.472 5.76848 269.163C-1.92152 276.853 -1.92152 289.321 5.76848 297.012L145.249 436.493C152.936 444.18 165.409 444.182 173.098 436.493L506.231 103.357C513.921 95.6662 513.921 83.1982 506.231 75.5082Z"
        stroke={color}
        strokeWidth={50}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={1600}
        animatedProps={animatedProps}
      />
    </Svg>
  );
};

export default AnimatedTick;
