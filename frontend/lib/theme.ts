import { Button, createTheme, type MantineColorsTuple, type MantineThemeOverride } from "@mantine/core";

/**
 * Central Mantine theme for Mobile Shop POS.
 *
 * The look follows the Doctor Appointment System (MediCare): deep navy primary,
 * teal accent, pale blue-grey page, large rounded white cards. Each scale below
 * runs from step 50 (index 0) to step 900 (index 9); index 6 is the base colour.
 * Colours are named by role — change them here, not in components.
 */
const brand: MantineColorsTuple = ["#EEF5FC", "#DAEAF8", "#AFD0F0", "#7AB1E7", "#3186DA", "#1D5F9F", "#123B63", "#0E2E4D", "#0C263F", "#091D32"];
const teal: MantineColorsTuple = ["#F1FDFD", "#E0FBFA", "#BBF6F4", "#8DF0ED", "#4FE8E2", "#1DD9D3", "#16A6A1", "#11817E", "#0E6A67", "#0B5351"];
const gray: MantineColorsTuple = ["#F4F8FB", "#E8F0F5", "#DCE7EF", "#CFDAE2", "#BFCBD4", "#8E979F", "#5E6B76", "#495764", "#374755", "#263746"];
const green: MantineColorsTuple = ["#F1FDF5", "#E0FBEA", "#BAF6D0", "#8CF0B1", "#4DE786", "#1DD761", "#16A34A", "#117F3A", "#0E682F", "#0B5225"];
const amber: MantineColorsTuple = ["#FEF8EE", "#FDEED3", "#FBDCA7", "#F9C976", "#F7B13C", "#F59E0B", "#D38809", "#9D6506", "#855505", "#6C4604"];
const red: MantineColorsTuple = ["#FDF4F4", "#FBE7E7", "#F7CBCB", "#F1A8A8", "#E97878", "#E24D4D", "#DC2626", "#AD1C1C", "#8E1717", "#6F1212"];
const blue: MantineColorsTuple = ["#F4F7FE", "#E7EEFD", "#CBDAFA", "#A8C1F7", "#789EF3", "#4C7FEF", "#2563EB", "#1249C2", "#0F3C9F", "#0B2F7D"];

const BODY_FONT = "var(--font-inter), 'Inter', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif";
const DISPLAY_FONT = "var(--font-display), 'Plus Jakarta Sans', var(--font-inter), ui-sans-serif, system-ui, sans-serif";

const fieldDefaults = { defaultProps: { radius: "md", size: "sm" } };

/**
 * Every main-colour button wears the side menu's accent: a deep teal gradient
 * with white text, and teal tints for its outline/light/subtle forms. Buttons
 * given another color (red for delete, gray) keep it.
 */
const TEAL_TEXT = "var(--mantine-color-teal-8)";
const BUTTON_ACCENTS: Record<string, Record<string, string>> = {
  filled: {
    "--button-bg": "var(--accent-gradient)",
    // Mantine hovers with background-color, which sits under a gradient; globals.css darkens on hover.
    "--button-hover": "var(--mantine-color-teal-8)",
    "--button-color": "#fff",
    "--button-bd": "1px solid transparent",
  },
  outline: {
    "--button-bg": "transparent",
    "--button-hover": "var(--mantine-color-teal-0)",
    "--button-color": TEAL_TEXT,
    "--button-bd": "1px solid color-mix(in srgb, var(--mantine-color-teal-7) 55%, transparent)",
  },
  light: { "--button-bg": "var(--mantine-color-teal-0)", "--button-hover": "var(--mantine-color-teal-1)", "--button-color": TEAL_TEXT },
  subtle: { "--button-hover": "var(--mantine-color-teal-0)", "--button-color": TEAL_TEXT },
};

const button = Button.extend({
  defaultProps: { radius: "md" },
  styles: { root: { fontWeight: 600 } },
  vars: (_theme, props) => {
    const accented = !props.color || props.color === "brand";
    return { root: (accented ? BUTTON_ACCENTS[props.variant ?? "filled"] : undefined) ?? {} };
  },
});

export const theme: MantineThemeOverride = createTheme({
  // ─── Typography ───────────────────────────────────────────────────────────
  fontFamily: BODY_FONT,
  fontFamilyMonospace: "'Geist Mono', 'JetBrains Mono', 'Fira Code', monospace",
  headings: {
    fontFamily: DISPLAY_FONT,
    fontWeight: "700",
    sizes: {
      h1: { fontSize: "1.75rem", lineHeight: "1.25", fontWeight: "800" },
      h2: { fontSize: "1.5rem", lineHeight: "1.3", fontWeight: "800" },
      h3: { fontSize: "1.125rem", lineHeight: "1.4" },
      h4: { fontSize: "1rem", lineHeight: "1.4" },
    },
  },

  // ─── Color System ─────────────────────────────────────────────────────────
  primaryColor: "brand",
  primaryShade: 6,
  black: "#263746",
  colors: { brand, teal, gray, green, success: green, red, yellow: amber, orange: amber, blue },

  // ─── Shape ────────────────────────────────────────────────────────────────
  defaultRadius: "md",
  radius: { xs: "4px", sm: "8px", md: "12px", lg: "20px", xl: "28px" },

  // ─── Shadows ──────────────────────────────────────────────────────────────
  shadows: {
    xs: "var(--shadow-card)",
    sm: "var(--shadow-card)",
    md: "var(--shadow-card)",
    lg: "var(--shadow-lift)",
    xl: "var(--shadow-lift)",
  },

  // ─── Spacing ──────────────────────────────────────────────────────────────
  spacing: { xs: "0.5rem", sm: "0.75rem", md: "1rem", lg: "1.25rem", xl: "1.5rem" },

  // ─── Breakpoints ──────────────────────────────────────────────────────────
  breakpoints: { xs: "30em", sm: "48em", md: "64em", lg: "80em", xl: "90em" },

  // ─── Component Defaults ───────────────────────────────────────────────────
  components: {
    Button: button,
    TextInput: fieldDefaults,
    PasswordInput: fieldDefaults,
    NumberInput: fieldDefaults,
    Textarea: fieldDefaults,
    Select: fieldDefaults,
    MultiSelect: fieldDefaults,
    DateInput: fieldDefaults,
    DatePickerInput: fieldDefaults,
    InputWrapper: {
      styles: { label: { fontWeight: 600, marginBottom: "0.375rem", color: "var(--mantine-color-gray-8)" } },
    },
    Modal: {
      defaultProps: {
        radius: "lg",
        shadow: "lg",
        overlayProps: { color: "#091D32", backgroundOpacity: 0.5, blur: 4 },
        transitionProps: { transition: "fade", duration: 150 },
      },
      styles: {
        header: { padding: "1.25rem 1.5rem 0.5rem" },
        body: { padding: "0.5rem 1.5rem 1.5rem" },
        title: { fontFamily: DISPLAY_FONT, fontWeight: 700, fontSize: "1.25rem" },
      },
    },
    Paper: { defaultProps: { radius: "lg", shadow: "xs" } },
    Card: { defaultProps: { radius: "lg", shadow: "xs" } },
    Badge: { defaultProps: { radius: "xl" }, styles: { root: { textTransform: "none", fontWeight: 600 } } },
    Alert: { defaultProps: { radius: "md" } },
    Table: {
      defaultProps: {
        striped: false,
        highlightOnHover: true,
        highlightOnHoverColor: "color-mix(in srgb, var(--mantine-color-brand-0) 60%, transparent)",
        withTableBorder: false,
        withColumnBorders: false,
        verticalSpacing: "sm",
        horizontalSpacing: "lg",
      },
      styles: {
        thead: { backgroundColor: "var(--mantine-color-gray-0)" },
        th: {
          fontWeight: 700,
          fontSize: "0.7rem",
          textTransform: "uppercase",
          letterSpacing: "0.06em",
          color: "var(--mantine-color-gray-6)",
          paddingTop: "0.875rem",
          paddingBottom: "0.875rem",
        },
        td: { fontSize: "0.875rem", paddingTop: "0.875rem", paddingBottom: "0.875rem", verticalAlign: "middle" },
      },
    },
    Tabs: { defaultProps: { radius: "md" } },
    Checkbox: { defaultProps: { radius: "xs" } },
    ActionIcon: { defaultProps: { variant: "subtle", radius: "sm" } },
    Menu: { defaultProps: { shadow: "lg", radius: "md" } },
    Tooltip: { defaultProps: { withArrow: true, arrowSize: 6, transitionProps: { transition: "fade", duration: 100 } } },
    Skeleton: { defaultProps: { radius: "md", animate: true } },
  },
});

// ─── Status Badge Color Maps ─────────────────────────────────────────────────
// Used by the StatusBadge component to map backend enum values to Mantine colors.

export const SALE_STATUS_COLORS: Record<string, string> = {
  PAID:      "green",
  PARTIAL:   "yellow",
  UNPAID:    "red",
  CANCELLED: "gray",
};

export const PURCHASE_STATUS_COLORS: Record<string, string> = {
  PAID:    "green",
  PARTIAL: "yellow",
  PENDING: "orange",
};

export const REPAIR_STATUS_COLORS: Record<string, string> = {
  RECEIVED:             "blue",
  UNDER_INSPECTION:     "blue",
  WAITING_FOR_PARTS:    "orange",
  IN_PROGRESS:          "yellow",
  READY_FOR_DELIVERY:   "teal",
  DELIVERED:            "green",
  CANCELLED:            "gray",
};

export const WARRANTY_STATUS_COLORS: Record<string, string> = {
  ACTIVE:    "green",
  EXPIRED:   "red",
  CLAIMED:   "blue",
  CANCELLED: "gray",
};

export const SHOP_STATUS_COLORS: Record<string, string> = {
  TRIAL:     "blue",
  ACTIVE:    "green",
  EXPIRED:   "red",
  SUSPENDED: "orange",
  CANCELLED: "gray",
};

export const SUBSCRIPTION_STATUS_COLORS: Record<string, string> = {
  TRIAL:     "blue",
  ACTIVE:    "green",
  EXPIRED:   "red",
  SUSPENDED: "orange",
  CANCELLED: "gray",
  PAST_DUE:  "yellow",
};

export const IMEI_STATUS_COLORS: Record<string, string> = {
  AVAILABLE:    "green",
  RESERVED:     "yellow",
  SOLD:         "gray",
  RETURNED:     "blue",
  UNDER_REPAIR: "orange",
  REPLACED:     "teal",
};

export const EMPLOYEE_STATUS_COLORS: Record<string, string> = {
  ACTIVE:   "green",
  INACTIVE: "gray",
};
