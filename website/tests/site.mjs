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
    await page.getByRole("heading", { name: "点选元素，看清样式" }).waitFor();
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
