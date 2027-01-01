const base = require("@playwright/test");
const { expect } = base;

const PAGES = ["/", "/about1.html", "/menu.1.html", "/contact1.html", "/zone-intelligence.html"];
const PIXEL = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");

// External fonts and photos are stubbed so results do not depend on third parties (see EXT-001).
// Every test also fails on any console error, uncaught error or failed response.
const test = base.test.extend({
  errors: [async ({ page }, use) => {
    const errors = [];
    await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ contentType: "text/css", body: "" }));
    await page.route(/images\.unsplash\.com/, (r) => r.fulfill({ contentType: "image/png", body: PIXEL }));
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    page.on("requestfailed", (r) => r.failure().errorText !== "net::ERR_ABORTED" && errors.push("failed " + r.url()));
    page.on("response", (r) => r.status() >= 400 && errors.push(r.status() + " " + r.url()));
    await use(errors);
    expect(errors, "browser and network errors").toEqual([]);
  }, { auto: true }],
});

const narrow = (page) => page.viewportSize().width <= 900;
async function openMenu(page) {
  if (narrow(page)) await page.getByRole("button", { name: "Open navigation" }).click();
}

test("HOM-001 homepage loads at /", async ({ page }) => {
  expect((await page.goto("/")).status()).toBe(200);
  await expect(page).toHaveTitle(/HOMORA ESTATE/);
  await expect(page.locator("h1")).toContainText("Find your");
});

test("HOM-002 navigation links and active state", async ({ page }) => {
  await page.goto("/");
  for (const [name, path] of [["About", "/about1.html"], ["Properties", "/menu.1.html"],
    ["Zone Intelligence", "/zone-intelligence.html"], [/Let.s talk/i, "/contact1.html"], ["Home", "/index.html"]]) {
    await openMenu(page);
    const nav = page.locator("#primary-nav");
    await nav.getByRole("link", { name }).click();
    await expect(page).toHaveURL((u) => u.pathname === path);
    await expect(page.locator('#primary-nav [aria-current="page"]')).toHaveCount(1);
    await expect(page.locator('#primary-nav [aria-current="page"]')).toHaveText(name);
  }
});

test("HOM-003 logo returns home from every page", async ({ page }) => {
  for (const p of PAGES.slice(1)) {
    await page.goto(p);
    await page.locator(".site-header .brand").click();
    await expect(page.locator("h1")).toContainText("Find your");
  }
});

test("HOM-004 Explore homes and featured property links", async ({ page }) => {
  for (const link of ["a.button-dark", ".property-image-one", ".property-image-two"]) {
    await page.goto("/");
    await page.locator(link).click();
    await expect(page).toHaveURL(/menu\.1\.html$/);
  }
});

test("HOM-005 old /index1.html redirects to /", async ({ page }) => {
  await page.goto("/index1.html");
  await expect(page).toHaveURL((u) => u.pathname === "/");
});

test("PROP-001 all listings render", async ({ page }) => {
  await page.goto("/menu.1.html");
  await expect(page.locator(".listing-card:visible")).toHaveCount(11);
  await expect(page.locator(".empty-state")).toBeHidden();
});

for (const [id, filter, count] of [["PROP-002", "all", 11], ["PROP-003", "city", 7], ["PROP-004", "coastal", 2], ["PROP-005", "country", 2]]) {
  test(`${id} ${filter} filter`, async ({ page }) => {
    await page.goto("/menu.1.html");
    if (filter === "all") await page.locator('[data-filter="city"]').click();
    await page.locator(`[data-filter="${filter}"]`).click();
    await expect(page.locator(".listing-card:visible")).toHaveCount(count);
    if (filter !== "all") await expect(page.locator(`.listing-card:visible:not([data-category="${filter}"])`)).toHaveCount(0);
    await expect(page.locator('[aria-pressed="true"]')).toHaveAttribute("data-filter", filter);
    await expect(page.locator(".filter-button.is-active")).toHaveAttribute("data-filter", filter);
    await expect(page.locator("[data-listing-count]")).toHaveText(String(count));
  });
}

test("PROP-006 listing count follows repeated filtering", async ({ page }) => {
  await page.goto("/menu.1.html");
  for (const [f, n] of [["city", "7"], ["coastal", "2"], ["country", "2"], ["all", "11"]]) {
    await page.locator(`[data-filter="${f}"]`).click();
    await expect(page.locator("[data-listing-count]")).toHaveText(n);
  }
});

test("PROP-007 empty state (test recategorises the coastal cards)", async ({ page }) => {
  await page.goto("/menu.1.html");
  await page.evaluate(() => document.querySelectorAll('[data-category="coastal"]').forEach((c) => (c.dataset.category = "city")));
  await page.locator('[data-filter="coastal"]').click();
  await expect(page.locator(".empty-state")).toBeVisible();
  await expect(page.locator("[data-listing-count]")).toHaveText("0");
});

test("PROP-008 every enquiry link opens Contact", async ({ page }) => {
  await page.goto("/menu.1.html");
  const hrefs = await page.locator(".listing-card a").evaluateAll((a) => a.map((x) => x.getAttribute("href")));
  expect(hrefs).toEqual(Array(22).fill("contact1.html"));
  await page.locator(".listing-card .button").first().click();
  await expect(page).toHaveURL(/contact1\.html$/);
});

async function fill(page) {
  await page.goto("/contact1.html");
  await page.getByLabel("YOUR NAME").fill("Test User");
  await page.getByLabel("EMAIL ADDRESS").fill("test@example.com");
  await page.getByLabel("PHONE NUMBER").fill("+91 98765 43210");
  await page.getByLabel("WHAT BRINGS YOU HERE?").selectOption("buy");
  await page.getByLabel("YOUR MESSAGE").fill("Hello");
}
const valid = (page) => page.locator(".contact-form").evaluate((f) => f.checkValidity());

test("CONT-001 required fields, including whitespace only", async ({ page }) => {
  await page.goto("/contact1.html");
  await page.getByRole("button", { name: /send your message/i }).click();
  await expect(page.locator(".form-status")).toBeEmpty();
  for (const label of ["YOUR NAME", "EMAIL ADDRESS", "WHAT BRINGS YOU HERE?", "YOUR MESSAGE"])
    expect(await page.getByLabel(label).evaluate((e) => e.validity.valueMissing), label).toBe(true);
  for (const label of ["YOUR NAME", "YOUR MESSAGE"]) {
    await fill(page);
    await page.getByLabel(label).fill("   ");
    expect(await valid(page), label).toBe(false);
  }
});

test("CONT-002 email validation", async ({ page }) => {
  await fill(page);
  expect(await valid(page)).toBe(true);
  for (const bad of ["abc", "abc@", "@x.com", "a b@x.com"]) {
    await page.getByLabel("EMAIL ADDRESS").fill(bad);
    expect(await valid(page), bad).toBe(false);
  }
});

test("CONT-003 demo submission sends nothing and says so", async ({ page }) => {
  await fill(page);
  const requests = [];
  page.on("request", (r) => requests.push(r.url()));
  await page.getByRole("button", { name: /send your message/i }).click();
  await expect(page.getByRole("status")).toContainText("doesn’t send or store");
  await expect(page.getByLabel("YOUR NAME")).toHaveValue("");
  await expect(page).toHaveURL(/contact1\.html$/);
  expect(requests).toEqual([]);
});

test("CONT-004 phone is optional and rejects letters", async ({ page }) => {
  await fill(page);
  await page.getByLabel("PHONE NUMBER").fill("");
  expect(await valid(page)).toBe(true);
  await page.getByLabel("PHONE NUMBER").fill("call me maybe");
  expect(await valid(page)).toBe(false);
});

test("ZONE-001 zone page loads and scorecard link works", async ({ page }) => {
  expect((await page.goto("/zone-intelligence.html")).status()).toBe(200);
  await page.getByRole("link", { name: /explore the scorecard/i }).click();
  await expect(page).toHaveURL(/#scorecard$/);
  await expect(page.locator("#scorecard")).toBeInViewport();
});

test("ZONE-002 four pillars and four zone categories render", async ({ page }) => {
  await page.goto("/zone-intelligence.html");
  await expect(page.locator(".zone-dimensions article")).toHaveCount(4);
  await expect(page.locator(".zone-result h3")).toHaveText(["Green Zone", "Yellow Zone", "Red Zone", "Purple Zone"]);
  for (const el of await page.locator(".zone-dimensions p, .zone-result p").all()) await expect(el).toBeVisible();
});

test("RESP-001 no horizontal overflow (also at 320px)", async ({ page }) => {
  for (const width of [page.viewportSize().width, 320]) {
    await page.setViewportSize({ width, height: 800 });
    for (const p of PAGES) {
      await page.goto(p);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${p} @${width}`).toBeLessThanOrEqual(0);
    }
  }
});

test("RESP-002 menu matches the viewport", async ({ page }) => {
  for (const p of PAGES) {
    await page.goto(p);
    const toggle = page.locator(".menu-toggle"), nav = page.locator("#primary-nav");
    if (!narrow(page)) { await expect(toggle).toBeHidden(); await expect(nav).toBeVisible(); continue; }
    await expect(nav).toBeHidden();
    await toggle.click();
    await expect(nav).toBeVisible();
    await expect(toggle).toHaveAttribute("aria-label", "Close navigation");
    await toggle.click();
    await expect(nav).toBeHidden();
  }
});

test("A11Y-001 keyboard opens menu and Escape closes it", async ({ page }) => {
  base.test.skip(!narrow(page), "no hamburger menu at this width");
  await page.goto("/menu.1.html");
  await page.locator(".menu-toggle").focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#primary-nav")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#primary-nav")).toBeHidden();
});

test("NAV-001 internal links and anchors resolve; direct load and refresh", async ({ page, request }) => {
  for (const p of PAGES) {
    expect((await page.goto(p)).status(), p).toBe(200);
    expect((await page.reload()).status(), p).toBe(200);
    const hrefs = await page.locator("a[href]").evaluateAll((a) => a.map((x) => x.getAttribute("href")));
    for (const h of new Set(hrefs)) {
      if (/^(https?:|mailto:|tel:)/.test(h)) continue;
      if (h.startsWith("#")) await expect(page.locator(h)).toHaveCount(1);
      else expect((await request.get("/" + h)).status(), `${p} -> ${h}`).toBe(200);
    }
  }
});

test("ASSET-001 local assets and embedded images decode", async ({ page, request }) => {
  for (const f of ["/styles.css", "/script.js", "/favicon.png"]) expect((await request.get(f)).status(), f).toBe(200);
  for (const p of PAGES) {
    await page.goto(p);
    const bad = await page.evaluate(async () => {
      const urls = new Set();
      for (const el of document.querySelectorAll("*")) {
        const m = getComputedStyle(el).backgroundImage.match(/url\("(data:[^"]+)"\)/g) || [];
        m.forEach((u) => urls.add(u.slice(5, -2)));
      }
      const results = await Promise.all([...urls].map((u) => new Promise((done) => {
        const i = new Image(); i.onload = () => done(true); i.onerror = () => done(false); i.src = u;
      })));
      return results.filter((ok) => !ok).length;
    });
    expect(bad, p).toBe(0);
  }
});

test("JS-001 no errors while loading and scrolling every page", async ({ page, errors }) => {
  for (const p of PAGES) {
    await page.goto(p);
    await page.mouse.wheel(0, 20000);
  }
  expect(errors).toEqual([]);
});

test("EXT-001 real Unsplash photos load", async ({ request }) => {
  const css = await (await request.get("/styles.css")).text();
  const urls = [...new Set(css.match(/https:\/\/images\.unsplash\.com\/[^"')]+/g))];
  let first;
  try { first = await request.get(urls[0], { timeout: 10000 }); }
  catch (e) { base.test.skip(true, "images.unsplash.com is unreachable from this machine"); }
  expect(first.status()).toBe(200);
  for (const u of urls.slice(1)) expect((await request.get(u)).status(), u).toBe(200);
});
