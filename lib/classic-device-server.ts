import "server-only";
import { createHmac } from "node:crypto";
import { deviceHandler } from "./classic-device";
import { neonServerSql } from "./neon-server";
import { preAuthNetworkBucket, preAuthRateLimitSecret, trustedRequestNetworkIdentity } from "./pre-auth-network";

type GuestCheck = {rate_limited?:boolean; access?: { known?:boolean; device_banned?:boolean }};

// This is a direct browser request, so Vercel supplies the same network
// identity as the existing guest route. Do not trust a forwarded Pixel header.
export function classicDeviceRoute(side: "approve" | "service") {
  return deviceHandler(side,{
    enabled: () => process.env.VERCEL_ENV === "production" && process.env.SKYWAY_PIXEL_CLASSIC_DEVICE_ENABLED === "true",
    secret: preAuthRateLimitSecret,
    async inspect(request, device, secret) {
      const network = trustedRequestNetworkIdentity(request);
      if (!neonServerSql || !network) return "unavailable";
      const networkBucket = preAuthNetworkBucket(secret, network);
      const deviceBucket = createHmac("sha256",secret).update(`skyway-guest-access:device\0${device}`).digest("hex");
      const [row] = await neonServerSql`
        select app_private.check_guest_device(
          ${device}::text,
          ${networkBucket}::text,
          ${deviceBucket}::text
        ) as result
      `;
      const result = row?.result as GuestCheck | undefined;
      if (result?.rate_limited === true) return "limited";
      if (result?.rate_limited !== false || typeof result.access?.known !== "boolean" ||
          typeof result.access.device_banned !== "boolean") return "unavailable";
      return result.access.device_banned ? "blocked" : "allowed";
    },
  });
}
