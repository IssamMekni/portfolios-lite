import { Suspense } from "react";
import { AuthForm } from "@/features/auth/components/auth-form";
import { AuthPageFallback } from "@/features/auth/components/auth-page-fallback";
import { sanitizeNextPath } from "@/features/auth/auth-redirect";
import {
  signInAction,
  signUpAction,
  startOAuthAction,
} from "../actions";

type SignupPageProps = {
  searchParams: Promise<{ next?: string }>;
};

async function SignupContent({ searchParams }: SignupPageProps) {
  const params = await searchParams;

  return (
    <AuthForm
      mode="signup"
      nextPath={sanitizeNextPath(params.next)}
      signInAction={signInAction}
      signUpAction={signUpAction}
      startOAuthAction={startOAuthAction}
    />
  );
}

export default function SignupPage({ searchParams }: SignupPageProps) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-4 py-10">
      <Suspense fallback={<AuthPageFallback />}>
        <SignupContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
