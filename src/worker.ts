import { processFile, errorMessage } from "./engine";
// Do not forward parser diagnostics, which may contain document fragments.
console.warn = console.error = () => {};
self.onmessage = async ({ data }) => {
  try {
    self.postMessage(await processFile(data.file, data.ids));
  } catch (e) {
    self.postMessage({ error: errorMessage(e) });
  }
};
