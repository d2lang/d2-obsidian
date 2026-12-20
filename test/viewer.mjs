import assert from "node:assert/strict";
import test from "node:test";
import { setupNote } from "./note.mjs";

export function testViewer(browserType, isDesktopApp) {
  test(
    "expand, zoom and pan an offline diagram without re-rendering it",
    { timeout: 60000 },
    async (t) => {
      const browser = await browserType.launch();
      t.after(() => browser.close());
      const page = await browser.newPage({
        viewport: isDesktopApp
          ? { width: 960, height: 600 }
          : { width: 375, height: 740 },
        hasTouch: !isDesktopApp,
      });
      page.setDefaultTimeout(5000);
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await setupNote(page, isDesktopApp);
      await page.addStyleTag({ path: "styles.css" });
      await page.addStyleTag({
        content: `body { --icon-xs: 17px; --size-4-1: 7px; }
        .modal {
          display: flex; flex-direction: column; box-sizing: border-box;
          --modal-max-width: 90vw; --modal-max-height: 84vh;
          --size-4-3: 12px; --input-height: 36px;
          padding: var(--size-4-3);
        }`,
      });
      const width = await page.evaluate(async () => {
        const plugin = new window.module.exports.default();
        await plugin.onload();
        plugin.settings.layoutEngine = "tala";
        const note = document.body.createDiv();
        const source =
          "direction: right\n" +
          Array.from({ length: 12 }, (_, i) => "service_" + i).join(" -> ");
        await plugin.draw(source, note, {
          docId: "test",
          addChild(block) {
            window.block = block;
          },
        });
        const svg = note.querySelector("svg");
        if (!svg) throw new Error(note.textContent);
        window.fixture = { plugin, note, svg, original: svg.outerHTML };
        plugin.processor.renderer.render = () => {
          throw new Error("Unexpected recompile");
        };
        return svg.viewBox.baseVal.width;
      });
      const expand = page.getByRole("button", { name: "Expand" });
      const inline = page.locator(".D2__Inline > svg");
      const original = await inline.boundingBox();
      assert.equal(await expand.evaluate((el) => getComputedStyle(el).gap), "7px");
      assert.equal((await expand.locator(".svg-icon").boundingBox()).width, 17);
      await expand.click();
      const view = page.locator(".D2__Viewport");
      const box = () => view.locator(".D2__Paper > svg").boundingBox();
      const viewport = await view.boundingBox();
      const modal = await page.locator(".D2__Viewer").boundingBox();
      const screen = page.viewportSize();
      assert.ok(Math.abs(modal.width - screen.width * 0.9) < 1);
      assert.ok(Math.abs(modal.height - screen.height * 0.84) < 1);
      const out = page.getByRole("button", { name: "Zoom out" });
      const zoomIn = page.getByRole("button", { name: "Zoom in" });
      assert.equal(await out.isDisabled(), true);
      assert.equal(await zoomIn.getAttribute("title"), "Zoom in");
      assert.equal(await out.evaluate((el) => getComputedStyle(el).minWidth), "36px");
      assert.equal(
        await page.locator(".D2__Controls").evaluate((el) => getComputedStyle(el).gap),
        "7px"
      );
      assert.equal(
        (await page.locator(".D2__Placeholder").boundingBox()).height,
        Math.round(original.height)
      );
      const fit = await box();
      assert.ok(fit.width <= viewport.width + 1 && fit.width < width / 2);
      assert.equal(
        await page.evaluate(
          () => document.querySelector(".D2__Paper > svg") === window.fixture.svg
        ),
        true
      );
      await zoomIn.click();
      assert.ok((await box()).width > fit.width);
      assert.equal(await out.isDisabled(), false);
      await out.click();
      assert.ok(Math.abs((await box()).width - fit.width) < 1);
      await page.getByRole("button", { name: "Actual size" }).click();
      assert.ok(Math.abs((await box()).width - width) < 1);

      await view.focus();
      const actual = await box();
      await page.keyboard.press("ArrowRight");
      assert.ok(Math.abs((await box()).x - actual.x + viewport.width / 10) < 1);
      await page.keyboard.press("0");
      assert.ok(Math.abs((await box()).width - fit.width) < 1);
      const cx = viewport.x + viewport.width / 2;
      const cy = viewport.y + viewport.height / 2;
      await page.mouse.move(cx, cy);
      await page.mouse.wheel(0, -300);
      await page.waitForFunction(
        (width) => document.querySelector(".D2__Paper").offsetWidth > width * 1.2,
        fit.width
      );
      const zoomed = await box();
      assert.ok(Math.abs(zoomed.x + zoomed.width / 2 - cx) < 2);
      await page.mouse.down();
      await page.mouse.move(cx - 24, cy);
      await page.mouse.up();
      assert.ok(Math.abs((await box()).x - zoomed.x + 24) < 2);

      // Playwright has no cross-browser two-finger API. Supply the two pointer
      // streams directly and check that lifting a finger resumes panning.
      const pinch = await view.evaluate((el) => {
        const paper = el.querySelector(".D2__Paper");
        const { x, y, width, height } = el.getBoundingClientRect();
        el.setPointerCapture = () => {};
        function pointer(type, id, dx) {
          el.dispatchEvent(
            new PointerEvent(type, {
              pointerType: "touch",
              pointerId: id,
              clientX: x + width / 2 + dx,
              clientY: y + height / 2,
            })
          );
        }
        const start = paper.getBoundingClientRect();
        pointer("pointerdown", 5, -40);
        pointer("pointerdown", 6, 40);
        pointer("pointermove", 6, 120);
        pointer("pointerup", 6, 120);
        const after = paper.getBoundingClientRect();
        pointer("pointermove", 5, -24);
        pointer("pointercancel", 5, -24);
        pointer("pointermove", 5, 0);
        return [after.width / start.width, paper.getBoundingClientRect().x - after.x];
      });
      assert.ok(Math.abs(pinch[0] - 2) < 0.01);
      assert.ok(Math.abs(pinch[1] - 16) < 1);
      await page.getByRole("button", { name: "Fit diagram" }).click();
      await page.setViewportSize({ width: 510, height: 430 });
      await page.waitForFunction(
        () =>
          Math.abs(
            document.querySelector(".D2__Paper").offsetWidth -
              document.querySelector(".D2__Viewport").clientWidth
          ) <= 1
      );
      if (isDesktopApp) await page.keyboard.press("Escape");
      else await page.getByRole("button", { name: "Close diagram" }).click();
      await view.waitFor({ state: "detached" });
      const restored = () =>
        page.evaluate(() => {
          const { note, svg, original } = window.fixture;
          return note.querySelector("svg") === svg && svg.outerHTML === original;
        });
      assert.ok(await restored());
      assert.ok((await inline.boundingBox()).width <= page.viewportSize().width);
      await page.setViewportSize(screen);
      assert.deepEqual(await inline.boundingBox(), original);
      await expand.click();
      await page.evaluate(() => window.block.onunload());
      assert.equal(await view.count(), 0);
      assert.ok(await restored());
      await page.evaluate(() => window.fixture.plugin.onunload());
      assert.deepEqual(errors, []);
    }
  );
}
