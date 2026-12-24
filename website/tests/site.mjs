import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright-core";
import { preview } from "vite";
test("官网演示、键盘操作、窄屏、深色、下载与原包一致", async (t) => {
  const server = await preview({ preview: { host: "127.0.0.1", port: 4298 } });
  t.after(() => server.httpServer.close());
  const browser = await chromium.launch({ channel: "chromium" });
  t.after(() => browser.close());
  const context = await browser.newContext({
    permissions: ["clipboard-read", "clipboard-write"],
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  page.setDefaultTimeout(3500);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(server.resolvedUrls.local[0]);
  for (const width of [1440, 820, 375, 320]) {
    const dark = width === 375;
    await page.setViewportSize({ width, height: 970 });
    await page.emulateMedia({ colorScheme: dark ? "dark" : "light" });
    await page.reload();
    await page
      .getByRole("heading", { name: /点选元素，\s*看清样式/ })
      .waitFor();
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
    );
    assert.equal(await page.locator(".dark").count(), dark ? 1 : 0);
    if (process.env.PREVIEW)
      await page.screenshot({
        path: process.env.PREVIEW + "/ff-" + width + ".png",
        fullPage: true,
      });
  }
  const button = (label) =>
    page.getByRole("button", { name: label, exact: true });
  await button("检查按钮").focus();
  await page.keyboard.press("Enter");
  assert.match(await page.locator("pre").innerText(), /border-radius: 24px/);
  await page.getByRole("tab", { name: "CSS", exact: true }).focus();
  await page.keyboard.press("ArrowRight");
  await page
    .getByRole("tab", { name: "Tailwind CSS", selected: true })
    .waitFor();
  assert.match(await page.locator("pre").innerText(), /rounded-\[24px\]/);
  await button("复制代码").click();
  await page.getByText("已复制").waitFor();
  assert.equal(
    await page.evaluate(() => navigator.clipboard.readText()),
    await page.locator("pre").innerText(),
  );
  await button("检查专栏").click();
  assert.match(await page.locator("pre").innerText(), /tracking-\[2px\]/);
  await button("切换深色").click();
  await button("切换浅色").waitFor();
  await page.getByText("安装指南").click();
  assert.equal(new URL(page.url()).hash, "#install");
  const file = page.waitForEvent("download");
  await page.getByText("下载扩展").click();
  assert.deepEqual(
    await readFile(await (await file).path()),
    await readFile("../release/ff-lens-1.2.2.zip"),
  );
  assert.deepEqual(errors, []);
});

test("GitHub Pages 子路径、React Bits 交互、滚动入场与减少动效", async (t) => {
  // A static host with the deployed /FF-Lens/ prefix, not Vite's dev fallback.
  const { createServer } = await import("node:http");
  const { extname, join } = await import("node:path");
  const dist = join(process.cwd(), "dist");
  const prefix = "/FF-Lens/";
  const mime = {
    ".html": "text/html",
    ".js": "text/javascript",
    ".css": "text/css",
    ".svg": "image/svg+xml",
    ".txt": "text/plain",
    ".zip": "application/zip",
  };
  const server = createServer(async (req, res) => {
    try {
      const path = new URL(req.url, "http://localhost").pathname;
      assert.ok(path.startsWith(prefix));
      const file = path.slice(prefix.length) || "index.html";
      assert.ok(!file.includes(".."));
      const data = await readFile(join(dist, file));
      res.setHeader(
        "content-type",
        mime[extname(file)] || "application/octet-stream",
      );
      res.end(data);
    } catch {
      res.writeHead(404);
      res.end();
    }
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => server.close());
  const url = "http://127.0.0.1:" + server.address().port + prefix;
  const browser = await chromium.launch({ channel: "chromium" });
  t.after(() => browser.close());
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "no-preference",
  });
  const page = await context.newPage();
  const errors = [],
    badResponses = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("response", (response) => {
    if (response.status() >= 400) badResponses.push(response.url());
  });
  await page.goto(url);
  await page.getByRole("heading", { name: /点选元素，\s*看清样式/ }).waitFor();
  assert.equal(await page.locator(".spotlight-card").count(), 3);

  // Magnet moves by a bounded offset while the actual anchor still works.
  const cta = page.getByRole("link", { name: "下载扩展" });
  let box = await cta.boundingBox();
  assert.ok(box);
  await page.mouse.move(box.x + box.width - 10, box.y + box.height / 2);
  await page.waitForFunction(
    () => !!document.querySelector(".magnet-cta[data-magnet-active]"),
  );
  await page.waitForFunction(() => {
    const el = document.querySelector(".magnet-cta > div");
    const transform = getComputedStyle(el).transform;
    return (
      transform !== "none" &&
      /matrix\(/.test(transform) &&
      Number(transform.split(",")[4]) > 0.25
    );
  });
  const downloadEvent = page.waitForEvent("download");
  await cta.click();
  assert.deepEqual(
    await readFile(await (await downloadEvent).path()),
    await readFile("../release/ff-lens-1.2.2.zip"),
  );
  await page.getByRole("link", { name: "功能", exact: true }).click();
  await page.waitForURL("**/#features");
  await page.waitForFunction(() =>
    document.querySelector(".feature-reveal.is-visible"),
  );
  await page.waitForFunction(
    () =>
      parseFloat(
        getComputedStyle(document.querySelector(".feature-reveal")).opacity,
      ) > 0.98,
  );
  await page.waitForFunction(
    () =>
      new DOMMatrix(
        getComputedStyle(document.querySelector(".scroll-progress")).transform,
      ).a > 0.01,
  );
  const card = page.locator(".spotlight-card").first();
  await card.hover();
  await page.waitForFunction(
    () =>
      parseFloat(
        document.querySelector(".spotlight-card__light").style.opacity,
      ) > 0.025,
  );
  assert.equal(
    (await page.request.get(url + "react-bits-license.txt")).ok(),
    true,
  );

  for (const width of [1440, 1280, 1024, 901, 820, 680, 390, 375, 320]) {
    await page.setViewportSize({ width, height: 900 });
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
      "unexpected horizontal overflow at " + width,
    );
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.locator(".static-card").first().waitFor();
  assert.equal(await page.locator(".spotlight-card").count(), 0);
  assert.equal(await page.locator(".reveal").count(), 0);
  assert.equal(
    await page.evaluate(
      () => getComputedStyle(document.documentElement).scrollBehavior,
    ),
    "auto",
  );
  assert.deepEqual(errors, []);
  assert.deepEqual(badResponses, []);

  const touch = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const mobile = await touch.newPage();
  await mobile.goto(url);
  await mobile.getByRole("button", { name: "检查按钮" }).tap();
  assert.match(await mobile.locator("pre").innerText(), /border-radius: 24px/);
  assert.equal(await mobile.locator(".spotlight-card").count(), 0);
});
