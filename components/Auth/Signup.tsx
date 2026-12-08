import Toast from "react-native-toast-message";
import { z } from "zod";
import { Platform, View } from "react-native";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Input } from "../ui/Input";
import { Button } from "../ui/Button";
import { GoogleButton } from "./SocialLogin";
import { Separator } from "../ui/Seperator";
import { useAuth } from "../../lib/api/auth/auth.hook";
import { useRouter } from "expo-router";
import { showErrorToast } from "../../utils/showErrorToast";
import {
  statusCodes,
} from "@react-native-google-signin/google-signin";
import { signInWithGoogleAccountPicker } from "../../lib/google/googleSignin";
import { getLocales } from "expo-localization";

const signupSchema = z
  .object({
    fullName: z.string().min(2, "Full name is required"),
    email: z.string().email("Enter a valid email"),
    phone: z
      .string()
      .regex(
        /^(?:\+977|977)?(97|98)\d{8}$/,
        "Phone must be a valid Nepali mobile number",
      ),
    password: z.string().min(6, "Password must be at least 6 characters"),
    passwordConfirmation: z
      .string()
      .min(6, "Confirm password must be at least 6 characters"),
  })
  .refine((data) => data.password === data.passwordConfirmation, {
    message: "Passwords do not match",
    path: ["passwordConfirmation"],
  });

type SignupForm = z.infer<typeof signupSchema>;

export default function Signup() {
  const { register, isRegistering, loginWithGoogle, isLoggingInWithGoogle } =
    useAuth();

  const router = useRouter();

  /**
   * Android:
   * Always show Google login.
   *
   * iOS:
   * Show only when device region is Nepal.
   */
  const isNepal = getLocales().some(
    (locale) => locale.regionCode?.toUpperCase() === "NP",
  );

  const showGoogleLogin =
    Platform.OS === "android" || (Platform.OS === "ios" && isNepal);

  const { control, handleSubmit } = useForm<SignupForm>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      fullName: "",
      email: "",
      phone: "",
      password: "",
      passwordConfirmation: "",
    },
  });

  const onSubmit = async (data: SignupForm) => {
    try {
      await register({
        name: data.fullName,
        email: data.email,
        phone: data.phone,
        password: data.password,
        passwordConfirmation: data.passwordConfirmation,
      });

      Toast.show({
        type: "success",
        text1: "Account created",
        text2: "Signup successful.",
      });

      router.replace("/(tabs)/profile");
    } catch (error) {
      showErrorToast(error, "Signup failed");
    }
  };

  const handleGoogleLogin = async () => {
    try {
      const userInfo = await signInWithGoogleAccountPicker();

      if (userInfo.type === "cancelled") return;

      const idToken = userInfo.data?.idToken;

      if (!idToken) {
        throw new Error("Google ID token not found");
      }

      await loginWithGoogle({
        idToken,
      });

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

  const isSignupPending = isRegistering || isLoggingInWithGoogle;

  return (
    <View className="gap-5">
      {showGoogleLogin && (
        <>
          <GoogleButton
            onPress={handleGoogleLogin}
            disabled={isSignupPending}
            loading={isLoggingInWithGoogle}
          />

          <Separator />
        </>
      )}

      <Separator />

      <Input
        control={control}
        name="fullName"
        label="Full Name"
        placeholder="Enter full name"
        autoCapitalize="words"
      />

      <Input
        control={control}
        name="email"
        label="Email"
        placeholder="Enter email"
        keyboardType="email-address"
        autoCapitalize="none"
      />

      <Input
        control={control}
        name="phone"
        label="Phone Number"
        placeholder="Enter phone number"
        keyboardType="phone-pad"
        maxLength={10}
      />

      <Input
        control={control}
        name="password"
        label="Password"
        placeholder="Enter password"
        secureTextEntry
      />

      <Input
        control={control}
        name="passwordConfirmation"
        label="Confirm Password"
        placeholder="Confirm password"
        secureTextEntry
      />

      <Button
        title={isRegistering ? "Creating account..." : "Signup"}
        className="mt-4"
        onPress={handleSubmit(onSubmit)}
        disabled={isSignupPending}
      />
    </View>
  );
}
