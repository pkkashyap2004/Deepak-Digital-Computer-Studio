import assert from "node:assert/strict";
import test from "node:test";
import {
  canCheckoutWithLiveInventory,
  mergeProductsWithStarterCatalog,
  starterProducts
} from "./catalogModel.js";

test("starter catalog includes the seeded computer products", () => {
  const names = starterProducts.map(product => product.name);

  assert.ok(names.includes("HP Pavilion 15"));
  assert.ok(names.includes("Logitech MX Master 3S"));
  assert.ok(names.includes("Mechanical Keyboard"));
  assert.ok(names.includes("24-inch FHD Monitor"));
});

test("live products take precedence over starter entries with the same name", () => {
  const liveProduct = { _id: "live-1", name: "hp pavilion 15", price: 50000 };
  const merged = mergeProductsWithStarterCatalog([liveProduct]);

  assert.equal(merged[0], liveProduct);
  assert.equal(merged.filter(product => product.name.toLowerCase() === "hp pavilion 15").length, 1);
  assert.equal(merged.length, starterProducts.length);
});

test("checkout requires a loaded catalogue and live inventory for every cart item", () => {
  const liveProduct = { _id: "live-1", name: "Monitor" };
  const starterProduct = starterProducts[0];

  assert.equal(canCheckoutWithLiveInventory([liveProduct], [liveProduct], false), false);
  assert.equal(canCheckoutWithLiveInventory([starterProduct], [starterProduct], true), false);
  assert.equal(canCheckoutWithLiveInventory([liveProduct], [liveProduct], true), true);
  assert.equal(canCheckoutWithLiveInventory([liveProduct, starterProduct], [liveProduct, starterProduct], true), false);
});
