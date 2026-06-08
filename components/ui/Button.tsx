import {
  Pressable,
  ActivityIndicator,
  type PressableProps,
} from "react-native";
import { P } from "./Typography";

type Variant = "primary" | "blockPrimary" | "secondary" | "outline" | "ghost";

type ButtonProps = PressableProps & {
  title: string;
  loading?: boolean;
  disabled?: boolean;
  variant?: Variant;
  className?: string;
  textClassName?: string;
};

export function Button({
  title,
  loading = false,
  disabled = false,
  variant = "primary",
  className = "",
  textClassName = "",
  ...props
}: ButtonProps) {
  const base = "py-4 rounded-lg items-center justify-center";

  const variants: Record<Variant, string> = {
    primary:
      "bg-light-primary dark:bg-dark-primary w-[100%] !py-5 !rounded-full self-center",
    secondary: "bg-light-secondary dark:bg-dark-secondary",
    outline: "border-[1.25px] border-light-primary",
    blockPrimary: "!bg-light-primary !rounded-lg !px-5",
    ghost: "",
  };

  const textVariants: Record<Variant, string> = {
    primary: "text-white tracking-tight font-saansSemiBold uppercase",
    secondary: "text-light-text dark:text-dark-text",
    outline: "!text-light-primary !font-saansBold !tracking-wide !text-base",
    blockPrimary: "!text-white !font-saansBold !tracking-wide !text-base",
    ghost: "text-light-primary font-saansMedium underline",
  };

  return (
    <Pressable
      disabled={disabled || loading}
      className={`${base} ${variants[variant]} ${
        disabled ? "opacity-50" : ""
      } ${className}`}
      {...props}
    >
      {loading ? (
        <ActivityIndicator color="#fff" />
      ) : (
        <P
          className={`font-saansBold text-base ${textVariants[variant]} ${textClassName}`}
        >
          {title}
        </P>
      )}
    </Pressable>
  );
}
