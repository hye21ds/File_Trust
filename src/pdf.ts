import {
  PDFDocument,
  PDFArray,
  PDFDict,
  PDFObject,
  PDFString,
  PDFHexString,
  PDFStream,
  PDFName,
  PDFRef,
} from "pdf-lib";
import { check, present, type Kind, type Item } from "./model";
const fields = new Map<string, [string, Kind]>([
  ["Author", ["작성자", "person"]],
  ["Creator", ["생성 프로그램", "device"]],
  ["Producer", ["PDF 변환 도구", "device"]],
  ["Title", ["문서 제목", "text"]],
  ["Subject", ["주제", "text"]],
  ["Keywords", ["키워드", "text"]],
  ["CreationDate", ["생성 날짜", "date"]],
  ["ModDate", ["수정 날짜", "date"]],
  ["Trapped", ["인쇄 설정", "technical"]],
]);
const name = PDFName.of;

// Rewriting a trailer alone leaves old indirect strings and streams in the file.
function prune(doc: PDFDocument) {
  const ctx = doc.context,
    pending = Object.values(ctx.trailerInfo);
  const visited = new Set<PDFObject>();
  while (pending.length) {
    const obj = pending.pop();
    if (!obj || visited.has(obj)) continue;
    visited.add(obj);
    if (obj instanceof PDFRef) {
      const value = ctx.lookup(obj);
      if (value) pending.push(value);
    }
    if (obj instanceof PDFStream) pending.push(obj.dict);
    if (obj instanceof PDFArray || obj instanceof PDFDict) {
      for (const value of obj instanceof PDFArray
        ? obj.asArray()
        : obj.values())
        pending.push(value);
    }
  }
  for (const [ref] of ctx.enumerateIndirectObjects())
    if (!visited.has(ref)) ctx.delete(ref);
}
export async function pdf(a: Uint8Array, remove: Set<string>) {
  const doc = await PDFDocument.load(a, {
    updateMetadata: false,
    ignoreEncryption: true,
    throwOnInvalidObject: true,
  });
  check(
    !doc.isEncrypted,
    "암호화된 PDF는 지원하지 않아요. 잠금이 없는 문서를 선택해 주세요.",
  );
  const ctx = doc.context,
    trailer = ctx.trailerInfo,
    pages = doc.getPageCount();
  check(pages > 0 && pages <= 1000, "1~1,000쪽의 PDF를 선택해 주세요.");
  const items: Item[] = [];
  for (const [, obj] of ctx.enumerateIndirectObjects()) {
    if (obj instanceof PDFDict)
      check(
        !obj.has(name("ByteRange")) && obj.get(name("FT")) !== name("Sig"),
        "서명란이 있거나 서명된 PDF는 변경하지 않아요.",
      );
  }
  if (trailer.Info) {
    const info = ctx.lookup(trailer.Info, PDFDict);
    check(info.keys().length <= 256);
    for (const [key, raw] of info.entries()) {
      const field = key.decodeText(),
        id = "info" + key.asString(),
        value = ctx.lookup(raw);
      const [label, kind] = fields.get(field) ?? [
        "기타 속성 · " + present(field),
        "block",
      ];
      const readable =
        value instanceof PDFHexString ||
        value instanceof PDFString ||
        value instanceof PDFName
          ? present(value.decodeText())
          : "복합 속성";
      items.push({
        id,
        label,
        kind,
        value:
          kind === "date"
            ? readable.replace(
                /^D:(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)/,
                "$1-$2-$3 $4:$5:$6",
              )
            : readable,
      });
      if (remove.has(id)) info.delete(key);
    }
    if (!info.keys().length) delete trailer.Info;
  }
  if (doc.catalog.has(name("Metadata"))) {
    items.push({
      id: "xmp",
      label: "문서 XMP",
      kind: "block",
      value: "XML 속성 묶음",
    });
    if (remove.has("xmp")) doc.catalog.delete(name("Metadata"));
  }
  if (remove.size) prune(doc);
  return {
    items,
    detail: pages + "쪽",
    bytes: remove.size
      ? await doc.save({
          useObjectStreams: false,
          updateFieldAppearances: false,
        })
      : a,
  };
}
