"use strict";

const MAX_SIZE = 25 * 1024 * 1024;

const TYPES = {
    pdf: "PDF",
    png: "PNG",
    jpg: "JPEG",
    jpeg: "JPEG",
    gif: "GIF",
    bmp: "BMP",
    exe: "PE",
    zip: "ZIP",
    docx: "DOCX",
    xlsx: "XLSX",
    pptx: "PPTX"
};

const MIME = {
    PDF: "application/pdf",
    PNG: "image/png",
    JPEG: "image/jpeg",
    GIF: "image/gif",
    BMP: "image/bmp",
    PE: "application/vnd.microsoft.portable-executable",
    ZIP: "application/zip",
    DOCX: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    XLSX: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    PPTX: "application/vnd.openxmlformats-officedocument.presentationml.presentation"
};

function starts(bytes, signature, offset = 0) {
    return signature.every((value, i) => bytes[offset + i] === value);
}

function ascii(bytes) {
    return new TextDecoder("latin1").decode(bytes);
}

function zipInfo(bytes) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let end = -1;

    for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
        if (starts(bytes, [80, 75, 5, 6], i)) {
            if (i + 22 + view.getUint16(i + 20, true) === bytes.length) {
                end = i;
                break;
            }
        }
    }

    if (end < 0) return {valid: false, names: []};

    const count = view.getUint16(end + 10, true);
    const size = view.getUint32(end + 12, true);
    let pos = view.getUint32(end + 16, true);
    const limit = pos + size;
    const names = [];

    if (limit > end || count === 65535) {
        return {valid: false, names};
    }

    for (let i = 0; i < count; i++) {
        if (pos + 46 > limit ||
            !starts(bytes, [80, 75, 1, 2], pos)) {
            return {valid: false, names};
        }

        const nameLength = view.getUint16(pos + 28, true);
        const extraLength = view.getUint16(pos + 30, true);
        const commentLength = view.getUint16(pos + 32, true);
        const next = pos + 46 + nameLength + extraLength + commentLength;

        if (next > limit) return {valid: false, names};

        names.push(ascii(bytes.slice(pos + 46, pos + 46 + nameLength)));
        pos = next;
    }

    return {valid: pos === limit, names};
}

function identify(bytes) {
    if (starts(bytes, [37,80,68,70,45])) return "PDF";
    if (starts(bytes, [137,80,78,71,13,10,26,10])) return "PNG";
    if (starts(bytes, [255,216,255])) return "JPEG";
    if (ascii(bytes.slice(0,6)) === "GIF87a" ||
        ascii(bytes.slice(0,6)) === "GIF89a") return "GIF";
    if (starts(bytes, [66,77])) return "BMP";
    if (starts(bytes, [77,90])) {
        if (bytes.length < 64) return "UNKNOWN";

        const view = new DataView(
            bytes.buffer,
            bytes.byteOffset,
            bytes.byteLength
        );

        const offset = view.getUint32(60, true);

        if (
            offset >= 64 &&
            offset + 4 <= bytes.length &&
            starts(bytes, [80,69,0,0], offset)
        ) {
            return "PE";
        }

        return "UNKNOWN";
    }

    if (starts(bytes, [80,75,3,4]) ||
        starts(bytes, [80,75,5,6])) {

        const info = zipInfo(bytes);

        if (info.names.includes("word/document.xml")) return "DOCX";
        if (info.names.includes("xl/workbook.xml")) return "XLSX";
        if (info.names.includes("ppt/presentation.xml")) return "PPTX";

        return "ZIP";
    }

    return "UNKNOWN";
}

function crc32(bytes) {
    let crc = 0xffffffff;

    for (const byte of bytes) {
        crc ^= byte;

        for (let i = 0; i < 8; i++) {
            crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
        }
    }

    return (crc ^ 0xffffffff) >>> 0;
}

function validStructure(bytes, type) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const n = bytes.length;

    if (type === "PDF") {
        return ascii(bytes.slice(-1024)).includes("%%EOF");
    }

    if (type === "PNG") {
        let pos = 8;
        let first = true;
        let idat = false;

        while (pos + 12 <= n) {
            const size = view.getUint32(pos);
            const name = ascii(bytes.slice(pos + 4, pos + 8));
            const end = pos + 12 + size;

            if (end > n) return false;

            if (first && (name !== "IHDR" || size !== 13)) return false;

            if (crc32(bytes.subarray(pos + 4, end - 4)) !==
                view.getUint32(end - 4)) return false;

            first = false;

            if (name === "IDAT") idat = true;

            if (name === "IEND") {
                return size === 0 && idat && end === n;
            }

            pos = end;
        }

        return false;
    }

    if (type === "JPEG") {
        return n >= 4 && starts(bytes, [255,217], n - 2);
    }

    if (type === "GIF") {
        return n >= 14 && bytes[n - 1] === 59;
    }

    if (type === "BMP") {
        return n >= 26 &&
            view.getUint32(2, true) === n &&
            view.getUint32(10, true) >= 14 &&
            view.getUint32(10, true) < n;
    }

    if (type === "PE") {
        if (n < 64) return false;

        const offset = view.getUint32(60, true);

        return offset >= 64 &&
            offset + 24 <= n &&
            starts(bytes, [80,69,0,0], offset);
    }

    if (["ZIP","DOCX","XLSX","PPTX"].includes(type)) {
        const info = zipInfo(bytes);

        return info.valid &&
            (type === "ZIP" ||
             info.names.includes("[Content_Types].xml"));
    }

    return null;
}

function entropy(bytes) {
    if (!bytes.length) return 0;

    const counts = new Uint32Array(256);

    for (const byte of bytes) counts[byte]++;

    let value = 0;

    for (const count of counts) {
        if (count) {
            const p = count / bytes.length;
            value -= p * Math.log2(p);
        }
    }

    return Number(value.toFixed(4));
}

async function sha256(bytes) {
    if (!crypto.subtle) return "현재 환경에서 계산 불가";

    const hash = await crypto.subtle.digest("SHA-256", bytes);

    return Array.from(new Uint8Array(hash))
        .map(x => x.toString(16).padStart(2, "0"))
        .join("");
}

async function analyzeFile(file) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const parts = file.name.toLowerCase().split(".");
    const extension = parts.length > 1 ? parts.at(-1) : "";
    const expected = TYPES[extension] || "UNKNOWN";
    const real = identify(bytes);
    const structure = validStructure(bytes, real);

    const hidden = /[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/u.test(file.name);

    const dangerous = ["exe","com","scr","bat","cmd","ps1","js","vbs","msi"];

    const deceptive = parts.length >= 3 &&
        dangerous.includes(extension) &&
        parts.slice(1,-1).some(x => TYPES[x] && TYPES[x] !== "PE");

    let risk = 0;
    const findings = [];

    const unknown = expected === "UNKNOWN" || real === "UNKNOWN";

    if (!unknown) {
        if (expected !== real) {
            risk += 60;
            findings.push("확장자와 실제 형식 불일치 · -60점");
        }

        if (hidden || deceptive) {
            risk += 25;
            findings.push("위장형 이중 확장자 또는 숨김 문자 · -25점");
        }

        if (structure === false) {
            risk += 15;
            findings.push("기본 파일 구조 오류 · -15점");
        }
    }

    const score = unknown ? null : Math.max(0, 100 - risk);

    let status;
    let color;

    if (unknown) {
        status = "판정 보류";
        color = "#9CA3AF";
        findings.push("지원하지 않는 형식이므로 신뢰도 평가를 보류합니다.");
    } else if (score < 50) {
        status = "불일치 발견";
        color = "#E35B69";
    } else if (score < 80 || structure === false) {
        status = "주의 필요";
        color = "#E5A23B";
    } else {
        status = "위장 징후 낮음";
        color = "#20AA83";
    }

    if (!findings.length) {
        findings.push("현재 검사 범위에서 위장 징후가 발견되지 않았습니다.");
    }

    return {
        name: file.name,
        size: bytes.length,
        extension,
        expected,
        real,
        structure,
        hidden,
        deceptive,
        score,
        status,
        color,
        findings,
        mime: MIME[real] || "판별 불가",
        entropy: entropy(bytes),
        sha256: await sha256(bytes),
        header: Array.from(bytes.slice(0,64))
    };
}

export { analyzeFile, MAX_SIZE, crc32 };
