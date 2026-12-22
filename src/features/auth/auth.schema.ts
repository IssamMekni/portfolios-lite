import { z } from "zod";

const emailSchema = z
  .string()
  .trim()
  .email("Enter a valid email address.")
  .transform((email) => email.toLowerCase());

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password."),
  next: z.string().optional(),
});

export const signUpSchema = z.object({
  email: emailSchema,
  password: z
    .string()
    .min(6, "Use a password with at least 6 characters.")
    .max(128, "Password must be 128 characters or fewer."),
  next: z.string().optional(),
});

export const oauthProviderSchema = z.enum(["google", "github"]);

export const deleteAccountSchema = z.object({
  confirmation: z.string().trim().min(1, "Type your username to confirm."),
});

export type SignInInput = z.infer<typeof signInSchema>;
export type SignUpInput = z.infer<typeof signUpSchema>;
export type OAuthProvider = z.infer<typeof oauthProviderSchema>;
export type DeleteAccountInput = z.infer<typeof deleteAccountSchema>;
