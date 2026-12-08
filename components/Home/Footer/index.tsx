import React from "react";
import { Image, Linking, Pressable, View } from "react-native";
import { H3, P } from "../../ui/Typography";

const SITE_INFO = {
  name: "NK Education",
  about:
    "NK Education aims to transform not just through words, but provide results with numbers!",
  copyright: "© 2026 NK Education. All rights reserved.",
  logoBlack: require("../../../assets/images/logo.webp"),
};

const SOCIAL = [
  {
    name: "Facebook",
    href: "https://www.facebook.com/share/1HeTj1XunT/?mibextid=wwXIfr",
    icon: require("../../../assets/icons/social/facebook.webp"),
  },
  {
    name: "Instagram",
    href: "https://www.instagram.com/nk1steducation?utm_source=qr",
    icon: require("../../../assets/icons/social/instagram.webp"),
  },
  {
    name: "YouTube",
    href: "https://youtube.com/@nk1stedutechapp?si=iGJtSCAXGCc8005Y",
    icon: require("../../../assets/icons/social/youtube.webp"),
  },
];

export default function Footer() {
  const openLink = async (url: string) => {
    try {
      await Linking.openURL(url);
    } catch {}
  };

  return (
    <View className="bg-black/[0.025] pt-[2.5rem] pb-[10rem]">
      <View className="w-[90%] self-center">
        <View className="flex-row items-center gap-4">
          <Image
            source={SITE_INFO.logoBlack}
            className="w-[3.5rem] h-[3.5rem]"
            resizeMode="contain"
          />

          <H3 className="font-editorialMedium tracking-tighter text-[1.15rem]">
            {SITE_INFO.name}
          </H3>
        </View>

        <P className="mt-5 text-[1rem] tracking-tight leading-6 text-black/70">
          {SITE_INFO.about}
        </P>

        <View className="mt-6">
          <H3 className="font-editorialMedium tracking-tighter capitalize text-[1.15rem]">
            Let’s get social :
          </H3>

          <View className="mt-3 flex-row items-center gap-3">
            {SOCIAL.map((item, index) => (
              <Pressable
                key={index}
                onPress={() => openLink(item.href)}
                className="w-[2.5rem] h-[2.5rem] rounded-full items-center justify-center"
              >
                <Image
                  source={item.icon}
                  className="w-full h-full"
                  resizeMode="contain"
                />
              </Pressable>
            ))}
          </View>
        </View>
      </View>

      <View className="w-full h-[2px] bg-black/10 mt-[2.5rem] mb-[1.5rem]" />

      <View className="w-[90%] self-center items-center">
        <P className="text-[0.925rem] text-center text-black/70">
          {SITE_INFO.copyright}
        </P>
      </View>
    </View>
  );
}
