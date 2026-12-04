"use client";

import { Paper, Group, Stack, Text, ThemeIcon, type MantineColor } from "@mantine/core";
import type { LucideIcon } from "lucide-react";

type StatCardTone = "default" | "warning" | "critical" | "success" | "info";

interface StatCardProps {
  label: string;
  value: React.ReactNode;
  icon: LucideIcon;
  tone?: StatCardTone;
  supporting?: string | undefined;
}

const TONE_COLOR: Record<StatCardTone, MantineColor> = {
  default: "brand",
  success: "green",
  warning: "yellow",
  critical: "red",
  info: "blue",
};

/**
 * KPI card: icon chip · label · large value · optional note.
 * Status is carried by the icon and the note as well as the color — never color alone.
 */
export function StatCard({ label, value, icon: Icon, tone = "default", supporting }: StatCardProps) {
  const color = TONE_COLOR[tone];

  return (
    <Paper withBorder p="lg">
      <Group gap="md" wrap="nowrap" align="flex-start">
        <ThemeIcon
          size={48}
          radius="md"
          style={{ flexShrink: 0, border: "none", background: `var(--mantine-color-${color}-0)`, color: `var(--mantine-color-${color}-6)` }}
        >
          <Icon size={22} />
        </ThemeIcon>

        <Stack gap={2} style={{ flex: 1, minWidth: 0 }}>
          <Text size="sm" c="gray.6" fw={500} lh={1.3}>
            {label}
          </Text>
          <Text component="div" fz="1.5rem" fw={700} lh={1.25} c="gray.9" ff="var(--font-display)">
            {value}
          </Text>
          {supporting ? (
            <Text size="xs" c={tone === "default" ? "gray.6" : `${color}.8`} fw={500}>
              {supporting}
            </Text>
          ) : null}
        </Stack>
      </Group>
    </Paper>
  );
}
