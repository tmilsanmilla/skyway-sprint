import { NextResponse, type NextRequest } from "next/server";

// Restrict the service hostname to guest admission and signed, fixed
// server calls, and the existing public verification keys. No public game, login, profile or callback endpoints.
export function proxy(request: NextRequest) {
  if (request.method === "GET" && !request.nextUrl.search &&
      ["/api/pixel-pulse/jwks","/api/pixel-pulse/database-keys"].includes(request.nextUrl.pathname))
    return NextResponse.next();
  if (request.nextUrl.pathname === "/api/skyway/hosted" && !request.nextUrl.search &&
      request.method === "POST") return NextResponse.next();
  if (request.nextUrl.pathname === "/api/guest/pixel-access" && !request.nextUrl.search &&
      ["POST", "OPTIONS"].includes(request.method)) return NextResponse.next();
  return new Response(null, {status:404,headers:{"Cache-Control":"private, no-store"}});
}

export const config = {
  matcher: [{ source: "/:path*", has: [{ type: "host", value: "skyway-device-video-game-coder\\.vercel\\.app" }] }],
};
