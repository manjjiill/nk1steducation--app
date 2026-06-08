import { z } from "zod";
import { Image, View } from "react-native";
import { router } from "expo-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Screen } from "../../components/ui/Screen";
import { H1, P } from "../../components/ui/Typography";
import { Input } from "../../components/ui/Input";
import { Button } from "../../components/ui/Button";

const resetPasswordSchema = z
  .object({
    password: z.string().min(6, "Password must be at least 6 characters"),
    confirmPassword: z.string().min(6, "Confirm password is required"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type ResetPasswordForm = z.infer<typeof resetPasswordSchema>;

export default function ResetPassword() {
  const { control, handleSubmit } = useForm<ResetPasswordForm>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      password: "",
      confirmPassword: "",
    },
  });

  const onSubmit = (data: ResetPasswordForm) => {
    console.log(data);
    router.replace("/auth");
  };

  return (
    <Screen scroll className="px-6 py-10">
      <View className="items-center">
        <Image
          source={require("../../assets/images/logo.png")}
          className="mb-5 h-20 w-20"
          resizeMode="contain"
        />

        <H1 className="text-center font-editorialLight">Reset Password</H1>

        <P className="mt-4 text-center">
          Create a new password and confirm it below.
        </P>
      </View>

      <View className="mt-10 gap-5">
        <Input
          control={control}
          name="password"
          label="Password"
          placeholder="Enter new password"
          secureTextEntry
        />

        <Input
          control={control}
          name="confirmPassword"
          label="Confirm Password"
          placeholder="Confirm new password"
          secureTextEntry
        />

        <Button
          title="Reset Password"
          className="mt-4"
          onPress={handleSubmit(onSubmit)}
        />

        <Button
          title="Back to Login"
          variant="ghost"
          onPress={() => router.replace("/auth")}
        />
      </View>
    </Screen>
  );
}
