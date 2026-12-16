import Processor from "./worker?worker&inline";
import type { Scan } from "./model";
export function run(file: File, ids?: string[]) {
  return new Promise<{ scan: Scan; output?: Uint8Array<ArrayBuffer> }>(
    (resolve, reject) => {
      const worker = new Processor();
      function stop() {
        clearTimeout(timer);
        worker.terminate();
      }
      const timer = setTimeout(() => {
        stop();
        reject("검사 시간이 30초를 넘었어요. 더 작은 파일로 시도해 주세요.");
      }, 30000);
      worker.onerror = (event) => {
        event.preventDefault();
        stop();
        reject(
          "검사를 시작하지 못했어요. 최신 Chrome 또는 Edge에서 다시 열어 주세요.",
        );
      };
      worker.onmessage = ({ data }) => {
        stop();
        if (data.error) reject(data.error);
        else resolve(data);
      };
      worker.postMessage({ file, ids });
    },
  );
}
