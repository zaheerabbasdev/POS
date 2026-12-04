"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Box, ScrollArea, Tooltip } from "@mantine/core";
import type { LucideIcon } from "lucide-react";
import { Brand } from "@/components/brand";

export const NAVBAR_WIDTH = 256;
export const NAVBAR_WIDTH_SM = 72; // collapsed (icon-only)

/** The dark side menu shared by the shop and Platform Admin areas. */
export function SidebarShell({
  collapsed,
  href,
  title,
  subtitle,
  icon,
  logoUrl,
  children,
}: {
  collapsed: boolean;
  href: string;
  title: string;
  subtitle: string;
  icon: LucideIcon;
  logoUrl?: string | null | undefined;
  children: ReactNode;
}) {
  const width = collapsed ? NAVBAR_WIDTH_SM : NAVBAR_WIDTH;

  return (
    <Box
      component="nav"
      className="app-sidebar"
      style={{
        width,
        minWidth: width,
        height: "100vh",
        position: "sticky",
        top: 0,
        display: "flex",
        flexDirection: "column",
        flexShrink: 0,
        overflow: "hidden",
        transition: "width 200ms ease, min-width 200ms ease",
      }}
    >
      <Box
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: collapsed ? "center" : "flex-start",
          height: 72,
          flexShrink: 0,
          padding: collapsed ? 0 : "0 1.25rem",
          borderBottom: "1px solid rgb(255 255 255 / 0.1)",
        }}
      >
        <Brand href={href} title={title} subtitle={subtitle} icon={icon} logoUrl={logoUrl} compact={collapsed} inverted />
      </Box>

      <ScrollArea style={{ flex: 1 }} scrollbarSize={4}>
        <Box style={{ display: "flex", flexDirection: "column", gap: 4, padding: "1.25rem 0.75rem" }}>{children}</Box>
      </ScrollArea>
    </Box>
  );
}

export function SidebarLink({
  href,
  title,
  icon: Icon,
  active,
  collapsed,
}: {
  href: string;
  title: string;
  icon: LucideIcon;
  active: boolean;
  collapsed: boolean;
}) {
  const link = (
    <Link
      href={href}
      className="app-nav-link"
      data-active={active || undefined}
      data-collapsed={collapsed || undefined}
      aria-current={active ? "page" : undefined}
      aria-label={collapsed ? title : undefined}
    >
      <Icon size={19} aria-hidden />
      {collapsed ? null : title}
    </Link>
  );

  return collapsed ? (
    <Tooltip label={title} position="right" withArrow>
      {link}
    </Tooltip>
  ) : (
    link
  );
}
