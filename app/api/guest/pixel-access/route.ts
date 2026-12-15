import { classicDeviceRoute } from "@/lib/classic-device-server";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const POST = classicDeviceRoute("service");
export const OPTIONS = POST;
