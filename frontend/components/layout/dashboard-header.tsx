"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Group,
  Avatar,
  Menu,
  Text,
  Box,
  Divider,
  ActionIcon,
  Badge,
  Button,
  Skeleton,
  UnstyledButton,
} from "@mantine/core";
import { KeyRound, LogOut, ChevronDown, Menu as MenuIcon, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { toast } from "sonner";
import { ChangePasswordDialog } from "@/components/change-password-dialog";
import { useCurrentUser } from "@/hooks/use-current-user";
import { logout } from "@/lib/api/auth";
import { getApiErrorMessage } from "@/lib/api-client";

function getInitials(name: string): string {
  const parts   = name.trim().split(/\s+/);
  const initials = parts.length > 1
    ? `${parts[0]![0]}${parts[parts.length - 1]![0]}`
    : parts[0]!.slice(0, 2);
  return initials.toUpperCase();
}

interface DashboardHeaderProps {
  label?: string;
  /** Called when the mobile burger is clicked */
  onToggleMobile?: () => void;
  mobileOpen?: boolean;
  /** Called when the desktop collapse toggle is clicked */
  onToggleCollapse?: () => void;
  collapsed?: boolean;
}

export function DashboardHeader({
  label = "Shop",
  onToggleMobile,
  mobileOpen = false,
  onToggleCollapse,
  collapsed = false,
}: DashboardHeaderProps) {
  const router        = useRouter();
  const queryClient   = useQueryClient();
  const { data: user, isLoading } = useCurrentUser();
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);

  const logoutMutation = useMutation({
    mutationFn: logout,
    onSuccess: () => {
      // Drop everything cached, not just the user: the next person to sign in
      // in this tab may belong to a different shop.
      queryClient.clear();
      router.push("/login");
      router.refresh();
    },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  });

  return (
    <Box
      component="header"
      style={{
        height: 72,
        borderBottom: "1px solid var(--mantine-color-gray-2)",
        backgroundColor: "rgb(255 255 255 / 0.85)",
        backdropFilter: "blur(12px)",
        display: "flex",
        alignItems: "center",
        padding: "0 1.5rem",
        position: "sticky",
        top: 0,
        zIndex: 99,
        flexShrink: 0,
      }}
    >
      <Group justify="space-between" style={{ width: "100%" }}>
        {/* Left: toggle + page label */}
        <Group gap="sm">
          {/* Desktop collapse toggle */}
          <ActionIcon
            color="gray"
            size="lg"
            onClick={onToggleCollapse}
            visibleFrom="sm"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}
          </ActionIcon>

          {/* Mobile drawer toggle */}
          <ActionIcon
            color="gray"
            size="lg"
            onClick={onToggleMobile}
            hiddenFrom="sm"
            aria-label="Toggle navigation"
            aria-expanded={mobileOpen}
          >
            <MenuIcon size={22} />
          </ActionIcon>

          <Text fw={700} size="sm" c="gray.6" ff="var(--font-display)" visibleFrom="sm">
            {label} portal
          </Text>
        </Group>

        {/* Right: user menu */}
        {isLoading || !user ? (
          <Group gap="xs">
            <Skeleton circle height={36} width={36} />
            <Skeleton height={14} width={80} visibleFrom="sm" />
          </Group>
        ) : (
          <Group gap="sm" wrap="nowrap">
          <Menu width={220} position="bottom-end">
            <Menu.Target>
              <UnstyledButton
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.5rem",
                  padding: "4px 8px",
                  borderRadius: 8,
                  transition: "background-color 120ms ease",
                }}
              >
                <Avatar
                  radius="xl"
                  size={40}
                  styles={{
                    placeholder: {
                      background: "linear-gradient(135deg, var(--mantine-color-brand-6), var(--mantine-color-teal-6))",
                      color: "#fff",
                      fontSize: "0.8rem",
                      fontWeight: 700,
                    },
                  }}
                >
                  {getInitials(user.name)}
                </Avatar>
                <Box visibleFrom="sm" style={{ textAlign: "left" }}>
                  <Text size="sm" fw={600} lh={1.2} c="gray.9">
                    {user.name}
                  </Text>
                  <Text size="xs" c="dimmed" lh={1.2} hiddenFrom="md">
                    {user.role ?? "No role"}
                  </Text>
                </Box>
                <ChevronDown size={14} style={{ color: "var(--mantine-color-gray-5)" }} />
              </UnstyledButton>
            </Menu.Target>

            <Menu.Dropdown>
              {/* User info header */}
              <Box px="sm" py="xs">
                <Text size="sm" fw={600}>
                  {user.name}
                </Text>
                <Text size="xs" c="dimmed">
                  {user.role ?? "No role assigned"}
                </Text>
              </Box>
              <Divider />

              <Menu.Item
                leftSection={<KeyRound size={14} />}
                onClick={() => setChangePasswordOpen(true)}
              >
                Change password
              </Menu.Item>

              <Divider />

              <Menu.Item
                leftSection={<LogOut size={14} />}
                color="red"
                onClick={() => logoutMutation.mutate()}
                disabled={logoutMutation.isPending}
              >
                {logoutMutation.isPending ? "Signing out…" : "Log out"}
              </Menu.Item>
            </Menu.Dropdown>
          </Menu>

          <Badge variant="light" color="blue" size="lg" visibleFrom="md">
            {user.role ?? "No role"}
          </Badge>
          <Button
            variant="default"
            size="xs"
            aria-label="Sign out"
            leftSection={<LogOut size={14} />}
            loading={logoutMutation.isPending}
            onClick={() => logoutMutation.mutate()}
            visibleFrom="xs"
          >
            Sign out
          </Button>
          </Group>
        )}
      </Group>

      <ChangePasswordDialog
        open={changePasswordOpen}
        onOpenChange={setChangePasswordOpen}
      />
    </Box>
  );
}
