import { useState } from "react";
import { Image, Pressable, View } from "react-native";
import { H1, P } from "../../components/ui/Typography";
import { Screen } from "../../components/ui/Screen";
import Login from "../../components/Auth/Login";
import Signup from "../../components/Auth/Signup";
import PublicOnlyRoute from "../../components/Auth/PublicOnlyRoute";

export default function Auth() {
  const [tab, setTab] = useState<"login" | "signup">("login");

  const isLogin = tab === "login";

  return (
    <PublicOnlyRoute>
      <Screen scroll className="px-6 py-10">
        <View className="items-center">
          <Image
            source={require("../../assets/images/logo.webp")}
            className="mb-5 h-20 w-20"
            resizeMode="contain"
          />

          <H1 className="text-center font-editorialLight">
            {isLogin ? "Welcome Back" : "Create Account"}
          </H1>

          <P className="mt-1.5 mb-2.5 text-center">
            {isLogin
              ? "Login to continue your learning journey."
              : "Sign up and start building your workout routine."}
          </P>
        </View>

        <View className="mt-8 flex-row rounded-full bg-light-primary/10 p-1">
          <Pressable
            onPress={() => setTab("login")}
            className={`flex-1 rounded-full py-3 ${
              isLogin ? "bg-light-primary" : ""
            }`}
          >
            <P
              className={`text-center font-saansSemiBold uppercase text-black/70 ${isLogin ? "!text-white" : ""}`}
            >
              Login
            </P>
          </Pressable>

          <Pressable
            onPress={() => setTab("signup")}
            className={`flex-1 rounded-full py-3 ${
              !isLogin ? "bg-light-primary" : ""
            }`}
          >
            <P
              className={`text-center font-saansSemiBold uppercase text-black/70  ${!isLogin ? "!text-white" : ""}`}
            >
              Signup
            </P>
          </Pressable>
        </View>

        <View className="mt-8 flex-1">{isLogin ? <Login /> : <Signup />}</View>
      </Screen>
    </PublicOnlyRoute>
  );
}
