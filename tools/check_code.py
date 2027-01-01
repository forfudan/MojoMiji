#!/usr/bin/env python3
"""Check the code blocks of the Miji.

This script runs the Mojo and Python code in the book and compares the results
with the outputs printed in the book. If a block starts with a path, for example,
`# src/basic/hello.mojo`, it is also compared with that file in the example
repository. To test the example files themselves, run `verify.sh` there.

Usage (Python 3.11 or later):

    python3 tools/check_code.py                    # the whole book
    python3 tools/check_code.py basic/control.md   # one chapter
    python3 tools/check_code.py basic apply        # two parts
    python3 tools/check_code.py --files-only       # only compare with the files

The example repository should be next to this one (`../my-first-mojo-project`).
Otherwise, set the path with `--repo`. If `mojo` is not on the PATH, the pixi
environment of the example repository is used.

If a block does not compile or raises an error, the message should be in the same
section of the book. Otherwise, mark the block with `fails`. The marks are not
shown on the website:

    ```mojo fails      the code does not run
    ```mojo nocheck    do not run the code, e.g., because of an infinite loop

The marks `run` and `norun` are for the Run button of the website and have no
effect here.

A block without `main()` is put into a `main()` before it is run. Some blocks are
fragments that cannot run on their own. They are counted as "not checked". Use
`-v` to list them.

To see what changes with a new version of Mojo, save the results before the
update and compare them afterwards:

    python3 tools/check_code.py --save old.json
    python3 tools/check_code.py --compare old.json

Some blocks differ from the files on purpose. They are listed in
`tools/check_code.toml`.

The exit code is 0 if there are no problems, 1 if there are some, and 2 if the
script cannot run, e.g., because the example repository is missing.
"""

from __future__ import annotations

import argparse
import difflib
import hashlib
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
from typing import NoReturn

ROOT = Path(__file__).resolve().parent.parent
BOOK = ROOT / "src" / "miji"
KNOWN_FILE = Path(__file__).with_suffix(".toml")

MARKS = {"fails", "nocheck", "run", "norun"}
PATH_LINE = re.compile(r"#\s*(src/\S+\.(?:mojo|py))\s*$")
INTERACTIVE = re.compile(r"\binput\(")
# The output of such code changes with each run (time, address, random number).
VOLATILE = re.compile(
    r"perf_counter|std\.time|import time|benchmark|random|unsafe_|Pointer\(to|\bid\("
)
# The text of an error or a warning, without the file name and the line number.
MESSAGE = re.compile(
    r"((?:\berror|\bwarning|constraint failed|Assert Error"
    r"|Unhandled exception caught during execution|\b[A-Z]\w*(?:Error|Exception)): .+)$"
)
# General messages that are printed for every failed program.
GENERAL = re.compile(
    r"execution (exited with a non-zero result|crashed)|function instantiation failed"
    r"|failed to (parse the provided Mojo source module|run the pass manager)"
)
# Unused variables are normal in short examples.
HARMLESS = re.compile(r"never used|is unused")
OMITTED = re.compile(r"^(\.\.\.|# Omitting .*)$")

PROBLEMS = {
    "missing": "names a file that does not exist",
    "different": "differs from the file that it names",
    "fails": "does not run, and the book does not say so",
    "works": "runs, although the book says that it fails",
    "message": "gives another message than the book prints",
    "output": "prints something else than the book",
    "warning": "gives a warning that the book does not print",
    "slow": "does not finish in time (use `nocheck` if this is expected)",
}
NOTES = {
    "ok": "run, and the output is the same as in the book",
    "ok, numbers vary": "run, and only numbers differ, e.g., a time or an address",
    "fails as shown": "fails with the message that the book prints",
    "fails as marked": "fails, as it is marked with `fails`",
    "runs": "run without an error, but there was no output to compare",
    "runs, text differs": "run, but the text below it is different from the output",
    "compiled": "only compiled, because it waits for input",
    "same": "the same as the file",
    "part": "a part of the file",
    "excerpt": "a fragment with the same lines as an example file",
    "known": "different on purpose (see check_code.toml)",
    "fragment": "not checked: a fragment that cannot run on its own",
    "fragment, message": "not checked: a fragment, and the book prints a message for it",
    "nocheck": "not checked: marked with `nocheck`",
    "input": "not checked: a Python program that waits for input",
}


def stop(message: str) -> NoReturn:
    """Prints a message and exits with code 2."""
    print(message, file=sys.stderr)
    raise SystemExit(2)


@dataclass
class Block:
    """A block of Mojo or Python code, and the outputs that follow it."""

    chapter: str
    line: int
    lang: str
    code: str
    marks: set[str]
    path: str | None = None
    outputs: list[str] = field(default_factory=list)  # ```output
    consoles: list[str] = field(default_factory=list)  # ```console, txt, or sh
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
        opening = re.match(r"^(\s*)(`{3,})(\w*)(.*)$", lines[i])
        if not opening:
            # Outputs belong to the code in the same section.
            if re.match(r"^#{1,6} ", lines[i]):
                last, latest, prose = {}, None, []
            prose.append(re.sub(r"\s+", " ", lines[i]))
            i += 1
            continue
        indent, fence, kind, info = opening.groups()
        end = i + 1
        while end < len(lines) and lines[end].strip() != fence:
            end += 1
        code = "\n".join(l.removeprefix(indent) for l in lines[i + 1 : end])
        where = f"{name}:{i + 1}"
        if kind in ("mojo", "python"):
            marks = set(re.sub(r"\[.*?\]|\{.*?\}|:\S+", "", info).split())
            if marks - MARKS:
                stop(f"{where}: unknown mark {', '.join(sorted(marks - MARKS))}")
            first = PATH_LINE.match(code.split("\n", 1)[0])
            path = first.group(1) if first else None
            latest = last[kind] = Block(name, i + 1, kind, code, marks, path, prose=prose)
            blocks.append(latest)
        elif kind == "output":
            owner = last.get(info.strip()) if info.strip() else latest
            if owner:
                owner.outputs.append(code)
            elif info.strip() in ("", "mojo", "python"):
                stop(f"{where}: there is no code for this output in the section")
        elif kind in ("console", "txt", "sh"):
            # It can belong to the Mojo code or to the Python code.
            for owner in last.values():
                owner.consoles.append(code)
        i = end + 1
    return blocks


def code_lines(text: str) -> list[str]:
    """Returns the lines of code without blank lines and the line with the path."""
    lines = [l.rstrip() for l in text.split("\n")]
    return [l for l in lines if l and l != "# %%" and not PATH_LINE.match(l)]


def is_part(book: list[str], real: list[str]) -> bool:
    """Checks if a file contains these lines, maybe with more indentation."""
    # Skip the comments at the top, which may only be in the book.
    while book and book[0].startswith("#"):
        book = book[1:]
    if not book:
        return False
    flat = lambda lines: textwrap.dedent("\n".join(lines))
    wanted, n = flat(book), len(book)
    return any(
        real[i].strip() == book[0].strip() and flat(real[i : i + n]) == wanted
        for i in range(len(real) - n + 1)
    )


def compare_with_file(block: Block, repo: Path) -> tuple[str, str]:
    """Returns (status, details) for a block that names a file."""
    file = repo / block.path
    if not file.exists():
        return "missing", f"the example repository has no {block.path}"
    text = file.read_text(encoding="utf-8")
    header = PATH_LINE.match(text.split("\n", 1)[0])
    if header and header.group(1) != block.path:
        return "different", f"the first line of the file names {header.group(1)}"
    book, real = code_lines(block.code), code_lines(text)
    if book == real:
        return "same", ""
    if is_part(book, real):
        return "part", ""
    return "different", show_diff(book, real, "file")


def find_in_files(block: Block, files: dict[str, list[str]]) -> str | None:
    """Returns the example file that contains a fragment of at least three lines."""
    book = code_lines(block.code)
    if len(book) < 3:
        return None
    suffix = ".mojo" if block.lang == "mojo" else ".py"
    return next((f for f, real in files.items() if f.endswith(suffix) and is_part(book, real)), None)


def tidy(text: str, hide_numbers: bool = False) -> list[str]:
    """Returns the lines of an output with normalized spaces and addresses."""
    lines = []
    for line in unicodedata.normalize("NFC", text).split("\n"):
        line = re.sub(r"\s+", " ", line).strip()
        line = re.sub(r"0x[0-9a-fA-F]+", "0x#", line)
        if hide_numbers:
            line = re.sub(r"\d+(?:\.\d+)?(?:e[-+]?\d+)?", "#", line)
        if line:
            lines.append(line)
    return lines


def messages(text: str) -> list[str]:
    """Returns the error messages and warnings in a text."""
    found = [MESSAGE.search(line) for line in tidy(text)]
    return [m.group(1) for m in found if m and not GENERAL.search(m.group(1))]


def is_warning(message: str) -> bool:
    return message.startswith("warning: ")


def output_agrees(expected: list[str], real: list[str]) -> bool:
    """Compares two outputs. `...` in the book matches any lines."""
    for i, line in enumerate(expected):
        if OMITTED.match(line):
            rest = expected[i + 1 :]
            return real[:i] == expected[:i] and any(
                output_agrees(rest, real[k:]) for k in range(i, len(real) + 1)
            )
    return expected == real


def show_diff(book: list[str], real: list[str], name: str = "real") -> str:
    diff = list(difflib.unified_diff(book, real, n=0, lineterm=""))[2:]
    return "\n".join([f"(- book, + {name})", *diff])


@dataclass
class Run:
    code: int = 0
    out: str = ""
    err: str = ""
    timed_out: bool = False


def without_comments(code: str) -> str:
    return re.sub(r"#.*", "", code)


def has_main(code: str) -> bool:
    return re.search(r"^(def|fn) main\(", code, re.M) is not None


def wrap(code: str) -> str:
    """Puts a Mojo block without `main()` into a program."""
    top = re.compile(r"(def|struct|trait|enum|comptime|from|import|@|#|\)|\]|\"\"\")")
    lines = code.split("\n")
    if all(not l.strip() or l[0].isspace() or top.match(l) for l in lines):
        return code + "\n\ndef main():\n    pass\n"
    imports = [l for l in lines if re.match(r"(from|import) ", l)]
    body = [l for l in lines if l not in imports]
    return "\n".join([*imports, "def main() raises:", *("    " + l for l in body)]) + "\n"


def run(block: Block, file: Path | None, args) -> Run:
    """Runs the file that a block shows, or the block in a temporary folder."""
    is_mojo = block.lang == "mojo"
    command = ["mojo", "run"] if is_mojo else [args.python]
    if is_mojo and INTERACTIVE.search(without_comments(block.code)):
        # The program waits for input, so only compile it.
        command = ["mojo", "build", "--emit=object", "-o", os.devnull]
    with tempfile.TemporaryDirectory(prefix="miji-") as folder:
        place = args.repo if file else folder
        if not file:
            file = Path(folder) / ("block.mojo" if is_mojo else "block.py")
            complete = has_main(block.code) or not is_mojo
            file.write_text(block.code + "\n" if complete else wrap(block.code), "utf-8")
            if block.path and is_mojo:
                command += ["-I", str((args.repo / block.path).parent)]
        try:
            done = subprocess.run(
                [*command, str(file)],
                cwd=place,
                env=os.environ | {"PYTHONDONTWRITEBYTECODE": "1"},
                stdin=subprocess.DEVNULL,
                capture_output=True,
                encoding="utf-8",
                errors="replace",
                timeout=args.timeout,
            )
        except subprocess.TimeoutExpired:
            return Run(timed_out=True)
        return Run(done.returncode, done.stdout, done.stderr)


def compare_output(book: str, source: str, result: Run) -> str | None:
    """Returns the status if the outputs are the same, otherwise `None`."""
    both = result.err + "\n" + result.out  # the book may also show a warning
    for hide, status in ((False, "ok"), (True, "ok, numbers vary")):
        if hide and not VOLATILE.search(without_comments(source)):
            break
        if any(output_agrees(tidy(book, hide), tidy(r, hide)) for r in (result.out, both)):
            return status
    return None


def judge(block: Block, source: str, result: Run) -> tuple[str, str]:
    """Returns (status, details) for a block. `source` is the code that was run."""
    if result.timed_out:
        return "slow", ""
    real = messages(result.err + "\n" + result.out)
    # The messages in the book, without those of the other language.
    is_python = lambda m: re.match(r"\w+(Error|Exception): ", m) is not None
    shown = []
    for text in block.outputs + block.consoles:
        found = [m for m in messages(text) if is_python(m) == (block.lang == "python")]
        if found:
            shown.append(found)
    # Messages can also be quoted in the text.
    prose = " ".join(block.prose)
    quoted = [m for m in real if m.removeprefix("error: ") in prose]
    known = [*quoted, *(m for found in shown for m in found)]

    if result.code != 0:
        return judge_failure(block, source, result, real, shown, quoted)
    if "fails" in block.marks:
        return "works", "it is marked with `fails`"
    new = [m for m in real if is_warning(m) and m not in known and not HARMLESS.search(m)]
    if new:
        return "warning", "\n".join(new[:3])
    if INTERACTIVE.search(without_comments(block.code)):
        return "compiled", ""

    wanted_errors = [m for found in shown for m in found if not is_warning(m) and m not in real]
    # If the output is correct, these errors may belong to a modified version of
    # the code that is discussed in the text. They are only listed with `-v`.
    not_seen = "\n".join(f"not seen: {m}" for m in wanted_errors[:3])
    if block.outputs:
        # The output of one program can be split into several blocks.
        book = "\n".join(block.outputs)
        if status := compare_output(book, source, result):
            return status, not_seen
        return "output", show_diff(tidy(book), tidy(result.out))
    if any(all(m in real for m in found) for found in shown):
        return "ok", not_seen
    if wanted_errors:
        return "works", "the book prints:\n  " + "\n  ".join(wanted_errors[:3])
    if block.consoles and tidy(result.out):
        for text in block.consoles:
            if status := compare_output(text, source, result):
                return status, ""
        return "runs, text differs", show_diff(tidy(block.consoles[0]), tidy(result.out))
    return "runs", ""


def judge_failure(
    block: Block, source: str, result: Run, real: list[str], shown: list[list[str]], quoted: list[str]
) -> tuple[str, str]:
    """Returns (status, details) for a block that fails."""
    errors = [m for m in real if not is_warning(m)] or tidy(result.err)[-2:]
    matching = [
        found for found in shown if all(m in real for m in found) and set(found) & set(errors)
    ]
    if matching or set(quoted) & set(errors):
        told = {m for found in matching for m in found} | set(quoted)
        # Also compare what is printed before the error.
        printed = tidy(result.out)
        for text in block.outputs + block.consoles:
            before = tidy(text)
            if matching and messages(text) in matching and not MESSAGE.search(before[0]):
                start = [l for l in before if not MESSAGE.search(l)][: len(printed)]
                if printed and start != printed:
                    return "output", show_diff(start, printed)
        return "fails as shown", "\n".join(f"also: {m}" for m in errors if m not in told)
    if "fails" in block.marks:
        return "fails as marked", "\n".join(errors[:3])
    complete = has_main(source) or block.lang == "python" or block.outputs
    if shown:
        details = "book:\n  " + "\n  ".join(m for found in shown[:3] for m in found[:3])
        details += "\nreal:\n  " + "\n  ".join(errors[:4])
        return ("message" if complete else "fragment, message"), details
    return ("fails" if complete else "fragment"), "\n".join(errors[:3])


def load_known() -> list[dict]:
    if not KNOWN_FILE.exists():
        return []
    entries = tomllib.loads(KNOWN_FILE.read_text(encoding="utf-8")).get("known", [])
    for entry in entries:
        entry["used"] = False
        missing = {"chapter", "code", "problem", "reason"} - entry.keys()
        if missing:
            stop(f"{KNOWN_FILE.name}: an entry lacks {', '.join(sorted(missing))}")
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


def parse_arguments() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    add = parser.add_argument
    add("chapters", nargs="*", help="files or folders in src/miji (default: all)")
    add("--repo", type=Path, default=ROOT.parent / "my-first-mojo-project", help="the example repository")
    add("--files-only", action="store_true", help="only compare with the files, do not run code")
    add("--python", default="python", help="the Python to use")
    add("--jobs", "-j", type=int, default=max(1, (os.cpu_count() or 2) // 2), help="blocks at the same time")
    add("--timeout", type=int, default=60, help="seconds for each block")
    add("--save", type=Path, metavar="FILE", help="write the results to a JSON file")
    add("--compare", type=Path, metavar="FILE", help="show what changed since a saved run")
    add("-v", "--verbose", action="store_true", help="list every block")
    args = parser.parse_args()
    args.repo = args.repo.resolve()
    if not (args.repo / "src").is_dir():
        stop(f"The example repository is not in {args.repo}. Use --repo.")
    if args.compare and not args.compare.is_file():
        stop(f"There is no file {args.compare}.")
    if args.save and not args.save.resolve().parent.is_dir():
        stop(f"There is no folder for {args.save}.")
    return args


def enter_environment(args) -> None:
    """Restarts the script in the pixi environment if `mojo` is not found."""
    if shutil.which("mojo") or args.files_only:
        return
    if os.environ.get("MIJI_CHECK") or not shutil.which("pixi"):
        stop("Neither `mojo` nor `pixi` can be found.")
    os.environ["MIJI_CHECK"] = "1"
    manifest = str(args.repo / "pixi.toml")
    command = ["pixi", "run", "-q", "--locked", "--manifest-path", manifest, "python"]
    os.execvp("pixi", [*command, *sys.argv])


def find_chapters(names: list[str]) -> list[Path]:
    if not names:
        return sorted(BOOK.rglob("*.md"))
    chapters: list[Path] = []
    for name in names:
        path = next((p for p in (BOOK / name, ROOT / name) if p.exists()), None)
        if path is None or not path.is_relative_to(BOOK):
            stop(f"There is no chapter or folder {name} in {BOOK}")
        chapters += sorted(path.rglob("*.md")) if path.is_dir() else [path]
    return chapters


@dataclass
class Result:
    block: Block
    findings: list[tuple[str, str]] = field(default_factory=list)  # (status, details)
    real: str = ""  # what the code printed, for --save


def check(block: Block, files: dict[str, list[str]], args) -> Result:
    """Checks one block."""
    result = Result(block)
    file, source = None, block.code
    if block.path:
        status, details = compare_with_file(block, args.repo)
        result.findings.append((status, details))
        if status in ("same", "part"):
            text = (args.repo / block.path).read_text(encoding="utf-8")
            if block.lang == "python" or has_main(text):
                file, source = args.repo / block.path, text
    if args.files_only:
        return result
    if "nocheck" in block.marks:
        result.findings.append(("nocheck", ""))
        return result
    if block.lang == "python" and INTERACTIVE.search(without_comments(block.code)):
        result.findings.append(("input", ""))
        return result
    done = run(block, file, args)
    status, details = judge(block, source, done)
    if status == "fragment" and (found := find_in_files(block, files)):
        status, details = "excerpt", found
    result.findings.append((status, details))
    hide = VOLATILE.search(without_comments(source)) is not None
    result.real = "\n".join(messages(done.err) + tidy(done.out, hide))[:4000]
    return result


def report(results: list[Result], known: list[dict], args) -> int:
    """Prints the problems and a summary. Returns the number of problems."""
    counts: dict[str, int] = {}
    problems = 0
    for result in results:
        block = result.block
        for k, (status, details) in enumerate(result.findings):
            if status in PROBLEMS and is_known(block, status, known):
                status, details = result.findings[k] = ("known", "")
            counts[status] = counts.get(status, 0) + 1
            if status in PROBLEMS:
                problems += 1
                print(f"\nPROBLEM  {block.where}  This {block.lang} block {PROBLEMS[status]}.")
            elif args.verbose:
                print(f"{status:18} {block.where}  {block.path or ''}")
            else:
                continue
            if details:
                print(textwrap.indent(details, "    "))

    chapters = len({result.block.chapter for result in results})
    print(f"\n{len(results)} blocks of Mojo and Python in {chapters} chapters")
    for status, text in (PROBLEMS | NOTES).items():
        if status in counts:
            print(f" {'!!' if status in PROBLEMS else '  '} {counts[status]:4}  {text}")

    if not args.chapters and not args.files_only:
        for entry in known:
            if not entry["used"]:
                problems += 1
                print(f"\nPROBLEM  {KNOWN_FILE.name}: no longer needed: {entry['chapter']}, {entry['code']!r}")
    return problems


def to_record(results: list[Result], version: str) -> dict:
    """Returns the results as a dictionary for `--save` and `--compare`."""
    blocks: dict[str, dict] = {}
    for result in results:
        block = result.block
        key = f"{block.chapter} | {block.path or block.code.strip().splitlines()[0][:70]}"
        digest = hashlib.sha256(block.code.encode()).hexdigest()[:8]
        key += f" | {digest}"  # changed code is a new block
        while key in blocks:
            key += " (again)"
        status = ", ".join(status for status, _ in result.findings)
        blocks[key] = {"line": block.line, "status": status, "real": result.real}
    return {"mojo": version, "blocks": blocks}


def compare_runs(old: dict, new: dict, chapters: set[str]) -> None:
    """Prints the blocks that behave differently in two runs."""
    before = {k: v for k, v in old["blocks"].items() if k.split(" | ")[0] in chapters}
    after = new["blocks"]
    both = [k for k in after if k in before]
    changed = [k for k in both if any(before[k][x] != after[k][x] for x in ("status", "real"))]
    print(f"\n{len(changed)} of {len(both)} blocks behave differently than with {old['mojo']}")
    if len(both) < max(len(before), len(after)):
        print(
            f"(Not compared, because their code is not in both runs: {len(after) - len(both)}"
            f" blocks of this run and {len(before) - len(both)} of the old one.)"
        )
    for key in changed:
        chapter, name, _ = key.split(" | ", 2)
        a, b = before[key], after[key]
        print(f"\n  {chapter}:{b['line']}  {name}\n    {a['status']} -> {b['status']}")
        if a["real"] != b["real"]:
            diff = difflib.unified_diff(a["real"].split("\n"), b["real"].split("\n"), n=0, lineterm="")
            print(textwrap.indent("\n".join(list(diff)[2:]), "    "))


def main() -> int:
    args = parse_arguments()
    enter_environment(args)
    version = "no Mojo"
    if not args.files_only:
        version = subprocess.run(["mojo", "--version"], capture_output=True, text=True).stdout.strip()
        print(f"{version} ({shutil.which('mojo')})")

    known = load_known()
    chapters = find_chapters(args.chapters)
    blocks = [block for chapter in chapters for block in read_blocks(chapter)]
    files = {
        f.relative_to(args.repo).as_posix(): code_lines(f.read_text(encoding="utf-8"))
        for f in sorted((args.repo / "src").rglob("*"))
        if f.suffix in (".mojo", ".py")
    }
    with ThreadPoolExecutor(args.jobs) as pool:
        results = list(pool.map(lambda block: check(block, files, args), blocks))

    problems = report(results, known, args)
    record = to_record(results, version)
    if args.compare:
        old = json.loads(args.compare.read_text(encoding="utf-8"))
        compare_runs(old, record, {c.relative_to(BOOK).as_posix() for c in chapters})
    if args.save:
        args.save.write_text(json.dumps(record, indent=1, ensure_ascii=False), encoding="utf-8")
    print("\nRESULT:", f"{problems} problem(s)" if problems else "OK")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
