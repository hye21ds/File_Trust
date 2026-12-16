import { analyzeFile, MAX_SIZE } from "./legacy.js";
import { check, rank, type Scan, InputError, fileTypes } from "./model";
import { png } from "./png";
import { jpeg } from "./jpeg";
import { pdf } from "./pdf";
export function validate(file: File) {
  check(
    file.size && file.size <= MAX_SIZE,
    "빈 파일은 검사할 수 없어요. 25 MB 이하의 파일을 선택해 주세요.",
  );
  check(
    !/[\\/:\x00-\x1f]/.test(file.name) && !file.name.includes(".."),
    "파일 이름이 올바르지 않아요. 이름을 바꾼 뒤 다시 시도해 주세요.",
  );
  check(
    /\.(jpe?g|png|pdf)$/i.test(file.name),
    "JPG, JPEG, PNG 또는 PDF 파일만 검사할 수 있어요.",
  );
}
export async function processFile(
  file: File,
  ids?: string[],
): Promise<{ scan: Scan; output?: Uint8Array }> {
  validate(file);
  const base = await analyzeFile(file);
  check(
    !base.hidden && base.expected === base.real,
    "파일 이름에 숨은 문자가 있거나 실제 형식과 확장자가 달라요.",
  );
  check(base.structure);
  const format = base.real;
  check(format === "JPEG" || format === "PDF" || format === "PNG");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const selection = new Set(ids);
  if (ids) check(selection.size, "제거할 항목을 선택해 주세요.");
  const data =
    format === "JPEG"
      ? jpeg(bytes, selection)
      : format === "PNG"
        ? png(bytes, selection)
        : await pdf(bytes, selection);
  check(data.items.length <= 512, "항목이 너무 많아 처리할 수 없어요.");
  const scan: Scan = {
    format,
    detail: data.detail,
    items: data.items.sort((a, b) => rank(a) - rank(b)),
    size: file.size,
  };
  if (format !== "PDF" && typeof createImageBitmap === "function") {
    const bitmap = await createImageBitmap(file);
    bitmap.close();
  }
  if (!ids) return { scan };
  check(
    ids.every((id) => data.items.some((i) => i.id === id)),
    "선택 항목이 바뀌었어요. 다시 검사해 주세요.",
  );
  const output = data.bytes;
  const { scan: after } = await processFile(
    new File([new Uint8Array(output)], "copy" + fileTypes[format].ext),
  );
  const kept = scan.items.filter((i) => !selection.has(i.id));
  check(
    after.detail === scan.detail &&
      after.items.length === kept.length &&
      kept.every((i) =>
        after.items.some((k) => k.id === i.id && k.value === i.value),
      ),
    "제거 결과를 확인할 수 없어 다운로드를 중단했어요.",
  );
  return { scan: after, output };
}
export function errorMessage(e: unknown) {
  return e instanceof InputError
    ? e.message
    : "파일을 읽지 못했어요. 손상되지 않은 JPG·PNG 또는 잠금이 없는 PDF를 선택해 주세요.";
}
