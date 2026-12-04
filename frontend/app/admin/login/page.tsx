import { Suspense } from "react";
import { LoginForm } from "@/components/login-form";

// Separate from /login by design — that page is the public entry point for
// real shop owners/staff (and shows the "Register Shop" self-signup link,
// which makes no sense here). This one is only ever meant to be visited by
// platform staff.
export default function AdminLoginPage() {
  // The form reads useSearchParams(), which needs a Suspense boundary or
  // `next build` fails on this page.
  return (
    <Suspense fallback={null}>
      <LoginForm variant="platform" />
    </Suspense>
  );
}
