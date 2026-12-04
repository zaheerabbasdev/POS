"use client";

import { usePathname } from "next/navigation";
import { LayoutDashboard, Store, ShieldCheck, CreditCard, BarChart3, type LucideIcon } from "lucide-react";
import { SidebarLink, SidebarSection, SidebarShell } from "./sidebar-shell";

interface NavItem {
  title: string;
  href: string;
  icon: LucideIcon;
}

// Deliberately separate from app-sidebar.tsx (spec §56 — Platform Admin
// navigation is never mixed with shop POS navigation).
const NAV_ITEMS: NavItem[] = [
  { title: "Dashboard",          href: "/admin/dashboard",           icon: LayoutDashboard },
  { title: "Shops",              href: "/admin/shops",               icon: Store           },
  { title: "Subscription Plans", href: "/admin/subscription-plans",  icon: CreditCard      },
  { title: "Reports",            href: "/admin/reports",             icon: BarChart3       },
];

export interface AdminSidebarProps {
  collapsed: boolean;
}

export function AdminSidebar({ collapsed }: AdminSidebarProps) {
  const pathname = usePathname();
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <SidebarShell collapsed={collapsed} href="/admin/dashboard" title="Platform Admin" subtitle="Mobile Shop POS" icon={ShieldCheck}>
      <SidebarSection label="Platform" collapsed={collapsed} />
      {NAV_ITEMS.map((item) => (
        <SidebarLink key={item.href} item={item} active={isActive(item.href)} collapsed={collapsed} />
      ))}
    </SidebarShell>
  );
}
