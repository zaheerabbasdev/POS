// Turns the engine's internal codes (SALE_PAYMENT, DEBIT_CARD, ...) into the words shown on screen.
const LABELS: Record<string, string> = {
  SALE_PAYMENT: "Payment",
  PURCHASE_PAYMENT: "Payment",
  REFUND: "Refund",
  SUPPLIER_REFUND: "Refund from supplier",
  MIXED_PAYMENT: "Mixed payment",
  IMEI: "IMEI",
};

export function codeLabel(code: string | null | undefined): string {
  if (!code) return "—";
  const known = LABELS[code];
  if (known) return known;
  const words = code.replace(/_/g, " ").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}
