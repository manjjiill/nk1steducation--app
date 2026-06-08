import React, { useEffect } from "react";
import ImageUpload, { PickedImage } from "@/components/ui/ImageUpload";
import RichTextEditor from "@/components/ui/RichTextEditor";
import { Pressable, View } from "react-native";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import Toast from "react-native-toast-message";

import { Button } from "@/components/ui/Button";
import { P } from "@/components/ui/Typography";
import { Select } from "@/components/ui/Select";

export type DiscussionType = "academic" | "non_academic";

const stripHtml = (html: string) =>
  html
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .trim();

const discussionPostSchema = z.object({
  type: z.enum(["academic", "non_academic"], {
    message: "Discussion type is required",
  }),

  content: z
    .string()
    .min(1, "Discussion content is required")
    .refine((value) => stripHtml(value).length > 0, {
      message: "Discussion content is required",
    })
    .refine((value) => stripHtml(value).length <= 5000, {
      message: "Discussion content cannot exceed 5000 characters",
    }),

  discussionImage: z
    .object({
      uri: z.string(),
      fileName: z.string().nullable().optional(),
      mimeType: z.string().optional(),
    })
    .nullable(),
});

export type DiscussionFormValues = z.infer<typeof discussionPostSchema>;

type DiscussionPostFormProps = {
  mode?: "create" | "update";
  initialValues?: Partial<DiscussionFormValues>;
  isSubmitting?: boolean;
  onSubmit: (values: DiscussionFormValues) => void | Promise<void>;
  onCancel?: () => void;
};

const discussionTypeOptions = [
  {
    label: "Academic",
    value: "academic",
  },
  {
    label: "Non Academic",
    value: "non_academic",
  },
];

const DiscussionPostForm = ({
  mode = "create",
  initialValues,
  isSubmitting = false,
  onSubmit,
  onCancel,
}: DiscussionPostFormProps) => {
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<DiscussionFormValues>({
    resolver: zodResolver(discussionPostSchema),
    defaultValues: {
      type: initialValues?.type ?? "academic",
      content: initialValues?.content ?? "",
      discussionImage: initialValues?.discussionImage ?? null,
    },
  });

  useEffect(() => {
    reset({
      type: initialValues?.type ?? "academic",
      content: initialValues?.content ?? "",
      discussionImage: initialValues?.discussionImage ?? null,
    });
  }, [
    initialValues?.type,
    initialValues?.content,
    initialValues?.discussionImage,
    reset,
  ]);

  const handleValidSubmit = async (values: DiscussionFormValues) => {
    console.log("DISCUSSION FORM VALID VALUES:", values);
    await onSubmit(values);
  };

  const handleInvalidSubmit = (formErrors: typeof errors) => {
    console.log("DISCUSSION FORM ERRORS:", formErrors);

    const firstError =
      formErrors.type?.message ||
      formErrors.content?.message ||
      formErrors.discussionImage?.message ||
      "Please check the form and try again.";

    Toast.show({
      type: "error",
      text1: firstError,
    });
  };

  return (
    <View>
      <Select
        control={control}
        name="type"
        label="Discussion Type"
        placeholder="Select discussion type"
        options={discussionTypeOptions}
      />

      {errors.type?.message && (
        <P className="text-sm text-red-500 mt-1">{errors.type.message}</P>
      )}

      <View className="mt-5">
        <RichTextEditor
          control={control}
          name="content"
          label="Content"
          placeholder="Write your discussion..."
        />
      </View>

      <Controller
        control={control}
        name="discussionImage"
        render={({ field: { value, onChange } }) => (
          <View className="mt-5">
            <ImageUpload
              label="Image"
              value={value as PickedImage | null}
              onChange={onChange}
            />

            {errors.discussionImage?.message && (
              <P className="text-sm text-red-500 mt-1">
                {errors.discussionImage.message}
              </P>
            )}
          </View>
        )}
      />

      <View className="flex-row gap-3 mt-6">
        {onCancel && (
          <Pressable
            onPress={onCancel}
            disabled={isSubmitting}
            className="flex-1"
          >
            <Button
              variant="outline"
              title="Cancel"
              className="!bg-transparent !rounded-full !border-red-600"
              textClassName="!text-sm uppercase !text-red-600"
            />
          </Pressable>
        )}

        <Button
          title={
            isSubmitting ? "Saving..." : mode === "update" ? "Update" : "Post"
          }
          textClassName="!text-sm"
          disabled={isSubmitting}
          onPress={handleSubmit(handleValidSubmit, handleInvalidSubmit)}
        />
      </View>
    </View>
  );
};

export default DiscussionPostForm;
