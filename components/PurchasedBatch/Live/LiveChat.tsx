import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity } from "react-native";
import ChatMessages from "./ChatMessages";
import { currentUser, initialMessages } from "./chatData";

const LiveChat = () => {
  const [messages, setMessages] = useState(initialMessages);
  const [message, setMessage] = useState("");

  const sendMessage = () => {
    if (!message.trim()) return;

    setMessages((prev) => [
      ...prev,
      {
        _id: Date.now().toString(),
        text: message.trim(),
        sender: currentUser,
        timestamp: "Now",
      },
    ]);

    setMessage("");
  };

  return (
    <View className="mt-5 rounded-2xl border border-black/20 overflow-hidden h-[420px]">
      <View className="h-[3rem] bg-primary/10 justify-center px-5 border-b bg-light-primary/10 border-black/20">
        <Text className="font-editorialMedium text-light-primary text-lg">
          Live Chat
        </Text>
      </View>

      <ChatMessages messages={messages} />

      <View className="px-3 pb-5 pt-5 border-t border-black/20">
        <View className="h-[3.5rem] bg-light-primary/10 rounded-full flex-row items-center px-1">
          <TextInput
            value={message}
            onChangeText={setMessage}
            placeholder="Ask Your Doubts..."
            placeholderTextColor="rgba(0,0,0,0.55)"
            className="flex-1 h-full px-3 pl-5 font-saansMedium tracking-tight text-black"
          />

          <TouchableOpacity
            disabled={!message.trim()}
            onPress={sendMessage}
            className={`w-[3rem] h-[3rem] rounded-full items-center justify-center ${
              message.trim() ? "bg-light-primary" : "bg-light-primary/70"
            }`}
          >
            <Text className="text-white font-bold">➤</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

export default LiveChat;
