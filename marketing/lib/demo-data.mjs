// Fills the EMPTY Default Shop of the LOCAL database with sample data, through the app's own API.
const BE = process.env.BE || "http://localhost:4000/api/v1";
let cookie = "";
async function call(method, path, data) {
  const r = await fetch(BE + path, { method, headers: { "content-type": "application/json", cookie }, body: data ? JSON.stringify(data) : undefined });
  const body = await r.json().catch(() => ({}));
  if (r.headers.get("set-cookie")) cookie = r.headers.get("set-cookie").split(";")[0];
  if (!r.ok) throw new Error(`${method} ${path} -> ${r.status} ${body.message} ${JSON.stringify(body.errors ?? "")}`);
  return body.data;
}
const post = (p, d) => call("POST", p, d), patch = (p, d) => call("PATCH", p, d), get = (p) => call("GET", p);
const optional = async (label, fn) => { try { await fn(); } catch (e) { console.log("skipped", label, "-", e.message); } };
const day = (ago) => new Date(Date.now() - ago * 86400000).toISOString().slice(0, 10);

await post("/auth/login", { username: "admin", password: "Admin@12345" });
const existing = await fetch(BE + "/products?limit=1", { headers: { cookie } }).then((r) => r.json());
if (existing.pagination.total > 0) { console.log("Shop already has products - stopping."); process.exit(1); }

await patch("/settings", { shop_name: "City Mobile Centre", shop_address: "Shop 12, Main Market, Lahore", shop_phone: "042-0000000", shop_email: "info@citymobile.example.com", currency: "PKR" });

const byName = async (path, rows) => { const out = {}; for (const row of rows) out[row.name] = await post(path, row); return out; };
const cat = await byName("/categories", ["Smartphones", "Chargers & Cables", "Covers & Protectors", "Audio", "Power Banks", "Spare Parts"].map((name) => ({ name })));
const brand = await byName("/brands", ["Samsung", "Apple", "Xiaomi", "Infinix", "Anker", "Generic"].map((name) => ({ name })));
const model = await byName("/models", [["Galaxy A15", "Samsung"], ["Galaxy S24", "Samsung"], ["iPhone 13", "Apple"], ["iPhone 15", "Apple"], ["Redmi Note 13", "Xiaomi"], ["Hot 40", "Infinix"]].map(([name, b]) => ({ name, brandId: brand[b].id, releaseYear: 2024 })));

const supplier = await byName("/suppliers", [
  { name: "Hall Road Distributors", phone: "0300-1000001", contactPerson: "Imran Sheikh", address: "Hall Road, Lahore", paymentTerms: "Net 15" },
  { name: "Galaxy Wholesale", phone: "0300-1000002", contactPerson: "Nadia Iqbal", address: "Saddar, Karachi", paymentTerms: "Net 30" },
  { name: "Accessory Hub", phone: "0300-1000003", contactPerson: "Faisal Mehmood", address: "Blue Area, Islamabad", paymentTerms: "Cash" },
  { name: "Spare Parts Traders", phone: "0300-1000004", contactPerson: "Usman Tariq", address: "Hall Road, Lahore", paymentTerms: "Net 7" },
]);

const employee = await byName("/employees", [
  { name: "Bilal Ahmed", phone: "0300-2000001", designation: "Technician", salary: 55000, joiningDate: day(400) },
  { name: "Sana Khalid", phone: "0300-2000002", designation: "Cashier", salary: 42000, joiningDate: day(220) },
  { name: "Hamza Ali", phone: "0300-2000003", designation: "Sales Assistant", salary: 38000, joiningDate: day(150) },
  { name: "Ayesha Noor", phone: "0300-2000004", designation: "Accountant", salary: 60000, joiningDate: day(500) },
]);

const product = {};
const addProduct = async (name, category, brandName, buy, sell, extra = {}) => {
  product[name] = await post("/products", { name, categoryId: cat[category].id, brandId: brand[brandName].id, purchasePrice: buy, sellingPrice: sell, ...extra });
};
const phone = (m, b, buy, sell) => addProduct(`${b} ${m}`, "Smartphones", b, buy, sell, { modelId: model[m].id, tracksImei: true, warrantyMonths: 12, reorderLevel: 2 });
await phone("Galaxy A15", "Samsung", 46000, 52999);
await phone("Galaxy S24", "Samsung", 205000, 229999);
await phone("iPhone 13", "Apple", 148000, 164999);
await phone("iPhone 15", "Apple", 235000, 259999);
await phone("Redmi Note 13", "Xiaomi", 48000, 55499);
await phone("Hot 40", "Infinix", 29000, 33999);
const acc = [
  ["Samsung 25W Fast Charger", "Chargers & Cables", "Samsung", 1700, 2500, 5], ["Anker USB-C Cable 1m", "Chargers & Cables", "Anker", 650, 1100, 10],
  ["Apple 20W Adapter", "Chargers & Cables", "Apple", 4200, 5500, 4], ["Silicone Back Cover", "Covers & Protectors", "Generic", 180, 500, 15],
  ["Tempered Glass Protector", "Covers & Protectors", "Generic", 80, 350, 20], ["Wireless Earbuds", "Audio", "Xiaomi", 3200, 4800, 5],
  ["Wired Handsfree", "Audio", "Generic", 150, 400, 10], ["Anker 10000mAh Power Bank", "Power Banks", "Anker", 4800, 6500, 4],
  ["Replacement Battery", "Spare Parts", "Generic", 1100, 2200, 5], ["LCD Screen Assembly", "Spare Parts", "Generic", 4500, 7500, 3],
];
for (const [name, c, b, buy, sell, reorder] of acc) await addProduct(name, c, b, buy, sell, { reorderLevel: reorder });

// Stock arrives through purchases
let serial = 100000;
const imeis = (n) => Array.from({ length: n }, () => `35${String(Date.now()).slice(-7)}${++serial}`);
const line = (name, quantity) => {
  const p = product[name];
  return { productId: p.id, quantity, purchasePrice: Number(p.purchasePrice), ...(p.tracksImei ? { imeis: imeis(quantity) } : {}) };
};
const buy = async (sup, ago, lines, paidShare, method = "bank_transfer") => {
  const items = lines.map(([n, q]) => line(n, q));
  const total = items.reduce((s, i) => s + i.quantity * i.purchasePrice, 0);
  return post("/purchases", { supplierId: supplier[sup].id, purchaseDate: day(ago), items, ...(paidShare ? { payment: { method, amount: Math.round(total * paidShare) } } : {}) });
};
await buy("Galaxy Wholesale", 24, [["Samsung Galaxy A15", 8], ["Samsung Galaxy S24", 3], ["Samsung 25W Fast Charger", 20]], 1);
await buy("Hall Road Distributors", 18, [["Apple iPhone 13", 4], ["Apple iPhone 15", 3], ["Apple 20W Adapter", 10]], 0.5);
await buy("Hall Road Distributors", 12, [["Xiaomi Redmi Note 13", 6], ["Infinix Hot 40", 7], ["Wireless Earbuds", 14]], 1);
await buy("Accessory Hub", 9, [["Anker USB-C Cable 1m", 40], ["Silicone Back Cover", 60], ["Tempered Glass Protector", 80], ["Wired Handsfree", 25], ["Anker 10000mAh Power Bank", 6]], 1, "cash");
await buy("Spare Parts Traders", 4, [["Replacement Battery", 12], ["LCD Screen Assembly", 4]], 0);

const customer = await byName("/customers", [
  ["Ali Raza", "REGULAR", "Lahore"], ["Fatima Zahra", "VIP", "Lahore"], ["Muhammad Usman", "REGULAR", "Kasur"], ["Khan Traders", "WHOLESALE", "Gujranwala"],
  ["Zainab Hussain", "REGULAR", "Lahore"], ["Ahmed Shah", "REGULAR", "Sheikhupura"], ["Rabia Malik", "VIP", "Lahore"], ["Tech Corner", "WHOLESALE", "Faisalabad"],
  ["Hassan Javed", "REGULAR", "Lahore"], ["Bright Solutions", "CORPORATE", "Lahore"],
].map(([name, customerType, city], i) => ({ name, customerType, city, phone: `0300-30000${String(i + 1).padStart(2, "0")}`, creditLimit: 500000 })));

await post("/cash-drawer/open", { openingBalance: 15000 });

// Sales: [customer | null, [[product, qty, discount]], [[method, share of bill]]]
const sold = [];
const sell = async (who, lines, pays, discount = 0) => {
  const items = [];
  for (const [name, quantity, off = 0] of lines) {
    const p = product[name];
    if (p.tracksImei) {
      const fresh = await get(`/products/${p.id}`);
      const free = fresh.imeiNumbers.filter((i) => i.status === "AVAILABLE");
      for (let i = 0; i < quantity; i++) items.push({ productId: p.id, quantity: 1, price: Number(p.price), imei: free[i].imeiNumber, ...(off ? { discount: off } : {}) });
    } else items.push({ productId: p.id, quantity, price: Number(p.price), ...(off ? { discount: off } : {}) });
  }
  const total = items.reduce((s, i) => s + i.price * i.quantity - (i.discount ?? 0), 0) - discount;
  const payments = pays.map(([method, share]) => ({ method, paidAmount: Math.round(total * share) })).filter((x) => x.paidAmount > 0);
  const sale = await post("/sales", { ...(who ? { customerId: customer[who].id } : {}), items, ...(discount ? { discount } : {}), payments });
  sold.push(sale); return sale;
};
await sell("Ali Raza", [["Samsung Galaxy A15", 1], ["Silicone Back Cover", 1], ["Tempered Glass Protector", 1]], [["cash", 1]]);
await sell(null, [["Anker USB-C Cable 1m", 2]], [["cash", 1]]);
await sell("Fatima Zahra", [["Apple iPhone 15", 1, 4999], ["Apple 20W Adapter", 1]], [["credit_card", 1]]);
await sell(null, [["Tempered Glass Protector", 3]], [["cash", 1]]);
await sell("Muhammad Usman", [["Infinix Hot 40", 1]], [["cash", 0.5]]);
await sell("Khan Traders", [["Silicone Back Cover", 20], ["Tempered Glass Protector", 30], ["Wired Handsfree", 12]], [["bank_transfer", 0.6]], 1500);
await sell(null, [["Wireless Earbuds", 1]], [["mobile_wallet", 1]]);
await sell("Zainab Hussain", [["Xiaomi Redmi Note 13", 1], ["Wireless Earbuds", 1, 300]], [["cash", 0.4], ["debit_card", 0.6]]);
await sell("Ahmed Shah", [["Samsung 25W Fast Charger", 2]], [["cash", 1]]);
await sell("Rabia Malik", [["Samsung Galaxy S24", 1], ["Anker 10000mAh Power Bank", 1]], [["debit_card", 1]]);
await sell("Tech Corner", [["Anker USB-C Cable 1m", 15], ["Samsung 25W Fast Charger", 10]], [], 2000);
await sell(null, [["Silicone Back Cover", 2], ["Wired Handsfree", 1]], [["cash", 1]]);
await sell("Hassan Javed", [["Apple iPhone 13", 1]], [["cash", 0.3], ["bank_transfer", 0.7]]);
await sell("Bright Solutions", [["Samsung Galaxy A15", 3], ["Silicone Back Cover", 3]], [["bank_transfer", 0.5]], 3000);
await sell(null, [["Anker 10000mAh Power Bank", 3]], [["cash", 1]]);
const toReturn = await sell("Ali Raza", [["Wireless Earbuds", 2]], [["cash", 1]]);
const toCancel = await sell(null, [["Samsung 25W Fast Charger", 1]], [["cash", 1]]);
await sell("Ahmed Shah", [["Infinix Hot 40", 1], ["Tempered Glass Protector", 2]], [["cash", 1]]);

await optional("sales return", () => post("/sales-returns", { saleId: toReturn.id, refundMethod: "cash", items: [{ productId: product["Wireless Earbuds"].id, quantity: 1, reason: "Left earbud not charging" }] }));
await optional("cancelled sale", () => patch(`/sales/${toCancel.id}/cancel`, { reason: "Customer changed their mind" }));

const expense = (category, amount, ago, description, paymentMethod = "cash") => post("/expenses", { category, amount, expenseDate: day(ago), description, paymentMethod });
await expense("Shop Rent", 65000, 3, "Monthly shop rent", "bank_transfer");
await expense("Electricity", 18400, 2, "Electricity bill", "bank_transfer");
await expense("Internet", 4500, 2, "Broadband");
await expense("Salaries", 195000, 3, "Staff salaries", "bank_transfer");
await expense("Marketing", 8000, 1, "Banner and leaflets");
await expense("Transportation", 1200, 0, "Stock delivery from Hall Road");
await expense("Office Supplies", 950, 0, "Receipt rolls and bags");
await expense("Maintenance", 3500, 8, "AC servicing");

// Linked to catalogue phones so the repairs list shows the device name.
const repair = async (who, device, problem, cost, statuses = []) => {
  const r = await post("/repairs", { customerId: customer[who].id, productId: product[device].id, problem, estimatedCost: cost, technicianId: employee["Bilal Ahmed"].id, expectedDeliveryDate: day(-3) });
  for (const status of statuses) await patch(`/repairs/${r.id}/status`, { status });
  return r;
};
await repair("Hassan Javed", "Samsung Galaxy S24", "Cracked screen", 9500, ["UNDER_INSPECTION", "WAITING_FOR_PARTS"]);
const battery = await repair("Zainab Hussain", "Apple iPhone 13", "Battery drains quickly", 3800, ["UNDER_INSPECTION", "IN_PROGRESS"]);
await optional("repair part", () => post(`/repairs/${battery.id}/items`, { productId: product["Replacement Battery"].id, quantity: 1, unitPrice: 2200 }));
await repair("Ali Raza", "Xiaomi Redmi Note 13", "Charging port loose", 1500, ["IN_PROGRESS", "READY_FOR_DELIVERY"]);
await repair("Rabia Malik", "Apple iPhone 15", "Speaker not working", 4200);
await repair("Ahmed Shah", "Infinix Hot 40", "Software restarting", 1000, ["IN_PROGRESS", "READY_FOR_DELIVERY", "DELIVERED"]);

const total = async (p) => (await fetch(BE + p + "?limit=1", { headers: { cookie } }).then((r) => r.json())).pagination?.total;
for (const p of ["/categories", "/brands", "/products", "/suppliers", "/employees", "/customers", "/purchases", "/sales", "/sales-returns", "/expenses", "/repairs", "/warranties"]) console.log(p.slice(1).padEnd(14), await total(p));
const s = await get("/dashboard/summary");
console.log(JSON.stringify({ todaySales: s.todaySales, monthlySales: s.monthlySales, pendingPayments: s.pendingPayments, lowStock: s.lowStockProducts, outOfStock: s.outOfStockProducts, pendingRepairs: s.pendingRepairs, activeWarranties: s.activeWarranties, monthlyExpenses: s.monthlyExpenses }));
