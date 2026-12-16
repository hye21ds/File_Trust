import { it, expect, describe } from "vitest";
import { readFileSync } from "node:fs";
import { processFile, validate, errorMessage } from "../src/engine";
import { reasons } from "../src/model";
import { PDFDocument } from "pdf-lib";
const fixture = (name: string) =>
  new File([new Uint8Array(readFileSync("samples/" + name))], name);
for (const [name, count, key, retain] of [
  ["field.jpg", 7, "gps", "main-315"],
  ["notes.pdf", 10, "info/Author", "info/Title"],
] as const) {
  describe(name, () => {
    it("extracts the expected metadata and sorts risks", async () => {
      const { scan } = await processFile(fixture(name));
      expect(scan.items.length).toBe(count);
      expect(scan.items.find((i) => i.id === key)?.value).toContain(
        key === "gps" ? "0.00000" : "김테스트",
      );
      expect(reasons[scan.items[0].kind][0]).toBe(
        key === "gps" ? "높음" : "중간",
      );
      expect(scan.items.at(-1)?.kind).toBe("technical");
    });
    it("removes one field without changing original or other items", async () => {
      const file = fixture(name),
        before = Buffer.from(await file.arrayBuffer());
      const { scan, output } = await processFile(file, [key]);
      expect(scan.items.map((i) => i.id)).not.toContain(key);
      expect(scan.items.map((i) => i.id)).toContain(retain);
      expect(scan.items).toHaveLength(count - 1);
      expect(Buffer.from(await file.arrayBuffer())).toEqual(before);
      expect(output).toBeDefined();
    });
    it("reopens a fully cleaned download and checks removed bytes", async () => {
      const file = fixture(name),
        { scan } = await processFile(file);
      const { output } = await processFile(
        file,
        scan.items.map((i) => i.id),
      );
      const { scan: again } = await processFile(
        new File([new Uint8Array(output!)], name),
      );
      expect(again.items).toEqual([]);
      const data = Buffer.from(output!).toString("latin1");
      expect(data).not.toMatch(
        /test.user|DemoXmpOnly|Demo Camera|Sample Press/,
      );
    });
  });
}
it("accepts a version suffix and uppercase extension", async () => {
  expect(
    (await processFile(new File([fixture("notes.pdf")], "a.v2.PDF"))).scan
      .format,
  ).toBe("PDF");
});
it("rejects empty metadata selections", async () => {
  await expect(processFile(fixture("field.jpg"), [])).rejects.toThrow();
});
it("rejects unknown keys", async () => {
  await expect(
    processFile(fixture("notes.pdf"), ["missing"]),
  ).rejects.toThrow();
});
it("handles an empty Info dictionary", async () => {
  const pdf = await PDFDocument.create({ updateMetadata: false });
  pdf.addPage();
  expect(
    (
      await processFile(
        new File([new Uint8Array(await pdf.save())], "empty.pdf"),
      )
    ).scan.items,
  ).toEqual([]);
});
it.each([
  "../x.jpg",
  "a\\x.jpg",
  "x.exe",
  "x.png",
  "x.pdf",
  "x\u202ej.jpg",
  "a..jpg",
])("rejects unsupported or misleading name %s", async (name) => {
  await expect(
    processFile(new File([fixture("field.jpg")], name)),
  ).rejects.toThrow();
});
it.each(["broken.pdf", "broken.jpg"])("rejects corruption %s", async (name) => {
  await expect(processFile(new File(["bad"], name))).rejects.toThrow();
});
it("enforces the size limit before reading", () => {
  expect(() => validate({ size: 26214401, name: "x.jpg" } as File)).toThrow(
    /25 MB/,
  );
});
it("rejects zero bytes", () =>
  expect(() => validate(new File([], "x.jpg"))).toThrow());
it("does not expose library errors", () =>
  expect(errorMessage(new Error("private"))).not.toContain("private"));
