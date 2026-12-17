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
