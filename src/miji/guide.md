---
title: "How to read this Mojo book"
description: "Four ways through the Mojo Miji: for Python users who are new to compiled languages, for those in a hurry, for Rust and C++ programmers, and for users of older versions of Mojo."
---

# How to read this Miji

> All roads lead to Rome.  
> -- Proverb

The chapters of this Miji are ordered from easy to hard, so you can simply read them one after another. However, you may not need all of them at once, depending on what you already know and what you want to do with Mojo. Below are four ways through the book. Pick the one that is closest to you.

## You know Python, but no compiled language

Read [Part I](./start/start), [Part II](./move/move), and [Part III](./basic/basic) in order. Many topics will look familiar, so you can quickly scan the sections that you already know from Python and pay attention to the tables and the colored boxes, which point out the differences. However, take your time for [Variables](./basic/variables), [Copy and move](./basic/copy), and [Functions - `imm`, `mut`, and `var`](./basic/modifiers), because this is where Mojo starts to differ from Python.

Then, choose one of the small projects in [Part IV](./apply/apply), e.g., the board game [weiqi](./apply/weiqi). They only need what you have learned so far. After that, read [Ownership](./advanced/ownership), which explains why Mojo behaves in the way that you have seen. The other chapters of Part V can wait until you need them.

## You know Python and want to use Mojo soon

The following chapters are enough to write your first useful programs:

1. [Install pixi](./start/pixi), [initiate a project](./start/project), and run [your first Mojo program](./start/hello).
1. [Convert Python code into Mojo](./move/examples), to see what changes in four small programs.
1. [Things that are different](./move/different), to avoid the most common surprises.
1. [Variables](./basic/variables), [Copy and move](./basic/copy), [Data types - composite](./basic/composite), [Data types - dict, set, tuple](./basic/collections), [Functions](./basic/functions), and [Functions - `imm`, `mut`, and `var`](./basic/modifiers). You can skip the sections on the memory layout.
1. [Structs](./basic/structs), which take the place of Python classes.
1. [Use Python in Mojo](./basic/py4mojo), so that you can continue to use your Python libraries.
1. [Use Mojo in Python](./advanced/mojo4py), to replace one slow function in a Python program. Before this, read [Data type - string](./basic/string) and [Error handling and raises](./basic/errors), too.

You can come back to the other chapters of Part III later, for example, when you want to know more about [strings](./basic/string) or [error handling](./basic/errors), or when your program needs [more than one file](./basic/packages) or has to [read and write files](./basic/files).

## You know Rust, C++, or another compiled language

First, install Mojo as described in [Part I](./start/start). If you also know Python, read [Things that are different](./move/different). Otherwise, skip Part II. Then, read [Copy and move](./basic/copy), [Functions](./basic/functions), [Functions - `imm`, `mut`, and `var`](./basic/modifiers), [Structs](./basic/structs), and [Error handling and raises](./basic/errors), because these may work differently from what you expect. After that, read [Part V](./advanced/advanced) in order.

If you know Rust, the sections [Copy or move value (Rust vs Mojo)](./basic/copy#copy-or-move-value-rust-vs-mojo) and [Lifetime annotation: Mojo vs Rust](./advanced/lifetimes#lifetime-annotation-mojo-vs-rust) compare the two languages directly.

## You have used an older version of Mojo

The following changes affect most of the older code:

- `fn` is removed. You always write `def`, and a function that can raise an error needs `raises`. See [Functions](./basic/functions).
- A new variable always needs `var`. See [Variables](./basic/variables).
- The keywords before an argument have new names: `borrowed` and `read` are now `imm`, `inout` is now `mut`, and `owned` is now `var`. See [References and pointers](./advanced/references).
- A list cannot be copied with `=`. See [Copy and move](./basic/copy).
- `[1, 2, 3]` is an `Array` instead of a `List`, and negative indices are not supported. See [Data types - composite](./basic/composite).
- The modules of the standard library are imported with `std.` in front. See [Modules and packages](./basic/packages).
- `alias` and `@parameter` are replaced by `comptime`. See [Compile-time programming](./advanced/comptime).

[Pattern matching](./basic/matching) (since v1.2.0) and [Enums and unions](./basic/enums) (since v1.3.0) are new. For the other changes, see the [release notes](https://mojolang.org/releases/) of Mojo.

## Practice

You can try what you have learned in several small projects. After Part III, you can write the board game [weiqi](./apply/weiqi) or a [calendar app](./apply/calendar), or [call a Mojo function from Python](./advanced/mojo4py). After Part V, you can write a [matrix library](./apply/matrix), or add the [Chinese calendar](./extend/chinese-calendar) to the calendar app. You do not need [Unsafe Mojo](./advanced/unsafe) for them. If you use NumPy, `decimal`, or `fractions` in Python, [Part VI](./extend/extend) shows Mojo libraries for the same tasks. If you come across a term that you do not know, look it up in the [glossary](./misc/glossary).

## Use the figures

You can copy or save a figure with the two buttons that appear when you move the mouse over it. On a phone, they are below the figure. This Miji is under the license [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/). Thus, you may share the figures unchanged and for non-commercial purposes, e.g., in a talk or a post, if you name the source. The line below the saved picture already does this.
