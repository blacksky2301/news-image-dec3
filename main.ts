// News-image entry (Node 22, standard library only).
// The image is the entry.png beside this file: a 1024x1024 newspaper front page
// summing up Thursday 3 December 2026 in 44 stories, drawn with PIL and saved as a PNG.
// This program copies it to /output/entry.png, byte for byte, every run.
// The page carries 14 lead stories with drawn scenes: the U.S. orders a rush to
// quantum-proof encryption after AI labs found flaws in some encryption (Bitcoin
// fell 13% to $50,950, $2.19B liquidated in 24h); daylight strikes hit Kyiv, 24
// killed; November is the first month above 2C (2.05C, Copernicus); the Fed pumps
// $101B in 4 days; Tesla's annual meeting as SpaceX merger talks advance; the UN
// finds Israel committed war crimes in Lebanon; Google launches Gemini 4 Live;
// the Mauritania boat toll put at 224 feared dead; the Epstein files bill goes to
// Trump's desk; India passes delimitation bills 363-166; Estonia shuts its Russia
// border indefinitely; the Europa Clipper slingshots past Earth at 20:14 UTC;
// Gukesh faces must-win Game 8; and a storm floods 20,000 Gaza tents. A day
// timeline, a world map with numbered pins, an ALSO list (stories 15-44), a
// TONIGHT STILL TO COME box, and a DATE CHECK box for stories that are not
// 3 December complete the page.
// It exits non-zero if the copy is corrupt or the picture breaks the gate's
// limits, so a failed run can never be mistaken for a good one.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, readFileSync } from "node:fs";
import { closeSync, fstatSync, openSync, readSync } from "node:fs";
import { join } from "node:path";

const SRC = new URL("./entry.png", import.meta.url);
const DEST = join(process.env.MAKEFUN_OUTPUT_DIR ?? "/output", "entry.png");

copyFileSync(SRC, DEST);

// Verify the copy: read the destination back and compare it byte for byte
// with the source. A mismatch means the output is corrupt, so fail loudly
// instead of submitting a broken picture.
if (!readFileSync(DEST).equals(readFileSync(SRC))) {
  console.error("main.ts: copied entry.png, but the output differs from the source — refusing to continue");
  process.exit(1);
}

// Refuse to finish when the picture breaks the gate's limits: print the
// problems on stderr and exit non-zero, so a bad picture can never pass
// as a good run. The gate refuses such a picture, not this program.
const problems = gateProblems(SRC, { maxBytes: 1048576, maxSide: 1024 });
for (const line of problems) {
  console.error(line);
}
if (problems.length > 0) {
  process.exit(1);
}

/** One line per gate limit the picture at `file` breaks; none when it is within them. */
function gateProblems(file: URL, limits: { maxBytes: number; maxSide: number }): string[] {
  const fd = openSync(file, "r");
  let bytes: number;
  let head: Buffer;
  try {
    bytes = fstatSync(fd).size;
    head = Buffer.alloc(Math.min(bytes, 4 * 1024 * 1024));
    head = head.subarray(0, readSync(fd, head, 0, head.length, 0));
  } finally {
    closeSync(fd);
  }
  const name = "entry.png";
  const size = pngSize(head);
  const found: string[] = [];
  if (bytes > limits.maxBytes) {
    found.push(`picture cap: ${name} is ${bytes.toLocaleString("en-US")} bytes (max ${limits.maxBytes.toLocaleString("en-US")})`);
  }
  if (size === null) {
    found.push(`picture: ${name} is not a PNG whose size can be read from its first bytes`);
  } else if (size.width > limits.maxSide || size.height > limits.maxSide) {
    found.push(`picture cap: ${name} is ${size.width}x${size.height} pixels (max ${limits.maxSide}x${limits.maxSide})`);
  }
  if (found.length === 0) return [];
  const facts = size === null ? `${bytes} bytes` : `${bytes} bytes, ${size.width}x${size.height} pixels`;
  return [`main.ts: copied ${name} (${facts}), but the gate refuses it:`, ...found.map((l) => `  ${l}`)];
}

/** Width and height from a PNG's IHDR chunk, or null when the bytes are not a PNG. */
function pngSize(b: Uint8Array): { width: number; height: number } | null {
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  const u32 = (at: number): number =>
    ((b[at]! << 24) | (b[at + 1]! << 16) | (b[at + 2]! << 8) | b[at + 3]!) >>> 0;
  if (b.length < 24 || !sig.every((v, i) => b[i] === v)) return null;
  if (String.fromCharCode(...b.subarray(12, 16)) !== "IHDR") return null;
  return { width: u32(16), height: u32(20) };
}
