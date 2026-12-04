"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Stack, TextInput, PasswordInput, Button, Text, Alert, Anchor } from "@mantine/core";
import { AlertCircle } from "lucide-react";
import { AuthShell } from "@/components/auth-shell";
import { login, logout } from "@/lib/api/auth";
import { getApiErrorMessage } from "@/lib/api-client";

// Zod schema — unchanged from original
const loginFormSchema = z.object({
  username: z.string().min(3, "Username must be at least 3 characters."),
  password: z.string().min(1, "Password is required."),
});

type LoginFormValues = z.infer<typeof loginFormSchema>;

interface LoginFormProps {
  variant?: "shop" | "platform";
}

export function LoginForm({ variant = "shop" }: LoginFormProps) {
  const router       = useRouter();
  const searchParams = useSearchParams();
  const queryClient  = useQueryClient();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { username: "", password: "" },
  });

  // Mutation is identical to original — same API call, same routing logic
  const loginMutation = useMutation({
    mutationFn: (values: LoginFormValues) => login(values.username, values.password),
    onSuccess: async (user) => {
      const isPlatformAdmin = user.shopId === null;
      if ((variant === "platform") !== isPlatformAdmin) {
        await logout();
        setFormError(
          variant === "platform"
            ? "This is a shop account, not a platform admin account. Sign in at the regular login page instead."
            : "This is an admin account. Sign in at the platform admin login page instead.",
        );
        return;
      }

      // A session that simply expired never went through logout, so clear here
      // too — cached lists may belong to another shop.
      queryClient.clear();
      toast.success(`Welcome back, ${user.name}.`);
      if (isPlatformAdmin) {
        router.push("/admin/dashboard");
      } else {
        const next = searchParams.get("next");
        router.push(next && next.startsWith("/") ? next : "/dashboard");
      }
      router.refresh();
    },
    onError: (error) => {
      setFormError(getApiErrorMessage(error));
    },
  });

  const onSubmit = (values: LoginFormValues) => {
    setFormError(null);
    loginMutation.mutate(values);
  };

  const isPlatform = variant === "platform";

  return (
    <AuthShell
      platform={isPlatform}
      title="Welcome back"
      subtitle={isPlatform ? "Sign in with your platform admin account." : "Sign in to manage your shop."}
      footer={
        isPlatform ? null : (
          <>
            Don&apos;t have an account?{" "}
            <Anchor component={Link} href="/register" fw={600} inherit>
              Register Shop
            </Anchor>
          </>
        )
      }
    >
      <Stack gap="md">
        {formError && (
          <Alert icon={<AlertCircle size={16} />} color="red" variant="light">
            {formError}
          </Alert>
        )}

        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <Stack gap="md">
            <TextInput
              id="username"
              label="Username"
              size="md"
              autoComplete="username"
              autoFocus
              error={errors.username?.message}
              {...register("username")}
            />
            <PasswordInput
              id="password"
              label="Password"
              size="md"
              autoComplete="current-password"
              error={errors.password?.message}
              {...register("password")}
            />
            {!isPlatform && (
              <Text size="sm" ta="right">
                <Anchor component={Link} href="/forgot-password" fw={600} inherit>
                  Forgot password?
                </Anchor>
              </Text>
            )}
            <Button type="submit" size="md" fz="sm" fullWidth loading={loginMutation.isPending} disabled={isSubmitting}>
              Sign in
            </Button>
          </Stack>
        </form>
      </Stack>
    </AuthShell>
  );
}
