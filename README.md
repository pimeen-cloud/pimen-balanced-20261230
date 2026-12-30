[![make.fun · u-hazel-marten-61-8892-first-to-pass-balanced-b4e41ffc](https://make.fun/badge/u-hazel-marten-61-8892-first-to-pass-balanced-b4e41ffc.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-first-to-pass-balanced-b4e41ffc?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-first-to-pass-balanced-b4e41ffc)
[![rank](https://make.fun/badge/u-hazel-marten-61-8892-first-to-pass-balanced-b4e41ffc/pimeen-cloud/pimen-balanced-20261230/rank.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-first-to-pass-balanced-b4e41ffc/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-first-to-pass-balanced-b4e41ffc)
[![reward](https://make.fun/badge/u-hazel-marten-61-8892-first-to-pass-balanced-b4e41ffc/pimeen-cloud/pimen-balanced-20261230/reward.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-first-to-pass-balanced-b4e41ffc?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-first-to-pass-balanced-b4e41ffc)

# Balanced Brackets Checker

For every line of a text file, reports whether its brackets — only
`()`, `[]` and `{}` count — are balanced and properly nested, writing
one lowercase `true` or `false` per line, in order.

## How it works

`main.ts` reads the only file in `/input` and writes the answer to the
matching file in `/output`. It never decodes the text: the scan runs
on raw bytes, which sidesteps the usual line-splitting traps.

- **LF is the only line ending.** Each `0x0A` byte ends exactly one
  line, so empty lines survive anywhere — first, last, or in a run —
  and nothing is trimmed. Vertical tab, form feed, U+0085, U+2028 and
  U+2029 are content, not breaks, because their bytes are not `0x0A`.
- **Only six bytes matter.** In UTF-8, every byte of a multi-byte
  character is at least `0x80`, so look-alike brackets from other
  scripts, emoji, a byte-order mark and NULs can never be mistaken for
  one of the six ASCII brackets. Quotes, backslashes, angle brackets
  and comment markers get no special meaning either; a bracket counts
  wherever it stands.
- **An explicit stack, no recursion.** Openers are pushed; a closer
  must match the opener on top, so crossed kinds like `([)]`, a closer
  with nothing open, and an opener left open all fail the line, while
  a line with no brackets at all passes. The stack is a preallocated
  typed array, so nests over ten thousand deep cost no call stack.
- **One pass, decided lines skipped cheaply.** Once a line is known
  to fail, the scan jumps straight to its LF with a native search
  instead of inspecting the rest byte by byte. Verdicts are written
  into a preallocated output buffer, so even half a million lines need
  no per-line allocation.

## Run

```sh
node main.ts   # reads /input/<id>.in, writes /output/<id>.out
```

Node.js built-in modules only (`node:fs`); nothing to install.
