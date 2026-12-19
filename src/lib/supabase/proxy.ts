import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { sanitizeNextPath } from "@/features/auth/auth-redirect";
import * as previewAccessService from "@/features/drafts/preview-access.service";

function redirectWithSessionCookies(
  response: NextResponse,
  destination: URL,
) {
  return withSessionCookies(response, NextResponse.redirect(destination));
}

function withSessionCookies(response: NextResponse, destination: NextResponse) {
  for (const cookie of response.cookies.getAll()) {
    destination.cookies.set(cookie);
  }
  for (const headerName of ["cache-control", "expires", "pragma"]) {
    const value = response.headers.get(headerName);
    if (value) {
      destination.headers.set(headerName, value);
    }
  }

  return destination;
}

export async function refreshSupabaseSession(request: NextRequest) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabasePublishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !supabasePublishableKey) {
    throw new Error("Missing Supabase environment variables");
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(supabaseUrl, supabasePublishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }

        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
        for (const [name, value] of Object.entries(headers)) {
          response.headers.set(name, value);
        }
      },
    },
  });

  const { data, error } = await supabase.auth.getClaims();
  if (error) {
    throw error;
  }

  const pathname = request.nextUrl.pathname;
  const isDashboardRoute =
    pathname === "/dashboard" || pathname.startsWith("/dashboard/");
  const isOnboardingRoute =
    pathname === "/onboarding" || pathname.startsWith("/onboarding/");
  const isDraftPreviewRoute =
    pathname.startsWith("/preview/") &&
    !pathname.startsWith("/preview/sample/");
  const isAuthRoute = pathname === "/login" || pathname === "/signup";

  if (
    !data?.claims?.sub &&
    (isDashboardRoute || isOnboardingRoute || isDraftPreviewRoute)
  ) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.search = "";
    loginUrl.searchParams.set(
      "next",
      sanitizeNextPath(`${pathname}${request.nextUrl.search}`),
    );
    return redirectWithSessionCookies(response, loginUrl);
  }

  if (isDraftPreviewRoute && data?.claims?.sub) {
    const { data: sessionData, error: sessionError } =
      await supabase.auth.getSession();
    if (sessionError) {
      throw sessionError;
    }

    const draftId = pathname.split("/")[2] ?? "";
    if (!sessionData.session?.access_token) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      loginUrl.search = "";
      loginUrl.searchParams.set(
        "next",
        sanitizeNextPath(`${pathname}${request.nextUrl.search}`),
      );
      return redirectWithSessionCookies(response, loginUrl);
    }

    const ownsDraft = await previewAccessService.userOwnsDraftPreview(
      data.claims.sub,
      draftId,
      sessionData.session.access_token,
    );
    if (!ownsDraft) {
      return withSessionCookies(
        response,
        new NextResponse("Not Found", {
          headers: { "Cache-Control": "private, no-store" },
          status: 404,
        }),
      );
    }
  }

  if (data?.claims?.sub && isAuthRoute) {
    const destination = sanitizeNextPath(
      request.nextUrl.searchParams.get("next"),
    );
    return redirectWithSessionCookies(
      response,
      new URL(destination, request.url),
    );
  }

  return response;
}
