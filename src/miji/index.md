---
layout: doc
nav: false
---

# Mojo Miji - A Guide to Mojo Programming Language from A Pythonista's Perspective

by ***Yuhao Zhu (朱宇浩)***

::: warning Notes

This Miji is compatible with Mojo v1.3.0 (2026-12-17).

For the example programs featured in this Miji, you can find them in the
[GitHub repository](https://github.com/forfudan/my-first-mojo-project).

:::

- [INTRODUCTION](./intro)
- [PART I: START WITH MOJO](./start/start)
  - [1 Install pixi and extension](./start/pixi) (Package manager and VS Code
    extension)
  - [2 Initiate Mojo project](./start/project) (Install Mojo compiler)
  - [3 My first Mojo program](./start/hello) (Hello, world!)
- [PART II: MOVE INTO MOJO](./move/move)
  - [4 Convert Python code into Mojo](./move/examples) (Four examples, Python
    becomes Mojo)
  - [5 Things that are in common](./move/common) (Similarities between Python
    and Mojo)
  - [6 Things that are different](./move/different) (Differences between Python
    and Mojo)
- [PART III: BASIC MOJO](./basic/basic)
  - [7 Variables](./basic/variables)
  - [8 Copy and move](./basic/copy)
  - [9 Data types - basic](./basic/types) (Int, float, bool, etc.)
  - [10 Data types - composite](./basic/composite) (List et al.)
  - [11 Data type - string](./basic/string) (similar to `str` in Python)
  - [12 Literals and type inference](./basic/literal)
  - [13 Functions](./basic/functions)
  - [14 Operators and assignment expressions](./basic/operators)
  - [15 Control flows](./basic/control) (Loops and conditionals)
  - [16 Error handling and raises](./basic/errors) (Exceptions)
  - [17 Structs](./basic/structs) (Similar to classes in Python)
  - [18 Pattern matching](./basic/matching) (`match` and `case`)
  - [19 Enums and unions](./basic/enums) (`enum` and `union`)
  - [20 Modules and packages](./basic/packages) (Modular programming)
  <!-- [21 Docstrings](./basic/docstrings) (Documenting your code) -->
  - [21 Use Python in Mojo](./basic/py4mojo) (Your Python code can still be
    used!)
- [PART IV: ADVANCED MOJO](./advanced/advanced)
  - [22 Data type - SIMD](./advanced/simd) (The first-class `SIMD` type)
  - [23 Parameterization](./advanced/parameterization)
  <!-- - [Closures and higher-order functions](./advanced/closure) -->
  - [24 Compile-time programming](./advanced/comptime) (The `comptime` keyword)
  - [25 Generic and traits](./advanced/generic)
  - [26 Ownership](./advanced/ownership) (The ownership system)
  - [27 References and pointers](./advanced/references) (The borrowing system)
  - [28 Lifetimes and origins](./advanced/lifetimes) (The lifetime system)
  <!-- - [Unsafe Mojo](./advanced/unsafe) -->
  <!-- - [GPU programming](./advanced/gpu) -->
- [PART V: APPLY MOJO](./apply/apply.md) (Let's use Mojo to program something
  useful)
  - [29 Calendar app in Mojo](./apply/calendar.md) (A command-line calendar app)
  - [30 Matrix library in Mojo](./apply/matrix.md) (A simple matrix library)
- [PART VI: EXTEND MOJO](./extend/extend)
  - [31 Arbitrary-precision numbers](./extend/decimo) (A library for
    arbitrary-precision integers and decimals)
  - [32 Multi-dimensional arrays](./extend/numojo) (A library for numerical
    computing and NDArray)
<!-- - [PART VII: INTEROPERABLE MOJO](./under/under) -->
  <!-- - [Use Mojo in Python](./interop/Mojo4python) -->
  <!-- - [C interoperability](./interop/cinterop) -->
  <!-- - [MLIR interoperability](./interop/mlir) -->
- [PART VII: MISCELLANEOUS](./misc/misc)
  - [Glossary of Mojo terms](./misc/glossary) (Find explanations of key terms
    and concepts)
  - [Tips and warnings](./misc/tips) (Do not fall into the pits I fell into)
  - [Useful resources and links](./misc/resources) (Online resources and links
    related to Mojo)
  - [About the author](./misc/author) (A brief introduction of the author)
  <!-- - [Further readings] -->
