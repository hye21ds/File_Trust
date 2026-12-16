import { check, join, present, type Item, type Kind } from "./model";

const tags: Record<number, [string, Kind]> = {
  270: ["사진 설명", "text"],
  271: ["기기 제조사", "device"],
  272: ["기기 모델", "device"],
  305: ["편집 프로그램", "device"],
  306: ["수정 날짜", "date"],
  315: ["작성자", "person"],
  33432: ["저작권", "person"],
  36867: ["촬영 날짜", "date"],
  36868: ["디지털 변환 날짜", "date"],
  37510: ["사용자 설명", "text"],
  42032: ["기기 소유자", "person"],
  42033: ["기기 일련번호", "device"],
  42036: ["렌즈 모델", "device"],
  42037: ["렌즈 일련번호", "device"],
  37500: ["제조사 기록", "block"],
  282: ["가로 해상도", "technical"],
  283: ["세로 해상도", "technical"],
  296: ["해상도 단위", "technical"],
  34855: ["ISO 감도", "technical"],
  33434: ["노출 시간", "technical"],
  33437: ["조리개", "technical"],
};
type Entry = {
  pos: number;
  tag: number;
  start: number;
  len: number;
  type: number;
  id: string;
  child?: Directory;
};
type Directory = {
  offset: number;
  entries: Entry[];
  next?: Directory;
  thumb?: Uint8Array;
};
const ascii = new TextDecoder();
const prefix = (a: Uint8Array, n: number) => ascii.decode(a.subarray(0, n));

// Rebuild only reachable TIFF data at its original offsets (including MakerNote).
export function tiff(
  a: Uint8Array,
  remove: Set<string>,
  report: (item: Item) => void,
) {
  const view = new DataView(a.buffer, a.byteOffset, a.length);
  const le = prefix(a, 2) === "II";
  const u16 = (p: number) => view.getUint16(p, le);
  const u32 = (p: number) => view.getUint32(p, le);
  check((le || prefix(a, 2) === "MM") && u16(2) === 42);
  const used = new Uint8Array(a.length);
  function reserve(p: number, n: number) {
    check(
      p >= 0 && p + n <= a.length && !used.subarray(p, p + n).some(Boolean),
      "EXIF 영역이 겹치거나 손상되어 처리할 수 없어요.",
    );
    used.fill(1, p, p + n);
  }
  reserve(0, 8);
  function display(e: Entry) {
    const { type, start: p, len } = e;
    if (type === 2) return present(ascii.decode(a.subarray(p, p + len)));
    if (type === 3 && len === 2) return String(u16(p));
    if (type === 4 && len === 4) return String(u32(p));
    if (type === 5 && len === 8) return u32(p) + "/" + u32(p + 4);
    return len + " 바이트";
  }
  function read(offset: number, group: string): Directory {
    const count = u16(offset);
    check(count <= 512);
    const tail = offset + 2 + count * 12;
    // Some cameras omit the four-byte link in subdirectories.
    const linked = group === "main" || group === "thumb";
    reserve(offset, 2 + count * 12 + (linked ? 4 : 0));
    const dir: Directory = { offset, entries: [] };
    const seen = new Set<number>();
    for (let i = 0; i < count; i++) {
      const pos = offset + 2 + i * 12,
        tag = u16(pos),
        type = u16(pos + 2);
      check(!seen.has(tag));
      seen.add(tag);
      const unit = [0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8, 4, 8, 4][type];
      check(unit);
      const len = unit * u32(pos + 4),
        start = len > 4 ? u32(pos + 8) : pos + 8;
      if (len > 4) reserve(start, len);
      const e: Entry = { tag, type, start, len, pos, id: group + "-" + tag };
      dir.entries.push(e);
      const child =
        group === "main" && tag === 34665
          ? "exif"
          : group === "main" && tag === 34853
            ? "gps"
            : group === "exif" && tag === 40965
              ? "interop"
              : "";
      if (child) {
        check(type === 4 && len === 4);
        e.child = read(u32(start), child);
        e.id = child === "gps" ? "gps" : "";
        if (child === "gps") {
          const gps = e.child.entries;
          const coord = (tag: number) => {
            const val = gps.find((x) => x.tag === tag),
              ref = gps.find((x) => x.tag === tag - 1);
            if (!val || val.type !== 5 || val.len !== 24) return "";
            const rational = (i: number) =>
              u32(val.start + i) / u32(val.start + i + 4);
            const degrees =
              rational(0) + rational(8) / 60 + rational(16) / 3600;
            return Number.isFinite(degrees)
              ? degrees.toFixed(5) + "° " + (ref ? display(ref) : "")
              : "";
          };
          report({
            id: e.id,
            label: "GPS 위치",
            value:
              [coord(2), coord(4)].filter(Boolean).join(", ") ||
              "위치 기록 묶음",
            kind: "location",
          });
        }
      } else if (group === "gps" || group === "thumb") e.id = "";
      else if (group === "main" && tag === 274)
        e.id = ""; // keep display orientation
      else {
        const [label, kind] = tags[tag] ?? [
          "기타 EXIF · " + group + " " + tag,
          "block",
        ];
        report({ id: e.id, label, value: display(e), kind });
      }
    }
    if (group === "main" && u32(tail)) {
      dir.next = read(u32(tail), "thumb");
      report({
        id: "thumb",
        label: "내장 미리보기",
        value: "축소 이미지와 부가 정보",
        kind: "block",
      });
    }
    if (group === "thumb") {
      const number = (tag: number) => {
        const e = dir.entries.find((x) => x.tag === tag);
        check(e);
        return e.type === 3 ? u16(e.start) : u32(e.start);
      };
      check(
        !u32(tail) && !seen.has(273),
        "이 사진의 미리보기 형식은 지원하지 않아요.",
      );
      if (seen.has(513)) {
        const p = number(513),
          n = number(514);
        reserve(p, n);
        dir.thumb = a.subarray(p, p + n);
      }
    }
    return dir;
  }
  const root = read(u32(4), "main");
  if (!remove.size) return a;
  const out = new Uint8Array(a.length),
    writer = new DataView(out.buffer);
  out.set(a.subarray(0, 8));
  function write(d: Directory): boolean {
    let p = d.offset + 2,
      count = 0;
    for (const e of d.entries) {
      if (remove.has(e.id) || (e.child && !write(e.child))) continue;
      out.set(a.subarray(e.pos, e.pos + 12), p);
      if (e.len > 4) out.set(a.subarray(e.start, e.start + e.len), e.start);
      else out.fill(0, p + 8 + e.len, p + 12);
      count++;
      p += 12;
    }
    writer.setUint16(d.offset, count, le);
    if (d.thumb) out.set(d.thumb, d.thumb.byteOffset - a.byteOffset);
    if (d.next && !remove.has("thumb") && write(d.next)) {
      writer.setUint32(p, d.next.offset, le);
      return true;
    }
    return count > 0;
  }
  return write(root) ? out : null;
}

export function jpeg(a: Uint8Array, remove: Set<string>) {
  const items: Item[] = [],
    parts = [a.subarray(0, 2)];
  let p = 2,
    w = 0,
    h = 0,
    scans = 0,
    exif = false,
    end = false;
  const view = new DataView(a.buffer, a.byteOffset, a.length);
  while (p < a.length) {
    const begin = p;
    check(a[p] === 255);
    while (a[p] === 255) p++;
    const marker = a[p++];
    if (marker === 217) {
      check(p === a.length);
      parts.push(a.subarray(begin));
      end = true;
      break;
    }
    const n = view.getUint16(p),
      stop = p + n;
    check(n >= 2 && stop <= a.length);
    const payload = a.subarray(p + 2, stop);
    if ([192, 193, 194].includes(marker)) {
      check(n >= 8);
      h = view.getUint16(p + 3);
      w = view.getUint16(p + 5);
    }
    if (marker === 218) {
      scans++;
      p = stop;
      while (p < a.length) {
        if (a[p] !== 255) {
          p++;
          continue;
        }
        if (a[p + 1] === 0 || (a[p + 1] >= 208 && a[p + 1] <= 215)) {
          p += 2;
          continue;
        }
        break;
      }
      check(p > stop);
      parts.push(a.subarray(begin, p));
      continue;
    }
    p = stop;
    if (marker === 225 && prefix(payload, 6) === "Exif\0\0") {
      check(!exif, "여러 EXIF 블록이 있는 사진은 지원하지 않아요.");
      exif = true;
      const result = tiff(payload.subarray(6), remove, (x) => items.push(x));
      if (result) parts.push(a.subarray(begin, stop - result.length), result);
      continue;
    }
    const key =
      marker === 225
        ? "xmp"
        : marker === 237
          ? "iptc"
          : marker === 254
            ? "comment"
            : "";
    if (key) {
      if (!items.some((i) => i.id === key))
        items.push({
          id: key,
          label:
            key === "comment"
              ? "JPEG 설명"
              : key === "iptc"
                ? "IPTC / Photoshop"
                : "XMP / APP1",
          value: "부가 정보 묶음",
          kind: "block",
        });
      if (remove.has(key)) continue;
    }
    parts.push(a.subarray(begin, p));
  }
  check(w && h && scans && end);
  check(w * h <= 40000000, "4천만 화소 이하의 사진을 선택해 주세요.");
  return {
    items,
    detail: w + " × " + h + " px",
    bytes: remove.size ? join(parts) : a,
  };
}
