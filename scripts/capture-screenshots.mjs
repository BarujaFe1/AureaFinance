import { chromium } from "playwright";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(__dirname, "../assets/screenshots");
const baseUrl = process.env.BASE_URL ?? "http://localhost:3000";

const routes = [
  { path: "/dashboard", file: "01-dashboard.png" },
  { path: "/daily", file: "02-daily.png" },
  { path: "/transactions", file: "03-transactions.png" },
  { path: "/accounts", file: "04-accounts.png" },
  { path: "/net-worth", file: "05-net-worth.png" },
  { path: "/import", file: "06-import.png" },
];
const pages = routes.map((route) => ({ url: `${baseUrl}${route.path}`, ...route }));

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  colorScheme: "dark",
});
const page = await context.newPage();

for (const item of pages) {
  await page.goto(item.url, { waitUntil: "networkidle", timeout: 60000 });
  await page.waitForTimeout(1500);
  // Skip onboarding redirect if present by waiting for main content text
  const body = await page.locator("body").innerText();
  if (body.includes("Onboarding") || body.includes("Começar")) {
    // try force navigate again after short wait
    await page.goto(item.url, { waitUntil: "networkidle", timeout: 60000 });
    await page.waitForTimeout(2000);
  }
  await page.waitForSelector("text=Carregando Aurea Finance...", { state: "detached", timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(800);
  // Screenshot quality gate: an onboarding redirect means the demo DB is not
  // flagged as onboarded and every capture would silently show the same page.
  if (page.url().includes("/onboarding")) {
    throw new Error(`${item.file}: redirected to /onboarding — seed the demo DB with is_onboarded = 1 before capturing`);
  }
  const dest = path.join(outDir, item.file);
  await page.screenshot({ path: dest, fullPage: false });
  console.log(`OK ${item.file}`);
}

await browser.close();
