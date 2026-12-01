import { createHmac } from "crypto";
import { cookies } from "next/headers";

const COOKIE = "fvl_admin";

export function adminToken(): string {
  const pw = process.env.ADMIN_PASSWORD || "";
  return createHmac("sha256", pw).update("ferrovialibera-admin").digest("hex");
}

export async function isAdmin(): Promise<boolean> {
  if (!process.env.ADMIN_PASSWORD?.trim()) return false;
  const c = (await cookies()).get(COOKIE);
  return !!c && c.value === adminToken();
}

export const ADMIN_COOKIE = COOKIE;
