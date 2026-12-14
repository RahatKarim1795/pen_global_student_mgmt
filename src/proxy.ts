import { NextResponse, type NextRequest } from "next/server";
import { ROLE_COOKIE, STUDENT_COOKIE } from "@/lib/session-cookies";

// Optimistic check only: pages and API routes re-check the session themselves.
export function proxy(request: NextRequest) {
  const role = request.cookies.get(ROLE_COOKIE)?.value;
  const allowed = request.nextUrl.pathname.startsWith("/staff")
    ? role === "staff"
    : role === "student" && request.cookies.has(STUDENT_COOKIE);

  if (!allowed) return NextResponse.redirect(new URL("/", request.url));
}

export const config = {
  matcher: ["/staff/:path*", "/student/:path*"],
};
