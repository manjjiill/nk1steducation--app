import Toast from "react-native-toast-message";
import { z } from "zod";
import { View } from "react-native";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Input } from "../ui/Input";
import { Button } from "../ui/Button";
import { GoogleButton } from "./SocialLogin";
import { Separator } from "../ui/Seperator";
import { P } from "../ui/Typography";
import { router } from "expo-router";
import { Pressable } from "react-native";
import { useAuth } from "../../lib/api/auth/auth.hook";
import { showErrorToast } from "../../utils/showErrorToast";
import { GoogleSignin, statusCodes } from "@react-native-google-signin/google-signin";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function Login() {
  const { login, isLoggingIn, loginWithGoogle, isLoggingInWithGoogle } =
    useAuth();

  const { control, handleSubmit } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (data: LoginForm) => {
    try {
      await login({
        email: data.email.trim().toLowerCase(),
        password: data.password,
      });

      Toast.show({
        type: "success",
        text1: "Logged in",
        text2: "Welcome back!",
      });

      router.replace("/(tabs)/profile");
    } catch (error) {
      console.log("LOGIN ERROR:", error);
      showErrorToast(error, "Login failed");
    }
  };

  const handleGoogleLogin = async () => {
    try {
      const userInfo = await GoogleSignin.signIn();

      const idToken = userInfo.data?.idToken;

      if (!idToken) {
        throw new Error("Google ID token not found");
      }

      await loginWithGoogle({ idToken });

      Toast.show({
        type: "success",
        text1: "Login successful",
        text2: "Signed in with Google.",
      });

      router.replace("/(tabs)/profile");
    } catch (error: any) {
      if (error?.code === statusCodes.SIGN_IN_CANCELLED) {
        return;
      }

      if (error?.code === statusCodes.IN_PROGRESS) {
        return;
      }

      if (error?.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        Toast.show({
          type: "error",
          text1: "Google Play Services unavailable",
          text2: "Please update Google Play Services and try again.",
        });
        return;
      }

      showErrorToast(error, "Google login failed");
    }
  };

  return (
    <View className="gap-5">
      <GoogleButton
        onPress={handleGoogleLogin}
        disabled={isLoggingInWithGoogle}
      />
      <Separator />

      <Input
        control={control}
        name="email"
        label="Email"
        placeholder="Enter email"
        keyboardType="email-address"
        autoCapitalize="none"
      />

      <View className="flex justify-end w-full items-end flex-col gap-y-0.5">
        <View className="w-full">
          <Input
            control={control}
            name="password"
            label="Password"
            placeholder="Enter password"
            secureTextEntry
          />
        </View>

        <Pressable onPress={() => router.push("/forgot-password")}>
          <P className="text-gray-500 font-saansMedium">Forgot Password?</P>
        </Pressable>
      </View>

      <Button
        title={isLoggingIn ? "Logging in..." : "Login"}
        className="mt-4"
        onPress={handleSubmit(onSubmit)}
        disabled={isLoggingIn}
      />
    </View>
  );
}
