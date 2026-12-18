import type { ActionResult } from "@/lib/result";

export type AuthUser = {
  id: string;
  email: string | null;
};

export type AuthFormState = ActionResult<{ message: string }> | null;

export type AuthFormAction = (
  state: AuthFormState,
  formData: FormData,
) => Promise<AuthFormState>;

export type OAuthFormAction = (
  provider: "google" | "github",
  state: AuthFormState,
  formData: FormData,
) => Promise<AuthFormState>;
