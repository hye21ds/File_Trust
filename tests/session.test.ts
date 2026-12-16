import { it, expect } from "vitest";
import { formURL, start, summary, update } from "../src/session";
it("separates link open from self-reported submission", () => {
  const opened = update(start(), { opened: true }, 6);
  expect(summary(opened).surveySelfReported).toBe(false);
  const submitted = update(opened, {
    done: opened.done.map((v, i) => i === 7 || v),
  });
  expect(summary(submitted).surveySelfReported).toBe(true);
  expect(submitted.finished).toEqual(opened.finished);
});
it("restricts survey destinations", () => {
  expect(formURL("https://form.naver.com/response/demo")).toBeTruthy();
  for (const value of [
    "",
    "javascript:alert(1)",
    "https://form.naver.com.example.com/foo",
    "http://naver.me/abc",
    "https://x@naver.me/a",
  ])
    expect(formURL(value)).toBe("");
});
