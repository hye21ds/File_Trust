import { readFileSync, writeFileSync, readdirSync } from "node:fs";
const lock = JSON.parse(readFileSync("package-lock.json", "utf8"));
const notices = [
  "# Third-party notices",
  "License texts from the installed runtime packages.",
];
for (const [path, info] of Object.entries(lock.packages)) {
  if (!path || info.dev || info.optional) continue;
  const license = readdirSync(path).find((f) => /^license(\.|$)/i.test(f));
  if (!license) throw new Error(path);
  notices.push(
    "## " + path.slice(13) + " " + info.version + " (" + info.license + ")",
    readFileSync(path + "/" + license, "utf8")
      .trim()
      .replace(/\r\n/g, "\n"),
  );
}
const content = notices.join("\n\n") + "\n";
writeFileSync("THIRD_PARTY_NOTICES.md", content);
const file = "dist/index.html";
let html = readFileSync(file, "utf8");
html = html.replace(
  "<head>",
  `<head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' blob: data:; worker-src blob: data:; style-src 'unsafe-inline'; img-src data: blob:; connect-src 'none'; base-uri 'none'; form-action 'none'">`,
);
writeFileSync(
  file,
  html + "\n<!--\n" + content.replaceAll("--", "- -") + "-->\n",
);
