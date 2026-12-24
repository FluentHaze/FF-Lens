import { strict as assert } from "node:assert";
import { test } from "node:test";
import { matchesProperty } from "./property-search.ts";

test("finds CSS properties by kebab case, words, group and value", () => {
  const match = (q: string) => matchesProperty(q, "字体", "font-size", "14px");
  assert.ok(match(" FONT size 14px "));
  assert.ok(match("字体 font-size"));
  assert.ok(match("  "));
  assert.ok(!match("16px"));
});

test("finds either the source RGB or normalized hex independently of display mode", () => {
  const match = (q: string) =>
    matchesProperty(q, "颜色", "background-color", "rgb(230, 120, 10)");
  assert.ok(match("#E6780A"));
  assert.ok(match("rgb 230"));
  assert.ok(!match("background #000"));
});

test("finds hex colors in gradients, border shorthands and translucent shadows", () => {
  assert.ok(
    matchesProperty(
      "background #abcdef",
      "颜色",
      "background-image",
      "linear-gradient(rgb(171, 205, 239), rgba(17, 34, 51, 0.5))",
    ),
  );
  assert.ok(
    matchesProperty(
      "border #aabbcc",
      "外观",
      "border-top",
      "1px solid rgb(170, 187, 204)",
    ),
  );
  assert.ok(
    matchesProperty(
      "shadow #11223380",
      "外观",
      "box-shadow",
      "rgba(17, 34, 51, 0.5) 0px 2px 8px",
    ),
  );
  assert.ok(
    matchesProperty(
      "shadow rgba 17",
      "外观",
      "box-shadow",
      "rgba(17, 34, 51, 0.5) 0px 2px 8px",
    ),
  );
  assert.ok(
    !matchesProperty(
      "#abcdef",
      "颜色",
      "background-image",
      'url("rgb(171, 205, 239).png")',
    ),
  );
});

test("expands CSS shorthand hex search queries", () => {
  assert.ok(matchesProperty("#AbC", "颜色", "color", "rgb(170, 187, 204)"));
  assert.ok(
    matchesProperty(
      "shadow #1238",
      "外观",
      "box-shadow",
      "0 0 1px rgba(17, 34, 51, 0.5333333333)",
    ),
  );
  assert.ok(matchesProperty("#abc", "颜色", "color", "#abc"));
  assert.ok(!matchesProperty("#abc", "颜色", "color", "rgb(171, 205, 239)"));
});
