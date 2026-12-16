import { check, join, present, type Item, type Kind } from "./model";
import { crc32 } from "./legacy.js";
import { tiff } from "./jpeg";

const latin = new TextDecoder("latin1");
const utf = new TextDecoder();
const names = new Map<string, [string, Kind]>([
  ["Author", ["작성자", "person"]],
  ["Title", ["그림 제목", "text"]],
  ["Description", ["설명", "text"]],
  ["Comment", ["메모", "text"]],
  ["Copyright", ["저작권", "person"]],
  ["Software", ["편집 프로그램", "device"]],
  ["Creation Time", ["생성 날짜", "date"]],
  ["XML:com.adobe.xmp", ["그림 XMP", "block"]],
]);
// Signature, chunk lengths and CRCs have already been checked in legacy.js.
export function png(a: Uint8Array, remove: Set<string>) {
  const view = new DataView(a.buffer, a.byteOffset, a.length);
  const w = view.getUint32(16),
    h = view.getUint32(20);
  check(w && h && w * h <= 40000000, "4천만 화소 이하의 PNG를 선택해 주세요.");
  const parts = [a.subarray(0, 8)],
    items: Item[] = [],
    fields = new Map<string, Item>();
  let seenExif = false,
    count = 0;
  for (let p = 8; p < a.length;) {
    check(++count <= 50000, "PNG 블록이 너무 많아요.");
    const size = view.getUint32(p),
      last = p + 12 + size;
    const type = latin.decode(a.subarray(p + 4, p + 8)),
      data = a.subarray(p + 8, last - 4),
      chunk = a.subarray(p, last);
    p = last;
    check(
      !["acTL", "fcTL", "fdAT"].includes(type),
      "움직이는 PNG는 지원하지 않아요.",
    );
    check(count === 1 || type !== "IHDR");
    if (type === "eXIf") {
      check(
        !seenExif && size <= 1024 * 1024,
        "중복되거나 너무 큰 PNG 사진 정보가 있어요.",
      );
      seenExif = true;
      const tags = new Set([...remove].filter((x) => !x.startsWith("png:")));
      const result = tiff(data, tags, (i) => items.push(i));
      if (result) {
        if (!tags.size) parts.push(chunk);
        else {
          const copy = chunk.slice();
          copy.set(result, 8);
          new DataView(copy.buffer).setUint32(
            copy.length - 4,
            crc32(copy.subarray(4, -4)),
          );
          parts.push(copy);
        }
      }
      continue;
    }
    if (type === "tIME") {
      check(size === 7 && !items.some((i) => i.id === "png:time"));
      items.push({
        id: "png:time",
        label: "수정 시각 (UTC)",
        value:
          new DataView(data.buffer, data.byteOffset).getUint16(0) +
          "-" +
          [...data.subarray(2, 4)].join("-") +
          " " +
          [...data.subarray(4)]
            .map((n) => String(n).padStart(2, "0"))
            .join(":"),
        kind: "date",
      });
      if (remove.has("png:time")) continue;
    }
    if (["iTXt", "zTXt", "tEXt"].includes(type)) {
      const nul = data.indexOf(0);
      check(nul >= 1 && nul <= 79);
      const key = latin.decode(data.subarray(0, nul)),
        id = "png:text:" + key;
      const [label, kind] = names.get(key) ?? [
        "추가 문구 · " + present(key),
        "text",
      ];
      let start = nul + 1,
        compressed = type === "zTXt";
      if (type === "iTXt") {
        check(
          (data[start] === 0 || data[start] === 1) && data[start + 1] === 0,
        );
        compressed = !!data[start];
        start += 2;
        for (let i = 0; i < 2; i++) {
          start = data.indexOf(0, start) + 1;
          check(start > 0);
        }
      }
      if (type === "zTXt") check(data[start] === 0);
      const existing = fields.get(id);
      if (existing) existing.value = "같은 이름의 문구 여러 개 · 함께 제거";
      else {
        check(fields.size < 512);
        const value = compressed
          ? "압축 문구 · 묶음 제거"
          : kind === "block"
            ? "XML 속성 묶음"
            : present(
                (type === "iTXt" ? utf : latin).decode(
                  data.subarray(start, start + 640),
                ),
              );
        const item = { id, label, kind, value };
        fields.set(id, item);
        items.push(item);
      }
      if (remove.has(id)) continue;
    }
    parts.push(chunk);
  }
  return {
    items,
    detail: w + " × " + h + " px",
    bytes: remove.size ? join(parts) : a,
  };
}
