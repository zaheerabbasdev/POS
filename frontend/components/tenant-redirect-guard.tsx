"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { isAxiosError } from "axios";
import { useCurrentUser } from "@/hooks/use-current-user";
import { logout } from "@/lib/api/auth";

/**
 * A Platform Admin (`shopId: null`) and a shop user (`shopId` set) each have
 * their own area (`/admin` vs `/dashboard`) with no overlap — this redirects
 * whichever one lands in the wrong area (typed URL, stale bookmark, browser
 * back) to their own, mirroring the split login-form.tsx already routes to.
 * Renders nothing itself; mount alongside a layout's real content so there's
 * no render-blocking wait on the redirect check.
 */
export function TenantRedirectGuard({ expect }: { expect: "platform" | "shop" }) {
  const router = useRouter();
  const { data: user, error } = useCurrentUser();
  const rejected = isAxiosError(error) && error.response?.status === 401;

  // The engine refused this sign-in (deactivated account, expired or foreign
  // session). The cookie is httpOnly, so only the engine can remove it — and
  // while it exists proxy.ts keeps sending the browser back here (BUG-016).
  useEffect(() => {
    if (!rejected) return;
    void logout().then(
      // A full load, so nothing cached from the old session survives.
      () => window.location.replace(expect === "platform" ? "/admin/login" : "/login"),
      () => undefined, // engine unreachable: stay put rather than loop
    );
  }, [rejected, expect]);

  useEffect(() => {
    if (!user) return;
    const isPlatformAdmin = user.shopId === null;
    if (expect === "platform" && !isPlatformAdmin) router.replace("/dashboard");
    if (expect === "shop" && isPlatformAdmin) router.replace("/admin/dashboard");
  }, [user, expect, router]);

  return null;
}
