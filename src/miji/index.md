---
description: "A free online Mojo book and tutorial for Python users, with examples you can edit and run, comparisons with Python and Rust, and diagrams of the memory layout."
title: "Mojo Miji: free Mojo book and tutorial for Python users"
titleTemplate: false
layout: doc
nav: false
---

# Mojo Miji - A Guide to Mojo Programming Language from A Pythonista's Perspective

by [***Yuhao Zhu (朱宇浩)***](https://zhuyuhao.com)

This Miji is a free online book and tutorial that teaches Mojo to Python users, from your first program to ownership, compile-time programming, and small projects. It has many examples and comparisons with Python, and you can edit and run most of the Mojo code on the page. It also has diagrams of the memory layout and some comparisons with Rust.

If you are new to Mojo, start with the [Introduction](./intro) or go straight to [installing Mojo](./start/pixi). If you first want to see what Mojo looks like, run [the example below](#a-first-look-at-mojo). If you do not want to read everything, see [How to read this Miji](./guide).

This Miji is compatible with Mojo v1.3.0 (2026-12-17). The example programs are in [their own GitHub repository](https://github.com/forfudan/my-first-mojo-project).

## Table of contents

- [INTRODUCTION](./intro)
- [HOW TO READ THIS MIJI](./guide)
- [PART I: START WITH MOJO](./start/start)
  - [1 Install pixi and extension](./start/pixi)
  - [2 Initiate Mojo project](./start/project) (Install Mojo compiler)
  - [3 My first Mojo program](./start/hello) (Hello, world!)
- [PART II: MOVE INTO MOJO](./move/move)
  - [4 Convert Python code into Mojo](./move/examples) (Four examples)
  - [5 Things that are in common](./move/common)
  - [6 Things that are different](./move/different)
- [PART III: BASIC MOJO](./basic/basic)
  - [7 Variables](./basic/variables)
  - [8 Data types - basic](./basic/types) (Int, float, bool, etc.)
  - [9 Copy and move](./basic/copy)
  - [10 Data types - composite](./basic/composite) (List and array)
  - [11 Data types - dict, set, tuple](./basic/collections)
  - [12 Data type - string](./basic/string) (Similar to `str` in Python)
  - [13 Literals and type inference](./basic/literal)
  - [14 Functions](./basic/functions)
  - [15 Functions - mutability](./basic/modifiers) (May a function change your variable?)
  - [16 Operators and assignment expressions](./basic/operators)
  - [17 Control flows](./basic/control) (Loops and conditionals)
  - [18 Error handling and raises](./basic/errors) (Exceptions in Python)
  - [19 Structs](./basic/structs) (Similar to classes in Python)
  - [20 Pattern matching](./basic/matching) (`match` and `case`)
  - [21 Enums and unions](./basic/enums)
  - [22 Modules and packages](./basic/packages) (And how to test them)
  <!-- [Docstrings](./basic/docstrings) (Documenting your code) -->
  - [23 Read and write files](./basic/files)
  - [24 Use Python in Mojo](./basic/py4mojo)
- [PART IV: APPLY MOJO](./apply/apply)
  - [25 Weiqi in Mojo](./apply/weiqi) (A game for two players, also known as Go)
  - [26 Calendar app in Mojo](./apply/calendar)
  - [27 Use Mojo in Python](./advanced/mojo4py)
- [PART V: ADVANCED MOJO](./advanced/advanced)
  - [28 Structs - special methods](./basic/iteration) (Your own structs in `for` and `with`, and how they are copied)
  - [29 Parameterization](./advanced/parameterization)
  - [30 Data type - SIMD](./advanced/simd)
  - [31 Compile-time programming](./advanced/comptime) (The `comptime` keyword)
  - [32 Generic and traits](./advanced/generic)
  - [33 Functions as arguments](./advanced/function-arguments)
  - [34 Ownership](./advanced/ownership)
  - [35 References and pointers](./advanced/references)
  - [36 Lifetimes and origins](./advanced/lifetimes)
  - [37 Unsafe Mojo](./advanced/unsafe)
  <!-- - [GPU programming](./advanced/gpu) -->
- [PART VI: EXTEND MOJO](./extend/extend)
  - [38 Matrix library in Mojo](./apply/matrix)
  - [39 Arbitrary-precision numbers](./extend/decimo) (With the library decimo)
  - [40 Linear algebra](./extend/linamo) (With the library linamo)
  - [41 Chinese calendar in Mojo](./extend/chinese-calendar) (Bit operations, and a table that the compiler checks)
  - [Afterword](./extend/afterword)
<!-- - [PART VII: INTEROPERABLE MOJO](./under/under) -->
  <!-- - [C interoperability](./interop/cinterop) -->
  <!-- - [MLIR interoperability](./interop/mlir) -->
- [PART VII: MISCELLANEOUS](./misc/misc)
  - [Glossary of Mojo terms](./misc/glossary)
  - [From Python to Mojo](./misc/from-python) (A lookup table)
  - [Tips and warnings](./misc/tips)
  - [Useful resources and links](./misc/resources)
  - [About the author](./misc/author)
  <!-- - [Further readings] -->

If this Miji has helped you, you can give it a star on [GitHub](https://github.com/forfudan/MojoMiji). It helps other Pythonistas to find it.

## A first look at Mojo

The following program counts the prime numbers below 300000 and measures the time. The Python code, in the second tab, is almost the same. Mojo uses `var` for new variables, writes `Int` instead of `int`, and calls `main()` by itself. Click **Run** to try the program in the open tab. You can also click on the code and change it first.

::: code-group

```mojo
# src/start/count_primes.mojo
from std.time import perf_counter


def count_primes(limit: Int) -> Int:
    var count = 0
    for n in range(2, limit):
        var is_prime = True
        for d in range(2, n):
            if d * d > n:
                break
            if n % d == 0:
                is_prime = False
                break
        if is_prime:
            count += 1
    return count


def main():
    var limit = 300_000
    var start = perf_counter()
    print(count_primes(limit), "primes below", limit)
    print(perf_counter() - start, "seconds")
```

```output mojo
25997 primes below 300000
0.007231000025058165 seconds
```

```python
# src/start/count_primes.py
from time import perf_counter


def count_primes(limit: int) -> int:
    count = 0
    for n in range(2, limit):
        is_prime = True
        for d in range(2, n):
            if d * d > n:
                break
            if n % d == 0:
                is_prime = False
                break
        if is_prime:
            count += 1
    return count


def main():
    limit = 300_000
    start = perf_counter()
    print(count_primes(limit), "primes below", limit)
    print(perf_counter() - start, "seconds")


main()
```

```output python
25997 primes below 300000
0.3625199999951292 seconds
```

:::

Both programs use the same simple algorithm. On my computer, the calculation is about 50 times faster in Mojo, not including the time to compile the code. On this page, the times will be different, and you have to wait a few seconds for the output. For more examples of this kind, read [Convert Python code into Mojo](./move/examples).

## Related projects

I also write these Mojo libraries: [Decimo](https://decimo.mojo-lang.com) (arbitrary-precision numbers), [ArgMojo](https://argmojo.mojo-lang.com) (command-line arguments), and [Linamo](https://linamo.mojo-lang.com) (matrices and linear algebra). For more libraries and links, see [Useful resources and links](./misc/resources).

Mojo Miji is an independent book. It is not affiliated with or endorsed by Modular, the company that develops Mojo. The official website of the language is [mojolang.org](https://mojolang.org).
