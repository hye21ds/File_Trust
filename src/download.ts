import { fileTypes, type Scan } from "./model";
export function safeName(stem: string, format: Scan["format"], suffix: string) {
  const value = stem.trim().normalize("NFC");
  if (
    value &&
    (!/^[\p{L}\p{N} _-]{1,40}$/u.test(value) ||
      /^(con|prn|aux|nul|com[0-9]|lpt[0-9])$/i.test(value))
  )
    return "";
  return (value || "FileTrust-copy") + "-" + suffix + fileTypes[format].ext;
}
