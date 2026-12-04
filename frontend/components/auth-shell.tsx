"use client";

import type { ReactNode } from "react";
import { Box, Paper, Stack, Text, Title } from "@mantine/core";
import { BadgeCheck, ShieldCheck, Smartphone, Wallet, type LucideIcon } from "lucide-react";
import { Brand } from "@/components/brand";

interface Panel {
  headline: string;
  highlight: string;
  points: { icon: LucideIcon; text: string }[];
}

const SHOP_PANEL: Panel = {
  headline: "Run your mobile shop,",
  highlight: "made simple.",
  points: [
    { icon: BadgeCheck, text: "Every phone is tracked by its own IMEI number" },
    { icon: Wallet, text: "Sales, stock and the cash drawer stay in step" },
    { icon: ShieldCheck, text: "Each shop sees only its own information" },
  ],
};

const PLATFORM_PANEL: Panel = {
  headline: "Every shop,",
  highlight: "managed in one place.",
  points: [
    { icon: Smartphone, text: "Create shops and follow their free trials" },
    { icon: Wallet, text: "Manage subscription plans" },
    { icon: ShieldCheck, text: "For platform staff only" },
  ],
};

/** Split layout shared by the sign-in, sign-up and password pages: brand panel on wide screens, form beside it. */
export function AuthShell({
  title,
  subtitle,
  children,
  footer,
  wide,
  platform,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
  platform?: boolean;
}) {
  const panel = platform ? PLATFORM_PANEL : SHOP_PANEL;
  const brand = platform ? "Platform Admin" : "Mobile Shop POS";
  const icon = platform ? ShieldCheck : Smartphone;

  return (
    <Box className="app-auth">
      <Box component="aside" className="app-auth-panel app-bg-brand">
        <div className="app-bg-dots" aria-hidden />
        <Box style={{ position: "relative", alignSelf: "flex-start" }}>
          <Brand href="/login" title={brand} icon={icon} inverted />
        </Box>
        <Box style={{ position: "relative" }}>
          <Text fz={{ base: "1.875rem", xl: "2.25rem" }} fw={800} lh={1.25} c="white" ff="var(--font-display)">
            {panel.headline} <Text span inherit c="teal.3">{panel.highlight}</Text>
          </Text>
          <Stack component="ul" gap="md" mt="xl" p={0} style={{ listStyle: "none" }}>
            {panel.points.map(({ icon: Icon, text }) => (
              <Box component="li" key={text} style={{ display: "flex", alignItems: "center", gap: "0.875rem" }}>
                <Box className="app-auth-point">
                  <Icon size={19} aria-hidden />
                </Box>
                <Text size="sm" c="brand.1">
                  {text}
                </Text>
              </Box>
            ))}
          </Stack>
        </Box>
        <Text size="xs" c="brand.2" style={{ position: "relative" }}>
          © {new Date().getFullYear()} Mobile Shop POS
        </Text>
      </Box>

      <Box className="app-auth-main">
        <Box hiddenFrom="md" mb="xl">
          <Brand href="/login" title={brand} icon={icon} />
        </Box>
        <Paper withBorder w="100%" maw={wide ? 672 : 448} p={{ base: "lg", sm: 36 }} className="app-auth-card app-rise">
          <Title order={1}>{title}</Title>
          {subtitle ? (
            <Text size="sm" c="gray.6" mt={8}>
              {subtitle}
            </Text>
          ) : null}
          <Box mt="xl">{children}</Box>
        </Paper>
        {footer ? (
          <Text component="div" size="sm" c="gray.7" ta="center" mt="xl">
            {footer}
          </Text>
        ) : null}
      </Box>
    </Box>
  );
}
