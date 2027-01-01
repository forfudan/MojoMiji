"""Make decimo-core.json, the part of decimo that the Run button sends.

Usage: python3 tools/decimo_core.py <folder of decimo>

Compiler Explorer has no decimo and stops a compilation after 20 seconds. So we
send it a small copy together with the reader's code. It has only the core of
BigInt and only the simple algorithms. Run this again for a new decimo or Mojo.
"""

import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

MOJO = "1.3.0"
HERE = Path(__file__).parent
OUTPUT = HERE.parent / "src/.vitepress/theme/decimo-core.json"
FILES = """bigint/arithmetics bigint/bigint bigint/comparison errors str traits
utility word_list""".split()

# What a reader can use. The functions behind these are found by the script.
KEEP = """__init__ __add__ __sub__ __mul__ __truediv__ __floordiv__ __mod__ __pow__
__divmod__ __neg__ __pos__ __abs__ __bool__ __int__ __eq__ __ne__ __lt__ __le__
__gt__ __ge__ __iadd__ __isub__ __imul__ __ifloordiv__ __imod__ __radd__
__rsub__ __rmul__ __rfloordiv__ __rmod__ __lshift__ __rshift__ write_to
write_repr_to copy truncate_divide truncate_modulo number_of_digits is_zero
is_negative zero one from_string BInt""".split()

# Functions that mention these are left out.
DROP = re.compile(
    r"\b(BigUInt|biguint\w*|RoundingMode|Rootable|ChineseNumeralStyle"
    r"|decimo_chinese|__float__|__hash__|base: Int\)"
    r"|bigint_(ntt|bytes|random|special|number_theory|radix|bitwise|exponential))"
)


def simplify(text: str) -> str:
    """Remove the docstrings, the comments, and the algorithms for large numbers."""
    text = re.sub(r'(?ms)^[ \t]*r?""".*?"""[ \t]*\n', "", text)
    lines = [l.rstrip() for l in text.split("\n")]
    text = "\n".join(l for l in lines if l and not l.lstrip().startswith("#")) + "\n"
    for old, new in [
        # Multiply: always the schoolbook algorithm.
        (
            r"(?m)^(?:    var len_max = [^\n]*\n)?    if (?:len_max|n) <= CUTOFF_KARATSUBA\w*:\n"
            r"        (return \w+_schoolbook\([^\n]*\))\n(?:(?: {4}|[)\]])[^\n]*\n)*",
            r"    \1\n",
        ),
        # Divide: always Knuth's algorithm D.
        (r"    if len_b > CUTOFF_BURNIKEL_ZIEGLER:\n        return [^\n]*\n", ""),
        # From and to a string: always the simple way.
        (
            r"(?m)^        if \w+ <= _DC_(?:FROM|TO)_STR_ENTRY_THRESHOLD:\n"
            r"    ( +[^\n]*\n)        else:\n(?: {12}[^\n]*\n)+",
            r"\1",
        ),
        (
            r"self\.to_biguint\(\)\.number_of_digits\(\)",
            "self.to_string().byte_length() - Int(self.sign)",
        ),
        (r"(?m)^    (Rootable|FloatableRaising|Hashable),\n|, Rootable\b", ""),
    ]:
        text = re.sub(old, new, text)
    return text


def blocks(text: str) -> list[str]:
    """Split into functions, constants, imports, and single lines."""
    lines, result, i = text.split("\n"), [], 0
    while i < len(lines):
        indent = len(lines[i]) - len(lines[i].lstrip())
        end = i + 1
        if re.match(r"(    )?(@|def |comptime |from |import )", lines[i]):
            while lines[end - 1].lstrip().startswith("@"):
                end += 1
            while end < len(lines) and re.match(
                rf" {{{indent + 1}}}|\s*[)\]]", lines[end]
            ):
                end += 1
        result.append("\n".join(lines[i:end]))
        i = end
    return result


def name_of(block: str) -> str | None:
    found = re.match(r"(?:\s*@[^\n]*\n)*\s*(?:def|comptime) (\w+)", block)
    return found[1] if found else None


def cut(folder: Path) -> dict[str, str]:
    """Keep what is needed for KEEP."""
    code = {}
    for file in FILES:
        text = (folder / "src/decimo" / f"{file}.mojo").read_text(encoding="utf-8")
        code[file] = [b for b in blocks(simplify(text)) if not DROP.search(b)]

    words = lambda block: set(re.findall(r"\w+", re.sub(r'"[^"\n]*"', "", block)))
    needed = set(KEEP)
    rest = []
    for file, parts in code.items():
        for block in parts:
            name = name_of(block)
            if name and not (name.startswith("__") and file != "bigint/bigint"):
                rest.append(block)
            else:
                needed |= words(block)
    kept = True
    while kept:
        kept = [b for b in rest if name_of(b) in needed]
        rest = [b for b in rest if name_of(b) not in needed]
        for block in kept:
            needed |= words(block)
    unused = set(rest)

    head = "# From Decimo (https://github.com/forfudan/decimo), Apache License 2.0\n"
    result = {
        "decimo/__init__.mojo": head + "from .bigint.bigint import BigInt, BInt\n",
        "decimo/bigint/__init__.mojo": head,
    }
    for file, parts in code.items():
        text = "\n".join(b for b in parts if b not in unused)
        result[f"decimo/{file}.mojo"] = head + text + "\n"
    return result


def run(folder: Path) -> subprocess.CompletedProcess:
    """Run the test program, with a Mojo that has no decimo installed."""
    command = ["pixi", "exec", "-c", "https://conda.modular.com/max", "-c", "conda-forge"]
    command += ["-s", f"mojo=={MOJO}", "mojo", "run", "-I", str(folder)]
    return subprocess.run(
        [*command, str(HERE / "decimo_core.mojo")], capture_output=True, text=True
    )


def main() -> int:
    if len(sys.argv) != 2:
        print(__doc__)
        return 2
    folder = Path(sys.argv[1])
    files = cut(folder)
    with tempfile.TemporaryDirectory() as temp:
        for name, text in files.items():
            path = Path(temp, name)
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(text, encoding="utf-8")
        small, full = run(Path(temp)), run(folder / "src")
    print(small.stderr, end="")
    if full.returncode or small.stdout != full.stdout:
        print("FAILED: the small decimo does not print the same as the full one")
        return 1
    data = [{"filename": name, "contents": text} for name, text in files.items()]
    OUTPUT.write_text(json.dumps(data, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"OK: {OUTPUT.name}, {OUTPUT.stat().st_size / 1000:.0f} kB")
    return 0


if __name__ == "__main__":
    sys.exit(main())
