import { useEffect, useState } from "react";
import { LoaderCircle } from "lucide-react";
export function Progress({ action }: { action: string }) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const begin = Date.now();
    const id = setInterval(
      () => setElapsed(Math.floor((Date.now() - begin) / 1000)),
      1000,
    );
    return () => clearInterval(id);
  }, []);
  return (
    <section className="panel loading" role="status">
      <LoaderCircle />
      {action === "제거"
        ? "선택한 정보를 지우고 복사본을 확인하고 있어요."
        : action === "재검사"
          ? "만든 복사본을 다시 읽고 있어요."
          : action === "복원"
            ? "예제에서 작업을 다시 구성하고 있어요."
            : "이 기기에서 파일 정보를 읽고 있어요."}
      <small aria-live="off">경과 {elapsed}초 · 한 번의 검사에 최대 30초</small>
    </section>
  );
}
