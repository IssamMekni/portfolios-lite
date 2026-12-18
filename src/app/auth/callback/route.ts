import { NextResponse, type NextRequest } from "next/server";
import * as authService from "@/features/auth/auth.service";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");

  if (searchParams.has("error") || !code) {
    return NextResponse.redirect(
      new URL("/login?error=oauth", request.url),
    );
  }

  const result = await authService.completeOAuth(code);
  if (!result.ok) {
    return NextResponse.redirect(
      new URL("/login?error=callback", request.url),
    );
  }

  const destination = authService.sanitizeNextPath(searchParams.get("next"));
  return NextResponse.redirect(new URL(destination, request.url));
}
