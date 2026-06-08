import { z } from "zod";
import { Image, Text, View } from "react-native";
import { router } from "expo-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Screen } from "../../components/ui/Screen";
import { H1, P } from "../../components/ui/Typography";
import { Input } from "../../components/ui/Input";
import { Button } from "../../components/ui/Button";
import { useState } from "react";
import { useAuth } from "../../lib/api/auth/auth.hook";

const forgotPasswordSchema = z.object({
  email: z.string().email("Enter a valid email"),
});

type ForgotPasswordForm = z.infer<typeof forgotPasswordSchema>;

export default function ForgotPassword() {
  const [successMessage, setSuccessMessage] = useState("");

  const { forgotPassword, isForgettingPassword, errorForgotPassword } = useAuth(
    {
      enabled: false,
    },
  );

  const { control, handleSubmit } = useForm<ForgotPasswordForm>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: "",
    },
  });

  const onSubmit = async (data: ForgotPasswordForm) => {
    try {
      setSuccessMessage("");

      const message = await forgotPassword({
        email: data.email.trim().toLowerCase(),
      });

      setSuccessMessage(
        message || "Password reset instructions have been sent to your email.",
      );
    } catch (error) {
      console.log("FORGOT PASSWORD ERROR:", error);
    }
  };

  return (
    <Screen scroll className="px-6 py-10">
      <View className="items-center">
        <Image
          source={require("../../assets/images/logo.png")}
          className="mb-5 h-20 w-20"
          resizeMode="contain"
        />

        <H1 className="text-center font-editorialLight">Forgot Password?</H1>

        <P className="mt-4 text-center">
          Enter your email and we’ll send you instructions to reset your
          password.
        </P>
      </View>

      <View className="mt-10 gap-5">
        <Input
          control={control}
          name="email"
          label="Email"
          placeholder="Enter email"
          keyboardType="email-address"
          autoCapitalize="none"
        />

        {successMessage ? (
          <Text className="rounded-2xl bg-green-50 px-4 py-3 font-saansMedium text-sm text-green-700">
            {successMessage}
          </Text>
        ) : null}

        {errorForgotPassword ? (
          <Text className="rounded-2xl bg-red-50 px-4 py-3 font-saansMedium text-sm text-red-700">
            {errorForgotPassword.message}
          </Text>
        ) : null}

        <Button
          title={isForgettingPassword ? "Sending..." : "Send Reset Link"}
          className="mt-4"
          disabled={isForgettingPassword}
          onPress={handleSubmit(onSubmit)}
        />

        <Button
          title="Back to Login"
          variant="ghost"
          disabled={isForgettingPassword}
          onPress={() => router.back()}
        />
      </View>
    </Screen>
  );
}
