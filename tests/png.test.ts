import { readFileSync } from "node:fs";
import { it, expect } from "vitest";
import { processFile } from "../src/engine";
import { join } from "../src/model";
const bytes = new Uint8Array(readFileSync("samples/badge.png"));
const file = (a = bytes) => new File([a], "badge.PNG");
it("reads PNG text, GPS, compressed and international text", async () => {
  const { scan } = await processFile(file());
  expect(scan.items).toHaveLength(5);
  expect(scan.items[0].id).toBe("gps");
  expect(scan.items.map((i) => i.value)).toContain("가상 투명 이미지");
});
it("rewrites eXIf with a valid checksum and preserves unselected text", async () => {
  const result = await processFile(file(), ["gps", "png:text:Author"]);
  expect(result.scan.items).toHaveLength(3);
  expect(result.scan.items.some((i) => i.value === "가상 투명 이미지")).toBe(
    true,
  );
  expect(Buffer.from(result.output!).includes("test.user")).toBe(false);
});
it("removes all PNG findings and checks a new file", async () => {
  const { scan } = await processFile(file());
  const { output } = await processFile(
    file(),
    scan.items.map((i) => i.id),
  );
  expect((await processFile(file(new Uint8Array(output!)))).scan.items).toEqual(
    [],
  );
});
it("rejects invalid PNG CRC", async () => {
  const bad = bytes.slice();
  bad[32] ^= 1;
  await expect(processFile(file(bad))).rejects.toThrow();
});
it("groups duplicate PNG keywords and clears all occurrences", async () => {
  const start = Buffer.from(bytes).indexOf("tEXtAuthor") - 4;
  const block = bytes.slice(
    start,
    start + 12 + new DataView(bytes.buffer).getUint32(start),
  );
  const twice = join([bytes.slice(0, start), block, bytes.slice(start)]);
  const { output } = await processFile(file(twice), ["png:text:Author"]);
  expect(Buffer.from(output!).includes("test.user")).toBe(false);
});
