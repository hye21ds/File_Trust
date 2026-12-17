import { useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Eye,
  EyeOff,
  ShieldCheck,
  Info,
} from "lucide-react";
import { rank, reasons, type Item, type Scan } from "./model";

function explanation(item: Item) {
  switch (item.label) {
    case "생성 프로그램":
      return "원고를 처음 작성한 앱이에요. 예를 들어 문서 편집기가 기록돼요.";
    case "PDF 변환 도구":
      return "원고를 PDF로 바꾼 도구예요. 처음 작성한 앱과 다를 수 있어요.";
    case "ISO 감도":
      return "카메라가 빛에 반응하는 정도예요. 이 값만으로는 촬영자를 알아내기 어려워요.";
    case "기기 제조사":
    case "기기 모델":
      return "같은 기종으로 찍힌 여러 사진을 연결하는 단서가 될 수 있어요.";
    case "GPS 위치":
      return "좌표로 집이나 학교처럼 자주 가는 장소를 추정할 수 있어요.";
    case "작성자":
      return "실명이나 이메일이 자동으로 적혀 있을 수 있어요.";
    case "촬영 날짜":
      return "촬영 장소와 함께 보면 특정 시간에 어디 있었는지 짐작할 수 있어요.";
  }
  if (item.label.includes("XMP"))
    return "작성자·설명 등을 모아 둔 부가 정보예요. 선택하면 묶음 전체를 지워요.";
  return reasons[item.kind][1];
}
export function Picker({
  scan,
  locked,
  selected,
  choose,
}: {
  scan: Scan;
  locked: boolean;
  selected: string[];
  choose: (v: string[]) => void;
}) {
  const high = scan.items.filter((i) => rank(i) === 0).map((i) => i.id);
  return (
    <>
      <div className="row spread tools">
        <span>
          {locked
            ? "정보와 위험 근거를 먼저 살펴보세요."
            : "체크한 항목만 복사본에서 지워요."}
        </span>
        {high.length > 0 && !locked && (
          <button
            className="text"
            onClick={() => choose([...new Set([...selected, ...high])])}
          >
            높은 위험 모두 선택
          </button>
        )}
      </div>
      {[0, 1, 2].map((n) => {
        const group = scan.items.filter((i) => rank(i) === n);
        if (!group.length) return null;
        const label = reasons[group[0].kind][0];
        return (
          <details key={n} className="riskGroup" open>
            <summary>
              <span className={"badge r" + label}>{label}</span>
              {
                [
                  "위치를 알 수 있는 정보",
                  "신원이나 사용 환경의 단서",
                  "일반 기술 정보",
                ][n]
              }
              <span className="groupCount">
                {group.filter((i) => selected.includes(i.id)).length} /{" "}
                {group.length} 선택
              </span>
              <ChevronDown />
            </summary>
            {group.map((i) => {
              const active = selected.includes(i.id);
              return (
                <label
                  className={"entry " + (active ? "chosen" : "")}
                  key={i.id}
                >
                  <input
                    type="checkbox"
                    checked={active}
                    disabled={locked}
                    aria-label={i.label}
                    aria-describedby={"hint-" + scan.items.indexOf(i)}
                    onChange={() =>
                      choose(
                        active
                          ? selected.filter((k) => k !== i.id)
                          : [...selected, i.id],
                      )
                    }
                  />
                  <div className="value">
                    <b>{i.label}</b>
                    <bdi>{i.value}</bdi>
                  </div>
                  <div className="reason" id={"hint-" + scan.items.indexOf(i)}>
                    {explanation(i)}
                  </div>
                  {active && (
                    <strong className="erase">
                      <Check />
                      제거 예정
                    </strong>
                  )}
                </label>
              );
            })}
          </details>
        );
      })}
      <p className="rule">
        위험도는 프로젝트의 초기 기준이며 법적 판정이 아니에요. 낮음 항목도
        내용을 확인하세요.
      </p>
    </>
  );
}
export function Compare({
  original,
  after,
  hide,
  setHide,
  reviewLocation,
}: {
  original: Scan;
  after: Scan;
  hide: boolean;
  setHide: (v: boolean) => void;
  reviewLocation?: () => void;
}) {
  const [filter, setFilter] = useState("전체");
  const retained = new Map(after.items.map((i) => [i.id, i.value]));
  const removed = original.items.filter((i) => !retained.has(i.id));
  const high = after.items.filter((i) => rank(i) === 0).length;
  const hadLocation = original.items.some((item) => item.kind === "location");
  const filters: Record<string, Item[]> = {
    전체: original.items,
    제거됨: removed,
    유지됨: original.items.filter((i) => retained.has(i.id)),
    "남은 높음": after.items.filter((i) => rank(i) === 0),
  };
  return (
    <>
      <div role="note" className={"finding " + (high ? "caution" : "")}>
        {high ? <Info /> : <ShieldCheck />}
        <div>
          <b>
            {high
              ? "높은 위험 정보 " + high + "개가 복사본에 남았어요."
              : "선택한 " + removed.length + "개를 복사본에서 제거했어요."}
          </b>
          <span>
            {high
              ? "GPS 위치가 남아 있어요. 촬영 장소를 공유할지 확인하세요."
              : hadLocation
                ? "복사본에서 GPS 위치 기록을 제거했어요. 다른 정보는 아래 표에서 확인하세요."
                : after.items.length
                  ? "유지됨을 눌러 남은 " +
                    after.items.length +
                    "개를 확인하세요."
                  : "검사 범위에 남은 항목이 없어요. 파일 내용은 직접 확인하세요."}
          </span>
          {high > 0 && reviewLocation && (
            <button className="outline reviewLocation" onClick={reviewLocation}>
              GPS도 제거 대상으로 선택
            </button>
          )}
        </div>
      </div>
      <div className="row spread comparisonTools">
        <div className="tabs" role="group" aria-label="비교 항목 필터">
          {Object.entries(filters).map(([label, items]) => (
            <button
              key={label}
              disabled={!items.length}
              aria-pressed={label === filter}
              onClick={() => setFilter(label)}
            >
              {label} {items.length}
            </button>
          ))}
        </div>
        <button
          className="text"
          aria-pressed={hide}
          onClick={() => setHide(!hide)}
        >
          {hide ? <Eye /> : <EyeOff />}
          {hide ? "값 표시" : "값 가리기"}
        </button>
      </div>
      <table className="compare">
        <thead>
          <tr>
            <th scope="col">정보</th>
            <th scope="col">원본</th>
            <th scope="col">복사본</th>
          </tr>
        </thead>
        <tbody>
          {filters[filter].map((i) => {
            const kept = retained.has(i.id);
            return (
              <tr key={i.id}>
                <th scope="row">
                  <span className={"badge r" + reasons[i.kind][0]}>
                    {reasons[i.kind][0]}
                  </span>{" "}
                  {i.label}
                </th>
                <td>
                  <span className="sideLabel" aria-hidden="true">
                    원본
                  </span>
                  <bdi>{hide ? "••••" : i.value}</bdi>
                </td>
                <td>
                  <span className="sideLabel" aria-hidden="true">
                    복사본
                  </span>
                  {kept ? (
                    <>
                      <span className="kept">유지됨</span>
                      <bdi>{hide ? "••••" : retained.get(i.id)}</bdi>
                    </>
                  ) : (
                    <strong>
                      <Check /> 제거됨
                    </strong>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="rule">
        원본은 그대로예요. 크기가 비슷해도 정보는 달라질 수 있어요.
      </p>
    </>
  );
}
export function MakeButton({
  submit,
  count,
}: {
  submit: () => void;
  count: number;
}) {
  return (
    <>
      <span aria-live="polite">{count}개 선택</span>
      <button className="primary" disabled={!count} onClick={submit}>
        복사본 만들기
        <ArrowRight />
      </button>
    </>
  );
}
