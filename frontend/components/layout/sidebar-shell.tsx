"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Box, Collapse, Menu, ScrollArea, Tooltip, UnstyledButton } from "@mantine/core";
import { ChevronDown, type LucideIcon } from "lucide-react";
import { Brand } from "@/components/brand";

export const NAVBAR_WIDTH = 272;
export const NAVBAR_WIDTH_SM = 80; // collapsed (icon-only)

export interface SidebarItem {
  title: string;
  href: string;
  icon: LucideIcon;
  /** Count of things needing attention, shown as a pill. */
  badge?: number | undefined;
  /** What the count means, for the tooltip and screen readers. */
  badgeLabel?: string | undefined;
}

/** The dark side menu shared by the shop and Platform Admin areas. */
export function SidebarShell({
  collapsed,
  href,
  title,
  subtitle,
  icon,
  logoUrl,
  action,
  footer,
  children,
}: {
  collapsed: boolean;
  href: string;
  title: string;
  subtitle: string;
  icon: LucideIcon;
  logoUrl?: string | null | undefined;
  /** Pinned under the brand — the screen's main button. */
  action?: ReactNode;
  /** Pinned to the bottom. */
  footer?: ReactNode;
  children: ReactNode;
}) {
  const width = collapsed ? NAVBAR_WIDTH_SM : NAVBAR_WIDTH;
  const sidePadding = collapsed ? 12 : 16;

  return (
    <Box component="nav" className="app-sidebar" style={{ width, minWidth: width }}>
      <div className="app-bg-dots app-sidebar-texture" aria-hidden />

      <Box className="app-sidebar-head" style={{ justifyContent: collapsed ? "center" : "flex-start", padding: collapsed ? 0 : "0 1.25rem" }}>
        <Brand href={href} title={title} subtitle={subtitle} icon={icon} logoUrl={logoUrl} compact={collapsed} inverted accent />
      </Box>

      {action ? <Box style={{ position: "relative", padding: `1rem ${sidePadding}px 0.25rem` }}>{action}</Box> : null}

      <ScrollArea style={{ flex: 1, position: "relative" }} scrollbarSize={4} type="hover">
        <Box style={{ display: "flex", flexDirection: "column", gap: 4, padding: `0.75rem ${sidePadding}px 1.25rem` }}>{children}</Box>
      </ScrollArea>

      {footer ? <Box className="app-sidebar-foot" style={{ padding: `0.875rem ${sidePadding}px` }}>{footer}</Box> : null}
    </Box>
  );
}

/** Small heading over a block of the menu; a thin rule when collapsed. */
export function SidebarSection({ label, collapsed }: { label: string; collapsed: boolean }) {
  return collapsed ? <div className="app-nav-rule" role="separator" /> : <div className="app-nav-section">{label}</div>;
}

function Badge({ count, label }: { count: number; label: string | undefined }) {
  return (
    <span className="app-nav-badge" title={label}>
      {count > 99 ? "99+" : count}
    </span>
  );
}

export function SidebarLink({
  item,
  active,
  collapsed,
  sub,
}: {
  item: SidebarItem;
  active: boolean;
  collapsed: boolean;
  /** Inside a group: lighter, indented style. */
  sub?: boolean;
}) {
  const { title, href, icon: Icon, badge, badgeLabel } = item;
  const link = (
    <Link
      href={href}
      className="app-nav-link"
      data-active={active || undefined}
      data-collapsed={collapsed || undefined}
      data-sub={sub || undefined}
      aria-current={active ? "page" : undefined}
      aria-label={collapsed ? title : undefined}
    >
      <span className="app-nav-chip">
        <Icon size={sub ? 16 : 18} aria-hidden />
      </span>
      {collapsed ? null : <span className="app-nav-text">{title}</span>}
      {badge ? <Badge count={badge} label={badgeLabel} /> : null}
    </Link>
  );

  return collapsed ? (
    <Tooltip label={badge && badgeLabel ? `${title} — ${badge} ${badgeLabel}` : title} position="right" withArrow>
      {link}
    </Tooltip>
  ) : (
    link
  );
}

/** A titled set of links: opens in place, or as a pop-out menu when the sidebar is collapsed. */
export function SidebarGroup({
  label,
  icon: Icon,
  items,
  isActive,
  collapsed,
  open,
  onOpenChange,
}: {
  label: string;
  icon: LucideIcon;
  items: SidebarItem[];
  isActive: (href: string) => boolean;
  collapsed: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const current = items.some((item) => isActive(item.href));
  const total = items.reduce((sum, item) => sum + (item.badge ?? 0), 0);

  if (collapsed) {
    return (
      <Menu position="right-start" offset={14} width={230} withArrow>
        <Menu.Target>
          <UnstyledButton className="app-nav-link" data-collapsed data-active={current || undefined} aria-label={label} title={label}>
            <span className="app-nav-chip">
              <Icon size={18} aria-hidden />
            </span>
            {total ? <Badge count={total} label={undefined} /> : null}
          </UnstyledButton>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Label>{label}</Menu.Label>
          {items.map((item) => (
            <Menu.Item
              key={item.href}
              component={Link}
              href={item.href}
              leftSection={<item.icon size={16} />}
              rightSection={item.badge ? <Badge count={item.badge} label={item.badgeLabel} /> : null}
              {...(isActive(item.href) ? { color: "brand", fw: 700, bg: "brand.0" } : {})}
            >
              {item.title}
            </Menu.Item>
          ))}
        </Menu.Dropdown>
      </Menu>
    );
  }

  return (
    <div>
      <UnstyledButton className="app-nav-group" data-current={current || undefined} onClick={() => onOpenChange(!open)} aria-expanded={open}>
        <span className="app-nav-chip">
          <Icon size={18} aria-hidden />
        </span>
        <span className="app-nav-text">{label}</span>
        {total && !open ? <Badge count={total} label={undefined} /> : null}
        <ChevronDown size={15} className="app-nav-chevron" data-open={open || undefined} aria-hidden />
      </UnstyledButton>
      <Collapse in={open}>
        <div className="app-nav-children">
          {items.map((item) => (
            <SidebarLink key={item.href} item={item} active={isActive(item.href)} collapsed={false} sub />
          ))}
        </div>
      </Collapse>
    </div>
  );
}
