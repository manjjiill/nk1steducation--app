import React, { useRef } from "react";
import { View, Text, ScrollView } from "react-native";
import { currentUser } from "./chatData";
import RemoteImage from "../../ui/RemoteImage";

const bubbleColors = [
  "bg-blue-500/10",
  "bg-purple-500/10",
  "bg-green-500/10",
  "bg-orange-500/10",
  "bg-red-500/10",
  "bg-cyan-500/10",
];

const getInitials = (name: string) =>
  name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

const ChatMessages = ({ messages }: any) => {
  const scrollRef = useRef<ScrollView>(null);

  return (
    <ScrollView
      ref={scrollRef}
      className="flex-1 px-3 py-3"
      onContentSizeChange={() =>
        scrollRef.current?.scrollToEnd({ animated: true })
      }
    >
      <View className="flex flex-col gap-y-5">
        {messages.map((msg: any, index: number) => {
          const isMe = msg.sender._id === currentUser._id;
          const bubbleColor = bubbleColors[index % bubbleColors.length];

          return (
            <View
              key={msg._id}
              className={`mb-4 gap-x-2.5 flex-row ${isMe ? "justify-end" : "justify-start"}`}
            >
              {!isMe && (
                <View className="w-10 h-10 mt-[1rem] rounded-full bg-light-primary/20 mr-2 items-center justify-center overflow-hidden">
                  {msg.sender.photo ? (
                    <RemoteImage
                      source={{ uri: msg.sender.photo }}
                      className="w-full h-full"
                    />
                  ) : (
                    <Text className="text-primary text-base font-saansSemiBold">
                      {getInitials(msg.sender.name)}
                    </Text>
                  )}
                </View>
              )}

              <View
                className={`max-w-[78%] ${isMe ? "items-end" : "items-start"}`}
              >
                <View className="flex-row items-center mb-1 gap-x-2">
                  <Text className="font-saansMedium tracking-tight text-light-primary text-base">
                    {msg.sender.name}
                  </Text>
                  <Text className="text-[12px] tracking-tight text-black/70 font-saansMedium">
                    {msg.timestamp}
                  </Text>
                </View>

                <View
                  className={`rounded-lg border px-3 py-2 ${isMe ? "bg-light-primary !border-transparent" : `${bubbleColor} border-black/10 `}`}
                >
                  <Text
                    className={`text-[13.5px] leading-5 font-saansSemiBold tracking-tight ${isMe ? "text-white" : "text-black/80"}`}
                  >
                    {msg.text}
                  </Text>
                </View>

                {isMe && (
                  <Text className="text-[11px] text-black/80 mt-1 tracking-tight font-saansMedium">
                    Sent
                  </Text>
                )}
              </View>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
};

export default ChatMessages;
