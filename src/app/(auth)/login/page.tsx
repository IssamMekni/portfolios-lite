import { Suspense } from "react";
import { AuthForm } from "@/features/auth/components/auth-form";
import { AuthPageFallback } from "@/features/auth/components/auth-page-fallback";
import { sanitizeNextPath } from "@/features/auth/auth-redirect";
import {
  signInAction,
  signUpAction,
  startOAuthAction,
} from "../actions";

type LoginPageProps = {
  searchParams: Promise<{ error?: string; next?: string }>;
};

function getCallbackError(error: string | undefined) {
  if (error === "oauth") {
    return "Sign-in was cancelled or the provider returned an error. Try again.";
  }
  if (error === "callback") {
    return "We couldn't complete sign-in. Start again from this page.";
  }
  return undefined;
}

async function LoginContent({ searchParams }: LoginPageProps) {
  const params = await searchParams;

  return (
    <AuthForm
      callbackError={getCallbackError(params.error)}
      mode="login"
      nextPath={sanitizeNextPath(params.next)}
      signInAction={signInAction}
      signUpAction={signUpAction}
      startOAuthAction={startOAuthAction}
    />
  );
}

export default function LoginPage({ searchParams }: LoginPageProps) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-4 py-10">
      <Suspense fallback={<AuthPageFallback />}>
        <LoginContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
