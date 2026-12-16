import { Check, Download, ExternalLink, FlaskConical } from "lucide-react";
import { steps, survey, summary, download, type Session } from "./session";
export function Evaluation({
  state,
  end,
  mark,
}: {
  state: Session;
  end: () => void;
  mark: (p: Partial<Session>, step?: number) => void;
}) {
  const activeSteps = survey ? steps : steps.slice(0, 7);
  const completed = state.done
    .slice(0, activeSteps.length)
    .filter(Boolean).length;
  return (
    <section className="evaluation">
      <div className="row spread">
        <h2>
          <FlaskConical /> 사용자 테스트 · {state.code}
        </h2>
        <button className="text" onClick={end}>
          평가 종료
        </button>
      </div>
      <p>
        <strong>평가에서는 예제만 사용해요.</strong> 같은 탭에서 새로고침하면
        예제 선택을 복원해요.
      </p>
      <details open={completed === 0}>
        <summary>
          미션 {completed} / {activeSteps.length}　
          {activeSteps[state.done.indexOf(false)] ?? "모두 완료"}
        </summary>
        <ol>
          {activeSteps.map((item, i) => (
            <li key={i} className={state.done[i] ? "done" : ""}>
              {item}
              {state.done[i] && <Check aria-label="완료" />}
            </li>
          ))}
        </ol>
      </details>
      {state.done[6] && (
        <div className="finish">
          <p>
            재검사를 마쳤어요. {survey && "설문에 위 익명 코드를 적어 주세요. "}
            작업 시간은 재검사까지 {summary(state).elapsedSeconds}초입니다.
          </p>
          {survey ? (
            <div className="row">
              <a
                className="primary"
                href={survey}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => mark({ opened: true })}
              >
                네이버폼 설문 열기 <ExternalLink />
              </a>
              {state.opened && (
                <label>
                  <input
                    type="checkbox"
                    checked={state.done[7]}
                    onChange={(e) =>
                      mark({
                        done: state.done.map((v, i) =>
                          i === 7 ? e.target.checked : v,
                        ),
                      })
                    }
                  />{" "}
                  설문을 제출했어요 (직접 확인)
                </label>
              )}
            </div>
          ) : (
            <p>이 미리보기는 여기까지예요. 외부 설문은 연결되지 않았어요.</p>
          )}
        </div>
      )}
      <button
        className="text export"
        onClick={() =>
          download(
            new Blob([JSON.stringify(summary(state), null, 2)], {
              type: "application/json",
            }),
            state.code + ".json",
          )
        }
      >
        <Download /> 익명 기록 저장
      </button>
    </section>
  );
}
