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

If you are new to Mojo, start with the [Introduction](./intro) or go straight to [installing Mojo](./start/pixi). If you first want to see what Mojo looks like, read [Convert Python code into Mojo](./move/examples). If you already know some Mojo, pick a chapter from the list below.

This Miji is compatible with Mojo v1.3.0 (2026-12-17). The example programs are in the [GitHub repository](https://github.com/forfudan/my-first-mojo-project).

## Table of contents

- [INTRODUCTION](./intro)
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
  - [8 Copy and move](./basic/copy)
  - [9 Data types - basic](./basic/types) (Int, float, bool, etc.)
  - [10 Data types - composite](./basic/composite) (List, array, and dict)
  - [11 Data type - string](./basic/string) (Similar to `str` in Python)
  - [12 Literals and type inference](./basic/literal)
  - [13 Functions](./basic/functions)
  - [14 Operators and assignment expressions](./basic/operators)
  - [15 Control flows](./basic/control) (Loops and conditionals)
  - [16 Error handling and raises](./basic/errors) (Exceptions in Python)
  - [17 Structs](./basic/structs) (Similar to classes in Python)
  - [18 Pattern matching](./basic/matching) (`match` and `case`)
  - [19 Enums and unions](./basic/enums)
  - [20 Modules and packages](./basic/packages)
  <!-- [21 Docstrings](./basic/docstrings) (Documenting your code) -->
  - [21 Use Python in Mojo](./basic/py4mojo)
- [PART IV: ADVANCED MOJO](./advanced/advanced)
  - [22 Data type - SIMD](./advanced/simd)
  - [23 Parameterization](./advanced/parameterization)
  <!-- - [Closures and higher-order functions](./advanced/closure) -->
  - [24 Compile-time programming](./advanced/comptime) (The `comptime` keyword)
  - [25 Generic and traits](./advanced/generic)
  - [26 Ownership](./advanced/ownership)
  - [27 References and pointers](./advanced/references)
  - [28 Lifetimes and origins](./advanced/lifetimes)
  <!-- - [Unsafe Mojo](./advanced/unsafe) -->
  <!-- - [GPU programming](./advanced/gpu) -->
- [PART V: APPLY MOJO](./apply/apply.md)
  - [29 Calendar app in Mojo](./apply/calendar.md)
  - [30 Matrix library in Mojo](./apply/matrix.md)
- [PART VI: EXTEND MOJO](./extend/extend)
  - [31 Arbitrary-precision numbers](./extend/decimo) (With the library decimo)
  - [32 Multi-dimensional arrays](./extend/numojo) (With the library NuMojo)
<!-- - [PART VII: INTEROPERABLE MOJO](./under/under) -->
  <!-- - [Use Mojo in Python](./interop/Mojo4python) -->
  <!-- - [C interoperability](./interop/cinterop) -->
  <!-- - [MLIR interoperability](./interop/mlir) -->
- [PART VII: MISCELLANEOUS](./misc/misc)
  - [Glossary of Mojo terms](./misc/glossary)
  - [Tips and warnings](./misc/tips)
  - [Useful resources and links](./misc/resources)
  - [Wishes for the Mojo language](./misc/wishes)
  - [About the author](./misc/author)
  <!-- - [Further readings] -->

## Related projects

The author also writes these Mojo libraries: [Decimo](https://decimo.mojo-lang.com) (arbitrary-precision numbers), [ArgMojo](https://argmojo.mojo-lang.com) (command-line arguments), and [Linamo](https://linamo.mojo-lang.com) (matrices and linear algebra). For more libraries and links, see [Useful resources and links](./misc/resources).

Mojo Miji is an independent book. It is not affiliated with or endorsed by Modular, the company that develops Mojo. The official website of the language is [mojolang.org](https://mojolang.org).
