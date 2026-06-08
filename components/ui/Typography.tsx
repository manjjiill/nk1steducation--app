import { Text, View, type TextProps, type ViewProps } from "react-native";

type CustomTextProps = TextProps & {
  className?: string;
};

type CustomViewProps = ViewProps & {
  className?: string;
};

export function H1({ className = "", ...props }: CustomTextProps) {
  return (
    <Text
      {...props}
      className={`text-5xl leading-[56px] font-editorialBold text-light-text dark:text-dark-text ${className}`}
    />
  );
}

export function H2({ className = "", ...props }: CustomTextProps) {
  return (
    <Text
      {...props}
      className={`text-4xl leading-[44px] font-editorialBold text-light-text dark:text-dark-text ${className}`}
    />
  );
}

export function H3({ className = "", ...props }: CustomTextProps) {
  return (
    <Text
      {...props}
      className={`text-3xl leading-[36px] font-editorialMedium text-light-text dark:text-dark-text ${className}`}
    />
  );
}

export function H4({ className = "", ...props }: CustomTextProps) {
  return (
    <Text
      {...props}
      className={`text-2xl leading-[32px] font-editorialMedium text-light-text dark:text-dark-text ${className}`}
    />
  );
}

export function P({ className = "", ...props }: CustomTextProps) {
  return (
    <Text
      {...props}
      className={`text-base leading-6 font-saansRegular text-light-text dark:text-dark-text ${className}`}
    />
  );
}

export function Div({ className = "", ...props }: CustomViewProps) {
  return (
    <View
      {...props}
      className={`bg-light-background dark:bg-dark-background ${className}`}
    />
  );
}