import assert from "node:assert/strict";
import { test } from "node:test";
import { jalurMonoton, ruasTerisi } from "../kurva";

test("kurva tidak melewati rentang nilai titiknya", () => {
  const t = [100, 0, 100, 100, 50, 98, 100].map((y, x) => ({ x: x * 10, y }));
  const y = [...jalurMonoton(t).matchAll(/,(-?[\d.]+)/g)].map((m) => Number(m[1]));
  assert.ok(Math.min(...y) >= 0 && Math.max(...y) <= 100, y.join(" "));
  assert.equal(jalurMonoton([]), "");
  assert.equal(jalurMonoton([{ x: 1, y: 2 }]), "M1,2");
});

test("dimensi tanpa nilai memutus garis", () => {
  const r = ruasTerisi([90, null, 80, 70, null].map((nilai) => ({ nilai })));
  assert.deepEqual(r.map((x) => x.map((p) => p.i)), [[0], [2, 3]]);
});
