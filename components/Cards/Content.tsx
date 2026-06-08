import React from "react";
import { View } from "react-native";
import { H2 } from "../ui/Typography";

type ContentCardProps = {
  title?: string;
  children: React.ReactNode;
};

export default function ContentCard({ title, children }: ContentCardProps) {
  return (
    <View className="w-full bg-white rounded-2xl pt-3.5 px-5 py-5 border border-black/5">
      {title && <H2 className="text-[1.75rem] mb-6 border-b border-black/10 pb-2 !font-editorialMedium tracking-tighter !text-light-primary">{title}</H2>}

      <View>{children}</View>
    </View>
  );
}
