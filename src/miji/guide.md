---
title: "How to read this Mojo book"
description: "Four ways through the Mojo Miji: for Python users who are new to compiled languages, for those in a hurry, for Rust and C++ programmers, and for users of older versions of Mojo."
---

# How to read this Miji

The chapters of this Miji are ordered from easy to hard, so you can simply read them one after another. However, you may not need all of them at once. It depends on what you already know and what you want to do with Mojo. Below are four ways through the book. Pick the one that is closest to you.

## You know Python, but no compiled language

Read [Part I](./start/start), [Part II](./move/move), and [Part III](./basic/basic) in order. Many topics will look familiar, so you can quickly scan the sections that you already know from Python and pay attention to the colored boxes, which point out the differences. However, take your time for [Variables](./basic/variables) and [Copy and move](./basic/copy), because this is where Mojo starts to differ from Python.

Then, read [Ownership](./advanced/ownership), which explains why Mojo behaves in this way. The other chapters of Part IV can wait until you need them.

## You know Python and want to use Mojo soon

The following chapters are enough to write your first useful programs:

1. [Install pixi](./start/pixi), [initiate a project](./start/project), and run [your first Mojo program](./start/hello).
1. [Convert Python code into Mojo](./move/examples), to see what changes in four small programs.
1. [Things that are different](./move/different), to avoid the most common surprises.
1. [Variables](./basic/variables), [Data types - composite](./basic/composite), and [Functions](./basic/functions).
1. [Structs](./basic/structs), which take the place of Python classes.
1. [Use Python in Mojo](./basic/py4mojo), so that you can continue to use your Python libraries.

You can come back to the other chapters of Part III later, for example, when you want to know more about [strings](./basic/string) or [error handling](./basic/errors).

## You know Rust, C++, or another compiled language

You can skip most of the explanations of the memory and the types. Start with [Things that are different](./move/different). Then, read [Copy and move](./basic/copy) and [Functions](./basic/functions), because values are assigned and passed into functions in another way than you may expect. After that, read [Part IV](./advanced/advanced) in order.

If you know Rust, the sections [Copy or move value (Rust vs Mojo)](./basic/copy#copy-or-move-value-rust-vs-mojo) and [Lifetime annotation: Mojo vs Rust](./advanced/lifetimes#lifetime-annotation-mojo-vs-rust) compare the two languages directly.

## You have used an older version of Mojo

Three chapters cover features that are new or have changed a lot: [Pattern matching](./basic/matching) (since v1.2.0), [Enums and unions](./basic/enums) (since v1.3.0), and [Compile-time programming](./advanced/comptime), which also lists the older spellings. For the other changes, see the [release notes](https://mojolang.org/releases/) of Mojo.

## After that

No matter which way you choose, you can try what you have learned in two small projects, the [calendar app](./apply/calendar) and the [matrix library](./apply/matrix). If you come across a term that you do not know, look it up in the [glossary](./misc/glossary).
