// What happens on screen in each recorded scene.
const { WEB, API, LOGIN } = require("./demo");

async function signIn(stage) {
  const response = await stage.context.request.post(`${API}/auth/login`, { data: LOGIN });
  if (!response.ok()) throw new Error("sign-in failed");
}

const open = async (stage, url, settle = 4500) => {
  await stage.page.goto(WEB + url);
  await stage.wait(settle);
};

async function addProduct(stage, text, name) {
  const { page, click, type } = stage;
  const search = page.getByPlaceholder("Search products...");
  await click(search, { ms: 450, after: 150 });
  await type(text);
  await click(page.getByRole("button", { name: new RegExp(`${name} .*Stock`, "s") }).first(), { ms: 400 });
}

async function pickOption(stage, select, option) {
  await stage.click(select, { ms: 450, after: 300 });
  await stage.click(stage.page.getByRole("option", { name: option }), { ms: 350 });
}

/**
 * Presses Complete Sale and ends the shot while it is saving. The sale's detail
 * page isn't filmed; the next scene opens the printable invoice instead.
 */
async function completeSale(s) {
  await s.page.route("**/api/v1/sales", async (route) => {
    if (route.request().method() === "POST") await new Promise((r) => setTimeout(r, 1800));
    await route.continue();
  });
  await s.click(s.page.getByRole("button", { name: "Complete Sale" }), { ms: 100, after: 100 });
  await s.wait(750);
}

async function saleSaved(s) {
  await s.page.waitForURL(/\/dashboard\/sales\/[0-9a-f-]{36}/);
  await s.page.unroute("**/api/v1/sales");
  for (const other of s.context.pages()) if (other !== s.page) await other.close();
}

const lastSale = async (stage) => (await (await stage.context.request.get(`${API}/sales?limit=1`)).json()).data[0].id;

/** Scenes for the wide (desktop-layout) video. */
const wide = {
  dashboard: {
    prepare: (s) => open(s, "/dashboard", 6000),
    async play(s) {
      const { page, point, wait, scroll } = s;
      await wait(900);
      await point(page.getByText("Today's Sales").first(), 700);
      await wait(500);
      await point(page.getByText("Low Stock", { exact: true }).first(), 800);
      await wait(600);
      await scroll(620, 1500);
      await wait(1100);
      await scroll(0, 900);
      await wait(400);
    },
  },
  sale: {
    prepare: (s) => open(s, "/dashboard", 3500),
    async play(s) {
      const { page, click, type, wait, point } = s;
      await click(page.getByRole("link", { name: "New Sale (POS)" }).first(), { ms: 800 });
      await page.getByPlaceholder("Search products...").waitFor();
      await wait(600);
      await addProduct(s, "Galaxy A15", "Samsung Galaxy A15");
      await addProduct(s, "Silicone", "Silicone Back Cover");
      await pickOption(s, page.locator('input[aria-haspopup="listbox"]').first(), "Ali Raza");
      await wait(300);
      await click(page.locator('input[placeholder="0 = unpaid"]').first(), { after: 150 });
      await type("20000", 80);
      await click(page.getByRole("button", { name: "+ Split payment" }));
      await pickOption(s, page.locator('input[aria-haspopup="listbox"]').last(), "Debit Card");
      await click(page.getByRole("button", { name: "Fill", exact: true }).last(), { after: 700 });
      await point(page.getByRole("button", { name: "Complete Sale" }), 600);
      await wait(450);
      await completeSale(s);
    },
    after: saleSaved,
  },
  invoice: {
    prepare: async (s) => open(s, `/print/sales/${await lastSale(s)}`, 4000),
    async play(s) {
      await s.wait(700);
      await s.point(s.page.getByRole("button", { name: /Print/ }).first(), 900);
      await s.wait(2200);
    },
  },
  inventory: {
    prepare: (s) => open(s, "/dashboard/inventory"),
    async play(s) {
      const { page, wait, point } = s;
      await wait(900);
      await pickOption(s, page.getByPlaceholder("All stock levels").or(page.locator('input[aria-haspopup="listbox"]').first()).first(), "Low stock");
      await wait(1500);
      await point(page.locator("tbody tr").first(), 700);
      await wait(500);
      await point(page.locator("tbody tr").last(), 800);
      await wait(1000);
    },
  },
  repairs: {
    prepare: (s) => open(s, "/dashboard/repairs"),
    async play(s) {
      const { page, wait, point, click, scroll } = s;
      await wait(900);
      await point(page.locator("tbody tr").nth(2), 800);
      await wait(700);
      const detail = (await (await s.context.request.get(`${API}/repairs?limit=20`)).json()).data;
      const chosen = detail.find((r) => /Battery/.test(r.problemDescription ?? "")) ?? detail[0];
      const link = page.locator(`a[href$="/repairs/${chosen.id}"]`).first();
      if (await link.count()) await click(link, { ms: 700 });
      else await page.goto(`${WEB}/dashboard/repairs/${chosen.id}`);
      await wait(2200);
      await scroll(420, 1200);
      await wait(1200);
    },
  },
  reports: {
    prepare: (s) => open(s, "/dashboard/reports", 5500),
    async play(s) {
      const { page, wait, click, scroll } = s;
      await wait(1100);
      await scroll(430, 1400);
      await wait(900);
      await scroll(0, 900);
      await click(page.getByRole("button", { name: "Export" }).first(), { ms: 700, after: 1900 });
      await page.keyboard.press("Escape");
      await wait(300);
    },
  },
};

/** Scenes for the tall (phone-layout) video. */
const tall = {
  dashboard: {
    prepare: (s) => open(s, "/dashboard", 6000),
    async play(s) {
      await s.wait(800);
      await s.scroll(520, 1600);
      await s.wait(700);
      await s.scroll(1050, 1400);
      await s.wait(700);
    },
  },
  sale: {
    prepare: (s) => open(s, "/dashboard/pos", 4000),
    async play(s) {
      const { page, click, type, wait, scroll, point } = s;
      await wait(500);
      await addProduct(s, "Galaxy A15", "Samsung Galaxy A15");
      await addProduct(s, "Silicone", "Silicone Back Cover");
      await scroll(2000, 1100);
      await wait(300);
      await pickOption(s, page.locator('input[aria-haspopup="listbox"]').first(), "Ali Raza");
      await click(page.getByRole("button", { name: "Fill", exact: true }).first(), { after: 700 });
      await point(page.getByRole("button", { name: "Complete Sale" }), 550);
      await wait(400);
      await completeSale(s);
    },
    after: saleSaved,
  },
  invoice: wide.invoice,
  inventory: wide.inventory,
  repairs: {
    prepare: (s) => open(s, "/dashboard/repairs"),
    async play(s) {
      await s.wait(800);
      await s.point(s.page.locator("tbody tr").nth(1), 700);
      await s.wait(800);
      await s.point(s.page.locator("tbody tr").nth(3), 800);
      await s.wait(1200);
    },
  },
};

module.exports = { wide, tall, signIn };
