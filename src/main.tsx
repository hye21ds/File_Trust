import { useState, useRef, useEffect, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import {
  ShieldCheck,
  History,
  CircleHelp,
  FlaskConical,
  LockKeyhole,
  FolderOpen,
  Image,
  FileText,
  ArrowRight,
  Download,
  RefreshCw,
  X,
  LoaderCircle,
  CheckCircle2,
  TriangleAlert,
  ChevronRight,
  ArrowLeft,
  Info,
} from "lucide-react";
import { Evaluation } from "./Evaluation";
import { Art } from "./Art";
import { run } from "./client";
import { download, read, store, start, update, type Session } from "./session";
import { reasons, type Scan } from "./model";
import photo from "../samples/field.jpg?inline";
import paper from "../samples/notes.pdf?inline";
import "./style.css";

function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog ref={ref} aria-labelledby="title" onCancel={close}>
      <div className="row spread">
        <h2 id="title">{title}</h2>
        <button className="icon" aria-label="닫기" onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
function pretty(n: number) {
  return n > 1048576
    ? (n / 1048576).toFixed(2) + " MB"
    : (n / 1024).toFixed(1) + " KB";
}
const samples = [
  ["field.jpg", photo, "예제 사진"],
  ["notes.pdf", paper, "예제 문서"],
];
const titles = {
  help: "도움말",
  history: "처리 이력",
  consent: "사용자 테스트 시작",
  end: "평가 종료",
};
window.addEventListener("dragover", (e) => e.preventDefault());
window.addEventListener("drop", (e) => e.preventDefault());
function App() {
  const [modal, setModal] = useState<keyof typeof titles>();
  const [history, setHistory] = useState(() => read<string[]>("history", []));
  const [session, setSession] = useState(() =>
    read<Session | null>("session", null),
  );
  const [agree, setAgree] = useState(false);
  const [file, setFile] = useState<File>();
  const [scan, setScan] = useState<Scan>();
  const [after, setAfter] = useState<Scan>();
  const [copy, setCopy] = useState<File>();
  const [selected, select] = useState<string[]>([]);
  const [busy, setBusy] = useState("");
  const [error, fail] = useState("");
  const [drag, setDrag] = useState(false);
  const [checked, recheck] = useState(false);
  const [saved, save] = useState(false);
  const [quiz, setQuiz] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const top = useRef<HTMLHeadingElement>(null);
  const done = session?.done;
  const all = scan?.items.map((i) => i.id) ?? [];
  const everything = selected.length === all.length;
  useEffect(() => store("session", session), [session]);
  useEffect(() => store("history", history), [history]);
  useEffect(() => {
    if (scan || after || busy || error) top.current?.focus();
  }, [scan, after, busy, error]);
  function record(label: string) {
    if (session) return;
    setHistory((old) => [label, ...old].slice(0, 20));
  }
  function mark(p: Partial<Session>, step?: number) {
    setSession((s) => (s ? update(s, p, step) : null));
  }
  function reset() {
    setFile(undefined);
    setScan(undefined);
    setAfter(undefined);
    setCopy(undefined);
    select([]);
    fail("");
    save(false);
    recheck(false);
    setQuiz("");
    setDrag(false);
  }
  function close() {
    setModal(undefined);
    setAgree(false);
  }
  async function act(source: File, action: "분석" | "제거" | "재검사") {
    if (busy) return;
    fail("");
    setBusy(action);
    if (action === "분석") {
      reset();
      setFile(source);
      if (session)
        setSession({
          ...start(),
          code: session.code,
          started: session.started,
          help: session.help,
          errors: session.errors,
          done: session.done.map((_, i) => i === 0),
        });
    }
    if (action === "재검사") recheck(false);
    try {
      const result = await run(
        source,
        action === "제거" ? selected : undefined,
      );
      if (action === "분석") {
        setScan(result.scan);
        mark({ analysis: true });
      } else if (action === "제거") {
        const extension = result.scan.format === "JPEG" ? ".jpg" : ".pdf";
        const stem =
          "FileTrust-copy-" +
          crypto.getRandomValues(new Uint32Array(1))[0].toString(16);
        setCopy(
          new File([result.output!], stem + extension, {
            type: extension === ".jpg" ? "image/jpeg" : "application/pdf",
          }),
        );
        setAfter(result.scan);
        mark({ removal: true }, 4);
      } else {
        if (
          !after ||
          JSON.stringify(after) !== JSON.stringify(result.scan) ||
          result.scan.items.some((i) => selected.includes(i.id))
        )
          throw "비교 결과와 달라요. 새 복사본을 만들어 주세요.";
        recheck(true);
        mark({ recheck: true }, 6);
      }
      record(result.scan.format + " · " + action + " 성공");
    } catch (e) {
      fail(
        typeof e === "string"
          ? e
          : "파일을 처리하지 못했어요. 다른 파일로 다시 시도해 주세요.",
      );
      record(action + " 실패");
      if (session)
        mark({
          errors: [...session.errors, action],
          [action === "분석"
            ? "analysis"
            : action === "제거"
              ? "removal"
              : "recheck"]: false,
        });
    } finally {
      setBusy("");
    }
  }
  function pick(files: FileList | null) {
    if (busy || session || !files?.length) return;
    if (files.length !== 1) {
      fail("한 번에 파일 한 개만 선택해 주세요.");
      return;
    }
    void act(files[0], "분석");
  }
  function sample(name: string, url: string) {
    const bytes = Uint8Array.from(atob(url.split(",")[1]), (c) =>
      c.charCodeAt(0),
    );
    void act(
      new File([bytes], name, {
        type: name.endsWith("jpg") ? "image/jpeg" : "application/pdf",
      }),
      "분석",
    );
  }
  function choose(ids: string[]) {
    select(ids);
    if (ids.length) mark({}, 3);
  }
  const evaluationLocked = session && !done?.[2];
  const headline = busy
    ? "파일 " + busy + " 중…"
    : after
      ? "처리 전후 비교"
      : scan
        ? "검사 결과"
        : session
          ? "예제 파일 선택"
          : "공유 전, 파일 정보 확인";
  return (
    <>
      <header>
        <div className="wrap row spread">
          <div className="brand">
            <ShieldCheck />
            FileTrust
          </div>
          <nav>
            <button onClick={() => setModal("history")}>
              <History />
              처리 이력
            </button>
            <button
              onClick={() => {
                mark({ help: true });
                setModal("help");
              }}
            >
              <CircleHelp />
              도움말
            </button>
            {!session && (
              <button
                className="tint"
                disabled={!!busy}
                onClick={() => setModal("consent")}
              >
                <FlaskConical />
                평가 시작
              </button>
            )}
          </nav>
        </div>
      </header>
      <main className="wrap">
        {session && !busy && (
          <Evaluation state={session} end={() => setModal("end")} mark={mark} />
        )}
        <div className="intro row spread">
          <div>
            <h1 tabIndex={-1} ref={top}>
              {headline}
            </h1>
            {!scan && !busy && (
              <p>
                {session
                  ? "예제를 새로 선택하면 같은 코드로 미션을 처음부터 진행해요."
                  : "사진이나 PDF에 숨은 정보를 확인하고, 원하는 항목을 지운 복사본을 만드세요."}
              </p>
            )}
            {scan && !busy && (
              <p className="filename">
                <bdi>{file?.name}</bdi> · {scan.format} · {pretty(scan.size)} ·{" "}
                {scan.detail}
              </p>
            )}
          </div>
          {scan && !busy && !session && (
            <button className="outline" onClick={reset}>
              <ArrowLeft />
              다른 파일 검사
            </button>
          )}
        </div>
        {error && (
          <div className="error" role="alert">
            <TriangleAlert />
            {error}
          </div>
        )}
        {busy ? (
          <section className="panel loading" role="status">
            <LoaderCircle />
            {busy === "제거"
              ? "선택한 정보를 지우고 복사본을 확인하고 있어요."
              : "이 기기에서 파일 정보를 읽고 있어요."}
          </section>
        ) : !scan ? (
          <section className="panel home">
            {!session && (
              <div
                className={"drop " + (drag ? "active" : "")}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDrag(true);
                }}
                onDragLeave={() => setDrag(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDrag(false);
                  pick(e.dataTransfer.files);
                }}
              >
                <Art />
                <h2>여기에 파일을 끌어다 놓으세요</h2>
                <p>
                  JPG, JPEG, PDF <span>·</span> 파일당 최대 25 MB
                </p>
                <input
                  ref={input}
                  type="file"
                  hidden
                  accept=".jpg,.jpeg,.pdf"
                  onChange={(e) => {
                    pick(e.target.files);
                    e.target.value = "";
                  }}
                />
                <button
                  className="primary large"
                  onClick={() => input.current?.click()}
                >
                  <FolderOpen />
                  파일 선택
                </button>
              </div>
            )}
            <div className="examples row spread">
              <div>
                <h2>{session ? "테스트 파일" : "예제 파일로 먼저 해보세요"}</h2>
                <p>가상 정보만 담은 연습용 파일이에요.</p>
              </div>
              <div className="row">
                {samples.map(([name, url, label], i) => (
                  <button
                    key={name}
                    className="outline"
                    onClick={() => sample(name, url)}
                  >
                    {i ? (
                      <FileText className="pdf" />
                    ) : (
                      <Image className="pic" />
                    )}
                    {label}
                    <ChevronRight />
                  </button>
                ))}
              </div>
            </div>
          </section>
        ) : (
          <section className="panel result">
            <div className="row spread">
              <h2>
                {after
                  ? "원본 " +
                    all.length +
                    "개 → 복사본 " +
                    after.items.length +
                    "개"
                  : "발견한 정보 " + all.length + "개"}
              </h2>
              {after ? (
                <strong>
                  선택한 {selected.length}개 제거 · {pretty(after.size)}
                </strong>
              ) : (
                all.length > 0 && (
                  <label>
                    <input
                      type="checkbox"
                      checked={everything}
                      disabled={!!evaluationLocked}
                      onChange={() => choose(everything ? [] : all)}
                    />
                    전체 선택
                  </label>
                )
              )}
            </div>
            <p>
              {!all.length
                ? "검사 범위에서 발견된 정보가 없어요. 본문과 사진 속 글자는 직접 확인해 주세요."
                : after
                  ? "선택하지 않은 항목은 복사본에 남아 있어요."
                  : "지울 항목을 선택하세요. 위험도는 프로젝트의 초기 기준이며 법적 판정이 아니에요."}
            </p>
            {session && !after && !done?.[2] && scan.items.length > 0 && (
              <div className="task">
                {!done?.[1] ? (
                  <button className="outline" onClick={() => mark({}, 1)}>
                    아래 정보를 확인했어요
                  </button>
                ) : (
                  <>
                    <b>이 파일에서 가장 높은 위험도는 무엇인가요?</b>
                    <div className="row">
                      {["높음", "중간", "낮음"].map((v) => (
                        <button
                          className="outline"
                          key={v}
                          onClick={() => {
                            if (v === reasons[scan.items[0].kind][0]) {
                              mark({}, 2);
                              setQuiz("");
                            } else
                              setQuiz(
                                "아래 위험도와 근거를 다시 확인해 보세요.",
                              );
                          }}
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                    <span role="status">{quiz}</span>
                  </>
                )}
              </div>
            )}
            {scan.items.map((i) => {
              const [level, why] = reasons[i.kind],
                on = selected.includes(i.id);
              return (
                <label key={i.id} className={"entry " + (on ? "chosen" : "")}>
                  {!after && (
                    <input
                      type="checkbox"
                      checked={on}
                      disabled={!!evaluationLocked}
                      aria-label={i.label}
                      onChange={() =>
                        choose(
                          on
                            ? selected.filter((k) => k !== i.id)
                            : [...selected, i.id],
                        )
                      }
                    />
                  )}
                  <div className="value">
                    <b>{i.label}</b>
                    <bdi>{i.value}</bdi>
                  </div>
                  <div className="reason">
                    <span className={"badge r" + level}>{level}</span>
                    {why}
                  </div>
                  {after && (
                    <strong className={on ? "" : "muted"}>
                      {on ? "제거됨" : "유지됨"}
                    </strong>
                  )}
                </label>
              );
            })}
            {all.length > 0 && (
              <div className="actions">
                {!after ? (
                  <>
                    <span>{selected.length}개 선택</span>
                    <button
                      className="primary"
                      disabled={!selected.length}
                      onClick={() => void act(file!, "제거")}
                    >
                      복사본 만들기
                      <ArrowRight />
                    </button>
                  </>
                ) : (
                  <>
                    {!session && (
                      <button
                        className="text"
                        onClick={() => {
                          setAfter(undefined);
                          setCopy(undefined);
                          recheck(false);
                          save(false);
                          fail("");
                        }}
                      >
                        선택 변경
                      </button>
                    )}
                    {session && !done?.[5] ? (
                      <button className="primary" onClick={() => mark({}, 5)}>
                        전후 비교를 확인했어요
                      </button>
                    ) : (
                      <button
                        className="outline"
                        onClick={() => void act(copy!, "재검사")}
                      >
                        <RefreshCw />
                        복사본 재검사
                      </button>
                    )}
                    {(!session || checked) && (
                      <button
                        className="primary"
                        onClick={() => {
                          download(copy!, copy!.name);
                          save(true);
                          record("복사본 다운로드 요청");
                        }}
                      >
                        <Download />
                        복사본 다운로드
                      </button>
                    )}
                  </>
                )}
              </div>
            )}
            {checked && (
              <p className="success" role="status">
                <CheckCircle2 />
                재검사 완료 · 선택한 {selected.length}개가 감지되지 않았어요.
                남은 항목 {after?.items.length}개
              </p>
            )}
            {saved && (
              <p role="status">
                다운로드를 요청했어요. 브라우저의 다운로드 목록에서 확인하세요.
              </p>
            )}
          </section>
        )}
        <aside>
          <p>
            <LockKeyhole />
            <span>
              <b>이 기기에서만 처리해요.</b> 파일을 서버로 보내거나 보관하지
              않아요.
            </span>
          </p>
          <p>
            <Info />
            <span>
              사진 속 얼굴·글자와 PDF 본문·주석은 검사하지 않아요. 공유 전 직접
              확인하세요.
            </span>
          </p>
        </aside>
      </main>
      {modal && (
        <Modal title={titles[modal]} close={close}>
          {modal === "help" && (
            <>
              <h3>메타데이터란?</h3>
              <p>
                사진을 찍은 장소나 PDF 작성자처럼 파일에 딸려 있는 정보예요.
                항목을 선택하면 원본을 유지한 채 별도 복사본을 만들어요. 재검사
                후 내용을 열어 보세요.
              </p>
              <h3>위험도는 어떻게 정하나요?</h3>
              <p>
                높음은 GPS처럼 장소를 노출하는 정보, 중간은 이름·기기·시간처럼
                식별 단서가 되는 정보, 낮음은 감도 같은 기술 정보예요. 프로젝트
                내부 기준이에요.
              </p>
              <h3>검사 범위</h3>
              <p>
                JPG의 EXIF와 일부 부가 정보, PDF 문서 속성과 문서 XMP를
                검사해요. 묶음 정보는 전체를 지워요. 같은 값이 다른 항목에도
                있을 수 있어요. 사진 방향은 유지해요.
              </p>
              <p>
                기타 숨은 영역, 첨부물, 악성코드는 검사하지 않아요. 일부 사진과
                암호화·서명된 PDF는 지원하지 않아요. 복사본의 표시나 색상이
                달라질 수 있어요.
              </p>
            </>
          )}
          {modal === "history" && (
            <>
              <p>
                현재 탭에서 일반 모드로 처리한 최근 작업 20개만 표시해요.
                파일명이나 내용은 기록하지 않아요.
              </p>
              {history.length ? (
                <>
                  <ol>
                    {history.map((v, i) => (
                      <li key={i}>{v}</li>
                    ))}
                  </ol>
                  <button className="outline" onClick={() => setHistory([])}>
                    이력 지우기
                  </button>
                </>
              ) : (
                <p>처리 이력이 없어요.</p>
              )}
            </>
          )}
          {modal === "consent" && (
            <>
              <p>
                여러 학과 대학생을 대상으로 파일 검사 과정을 평가해요. 개인
                파일은 사용하지 마세요. 예제로 시작하면 지금 열려 있는 파일과
                결과가 초기화돼요.
              </p>
              <p>
                동의하면 익명 코드, 버전, 시작·종료 시각과 소요 시간, 단계 완료,
                분석·제거·재검사 성공, 오류 단계, 도움말 및 설문 열람과 제출
                자기 확인을 이 탭에 기록해요. 이름, 학번, 연락처, 파일은
                수집하지 않아요.
              </p>
              <p>
                자동 전송은 없어요. 기록은 평가 종료로 지우며, 직접 저장한
                JSON은 별도로 남아요. 설문은 외부 네이버폼에서 진행해요. 언제든
                중단할 수 있어요.
              </p>
              <label>
                <input
                  type="checkbox"
                  checked={agree}
                  onChange={(e) => setAgree(e.target.checked)}
                />
                위 항목의 로컬 기록에 동의합니다.
              </label>
              <button
                className="primary full"
                disabled={!agree}
                onClick={() => {
                  reset();
                  setSession(start());
                  close();
                }}
              >
                테스트 시작
              </button>
            </>
          )}
          {modal === "end" && (
            <>
              <p>
                저장하지 않은 평가 기록과 파일 작업이 사라져요. 필요하면 먼저
                익명 기록을 저장하세요.
              </p>
              <button
                className="primary"
                onClick={() => {
                  setSession(null);
                  reset();
                  close();
                }}
              >
                평가 기록 지우고 종료
              </button>
            </>
          )}
        </Modal>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
