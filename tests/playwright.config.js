const { defineConfig } = require("@playwright/test");
const remote = process.env.BASE_URL; // e.g. https://homora-seven.vercel.app
module.exports = defineConfig({
  testDir: ".",
  testMatch: "site.spec.js",
  reporter: [["list"], ["html", { open: "never" }]],
  use: { browserName: "chromium", baseURL: remote || "http://localhost:4173", screenshot: "only-on-failure" },
  projects: [
    { name: "desktop", use: { viewport: { width: 1366, height: 900 } } },
    { name: "tablet", use: { viewport: { width: 768, height: 1024 } } },
    { name: "mobile", use: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } },
  ],
  webServer: remote ? undefined : { command: "node server.js", url: "http://localhost:4173", reuseExistingServer: false },
});
