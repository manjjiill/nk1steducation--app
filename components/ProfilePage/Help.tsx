import { useState } from "react";
import { View, ScrollView, Pressable, Linking } from "react-native";
import { PageBanner } from "../ui/PageBanner";
import { P } from "../ui/Typography";
import { Ionicons } from "@expo/vector-icons";

type HelpItem =
  | {
      label: string;
      icon: string;
      content: string;
      custom?: never;
    }
  | {
      label: string;
      icon: string;
      custom: React.ReactNode;
      content?: never;
    };

export default function Help() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const helpItems: HelpItem[] = [
    {
      label: "FAQs",
      icon: "help-circle-outline",
      custom: (
        <P>
          Read our{" "}
          <P
            className="!text-light-primary !font-saansBold capitalize"
            onPress={() =>
              Linking.openURL("https://nk1steducation.com/contact-us")
            }
          >
            FAQs
          </P>{" "}
          if you have any questions—your answer might already be there.
        </P>
      ),
    },

    {
      label: "Contact Support",
      icon: "call-outline",
      custom: (
        <View className="gap-1 mt-2">
          <P onPress={() => Linking.openURL("tel:+977 9746597894")}>
            Call us at:{" "}
            <P className="!text-light-primary !font-saansBold">+977 9746597894</P>
          </P>

          <P onPress={() => Linking.openURL("https://wa.me/9779746597894")}>
            Chat with us on:{" "}
            <P className="!text-green-600 !font-saansBold">WhatsApp</P>
          </P>
        </View>
      ),
    },

    {
      label: "Report an Issue",
      icon: "alert-circle-outline",
      custom: (
        <P className="!text-lg">
          If any problem occurs and our helpline is busy you can contact us
          through our{" "}
          <P
            className="!text-light-primary !font-saansBold capitalize"
            onPress={() =>
              Linking.openURL("https://nk1steducation.com/contact-us")
            }
          >
            contact page
          </P>
          .
        </P>
      ),
    },

    {
      label: "Terms & Conditions",
      icon: "document-text-outline",
      custom: (
        <P className="!text-lg">
          To know more about our policy you can read our{" "}
          <P
            className="!text-light-primary !font-saansBold capitalize"
            onPress={() =>
              Linking.openURL("https://nk1steducation.com/privacy-policy")
            }
          >
            privacy policy
          </P>{" "}
          and{" "}
          <P
            className="!text-light-primary !font-saansBold capitalize"
            onPress={() =>
              Linking.openURL("https://nk1steducation.com/terms-and-conditions")
            }
          >
            terms of condition
          </P>
          .
        </P>
      ),
    },
  ];

  return (
    <View className="flex-1 bg-white">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerClassName="pb-[6.5rem]"
      >
        <PageBanner
          title="Help"
          subtitle="How can we assist you?"
          backHref={"/profile"}
        />

        <View className="px-6 mt-6">
          <View className="rounded-2xl bg-gray-100 overflow-hidden">
            {helpItems.map((item, index) => {
              const isLast = index === helpItems.length - 1;
              const isOpen = openIndex === index;

              return (
                <View
                  key={item.label}
                  className={!isLast ? "border-b border-black/5" : ""}
                >
                  <Pressable
                    className="flex-row items-center justify-between px-5 py-5"
                    onPress={() => setOpenIndex(isOpen ? null : index)}
                  >
                    <View className="flex-row items-center gap-3 flex-1">
                      <Ionicons
                        name={item.icon as any}
                        size={20}
                        color="#333"
                      />

                      <P className="text-lg font-saansSemiBold text-gray-900">
                        {item.label}
                      </P>
                    </View>

                    <Ionicons
                      name={isOpen ? "chevron-up" : "chevron-down"}
                      size={18}
                      color="#999"
                    />
                  </Pressable>

                  {isOpen && (
                    <View className="px-5 pb-5">
                      {item.custom ? (
                        item.custom
                      ) : (
                        <P className="text-base leading-6 text-black/60">
                          {item.content}
                        </P>
                      )}
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
