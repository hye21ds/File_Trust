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
  Download,
  RefreshCw,
  X,
  CheckCircle2,
  TriangleAlert,
  ChevronRight,
  ArrowLeft,
  Info,
} from "lucide-react";
import { Evaluation } from "./Evaluation";
import { SavedCopy } from "./SavedCopy";
import { Art } from "./Art";
import { run } from "./client";
import { download, read, store, start, update, type Session } from "./session";
import { fileTypes, reasons, type Scan } from "./model";
import photo from "../samples/field.jpg?inline";
import paper from "../samples/notes.pdf?inline";
import badge from "../samples/badge.png?inline";
import { Progress } from "./Progress";
import { Picker, Compare, MakeButton } from "./Results";
import { version } from "./session";
import { safeName } from "./download";
import "./style.css";
import "./preview.css";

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
  ["badge.png", badge, "예제 PNG"],
];
function sampleFile(index: number) {
  const [name, url] = samples[index];
  const bytes = Uint8Array.from(atob(url.split(",")[1]), (c) =>
    c.charCodeAt(0),
  );
  return new File([bytes], name, { type: url.slice(5, url.indexOf(";")) });
}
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
  const [requestId, nextRequest] = useState(0);
  const [large, zoom] = useState(false);
  const [stem, rename] = useState("");
  const [hide, setHide] = useState(false);
  const [quiz, setQuiz] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const top = useRef<HTMLHeadingElement>(null);
  const filename =
    copy && after ? safeName(stem, after.format, copy.name.split(".")[0]) : "";
  const done = session?.done;
  const all = scan?.items.map((i) => i.id) ?? [];
  const everything = selected.length === all.length;
  useEffect(() => store("session", session), [session]);
  useEffect(() => {
    if (!session) {
      store("checkpoint", null);
      return;
    }
    if (!file || !scan) return;
    const index = samples.findIndex(([name]) => file.name === name);
    if (index >= 0)
      store("checkpoint", {
        index,
        picks: scan.items.flatMap((i, k) =>
          selected.includes(i.id) ? [k] : [],
        ),
      });
  }, [session, file, scan, selected]);
  useEffect(() => {
    const saved = read<{ index: number; picks: number[] } | null>(
      "checkpoint",
      null,
    );
    if (!session?.done[0] || !saved) return;
    const state = session;
    async function restore() {
      setBusy("복원");
      try {
        const original = sampleFile(saved!.index);
        const { scan } = await run(original);
        const ids = saved!.picks.map((k) => scan.items[k].id);
        if (state.done[4]) {
          const result = await run(original, ids);
          const duplicate = prepare(result);
          if (state.done[6]) {
            const fresh = await run(duplicate);
            if (JSON.stringify(fresh.scan) !== JSON.stringify(result.scan))
              throw Error();
            recheck(true);
          }
        }
        setFile(original);
        setScan(scan);
        select(ids);
      } catch {
        reset();
        store("checkpoint", null);
        mark({
          errors: [...state.errors, "복원"],
          done: state.done.map(() => false),
          analysis: null,
          removal: null,
          recheck: null,
          opened: false,
        });
        fail("예제를 복원하지 못했어요. 같은 코드로 예제를 다시 선택하세요.");
      } finally {
        setBusy("");
      }
    }
    void restore();
  }, []);
  function prepare(result: Awaited<ReturnType<typeof run>>) {
    const type = fileTypes[result.scan.format];
    const suffix = crypto
      .getRandomValues(new Uint32Array(1))[0]
      .toString(16)
      .padStart(8, "0");
    const duplicate = new File([result.output!], suffix + type.ext, {
      type: type.mime,
    });
    setCopy(duplicate);
    setAfter(result.scan);
    return duplicate;
  }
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
    setHide(false);
    rename("");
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
      store("checkpoint", null);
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
        prepare(result);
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
      if (action === "재검사") {
        save(false);
        setCopy(undefined);
        setAfter(undefined);
        if (session)
          mark({
            done: session.done.map((v, i) => i < 4 && v),
            removal: null,
            opened: false,
          });
      }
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
  function choose(ids: string[]) {
    select(ids);
    if (ids.length) mark({}, 3);
    else if (session) mark({ done: session.done.map((v, i) => i < 3 && v) });
  }
  function editSelection(withLocation = false) {
    setAfter(undefined);
    setCopy(undefined);
    recheck(false);
    save(false);
    fail("");
    if (withLocation && scan) {
      const location = scan.items
        .filter((item) => item.kind === "location")
        .map((item) => item.id);
      select([...new Set([...selected, ...location])]);
    }
    if (session)
      mark({
        done: session.done.map((v, i) => i < 4 && v),
        removal: null,
        recheck: null,
        opened: false,
      });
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
      <main className={large ? "wrap largeText" : "wrap"}>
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
          <Progress action={busy} />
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
                  JPG · JPEG · PNG · PDF <span>·</span> 파일당 최대 25 MB
                </p>
                <input
                  ref={input}
                  type="file"
                  hidden
                  accept=".jpg,.jpeg,.png,.pdf"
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
                <small className="private">
                  <LockKeyhole />이 기기에서 검사해요. 원본은 그대로 유지돼요.
                </small>
              </div>
            )}
            <div className="examples row spread">
              <div>
                <h2>{session ? "테스트 파일" : "예제 파일로 먼저 해보세요"}</h2>
                <p>
                  {session
                    ? "아래에서 예제 한 개를 선택하세요."
                    : "평가에 참여하려면 상단의 ‘평가 시작’을 누르세요."}
                </p>
              </div>
              <div className="row">
                {samples.map(([name, , label], i) => (
                  <button
                    key={name}
                    className="outline"
                    onClick={() => void act(sampleFile(i), "분석")}
                  >
                    {i === 1 ? (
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
                <strong>복사본 · {pretty(after.size)}</strong>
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
                  ? checked
                    ? "복사본을 다시 읽어 결과가 일치하는지 확인했어요."
                    : session && !done?.[5]
                      ? "원본과 복사본을 비교하고 ‘전후 비교를 확인했어요’를 누르면 재검사할 수 있어요."
                      : "복사본에 남은 값을 확인한 뒤 아래에서 재검사하세요."
                  : scan.format === "PDF"
                    ? "문서에 딸린 정보예요. 위험도별로 접거나 펼칠 수 있어요."
                    : "사진의 촬영 기록(EXIF)과 부가 정보예요. 위험도별로 접거나 펼칠 수 있어요."}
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
            {all.length > 0 &&
              (after ? (
                <Compare
                  original={scan}
                  after={after}
                  hide={hide}
                  setHide={setHide}
                  reviewLocation={
                    session?.done[7] ? undefined : () => editSelection(true)
                  }
                />
              ) : (
                <Picker
                  scan={scan}
                  locked={!!evaluationLocked}
                  selected={selected}
                  choose={choose}
                />
              ))}
            {after && (!session || checked) && (
              <div className="nameBox">
                <label htmlFor="stem">저장 이름 (선택)</label>
                <input
                  id="stem"
                  type="text"
                  placeholder="FileTrust-copy"
                  autoComplete="off"
                  value={stem}
                  aria-invalid={!filename}
                  aria-describedby="newname"
                  onChange={(e) => {
                    rename(e.target.value);
                    save(false);
                  }}
                />
                <span id="newname">
                  {filename ? (
                    <bdi>{filename}</bdi>
                  ) : (
                    "한글·영문·숫자·공백·밑줄·붙임표를 사용해 40자 이내로 입력하세요."
                  )}
                </span>
              </div>
            )}
            {checked && (
              <p className="success" role="status">
                <CheckCircle2 />
                재검사 완료 · 선택한 {selected.length}개가 감지되지 않았어요.
                남은 항목 {after?.items.length}개
              </p>
            )}
            {all.length > 0 && !evaluationLocked && (
              <div className={"actions " + (!after ? "sticky" : "")}>
                {!after ? (
                  <MakeButton
                    count={selected.length}
                    submit={() => void act(file!, "제거")}
                  />
                ) : (
                  <>
                    {!session?.done[7] && (
                      <button className="text" onClick={() => editSelection()}>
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
                        disabled={!filename}
                        onClick={() => {
                          download(copy!, filename);
                          nextRequest((n) => n + 1);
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
            {saved && copy && (
              <SavedCopy
                key={requestId}
                copy={copy}
                name={filename}
                evaluation={!!session}
              />
            )}
          </section>
        )}
        <aside>
          <p>
            <LockKeyhole />
            <span>
              <b>이 기기에서만 처리해요.</b> 파일을 서버로 보내지 않아요. 공용
              기기에서는 다운로드한 파일과 처리 이력을 지우고 탭을 닫으세요.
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
        <footer className="row spread">
          <small>FileTrust v{version}</small>
          <button
            className="text"
            aria-pressed={large}
            onClick={() => zoom(!large)}
          >
            {large ? "기본 글자" : "큰 글자"}
          </button>
        </footer>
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
                JPG와 정지 PNG의 촬영 기록(EXIF)과 일부 부가 정보, PDF 문서
                속성과 문서 정보 묶음(XMP)을 검사해요. 묶음 정보는 전체를
                지워요. 같은 값이 다른 항목에도 있을 수 있어요. 사진 방향은
                유지해요.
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
                자기 확인을 이 탭에 기록해요. 새로고침에 대비해 예제 번호와 선택
                항목의 순번도 이 탭에 저장해요. 이름, 학번, 연락처, 파일은
                수집하지 않아요.
              </p>
              <p>
                자동 전송은 없어요. 기록은 평가 종료로 지우며, 직접 저장한
                JSON은 별도로 남아요. 설문 링크가 있는 버전에서는 외부
                네이버폼을 열 수 있어요. 언제든 중단할 수 있어요.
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
