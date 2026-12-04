import Link from "next/link";
import { Box, Text } from "@mantine/core";
import type { LucideIcon } from "lucide-react";

/** Logo + name. `inverted` is for the dark backdrop (side menu, sign-in panel). */
export function Brand({
  href,
  title,
  subtitle,
  icon: Icon,
  logoUrl,
  compact,
  inverted,
  accent,
}: {
  href: string;
  title: string;
  subtitle?: string;
  icon: LucideIcon;
  logoUrl?: string | null | undefined;
  compact?: boolean;
  inverted?: boolean;
  /** Solid teal logo tile (side menu). */
  accent?: boolean;
}) {
  return (
    <Link href={href} style={{ display: "inline-flex", alignItems: "center", gap: "0.7rem", textDecoration: "none", minWidth: 0 }}>
      <Box
        style={{
          width: 38,
          height: 38,
          flexShrink: 0,
          borderRadius: 12,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
          color: "#fff",
          background: accent
            ? "linear-gradient(135deg, #159490, #0e6a67)"
            : inverted
            ? "rgb(255 255 255 / 0.1)"
            : "linear-gradient(135deg, var(--mantine-color-brand-6), var(--mantine-color-teal-6))",
          boxShadow: accent
            ? "0 8px 18px -10px rgb(0 0 0 / 0.7), inset 0 0 0 1px rgb(255 255 255 / 0.14)"
            : inverted
              ? "inset 0 0 0 1px rgb(255 255 255 / 0.2)"
              : "var(--shadow-button)",
        }}
      >
        {logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logoUrl} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        ) : (
          <Icon size={19} aria-hidden />
        )}
      </Box>

      {compact ? null : (
        <Box style={{ minWidth: 0 }}>
          <Text fw={800} size="md" lh={1.2} truncate c={inverted ? "white" : "gray.9"} ff="var(--font-display)">
            {title}
          </Text>
          {subtitle ? (
            <Text size="xs" lh={1.2} truncate c={accent ? "rgb(255 255 255 / 0.6)" : inverted ? "teal.3" : "gray.6"}>
              {subtitle}
            </Text>
          ) : null}
        </Box>
      )}
    </Link>
  );
}
