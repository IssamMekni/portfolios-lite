import type { ActionResult } from "@/lib/result";
import type { MainProfile } from "./profiles.schema";

export type UsernameAvailabilityState =
  | {
      requestId: number;
      result: ActionResult<{ username: string; available: boolean }>;
    }
  | null;

export type OnboardingActionState = ActionResult<{ profile: MainProfile }> | null;

export type GeneralInfoSaveState = {
  revision: number;
  result: ActionResult<void>;
} | null;
