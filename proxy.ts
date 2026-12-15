import { NextResponse, type NextRequest } from "next/server";

// The second production hostname is a guest check only. It must never
// expose game pages, player endpoints, OAuth callbacks or deployment assets.
export function proxy(request: NextRequest) {
  if (request.nextUrl.pathname === "/api/guest/pixel-access" && !request.nextUrl.search &&
      ["POST", "OPTIONS"].includes(request.method)) return NextResponse.next();
  return new Response(null, {status:404,headers:{"Cache-Control":"private, no-store"}});
}

export const config = {
  matcher: [{ source: "/:path*", has: [{ type: "host", value: "skyway-device-video-game-coder\\.vercel\\.app" }] }],
};
