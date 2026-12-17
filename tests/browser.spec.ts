import { test, expect, type Page } from "@playwright/test";
import { readFileSync, mkdirSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
const output = "test-results/downloads/";
const url = pathToFileURL(resolve("dist/index.html")).href;
const shot = async (page: Page, name: string) => {
  if (process.env.CAPTURE === "1") {
    // Place the pinned action at the end so full-page captures show every row.
    const oldY = await page.evaluate(() => {
      const y = scrollY;
      if (document.querySelector(".sticky"))
        scrollTo(0, document.documentElement.scrollHeight);
      return y;
    });
    await page.screenshot({
      path: "docs/evidence/screenshots/v0.3/" + name + ".png",
      fullPage: true,
    });
    await page.evaluate((y) => scrollTo(0, y), oldY);
  }
};
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
test.beforeEach(async ({ page }) => {
  await page.goto(url);
  await expect(button(page, "파일 선택")).toBeVisible();
});
test("keyboard upload, GPS only, download, new inspection, no network or private history", async ({
  page,
}) => {
  const requests: string[] = [],
    logs: string[] = [];
  page.on("request", (r) => {
    if (/^https?:/.test(r.url())) requests.push(r.method());
  });
  page.on("console", (msg) => logs.push(msg.text()));
  await shot(page, "01-home");
  const chooser = page.waitForEvent("filechooser");
  for (let i = 0; i < 4; i++) await page.keyboard.press("Tab");
  await expect(button(page, "파일 선택")).toBeFocused();
  await shot(page, "02-file-focus");
  await page.keyboard.press("Enter");
  const file = await chooser;
  await file.setFiles("samples/field.jpg");
  await expect(page.getByText("GPS 위치", { exact: true })).toBeVisible();
  await shot(page, "04-result");
  const gps = page.getByRole("checkbox", { name: "GPS 위치" });
  await gps.focus();
  await page.keyboard.press("Space");
  await shot(page, "05-select");
  await button(page, "복사본 만들기").click();
  await expect(page.getByText("원본 7개 → 복사본 6개")).toBeVisible();
  await expect(button(page, "남은 높음 0")).toBeDisabled();
  await shot(page, "06-compare");
  await button(page, "복사본 재검사").click();
  await expect(page.getByText(/재검사 완료/)).toBeVisible();
  await shot(page, "07-recheck");
  const event = page.waitForEvent("download");
  await button(page, "복사본 다운로드").click();
  const dl = await event;
  expect(dl.suggestedFilename()).toMatch(/^FileTrust-copy-[0-9a-f]+\.jpg$/);
  mkdirSync(output, { recursive: true });
  await dl.saveAs(output + "partial.jpg");
  expect(await dl.failure()).toBeNull();
  await shot(page, "08-download");
  await button(page, "다른 파일 검사").click();
  await page.locator("input[type=file]").setInputFiles(output + "partial.jpg");
  await expect(page.getByText("발견한 정보 6개")).toBeVisible();
  await expect(page.getByText("GPS 위치")).toHaveCount(0);
  await button(page, "처리 이력").click();
  await expect(page.getByText("JPEG · 제거 성공")).toBeVisible();
  const data = await page.evaluate(() => JSON.stringify(sessionStorage));
  expect(data).not.toMatch(
    /field|partial|example.com|FT-|Demo|gps|ft03-session/i,
  );
  expect(logs.join("")).not.toMatch(/field|partial|example.com|Demo Camera/i);
  expect(requests).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
for (const [kind, ext] of [
  ["사진", "jpg"],
  ["문서", "pdf"],
  ["PNG", "png"],
]) {
  test("mobile clear and re-open " + ext, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    if (ext === "jpg") await shot(page, "10-mobile");
    await button(page, "예제 " + kind).click();
    await page.getByLabel("전체 선택").check();
    if (ext === "pdf") {
      await expect(page.getByText("김테스트")).toBeVisible();
      await shot(page, "11-pdf-mobile");
    }
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy();
    await button(page, "복사본 만들기").click();
    await expect(page.getByText(/복사본 0개/)).toBeVisible();
    await button(page, "복사본 재검사").click();
    await expect(page.getByText(/재검사 완료/)).toBeVisible();
    const event = page.waitForEvent("download");
    await button(page, "복사본 다운로드").click();
    const path = output + "clean." + ext;
    await (await event).saveAs(path);
    await button(page, "다른 파일 검사").click();
    await page.locator("input[type=file]").setInputFiles(path);
    await expect(
      page.getByText(/검사 범위에서 발견된 정보가 없어요/),
    ).toBeVisible();
  });
}
test("drop, parser error, retry and progress", async ({ page }) => {
  const transfer = await page.evaluateHandle(() => {
    const t = new DataTransfer();
    t.items.add(new File(["broken"], "a.jpg"));
    return t;
  });
  await page.locator(".drop").dispatchEvent("drop", { dataTransfer: transfer });
  await expect(page.getByRole("alert")).toBeVisible();
  await shot(page, "09-error");
  // Use a large valid fixture for an actual transient progress state.
  const large = Buffer.concat([
    readFileSync("samples/notes.pdf").subarray(0, -7),
    Buffer.alloc(12000000, 32),
    Buffer.from("\n%%EOF\n"),
  ]);
  await page.locator("input[type=file]").setInputFiles({
    name: "progress.pdf",
    mimeType: "application/pdf",
    buffer: large,
  });
  await expect(page.getByRole("status")).toBeVisible();
  await expect(page.getByText(/경과 .*초/)).toBeVisible();
  await shot(page, "03-progress");
  await expect(page.getByText("김테스트")).toBeVisible();
});
async function missions(page: Page) {
  await button(page, "평가 시작").click();
  await expect(button(page, "테스트 시작")).toBeDisabled();
  await page.getByRole("dialog").getByRole("checkbox").check();
  await button(page, "테스트 시작").click();
  await expect(page.locator("input[type=file]")).toHaveCount(0);
  await button(page, "도움말").click();
  await button(page, "닫기").click();
  await button(page, "예제 사진").click();
  await button(page, "아래 정보를 확인했어요").click();
  await button(page, "낮음").click();
  await expect(page.getByText(/근거를 다시/)).toBeVisible();
  await button(page, "높음").click();
  await page.getByLabel("전체 선택").check();
  await button(page, "복사본 만들기").click();
  await button(page, "전후 비교를 확인했어요").click();
  await button(page, "복사본 재검사").click();
  await expect(page.getByText(/재검사 완료/)).toBeVisible();
}
test("consent, missions, export, survey configuration, erase", async ({
  page,
  context,
}) => {
  await missions(page);
  const link = page.getByRole("link", { name: /네이버폼/ });
  if (process.env.EXPECT_SURVEY) expect(await link.count()).toBe(1);
  if (await link.count()) {
    const href = await link.getAttribute("href");
    expect(href).toMatch(
      /^https:\/\/(form\.naver\.com|naver\.me|form\.office\.naver\.com)\//,
    );
    await context.route("https://**/*", (route) =>
      route.fulfill({ body: "offline test" }),
    );
    const popup = page.waitForEvent("popup");
    await link.click();
    const tab = await popup;
    await tab.waitForLoadState();
    expect(tab.url()).toBe(href);
    await tab.close();
    await page.getByLabel(/설문을 제출/).check();
  } else {
    await expect(page.getByText(/외부 설문은 연결되지/)).toBeVisible();
    await expect(page.getByText(/미션 7 \/ 7/)).toBeVisible();
  }
  const event = page.waitForEvent("download");
  await button(page, "익명 기록 저장").click();
  const data = readFileSync(await (await event).path(), "utf8");
  expect(data).not.toMatch(/field.jpg|example.com|김테스트|GPS|Demo Camera/i);
  const result = JSON.parse(data);
  expect(result.done.slice(0, 7)).toEqual(Array(7).fill(true));
  expect(result.done[7]).toBe(Boolean(await link.count()));
  expect(
    result.help && result.removal && result.recheck && result.analysis,
  ).toBeTruthy();
  await page.reload();
  await expect(page.getByText(new RegExp(result.code))).toBeVisible();
  await button(page, "평가 종료").click();
  await button(page, "평가 기록 지우고 종료").click();
  await expect(button(page, "평가 시작")).toBeVisible();
  expect(
    await page.evaluate(() => sessionStorage.getItem("ft03-session")),
  ).toBeNull();
});

test("M01 M02 M05 M07 inspect retained risk, filter and rename without persistence", async ({
  page,
}) => {
  await button(page, "예제 사진").click();
  await page.getByRole("checkbox", { name: "작성자" }).check();
  await button(page, "복사본 만들기").click();
  await expect(page.getByText(/높은 위험 정보 1개/)).toBeVisible();
  await button(page, "제거됨 1").click();
  const rows = page.locator("tbody tr");
  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText(["작성자"]);
  await button(page, "유지됨 6").click();
  await expect(rows).toHaveCount(6);
  await button(page, "남은 높음 1").click();
  await expect(rows).toContainText(["GPS 위치"]);
  await button(page, "값 가리기").click();
  await expect(page.locator("tbody bdi")).toHaveText(["••••", "••••"]);
  await shot(page, "12-retained-risk");
  await button(page, "복사본 재검사").click();
  await expect(page.getByText(/재검사 완료/)).toBeVisible();
  await expect(page.locator("tbody bdi").first()).toHaveText("••••");
  await button(page, "선택 변경").click();
  await button(page, "높은 위험 모두 선택").click();
  await expect(page.locator(".erase")).toHaveCount(2);
  await button(page, "복사본 만들기").click();
  const name = page.getByLabel("저장 이름 (선택)");
  await name.fill("../name");
  await expect(button(page, "복사본 다운로드")).toBeDisabled();
  await name.fill("과제 파일");
  for (let i = 0; i < 2; i++) {
    const event = page.waitForEvent("download");
    await button(page, "복사본 다운로드").click();
    expect((await event).suggestedFilename()).toMatch(
      /^과제 파일-[0-9a-f]{8}\.jpg$/,
    );
    await expect(page.getByText(/Ctrl\+J/)).toBeVisible();
  }
  expect(await page.evaluate(() => JSON.stringify(sessionStorage))).not.toMatch(
    /과제|field|example.com|checkpoint/,
  );
  await page.reload();
  await expect(button(page, "파일 선택")).toBeVisible();
});

test("M03 M04 restore only the sample and invalidate stale stages", async ({
  page,
}) => {
  await button(page, "평가 시작").click();
  await page.getByRole("dialog").getByRole("checkbox").check();
  await button(page, "테스트 시작").click();
  await button(page, "예제 PNG").click();
  await button(page, "아래 정보를 확인했어요").click();
  await button(page, "높음").click();
  await button(page, "높은 위험 모두 선택").click();
  await page.reload();
  await expect(page.getByRole("checkbox", { name: "GPS 위치" })).toBeChecked();
  await button(page, "복사본 만들기").click();
  await button(page, "전후 비교를 확인했어요").click();
  await page.reload();
  await expect(button(page, "복사본 재검사")).toBeVisible();
  await shot(page, "13-png-resume");
  await button(page, "선택 변경").click();
  await page.getByLabel("전체 선택").check();
  await page.getByLabel("전체 선택").uncheck();
  await expect(button(page, "복사본 만들기")).toBeDisabled();
  const state = await page.evaluate(() => JSON.stringify(sessionStorage));
  expect(state).not.toMatch(/badge|GPS|example.com|demo|김테스트/i);
  const session = JSON.parse(JSON.parse(state)["ft03-session"]);
  expect(session.version).toBe("0.3.0-preview.1");
  expect(session.done.slice(3)).toEqual(Array(5).fill(false));
  expect(session.removal).toBeNull();
  await button(page, "평가 종료").click();
  await button(page, "평가 기록 지우고 종료").click();
  await expect(button(page, "평가 시작")).toBeVisible();
  expect(
    await page.evaluate(() => sessionStorage.getItem("ft03-checkpoint")),
  ).toBeNull();
});

test("M06 large text and pinned action on a narrow screen", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const fits = async () =>
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  await button(page, "큰 글자").click();
  await fits();
  await button(page, "예제 문서").click();
  await page.getByLabel("전체 선택").check();
  await fits();
  await expect(button(page, "복사본 만들기")).toBeInViewport();
  await page.locator(".riskGroup summary").first().click();
  await button(page, "복사본 만들기").click();
  await expect(page.getByText(/복사본 0개/)).toBeVisible();
  await fits();
  await shot(page, "14-large-text");
});
test("R01 R02 mark GPS for review and keep the first choice on mobile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await button(page, "큰 글자").click();
  await button(page, "예제 사진").click();
  await page.getByRole("checkbox", { name: "작성자" }).check();
  await button(page, "복사본 만들기").click();
  await expect(page.getByText(/GPS 위치가 남아/)).toBeVisible();
  await expect(page.locator("tbody .sideLabel").first()).toBeVisible();
  await expect(page.locator("tbody .sideLabel")).toHaveCount(14);
  await button(page, "값 가리기").click();
  await expect(page.locator("tbody bdi").first()).toHaveText("••••");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await shot(page, "15-mobile-gps");
  await button(page, "GPS도 제거 대상으로 선택").click();
  for (const name of ["GPS 위치", "작성자"])
    await expect(page.getByRole("checkbox", { name })).toBeChecked();
  await expect(button(page, "복사본 다운로드")).toHaveCount(0);
  await button(page, "복사본 만들기").click();
  await expect(page.getByText(/GPS 위치 기록을 제거/)).toBeVisible();
  await button(page, "복사본 재검사").click();
  await expect(page.getByText(/선택한 2개가/)).toBeVisible();
  await expect(button(page, "GPS도 제거 대상으로 선택")).toHaveCount(0);
});
test("R03 R04 verify the downloaded copy locally, reject same length edits and reset on retry", async ({
  page,
}) => {
  const outbound: string[] = [];
  page.on("request", (r) => {
    if (/^https?:/.test(r.url())) outbound.push(r.method());
  });
  await button(page, "예제 사진").click();
  await page.getByRole("checkbox", { name: "작성자" }).check();
  await button(page, "복사본 만들기").click();
  await button(page, "복사본 재검사").click();
  const event = page.waitForEvent("download");
  await button(page, "복사본 다운로드").click();
  const bytes = readFileSync(await (await event).path());
  await button(page, "안드로이드").click();
  await expect(page.getByText(/파일 관리 앱/)).toBeVisible();
  await button(page, "아이폰·아이패드").click();
  await expect(page.getByText(/파일 앱의 최근/)).toBeVisible();
  const pick = async (buffer: Buffer) =>
    page
      .locator(".downloadNote input")
      .setInputFiles({
        name: "renamed-private.jpg",
        mimeType: "image/jpeg",
        buffer,
      });
  const different = Buffer.from(bytes);
  different[different.length - 1] ^= 1;
  await pick(different);
  await expect(page.getByText(/파일 내용이 달라요/)).toBeVisible();
  await pick(bytes);
  await expect(page.getByText(/파일 내용이 일치해요/)).toBeVisible();
  await shot(page, "16-copy-check");
  await page.setViewportSize({ width: 360, height: 760 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await button(page, "복사본 다운로드").click();
  await expect(page.getByText(/파일 내용이 일치해요/)).toHaveCount(0);
  await pick(bytes.subarray(0, 5));
  await expect(page.getByText(/파일 내용이 달라요/)).toBeVisible();
  await button(page, "선택 변경").click();
  await expect(page.locator(".downloadNote")).toHaveCount(0);
  expect(
    await page.evaluate(() => JSON.stringify(sessionStorage)),
  ).not.toContain("renamed-private");
  expect(outbound).toEqual([]);
});
