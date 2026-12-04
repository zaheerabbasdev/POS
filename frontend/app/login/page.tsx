import { Suspense } from "react";
import { LoginForm } from "@/components/login-form";

export default function LoginPage() {
  // The form reads useSearchParams(), which needs a Suspense boundary or
  // `next build` fails on this page.
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
