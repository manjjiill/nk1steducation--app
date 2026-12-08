import {
  Pressable,
  ActivityIndicator,
  type PressableProps,
} from "react-native";
import { P } from "./Typography";

type Variant = "primary" | "blockPrimary" | "secondary" | "outline" | "ghost";

type ButtonRadius = "lg" | "full";

type ButtonProps = PressableProps & {
  title: string;
  loading?: boolean;
  disabled?: boolean;
  variant?: Variant;
  radius?: ButtonRadius;
  className?: string;
  textClassName?: string;
};

export function Button({
  title,
  loading = false,
  disabled = false,
  variant = "primary",
  radius = "lg",
  className = "",
  textClassName = "",
  ...props
}: ButtonProps) {
  const base = "py-4 items-center justify-center";

  const variants: Record<Variant, string> = {
    primary: "bg-light-primary dark:bg-dark-primary w-full self-center",
    secondary: "bg-light-secondary dark:bg-dark-secondary",
    outline: "border-[1.25px] border-light-primary",
    blockPrimary: "bg-light-primary px-5",
    ghost: "",
  };

  const radiusVariants: Record<ButtonRadius, string> = {
    lg: "rounded-lg",
    full: "rounded-full",
  };

  const textVariants: Record<Variant, string> = {
    primary: "text-white tracking-tight !font-saansBold uppercase",

    secondary: "text-light-text dark:text-dark-text !font-saansBold",

    outline: "!text-light-primary !font-saansBold tracking-wide text-base",

    blockPrimary: "text-white !font-saansBold tracking-wide text-base",

    ghost: "text-light-primary !font-saansMedium underline",
  };

  return (
    <Pressable
      disabled={disabled || loading}
      className={`${base} ${variants[variant]} ${
        radiusVariants[radius]
      } ${disabled ? "opacity-50" : ""} ${className}`}
      {...props}
    >
      {loading ? (
        <ActivityIndicator color="#fff" />
      ) : (
        <P
          /*
           * Full width, centred: Android sizes the label for narrower text than
           * the bold font with letter spacing draws, so a label sized to its
           * own text wrapped its last word onto a clipped second line
           * ("CONTINUE TO" without "ESEWA").
           */
          className={`self-stretch text-center text-base ${textVariants[variant]} ${textClassName}`}
        >
          {
            /*
             * Upper-cased here rather than only styled: Android measures the
             * text before the uppercase style, so the wider capitals got cut
             * off ("CONTINUE TO" instead of "CONTINUE TO ESEWA").
             */
            typeof title === "string" && /\buppercase\b/.test(textClassName)
              ? title.toUpperCase()
              : title
          }
        </P>
      )}
    </Pressable>
  );
}
