export const reasons = {
  location: ["높음", "좌표나 위치 기록으로 촬영 장소를 추정할 수 있어요."],
  person: ["중간", "이름, 연락처 등 개인을 식별할 단서가 들어갈 수 있어요."],
  device: ["중간", "기기나 프로그램을 통해 사용 환경을 추정할 수 있어요."],
  date: ["중간", "활동 시점이나 작업 일정을 추정할 수 있어요."],
  text: ["중간", "문서 내용이나 작업자에 관한 단서가 담길 수 있어요."],
  block: [
    "중간",
    "여러 속성이 함께 들어 있어 이름이나 위치가 포함될 수 있어요.",
  ],
  technical: ["낮음", "일반 기술 정보로 직접 식별 가능성은 상대적으로 낮아요."],
} as const;
export type Kind = keyof typeof reasons;
export type Item = { id: string; label: string; value: string; kind: Kind };
export type Scan = {
  format: "JPEG" | "PNG" | "PDF";
  detail: string;
  items: Item[];
  size: number;
};
export class InputError extends Error {}
export const fileTypes = {
  JPEG: { ext: ".jpg", mime: "image/jpeg" },
  PNG: { ext: ".png", mime: "image/png" },
  PDF: { ext: ".pdf", mime: "application/pdf" },
} as const;
export function check(
  ok: unknown,
  message = "파일 구조를 읽을 수 없어요. 손상되지 않은 다른 파일을 선택해 주세요.",
): asserts ok {
  if (!ok) throw new InputError(message);
}
export function rank(i: Item) {
  return i.kind === "location" ? 0 : i.kind === "technical" ? 2 : 1;
}
export function present(s: string) {
  return (
    s
      .replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g, " ")
      .trim()
      .slice(0, 160) || "값 없음"
  );
}
export function join(parts: Uint8Array[]) {
  const result = new Uint8Array(parts.reduce((s, p) => s + p.length, 0));
  let offset = 0;
  for (const part of parts) {
    result.set(part, offset);
    offset += part.length;
  }
  return result;
}
