export const version = "0.2.0-preview.1";
export const steps = [
  "예제 파일 선택",
  "발견된 정보 확인",
  "가장 높은 위험 찾기",
  "제거할 정보 선택",
  "복사본 만들기",
  "전후 비교 확인",
  "복사본 재검사",
  "네이버폼 참여",
];
export function formURL(raw: string | undefined) {
  if (!raw?.trim()) return "";
  try {
    const url = new URL(raw);
    return url.protocol === "https:" &&
      ["form.naver.com", "naver.me", "form.office.naver.com"].includes(
        url.hostname,
      ) &&
      !url.username &&
      !url.password &&
      !url.port &&
      url.pathname.length > 1
      ? url.href
      : "";
  } catch {
    return "";
  }
}
export const survey = formURL(import.meta.env.VITE_NAVER_FORM_URL);
export type Session = {
  version: string;
  code: string;
  started: string;
  finished?: string;
  done: boolean[];
  errors: string[];
  help: boolean;
  analysis: boolean | null;
  removal: boolean | null;
  recheck: boolean | null;
  opened: boolean;
};
export function start(): Session {
  return {
    version,
    code:
      "FT-" +
      crypto
        .getRandomValues(new Uint32Array(1))[0]
        .toString(16)
        .padStart(8, "0")
        .toUpperCase(),
    started: new Date().toISOString(),
    done: steps.map(() => false),
    errors: [],
    help: false,
    analysis: null,
    removal: null,
    recheck: null,
    opened: false,
  };
}
export function update(state: Session, patch: Partial<Session>, step?: number) {
  const done = [...(patch.done ?? state.done)];
  if (step !== undefined) done[step] = true;
  return {
    ...state,
    ...patch,
    done,
    finished: done[6]
      ? (state.finished ?? new Date().toISOString())
      : undefined,
  };
}
export function summary(state: Session) {
  const duration = Math.round(
    (Date.parse(state.finished ?? new Date().toISOString()) -
      Date.parse(state.started)) /
      1000,
  );
  return {
    ...state,
    elapsedSeconds: Math.max(duration, 0),
    steps,
    surveySelfReported: state.done[7],
  };
}
export function read<T>(key: string, fallback: T): T {
  try {
    return (
      JSON.parse(sessionStorage.getItem("ft02-" + key) ?? "null") ?? fallback
    );
  } catch {
    return fallback;
  }
}
export function store(key: string, data: unknown) {
  try {
    if (data) sessionStorage.setItem("ft02-" + key, JSON.stringify(data));
    else sessionStorage.removeItem("ft02-" + key);
  } catch {
    /* Private browsing may restrict storage. State remains in memory. */
  }
}
export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
