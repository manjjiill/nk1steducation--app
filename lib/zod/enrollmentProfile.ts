import { z } from "zod";

const educationMediums = ["NEPALI", "ENGLISH"] as const;

export const enrollmentProfileSchema = z.object({
  phone: z
    .string()
    .trim()
    .min(1, "Phone number is required")
    .regex(
      /^(?:\+977|977)?(?:97|98)\d{8}$/,
      "Enter a valid Nepal mobile number",
    ),

  institutionName: z
    .string()
    .trim()
    .min(2, "School or college name is required")
    .max(150, "Institution name is too long"),

  educationMedium: z
    .string()
    .min(1, "Select your education medium")
    .refine(
      (value) => educationMediums.includes(value as "NEPALI" | "ENGLISH"),
      {
        message: "Select your education medium",
      },
    ),
});

export type EnrollmentProfileFormValues = z.infer<
  typeof enrollmentProfileSchema
>;
