import React from "react";
import { Platform, Text, View, type TextProps } from "react-native";

/*
 * The app's Saans and Editorial fonts have no Devanagari, so on Android
 * "रु" falls apart (the vowel sign floats on its own above the number).
 * These draw the symbol in the system font, which has it; everything else
 * keeps the surrounding font.
 */
const SYMBOL = "रु";

const SYMBOL_STYLE = {
  fontFamily: Platform.select({ android: "sans-serif", default: undefined }),
  fontWeight: "700" as const,
};

function withSymbolFont(node: React.ReactNode): React.ReactNode {
  if (typeof node === "number") return node;

  if (typeof node === "string") {
    if (!node.includes(SYMBOL)) return node;

    const parts = node.split(SYMBOL);
    return parts.flatMap((part, index) =>
      index === 0
        ? [part]
        : [
            <Text key={`symbol-${index}`} style={SYMBOL_STYLE}>
              {SYMBOL}
            </Text>,
            part,
          ],
    );
  }

  if (Array.isArray(node)) {
    return node.map((child, index) => (
      <React.Fragment key={index}>{withSymbolFont(child)}</React.Fragment>
    ));
  }

  return node;
}

/** A Text whose "रु" always renders, whatever font it is set in. */
export function RupeeText({
  children,
  ...props
}: TextProps & { className?: string }) {
  return <Text {...props}>{withSymbolFont(children)}</Text>;
}

type PriceProps = TextProps & {
  amount: number;
  className?: string;
  /** Text before the amount, e.g. "- " or "Save ". */
  prefix?: string;
};

export function Price({ amount, prefix = "", ...props }: PriceProps) {
  return (
    <RupeeText {...props}>
      {`${prefix}${SYMBOL} ${amount.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`}
    </RupeeText>
  );
}

type PriceTagProps = {
  amount: number;
  /** Size, colour and font of the whole price. */
  className?: string;
  strikethrough?: boolean;
};

/*
 * For large or struck-through prices on a row: the symbol and the number
 * as separate texts side by side. Android measures a Text with a nested
 * text in another font too narrow, which wraps the number onto a new line.
 */
export function PriceTag({
  amount,
  className = "",
  strikethrough = false,
}: PriceTagProps) {
  const lineThrough = strikethrough ? "line-through" : "";

  return (
    <View className="flex-row items-baseline">
      <Text className={`${className} ${lineThrough}`} style={SYMBOL_STYLE}>
        {SYMBOL}
      </Text>
      <Text className={`${className} ${lineThrough}`}>
        {` ${amount.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`}
      </Text>
    </View>
  );
}

type CountingPriceTagProps = PriceTagProps & {
  /** Count up from 0 when it first appears. */
  countOnMount?: boolean;
  /** Milliseconds for a change (the first count takes a little longer). */
  duration?: number;
};

const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));

/**
 * A price that counts to its new amount (e.g. रु 1,000 → रु 3,000 when the
 * copies go up), like the website's CountUpNpr.
 */
export function CountingPriceTag({
  amount,
  countOnMount = true,
  duration = 550,
  ...props
}: CountingPriceTagProps) {
  const [shown, setShown] = React.useState(countOnMount ? 0 : amount);
  const shownRef = React.useRef(shown);
  const isFirst = React.useRef(true);

  React.useEffect(() => {
    const from = shownRef.current;
    const to = amount;

    if (from === to) return;

    const total = isFirst.current ? duration * 1.6 : duration;
    isFirst.current = false;

    const start = Date.now();
    let frame = 0;

    const tick = () => {
      const progress = Math.min(1, (Date.now() - start) / total);
      const value =
        Math.round((from + (to - from) * easeOutExpo(progress)) * 100) / 100;

      shownRef.current = value;
      setShown(value);

      if (progress < 1) frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [amount, duration]);

  return <PriceTag amount={shown} {...props} />;
}
