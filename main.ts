// Balanced brackets checker.
//
// Reads the only file in /input (<id>.in) and writes one verdict per
// line to /output/<id>.out: "true" when the line's brackets are
// balanced and properly nested, "false" otherwise.
//
// Everything runs on raw bytes, never on decoded text. That choice
// removes a whole family of traps at once:
//   - A line ends at an LF byte (0x0A) and nowhere else. Vertical tab,
//     form feed, U+0085, U+2028, U+2029 and friends are ordinary
//     content bytes here, never line breaks.
//   - Only the six ASCII bracket bytes count. In UTF-8 every byte of a
//     multi-byte character is >= 0x80, so no look-alike bracket from
//     another script, no emoji and no byte-order mark can ever alias
//     one of the six. Quotation marks, backslashes and angle brackets
//     are just bytes that match nothing.
//   - Empty lines are real lines: each LF ends a line, including a
//     final empty line (file ending in two LFs), and nothing is
//     trimmed before splitting because nothing is split at all.

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";

const LF = 0x0a;
const OPEN_PAREN = 0x28; // (
const CLOSE_PAREN = 0x29; // )
const OPEN_SQUARE = 0x5b; // [
const CLOSE_SQUARE = 0x5d; // ]
const OPEN_CURLY = 0x7b; // {
const CLOSE_CURLY = 0x7d; // }

// The harness puts exactly one input file in /input and expects the
// answer at the same id under /output. The program gets no argument.
function findInput(): { inputPath: string; outputPath: string } {
  const names = readdirSync("/input");
  const name = names.find((n) => n.endsWith(".in")) ?? names[0];
  const id = name.endsWith(".in") ? name.slice(0, -3) : name;
  return {
    inputPath: `/input/${name}`,
    outputPath: `/output/${id}.out`,
  };
}

function main(): void {
  const { inputPath, outputPath } = findInput();
  const data = readFileSync(inputPath);
  const len = data.length;

  // Stack of currently open brackets for the line being scanned.
  // A preallocated typed array, not recursion and not a JS array, so
  // nests thousands deep cost no call stack and pushes never allocate.
  // It doubles if a line ever nests deeper than the initial capacity.
  let stack = new Uint8Array(16384);
  let depth = 0;

  // Verdicts go into a preallocated buffer that doubles as needed,
  // so half a million lines need no per-line string allocation.
  let out = Buffer.alloc(1 << 20);
  let outPos = 0;
  const emit = (pass: boolean): void => {
    if (outPos + 6 > out.length) {
      const bigger = Buffer.alloc(out.length * 2);
      out.copy(bigger, 0, 0, outPos);
      out = bigger;
    }
    if (pass) {
      out[outPos++] = 0x74; // t
      out[outPos++] = 0x72; // r
      out[outPos++] = 0x75; // u
      out[outPos++] = 0x65; // e
    } else {
      out[outPos++] = 0x66; // f
      out[outPos++] = 0x61; // a
      out[outPos++] = 0x6c; // l
      out[outPos++] = 0x73; // s
      out[outPos++] = 0x65; // e
    }
    out[outPos++] = LF;
  };

  let lineHasBytes = false;
  let i = 0;
  while (i < len) {
    const b = data[i++];

    if (b === LF) {
      emit(depth === 0);
      depth = 0;
      lineHasBytes = false;
      continue;
    }
    lineHasBytes = true;

    if (b === OPEN_PAREN || b === OPEN_SQUARE || b === OPEN_CURLY) {
      if (depth === stack.length) {
        const bigger = new Uint8Array(stack.length * 2);
        bigger.set(stack);
        stack = bigger;
      }
      stack[depth++] = b;
    } else if (
      b === CLOSE_PAREN ||
      b === CLOSE_SQUARE ||
      b === CLOSE_CURLY
    ) {
      const wanted =
        b === CLOSE_PAREN
          ? OPEN_PAREN
          : b === CLOSE_SQUARE
            ? OPEN_SQUARE
            : OPEN_CURLY;
      if (depth === 0 || stack[depth - 1] !== wanted) {
        // The line has failed; nothing later on it can change that.
        // Emit now and jump straight past its LF with a native search
        // instead of inspecting the remaining bytes one by one.
        emit(false);
        depth = 0;
        lineHasBytes = false;
        const nl = data.indexOf(LF, i);
        i = nl === -1 ? len : nl + 1;
      } else {
        depth--;
      }
    }
    // Every other byte is ignored entirely.
  }

  // The spec promises a trailing LF, so normally nothing is pending.
  // If a final line somehow lacks its LF, still give it a verdict
  // rather than dropping it; an empty file yields no lines at all.
  if (lineHasBytes) emit(depth === 0);

  mkdirSync("/output", { recursive: true });
  writeFileSync(outputPath, out.subarray(0, outPos));
}

main();
