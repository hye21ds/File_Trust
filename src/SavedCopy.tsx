import { useRef, useState } from "react";
import { FileCheck2, FolderOpen } from "lucide-react";

export async function sameBytes(expected: Blob, candidate: Blob) {
  if (expected.size !== candidate.size) return false;
  const chunk = 1024 * 1024;
  for (let offset = 0; offset < expected.size; offset += chunk) {
    const [a, b] = await Promise.all(
      [expected, candidate].map(
        async (blob) =>
          new Uint8Array(
            await blob.slice(offset, offset + chunk).arrayBuffer(),
          ),
      ),
    );
    if (a.length !== b.length || a.some((v, i) => v !== b[i])) return false;
  }
  return true;
}

export function SavedCopy({
  copy,
  name,
  evaluation,
}: {
  copy: File;
  name: string;
  evaluation: boolean;
}) {
  const picker = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<
    "ready" | "busy" | "match" | "different" | "failed"
  >("ready");
  const [platform, setPlatform] = useState("컴퓨터");
  const help: Record<string, string> = {
    컴퓨터:
      "브라우저 다운로드 목록(Windows에서 Ctrl+J)에서 아래 이름을 찾아보세요.",
    안드로이드:
      "파일 관리 앱에서 다운로드 또는 최근 파일을 열고 아래 이름을 찾아보세요.",
    "아이폰·아이패드":
      "파일 앱의 최근 항목이나 둘러보기에서 다운로드 폴더를 확인하세요. 직접 저장 위치를 선택했다면 그 폴더를 열어 주세요.",
  };
  async function verify(file: File) {
    setStatus("busy");
    try {
      setStatus((await sameBytes(copy, file)) ? "match" : "different");
    } catch {
      setStatus("failed");
    }
  }
  return (
    <section className="downloadNote" aria-label="저장한 복사본 확인">
      <h3 role="status">
        <FileCheck2 aria-hidden="true" />
        다운로드를 요청했어요
      </h3>
      <div className="row devices" role="group" aria-label="저장 위치 안내">
        {Object.keys(help).map((item) => (
          <button
            className="outline"
            key={item}
            aria-pressed={item === platform}
            onClick={() => setPlatform(item)}
          >
            {item}
          </button>
        ))}
      </div>
      <p>{help[platform]}</p>
      <bdi className="savedName">{name}</bdi>
      <p>
        {evaluation ? "방금 받은 예제 복사본만 선택하세요. " : ""}선택한 파일과
        만든 복사본을 이 기기에서 대조해요. 이름이 달라도 확인할 수 있어요.
      </p>
      <input
        hidden
        ref={picker}
        type="file"
        accept={copy.type}
        disabled={status === "busy"}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void verify(file);
        }}
      />
      <button
        className="outline"
        onClick={() => picker.current?.click()}
        disabled={status === "busy"}
      >
        <FolderOpen />
        저장한 파일 확인
      </button>
      <p role="status" className={"matchResult " + status}>
        {
          {
            ready: "",
            busy: "파일을 대조하고 있어요.",
            match:
              "파일 내용이 일치해요. 공유 전에는 복사본에 남은 정보도 확인하세요.",
            different:
              "파일 내용이 달라요. 다른 파일을 선택했거나 저장 후 변경됐을 수 있어요. 다운로드 목록을 다시 확인하세요.",
            failed: "읽을 수 없어요. 저장을 마친 뒤 파일을 다시 선택하세요.",
          }[status]
        }
      </p>
      <small>
        목록에 없으면 다시 다운로드하세요. 공용 기기에서는 사용 후 저장한 파일과
        다운로드 기록을 직접 지워 주세요.
      </small>
    </section>
  );
}
