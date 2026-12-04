import { useEffect, useState } from "react";
import { fetchProduct } from "@/lib/api/products";

export interface CartLine {
  key: string;
  productId: string;
  name: string;
  sku: string;
  tracksImei: boolean;
  price: number;
  quantity: number;
  discount: number;
  imei: string;
  maxStock: number;
}

export interface HeldSale {
  id: string;
  savedAt: string;
  label: string;
  cart: CartLine[];
  customerId: string;
  discount: string;
}

// Held sales live in the browser, so the storage key has to carry the shop id:
// one computer can be signed in to different shops (BUG-013).
const SHARED_KEY = "pos-held-sales"; // used before the key was per shop
const keyFor = (shopId: string) => `${SHARED_KEY}:${shopId}`;

function read(key: string): HeldSale[] {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as HeldSale[]) : [];
  } catch {
    return [];
  }
}

function write(key: string, sales: HeldSale[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(sales));
  } catch {
    // Storage disabled/full
  }
}

/**
 * The current shop's held sales. Mount only once the signed-in user is known
 * (the POS page sits behind RequirePermission, which guarantees that).
 */
export function useHeldSales(shopId: string | null | undefined) {
  const key = shopId ? keyFor(shopId) : null;
  const [heldSales, setHeldSales] = useState<HeldSale[]>(() =>
    key && typeof window !== "undefined" ? read(key) : [],
  );

  // Sales held under the old shared key carry no shop id. Claim one only if this
  // shop can load its product; another shop's product is refused by the server,
  // so that sale stays put until its own shop opens this screen.
  useEffect(() => {
    if (!key) return;
    let cancelled = false;

    void (async () => {
      for (const sale of read(SHARED_KEY)) {
        const productId = sale.cart[0]?.productId;
        if (!productId) continue;
        try {
          await fetchProduct(productId);
        } catch {
          continue;
        }
        if (cancelled) return;

        const mine = read(key);
        if (!mine.some((held) => held.id === sale.id)) write(key, [...mine, sale]);
        write(SHARED_KEY, read(SHARED_KEY).filter((held) => held.id !== sale.id));
        setHeldSales(read(key));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [key]);

  const updateHeldSales = (next: HeldSale[]) => {
    setHeldSales(next);
    if (key) write(key, next);
  };

  return [heldSales, updateHeldSales] as const;
}
