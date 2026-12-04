"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { Box, UnstyledButton } from "@mantine/core";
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
  CalendarClock,
  ChevronRight,
  type LucideIcon,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useCurrentUser } from "@/hooks/use-current-user";
import { fetchSettings } from "@/lib/api/settings";
import { SidebarLink, SidebarShell } from "./sidebar-shell";

// ─── Nav data (mirrors backend requirePermission exactly) ─────────────────────

interface NavItem {
  title: string;
  href: string;
  icon: LucideIcon;
  permissions?: string[];
}

const MAIN_NAV_ITEMS: NavItem[] = [
  { title: "Dashboard",      href: "/dashboard",              icon: LayoutDashboard },
  { title: "New Sale (POS)", href: "/dashboard/pos",          icon: ShoppingCart, permissions: ["SALE_CREATE"] },
  { title: "Subscription",   href: "/dashboard/subscription", icon: CalendarClock },
];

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

const NAV_GROUPS = [
  { label: "Menu",           items: MAIN_NAV_ITEMS,        flat: true  },
  { label: "Transactions",   items: TRANSACTION_NAV_ITEMS, flat: false },
  { label: "Service",        items: SERVICE_NAV_ITEMS,     flat: false },
  { label: "Insights",       items: INSIGHTS_NAV_ITEMS,    flat: false },
  { label: "Catalog",        items: CATALOG_NAV_ITEMS,     flat: false },
  { label: "Administration", items: ADMIN_NAV_ITEMS,       flat: false },
];

export { NAVBAR_WIDTH, NAVBAR_WIDTH_SM } from "./sidebar-shell";

// ─── Component ────────────────────────────────────────────────────────────────

export interface AppSidebarProps {
  collapsed: boolean;
}

export function AppSidebar({ collapsed }: AppSidebarProps) {
  const pathname   = usePathname();
  const { data: user }     = useCurrentUser();
  const permissions        = user?.permissions ?? [];

  const { data: settings } = useQuery({
    queryKey: ["settings"],
    queryFn: fetchSettings,
    staleTime: 60_000,
  });

  // Filter permission-gated items
  const visibleGroups = NAV_GROUPS.map((g) => ({
    ...g,
    items: g.items.filter((item) =>
      !item.permissions || item.permissions.some((p) => permissions.includes(p)),
    ),
  })).filter((g) => g.items.length > 0);

  // "/dashboard" prefixes every page, so it only counts on an exact match.
  const isActive = (href: string) => pathname === href || (href !== "/dashboard" && pathname.startsWith(`${href}/`));

  // Track open collapsible group
  const activeGroupLabel = visibleGroups.find((g) => !g.flat && g.items.some((item) => isActive(item.href)))?.label;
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
    >
      {visibleGroups.map((group) => (
        <NavGroup
          key={group.label}
          group={group}
          collapsed={collapsed}
          isActive={isActive}
          open={openGroup === group.label}
          onOpenChange={(open) => setOpenGroup(open ? group.label : null)}
        />
      ))}
    </SidebarShell>
  );
}

// ─── NavGroup ─────────────────────────────────────────────────────────────────

function NavGroup({
  group,
  collapsed,
  isActive,
  open,
  onOpenChange,
}: {
  group: { label: string; items: NavItem[]; flat: boolean };
  collapsed: boolean;
  isActive: (href: string) => boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const links = group.items.map((item) => (
    <SidebarLink
      key={item.href}
      href={item.href}
      title={item.title}
      icon={item.icon}
      active={isActive(item.href)}
      collapsed={collapsed}
    />
  ));

  // Collapsed: icons only, with a thin rule between groups.
  if (collapsed) {
    return (
      <Box style={{ display: "flex", flexDirection: "column", gap: 4, paddingTop: 8, borderTop: "1px solid rgb(255 255 255 / 0.1)" }}>
        {links}
      </Box>
    );
  }

  if (group.flat) {
    return <Box style={{ display: "flex", flexDirection: "column", gap: 4 }}>{links}</Box>;
  }

  return (
    <Box style={{ display: "flex", flexDirection: "column", gap: 4, marginTop: 8 }}>
      <UnstyledButton className="app-nav-group" onClick={() => onOpenChange(!open)} aria-expanded={open}>
        {group.label}
        <ChevronRight
          size={13}
          style={{ transform: open ? "rotate(90deg)" : "none", transition: "transform 150ms ease" }}
        />
      </UnstyledButton>
      {open ? links : null}
    </Box>
  );
}
