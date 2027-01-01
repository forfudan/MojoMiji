#!/usr/bin/env python3
"""Check the code blocks of the Miji against reality.

The script `verify.sh` of the example repository runs the example FILES. This
script checks what is printed in the BOOK:

1. A block that names a file in its first line (`# src/...`) must agree with
   that file in the example repository.
2. A block is run, and its real output is compared with the output block that
   follows it in the book. If the block is a part of a file, the file is run.
3. A block that fails must say so: either the message of the compiler is printed
   below it or quoted in the text of the section, or the block is marked with
   `fails`. Both are verified. The same is true for unexpected warnings.

Words after the language mark a block. Readers do not see them:

    ```mojo fails    The code must not run. If it does, this is a problem.
    ```mojo norun    Do not run the code, e.g., because it never ends.

A block without `main()` is tried inside of a `main()`. If this does not work,
e.g., because it uses names from another block, the script looks for the same
lines in the example files. What is still left is a fragment. Fragments are
counted and listed with `-v`, so that nobody believes that they were checked.

Usage (from the root of this repository):

    python3 tools/check_code.py                    # the whole book
    python3 tools/check_code.py basic/control.md   # one chapter
    python3 tools/check_code.py basic apply        # two parts
    python3 tools/check_code.py --files-only       # only point 1, needs no Mojo

For a new version of Mojo, save a run with the old version, update the example
repository, and compare:

    python3 tools/check_code.py --save old.json
    python3 tools/check_code.py --compare old.json

The example repository is expected next to this one, in
`../my-first-mojo-project`. Use `--repo` for another place. Nothing is written
into either repository.

Blocks that differ on purpose are listed in `tools/check_code.toml`, each with
a reason. An entry that is no longer needed is reported, too.

Exit code: 0 if the book agrees with reality, 1 if not, 2 if the script cannot
do its work (e.g., the example repository is missing).
"""

from __future__ import annotations

import argparse
import difflib
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import textwrap
import tomllib
import unicodedata
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass, field
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BOOK = ROOT / "src" / "miji"
KNOWN_FILE = Path(__file__).with_suffix(".toml")

# Code whose output changes with each run: times, addresses, random numbers.
VOLATILE = re.compile(
    r"perf_counter|std\.time|import time|benchmark|random|unsafe_ptr|bitcast|Pointer\(to|\bid\("
)
INTERACTIVE = re.compile(r"\binput\(")
PATH_LINE = re.compile(r"#\s*(src/\S+\.(?:mojo|py))\s*$")
# The parts of a message that say what is wrong, without the place in the code.
MESSAGE = re.compile(
    r"((?:\berror|\bwarning|constraint failed|Assert Error"
    r"|Unhandled exception caught during execution|\b[A-Z]\w*(?:Error|Exception)): .+)$"
)
# These lines come with every program that fails, so they do not say anything.
GENERAL = re.compile(
    r"execution (exited with a non-zero result|crashed)|function instantiation failed"
    r"|failed to (parse the provided Mojo source module|run the pass manager)"
)
# A short example often does not use its variables. Other warnings matter, e.g.,
# for something deprecated. Their text can be anything.
HARMLESS = re.compile(r"never used|is unused")
OMITTED = re.compile(r"^(\.\.\.|# Omitting .*)$")


# ---------------------------------------------------------------- the book


@dataclass
class Block:
    """A block of Mojo or Python code, with what the book prints after it."""

    chapter: str
    line: int
    lang: str
    code: str
    marks: frozenset[str] = frozenset()
    path: str | None = None
    outputs: list[tuple[int, str]] = field(default_factory=list)
    consoles: list[tuple[int, str]] = field(default_factory=list)
    prose: list[str] = field(default_factory=list)  # the text of the section

    @property
    def where(self) -> str:
        return f"{self.chapter}:{self.line}"


def read_blocks(chapter: Path) -> list[Block]:
    """Returns the Mojo and Python blocks of one chapter."""
    lines = chapter.read_text(encoding="utf-8").split("\n")
    name = chapter.relative_to(BOOK).as_posix()
    blocks: list[Block] = []
    last: dict[str, Block] = {}  # the latest block of each language
    latest: Block | None = None
    prose: list[str] = []
    i = 0
    while i < len(lines):
        opening = re.match(r"^(\s*)(`{3,})(.*)$", lines[i])
        if not opening:
            # An output belongs to code in the same section.
            if re.match(r"^#{1,6} ", lines[i]):
                last, latest, prose = {}, None, []
            prose.append(re.sub(r"\s+", " ", lines[i]))
            i += 1
            continue
        indent, fence, info = opening.groups()
        end = i + 1
        while end < len(lines) and lines[end].strip() != fence:
            end += 1
        code = "\n".join(
            l[len(indent):] if l.startswith(indent) else l for l in lines[i + 1 : end]
        )
        words = info.split()
        kind = words[0] if words else ""
        if kind in ("mojo", "python"):
            first = PATH_LINE.match(code.split("\n", 1)[0])
            latest = Block(name, i + 1, kind, code, frozenset(words[1:]))
            latest.path = first.group(1) if first else None
            latest.prose = prose
            last[kind] = latest
            blocks.append(latest)
        elif kind == "output":
            owner = last.get(words[1]) if len(words) > 1 else latest
            if owner:
                owner.outputs.append((i + 1, code))
        elif kind in ("console", "txt", "sh"):
            # After a group with Mojo and Python, it can belong to either.
            for owner in last.values():
                owner.consoles.append((i + 1, code))
        i = end + 1
    return blocks


# ------------------------------------------------------------- comparisons


def code_lines(text: str) -> list[str]:
    """Returns the lines of code without blank lines and the line with the path."""
    lines = [l.rstrip() for l in text.split("\n")]
    return [l for l in lines if l and l != "# %%" and not PATH_LINE.match(l)]


def is_part(book: list[str], real: list[str]) -> bool:
    """Checks if a file contains these lines, maybe with more indentation."""
    # The book may put a comment of its own above the part.
    while len(book) > 1 and book[0].startswith("#"):
        book = book[1:]
    flat = lambda lines: textwrap.dedent("\n".join(lines))
    wanted, n = flat(book), len(book)
    first = book[0].strip() if book else ""
    return any(
        real[i].strip() == first and flat(real[i : i + n]) == wanted
        for i in range(len(real) - n + 1)
    )


def find_in_files(block: Block, files: dict[str, list[str]]) -> str | None:
    """Returns the example file that contains a fragment of at least three lines."""
    book = code_lines(block.code)
    if len(book) < 3:
        return None
    suffix = ".mojo" if block.lang == "mojo" else ".py"
    return next((f for f, real in files.items() if f.endswith(suffix) and is_part(book, real)), None)


def compare_with_file(block: Block, repo: Path) -> tuple[str, str]:
    """Returns (status, details) for a block that names a file."""
    file = repo / block.path
    if not file.exists():
        return "missing", f"the example repository has no {block.path}"
    book, real = code_lines(block.code), code_lines(file.read_text(encoding="utf-8"))
    if book == real:
        return "same", ""
    if is_part(book, real):
        return "part", ""
    diff = list(difflib.unified_diff(book, real, "book", "file", n=0, lineterm=""))[2:]
    return "different", "\n".join(diff)


def tidy(text: str, volatile: bool = False) -> list[str]:
    """Returns the lines of an output without differences that do not matter."""
    lines = []
    for line in unicodedata.normalize("NFC", text).split("\n"):
        line = re.sub(r"\s+", " ", line).strip()
        line = re.sub(r"0x[0-9a-fA-F]+", "0x#", line)
        if volatile:
            line = re.sub(r"\d+(?:\.\d+)?(?:e[-+]?\d+)?", "#", line)
        if line:
            lines.append(line)
    return lines


def output_agrees(expected: list[str], real: list[str]) -> bool:
    """Compares two outputs. A line `...` in the book stands for any lines."""
    for i, line in enumerate(expected):
        if OMITTED.match(line):
            rest = expected[i + 1 :]
            return real[:i] == expected[:i] and any(
                output_agrees(rest, real[k:]) for k in range(i, len(real) + 1)
            )
    return expected == real


def messages(text: str) -> list[str]:
    """Returns the error messages and warnings in a text."""
    found = [MESSAGE.search(line) for line in tidy(text)]
    return [m.group(1) for m in found if m and not GENERAL.search(m.group(1))]


# ------------------------------------------------------------- running code


@dataclass
class Run:
    code: int | str
    out: str = ""
    err: str = ""


def wrap(code: str) -> str:
    """Puts a Mojo block without `main()` into a program."""
    top = re.compile(r"(def|struct|trait|enum|comptime|from|import|@|#|\)|\]|\"\"\")")
    lines = code.split("\n")
    if all(not l.strip() or l[0].isspace() or top.match(l) for l in lines):
        return code + "\n\ndef main():\n    pass\n"
    imports = [l for l in lines if re.match(r"(from|import) ", l)]
    body = [l for l in lines if l not in imports]
    return "\n".join([*imports, "def main() raises:", *("    " + l for l in body)]) + "\n"


def run(block: Block, use_file: bool, args) -> Run:
    """Runs a block in a temporary folder, or the file that it shows."""
    is_mojo = block.lang == "mojo"
    with tempfile.TemporaryDirectory(prefix="miji-") as folder:
        file = Path(folder) / ("block.mojo" if is_mojo else "block.py")
        command = ["mojo", "run"] if is_mojo else [args.python]
        if INTERACTIVE.search(block.code):
            # Nobody is there to type something, so only compile it.
            command = ["mojo", "build", "--emit=object", "-o", os.devnull]
        if use_file:
            file = args.repo / block.path
        else:
            code = block.code if has_main(block.code) or not is_mojo else wrap(block.code)
            file.write_text(code + "\n", encoding="utf-8")
            if block.path and is_mojo:
                command += ["-I", str((args.repo / block.path).parent)]
        try:
            done = subprocess.run(
                command + [str(file)],
                cwd=args.repo if use_file else folder,
                env=os.environ | {"PYTHONDONTWRITEBYTECODE": "1"},
                stdin=subprocess.DEVNULL,
                capture_output=True,
                text=True,
                timeout=args.timeout,
            )
        except subprocess.TimeoutExpired:
            return Run("timeout")
        return Run(done.returncode, done.stdout, done.stderr)


def has_main(code: str) -> bool:
    return re.search(r"^def main\(", code, re.M) is not None


def judge(block: Block, use_file: bool, result: Run) -> tuple[str, str]:
    """Returns (status, details) for a block that was run."""
    if result.code == "timeout":
        return "slow", "it did not finish in time"
    volatile = VOLATILE.search(block.code) is not None
    texts = [text for _, text in block.outputs + block.consoles]
    # One list of messages for each text, without those of the other language.
    is_python = lambda m: re.match(r"\w+(Error|Exception): ", m) is not None
    shown = [[m for m in messages(t) if is_python(m) == (block.lang == "python")] for t in texts]
    shown = [one for one in shown if one]
    real = messages(result.err + "\n" + result.out)
    agrees = any(all(m in real for m in one) for one in shown)
    # The text can also quote a message, e.g., "you will get `error: ...`".
    prose = " ".join(block.prose)
    quoted = [m for m in real if m in prose or m.partition(": ")[2] in prose]
    compare = lambda: (
        "book:\n  " + "\n  ".join(m for one in shown[:3] for m in one[:3])
        + "\nreal:\n  " + "\n  ".join(real[:4])
    )

    if result.code != 0:
        complete = has_main(block.code) or use_file or (block.lang == "python" and block.outputs)
        if agrees or any(not m.startswith("warning: ") for m in quoted):
            return "fails as shown", ""
        if "fails" in block.marks:
            return ("message", compare()) if shown else ("fails as marked", "")
        if not complete:
            return "fragment", "\n".join(real[:2])
        if shown:
            return "message", compare()
        return "fails", "\n".join(real[:4] or tidy(result.err)[-2:])

    if "fails" in block.marks:
        return "works", ""
    if INTERACTIVE.search(block.code):
        return "compiled", ""
    new = [m for m in real if m.startswith("warning: ") and not HARMLESS.search(m)]
    new = [m for m in new if m not in quoted and not any(m in one for one in shown)]
    if new:
        return "warning", "\n".join(new[:3])

    if block.outputs:
        got = tidy(result.out, volatile)
        # Some programs print in several steps, with one output block for each.
        whole = tidy("\n".join(text for _, text in block.outputs), volatile)
        single = [tidy(text, volatile) for _, text in block.outputs]
        with_warnings = tidy(result.err + "\n" + result.out, volatile)
        if output_agrees(whole, with_warnings) or any(
            output_agrees(one, got) for one in [whole, *single]
        ):
            return "ok", ""
        diff = difflib.unified_diff(whole, got, "book", "real", n=0, lineterm="")
        return "output", "\n".join(list(diff)[2:])
    if agrees:
        return "ok", ""
    if shown:
        # Often the text says: "if you write ... instead, you get this error".
        return "unconfirmed", compare()
    got = tidy(result.out, volatile)
    if got and any(output_agrees(tidy(t, volatile), got) for t in texts):
        return "ok", ""
    return "runs", ""


# ------------------------------------------------------------ the main part

PROBLEMS = {
    "missing": "names a file that does not exist",
    "different": "differs from the file that it names",
    "fails": "does not run, and the book does not say so",
    "works": "is marked with `fails`, but it runs",
    "message": "gives another message than the book prints",
    "output": "prints something else than the book",
    "warning": "gives a warning that the book does not print",
}
NOTES = {
    "ok": "run, and the output is the same as in the book",
    "fails as shown": "fails with the message that the book prints",
    "fails as marked": "fails, as it is marked with `fails`",
    "runs": "run without an error, but the book prints no output",
    "compiled": "only compiled, because it waits for input",
    "same": "the same as the file",
    "part": "a part of the file",
    "excerpt": "a fragment with the same lines as an example file",
    "known": "different on purpose (see check_code.toml)",
    "unconfirmed": "run, but the message below it belongs to other code",
    "fragment": "NOT CHECKED: a fragment that cannot run on its own",
    "norun": "NOT CHECKED: marked with `norun`",
    "input": "NOT CHECKED: a Python program that waits for input",
    "slow": "NOT CHECKED: did not finish in time",
}


def load_known() -> list[dict]:
    if not KNOWN_FILE.exists():
        return []
    entries = tomllib.loads(KNOWN_FILE.read_text(encoding="utf-8")).get("known", [])
    for entry in entries:
        entry["used"] = False
        missing = {"chapter", "code", "problem", "reason"} - entry.keys()
        if missing:
            sys.exit(f"{KNOWN_FILE.name}: an entry lacks {', '.join(sorted(missing))}")
    return entries


def is_known(block: Block, status: str, known: list[dict]) -> bool:
    for entry in known:
        if (
            entry["chapter"] == block.chapter
            and entry["problem"] == status
            and entry["code"] in block.code
        ):
            entry["used"] = True
            return True
    return False


def enter_environment(args) -> None:
    """Starts the script again inside the pixi environment, if Mojo is not there."""
    if shutil.which("mojo") or args.files_only:
        return
    if os.environ.get("MIJI_CHECK") or not shutil.which("pixi"):
        sys.exit("Neither `mojo` nor `pixi` can be found.")
    os.environ["MIJI_CHECK"] = "1"
    manifest = str(args.repo / "pixi.toml")
    os.execvp("pixi", ["pixi", "run", "-q", "--manifest-path", manifest, "python", *sys.argv])


def parse_arguments():
    parser = argparse.ArgumentParser(
        description="Check the code blocks of the Miji against reality.",
        epilog="See the top of the script for more details.",
    )
    parser.add_argument("chapters", nargs="*", help="files or folders in src/miji")
    parser.add_argument("--repo", type=Path, default=ROOT.parent / "my-first-mojo-project")
    parser.add_argument("--files-only", action="store_true", help="do not run any code")
    parser.add_argument("--python", default="python", help="the Python to use")
    parser.add_argument("--jobs", "-j", type=int, default=max(1, (os.cpu_count() or 2) // 2))
    parser.add_argument("--timeout", type=int, default=60, help="seconds for each block")
    parser.add_argument("--save", type=Path, help="write the results to a JSON file")
    parser.add_argument("--compare", type=Path, help="show what changed since a saved run")
    parser.add_argument("-v", "--verbose", action="store_true", help="list every block")
    args = parser.parse_args()
    args.repo = args.repo.resolve()
    return args


def find_chapters(names: list[str]) -> list[Path]:
    if not names:
        return sorted(BOOK.rglob("*.md"))
    chapters: list[Path] = []
    for name in names:
        path = BOOK / name
        if path.is_dir():
            chapters += sorted(path.rglob("*.md"))
        elif path.is_file():
            chapters.append(path)
        else:
            sys.exit(f"There is no chapter or folder {name} in {BOOK}")
    return chapters


def main() -> int:
    args = parse_arguments()
    if not (args.repo / "src").is_dir():
        print(f"The example repository is not in {args.repo}. Use --repo.")
        return 2
    enter_environment(args)

    known = load_known()
    chapters = find_chapters(args.chapters)
    blocks = [b for chapter in chapters for b in read_blocks(chapter)]
    findings: list[list[tuple[str, str]]] = [[] for _ in blocks]
    printed = [""] * len(blocks)
    files = {
        f.relative_to(args.repo).as_posix(): code_lines(f.read_text(encoding="utf-8"))
        for f in sorted((args.repo / "src").rglob("*"))
        if f.suffix in (".mojo", ".py")
    }

    def check(index: int) -> None:
        block = blocks[index]
        use_file = False
        if block.path:
            status, details = compare_with_file(block, args.repo)
            use_file = status in ("same", "part") and (
                block.lang == "python" or has_main((args.repo / block.path).read_text("utf-8"))
            )
            findings[index].append((status, details))
        if args.files_only:
            return
        if "norun" in block.marks:
            findings[index].append(("norun", ""))
        elif block.lang == "python" and INTERACTIVE.search(block.code):
            findings[index].append(("input", ""))
        else:
            result = run(block, use_file, args)
            status, details = judge(block, use_file, result)
            if status == "fragment" and (file := find_in_files(block, files)):
                status, details = "excerpt", file
            findings[index].append((status, details))
            if not VOLATILE.search(block.code):
                real = messages(result.err)[:1] + tidy(result.out)
                printed[index] = "\n".join(real)[:2000]

    with ThreadPoolExecutor(args.jobs) as pool:
        list(pool.map(check, range(len(blocks))))

    counts: dict[str, int] = {}
    problems = 0
    for index, block in enumerate(blocks):
        for k, (status, details) in enumerate(findings[index]):
            if status in PROBLEMS and is_known(block, status, known):
                findings[index][k] = (status, details) = ("known", "")
            counts[status] = counts.get(status, 0) + 1
            if status in PROBLEMS:
                problems += 1
                print(f"\nPROBLEM  {block.where}  This {block.lang} block {PROBLEMS[status]}.")
                print("    " + details.replace("\n", "\n    "))
            elif args.verbose:
                print(f"{status:15} {block.where}  {block.path or ''}")
                if details:
                    print("    " + details.replace("\n", "\n    "))

    print(f"\n{len(blocks)} blocks of Mojo and Python in {len(chapters)} files")
    for status, text in {**PROBLEMS, **NOTES}.items():
        if counts.get(status):
            mark = "!!" if status in PROBLEMS else "  "
            print(f" {mark} {counts[status]:4}  {text}")

    if not args.chapters and not args.files_only:
        for entry in known:
            if not entry["used"]:
                problems += 1
                print(f"\nPROBLEM  {KNOWN_FILE.name}: no longer needed: {entry['chapter']}, {entry['code']!r}")

    results: dict[str, list[str]] = {}
    for index, block in enumerate(blocks):
        key = f"{block.chapter} | {block.path or block.code.strip()[:80]}"
        while key in results:
            key += " (again)"
        results[key] = [*(status for status, _ in findings[index]), printed[index]]
    if args.compare:
        old = json.loads(args.compare.read_text(encoding="utf-8"))
        changed = [k for k in results if k in old and old[k] != results[k]]
        print(f"\n{len(changed)} blocks changed since {args.compare.name}")
        for key in changed:
            print(f"  {key!r}\n    old: {old[key]}\n    new: {results[key]}")
    if args.save:
        args.save.write_text(json.dumps(results, indent=1, ensure_ascii=False), encoding="utf-8")

    print("\nRESULT:", f"{problems} problem(s)" if problems else "OK")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
