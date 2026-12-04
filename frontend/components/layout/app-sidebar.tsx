"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { Box, Group, Text, Tooltip } from "@mantine/core";
import {
  LayoutDashboard,
  Package,
  Smartphone,
  Tags,
  LayoutGrid,
  Warehouse,
  ShoppingCart,
  ReceiptText,
  ClipboardList,
  Truck,
  Users,
  UserCog,
  ShieldCheck,
  Wallet,
  Wrench,
  BadgeCheck,
  Contact,
  Banknote,
  BarChart3,
  Settings,
  History,
  Undo2,
  RotateCcw,
  ChevronRight,
  Crown,
  ArrowLeftRight,
  HeartHandshake,
  Boxes,
  type LucideIcon,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useCurrentUser } from "@/hooks/use-current-user";
import { fetchSettings } from "@/lib/api/settings";
import { fetchDashboardSummary } from "@/lib/api/dashboard";
import { fetchCurrentSubscription } from "@/lib/api/subscription";
import { SidebarGroup, SidebarLink, SidebarSection, SidebarShell, type SidebarItem } from "./sidebar-shell";

// ─── Nav data (mirrors backend requirePermission exactly) ─────────────────────

interface NavItem extends SidebarItem {
  permissions?: string[];
}

const DASHBOARD_ITEM: NavItem = { title: "Dashboard", href: "/dashboard", icon: LayoutDashboard };
// Shown as the highlighted button above the menu.
const NEW_SALE = { title: "New Sale (POS)", href: "/dashboard/pos", permission: "SALE_CREATE" };

const TRANSACTION_NAV_ITEMS: NavItem[] = [
  { title: "Sales",             href: "/dashboard/sales",            icon: ReceiptText,   permissions: ["SALE_VIEW",     "SALE_CREATE"]    },
  { title: "Sales Returns",     href: "/dashboard/sales-returns",    icon: Undo2,         permissions: ["SALE_VIEW",     "SALE_CANCEL"]    },
  { title: "Purchases",         href: "/dashboard/purchases",        icon: ClipboardList, permissions: ["PURCHASE_VIEW", "PURCHASE_CREATE"] },
  { title: "Purchase Returns",  href: "/dashboard/purchase-returns", icon: RotateCcw,     permissions: ["PURCHASE_VIEW", "PURCHASE_RETURN"] },
  { title: "Cash Drawer",       href: "/dashboard/cash-drawer",      icon: Wallet,        permissions: ["CASH_DRAWER_VIEW", "CASH_DRAWER_MANAGE"] },
  { title: "Expenses",          href: "/dashboard/expenses",         icon: Banknote,      permissions: ["EXPENSE_VIEW",  "EXPENSE_MANAGE"] },
  { title: "Customers",         href: "/dashboard/customers",        icon: Users,         permissions: ["CUSTOMER_VIEW", "CUSTOMER_MANAGE"] },
  { title: "Suppliers",         href: "/dashboard/suppliers",        icon: Truck,         permissions: ["SUPPLIER_VIEW", "SUPPLIER_MANAGE"] },
];

const SERVICE_NAV_ITEMS: NavItem[] = [
  { title: "Repairs",    href: "/dashboard/repairs",    icon: Wrench,     permissions: ["REPAIR_VIEW",   "REPAIR_MANAGE"]   },
  { title: "Warranties", href: "/dashboard/warranties", icon: BadgeCheck, permissions: ["WARRANTY_VIEW", "WARRANTY_MANAGE"] },
];

const INSIGHTS_NAV_ITEMS: NavItem[] = [
  { title: "Reports", href: "/dashboard/reports", icon: BarChart3, permissions: ["REPORT_VIEW", "REPORT_EXPORT"] },
];

const CATALOG_NAV_ITEMS: NavItem[] = [
  { title: "Products",   href: "/dashboard/products",   icon: Package,     permissions: ["PRODUCT_VIEW", "PRODUCT_MANAGE"]   },
  { title: "Inventory",  href: "/dashboard/inventory",  icon: Warehouse,   permissions: ["INVENTORY_VIEW", "INVENTORY_MANAGE"] },
  { title: "Brands",     href: "/dashboard/brands",     icon: Tags,        permissions: ["PRODUCT_VIEW", "PRODUCT_MANAGE"]   },
  { title: "Categories", href: "/dashboard/categories", icon: LayoutGrid,  permissions: ["PRODUCT_VIEW", "PRODUCT_MANAGE"]   },
  { title: "Models",     href: "/dashboard/models",     icon: Smartphone,  permissions: ["PRODUCT_VIEW", "PRODUCT_MANAGE"]   },
];

const ADMIN_NAV_ITEMS: NavItem[] = [
  { title: "Users",     href: "/dashboard/users",      icon: UserCog,     permissions: ["USER_VIEW",     "USER_MANAGE"]    },
  { title: "Roles",     href: "/dashboard/roles",      icon: ShieldCheck, permissions: ["ROLE_MANAGE"]                    },
  { title: "Employees", href: "/dashboard/employees",  icon: Contact,     permissions: ["EMPLOYEE_VIEW", "EMPLOYEE_MANAGE"] },
  { title: "Settings",  href: "/dashboard/settings",   icon: Settings,    permissions: ["SETTINGS_VIEW", "SETTINGS_MANAGE"] },
  { title: "Audit Log", href: "/dashboard/audit-logs", icon: History,     permissions: ["AUDIT_VIEW"]                     },
];

const NAV_GROUPS: { label: string; icon: LucideIcon; items: NavItem[] }[] = [
  { label: "Transactions",   icon: ArrowLeftRight, items: TRANSACTION_NAV_ITEMS },
  { label: "Service",        icon: HeartHandshake, items: SERVICE_NAV_ITEMS     },
  { label: "Insights",       icon: BarChart3,      items: INSIGHTS_NAV_ITEMS    },
  { label: "Catalog",        icon: Boxes,          items: CATALOG_NAV_ITEMS     },
  { label: "Administration", icon: ShieldCheck,    items: ADMIN_NAV_ITEMS       },
];

export { NAVBAR_WIDTH, NAVBAR_WIDTH_SM } from "./sidebar-shell";

// ─── Component ────────────────────────────────────────────────────────────────

export interface AppSidebarProps {
  collapsed: boolean;
}

export function AppSidebar({ collapsed }: AppSidebarProps) {
  const pathname = usePathname();
  const { data: user } = useCurrentUser();
  const permissions = user?.permissions ?? [];
  const allowed = (needed: string[] | undefined) => !needed || needed.some((p) => permissions.includes(p));

  const { data: settings } = useQuery({
    queryKey: ["settings"],
    queryFn: fetchSettings,
    staleTime: 60_000,
  });
  // Same query the dashboard uses; here it only feeds the attention counts.
  const { data: summary } = useQuery({
    queryKey: ["dashboard", "summary"],
    queryFn: fetchDashboardSummary,
    staleTime: 60_000,
    refetchInterval: 60_000,
    enabled: Boolean(user),
  });

  const badges: Record<string, { badge: number; badgeLabel: string }> = summary
    ? {
        "/dashboard/inventory": { badge: summary.lowStockProducts + summary.outOfStockProducts, badgeLabel: "low or out of stock" },
        "/dashboard/repairs": { badge: summary.pendingRepairs, badgeLabel: "repairs pending" },
      }
    : {};

  // Filter permission-gated items
  const visibleGroups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => allowed(item.permissions)).map((item) => ({ ...item, ...badges[item.href] })),
  })).filter((group) => group.items.length > 0);

  // "/dashboard" prefixes every page, so it only counts on an exact match.
  const isActive = (href: string) => pathname === href || (href !== "/dashboard" && pathname.startsWith(`${href}/`));

  // Track open collapsible group
  const activeGroupLabel = visibleGroups.find((group) => group.items.some((item) => isActive(item.href)))?.label;
  // Until the user opens or closes a group, show the one holding the current page.
  // (Derived, because the permitted groups are only known once the user has loaded.)
  const [chosenGroup, setOpenGroup] = useState<string | null | undefined>(undefined);
  const openGroup = chosenGroup === undefined ? (activeGroupLabel ?? null) : chosenGroup;

  return (
    <SidebarShell
      collapsed={collapsed}
      href="/dashboard"
      title={settings?.shop_name || "Mobile Shop POS"}
      subtitle="Point of Sale"
      icon={Smartphone}
      logoUrl={settings?.shop_logo}
      action={allowed([NEW_SALE.permission]) ? <NewSaleButton collapsed={collapsed} active={isActive(NEW_SALE.href)} /> : null}
      footer={<PlanCard collapsed={collapsed} active={isActive("/dashboard/subscription")} />}
    >
      <SidebarLink item={DASHBOARD_ITEM} active={isActive(DASHBOARD_ITEM.href)} collapsed={collapsed} />

      <SidebarSection label="Manage" collapsed={collapsed} />
      {visibleGroups.map((group) => (
        <SidebarGroup
          key={group.label}
          label={group.label}
          icon={group.icon}
          items={group.items}
          isActive={isActive}
          collapsed={collapsed}
          open={openGroup === group.label}
          onOpenChange={(open) => setOpenGroup(open ? group.label : null)}
        />
      ))}
    </SidebarShell>
  );
}

function NewSaleButton({ collapsed, active }: { collapsed: boolean; active: boolean }) {
  const button = (
    <Link href={NEW_SALE.href} className="app-nav-cta" aria-current={active ? "page" : undefined} aria-label={NEW_SALE.title}>
      <ShoppingCart size={18} aria-hidden />
      {collapsed ? null : NEW_SALE.title}
    </Link>
  );
  return collapsed ? (
    <Tooltip label={NEW_SALE.title} position="right" withArrow>
      {button}
    </Tooltip>
  ) : (
    button
  );
}

/** The shop's plan, linking to the Subscription page. */
function PlanCard({ collapsed, active }: { collapsed: boolean; active: boolean }) {
  const { data: subscription } = useQuery({ queryKey: ["subscription", "current"], queryFn: fetchCurrentSubscription });

  if (collapsed) {
    return (
      <SidebarLink item={{ title: "Subscription", href: "/dashboard/subscription", icon: Crown }} active={active} collapsed />
    );
  }

  const days = subscription?.daysRemaining ?? null;
  const detail = !subscription
    ? "View your plan"
    : subscription.isExpired
      ? "Expired — choose a plan"
      : days !== null
        ? `${days} day${days === 1 ? "" : "s"} left`
        : "Active";
  const share =
    subscription && days !== null && subscription.plan.durationDays > 0
      ? Math.max(0, Math.min(100, (days / subscription.plan.durationDays) * 100))
      : null;

  return (
    <Link href="/dashboard/subscription" className="app-plan-card" aria-current={active ? "page" : undefined}>
      <Group gap="sm" wrap="nowrap">
        <Box c="yellow.4" style={{ display: "flex" }}>
          <Crown size={20} aria-hidden />
        </Box>
        <Box style={{ minWidth: 0, flex: 1 }}>
          <Text size="sm" fw={700} lh={1.25} truncate>
            {subscription?.plan.name ?? "Subscription"}
          </Text>
          <Text size="xs" c="brand.2" lh={1.35}>
            {detail}
          </Text>
        </Box>
        <ChevronRight size={15} aria-hidden style={{ opacity: 0.6 }} />
      </Group>
      {share !== null ? (
        <div className="app-plan-track" aria-hidden>
          <span style={{ width: `${share}%` }} />
        </div>
      ) : null}
    </Link>
  );
}
