import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  if (!request.nextUrl.pathname.startsWith("/admin")) {
    return NextResponse.next();
  }

  const authHeader = request.headers.get("authorization");
  const password = process.env.ADMIN_PASSWORD;

  if (!password) {
    return new NextResponse("Missing ADMIN_PASSWORD", { status: 500 });
  }

  if (!authHeader || !authHeader.startsWith("Basic ")) {
    return new NextResponse("Auth required", {
      status: 401,
      headers: { "WWW-Authenticate": "Basic" },
    });
  }

  const base64Credentials = authHeader.split(" ")[1];
  const credentials = globalThis.atob(base64Credentials);
  const [, providedPassword] = credentials.split(":");

  if (providedPassword !== password) {
    return new NextResponse("Unauthorized", {
      status: 401,
      headers: { "WWW-Authenticate": "Basic" },
    });
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
