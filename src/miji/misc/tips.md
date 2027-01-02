---
title: "Mojo tips and warnings"
---

# Tips and warnings

This chapter summarizes the information, tips, and warnings that are scattered
throughout the Miji. It is intended to help you quickly find the information you
need without having to search through the entire Miji.

## Language and style

[Speed comparison with C and Rust](../move/examples#case-2-fibonacci-sequence): Do you know that Mojo is about as fast as C and Rust in this example, and about 48 times as fast as Python 3.13?

[Docstring style guide](../move/common#documentation-string): There are many
styles of docstring in Python. Some people use Google style, some people use
NumPy style, and some people use reStructuredText (reST) style. Do you know that
Mojo has its own
[docstring style guide](https://github.com/modular/modular/blob/main/Mojo/docs/contributing/stdlib/docstring-style-guide.md)?

## Variables and types

[Graph: Memory layout of a variable](../basic/variables): This graph illustrates
how a variable of `Int` type is laid out in memory.

[Why Mojo requires `var` for a new variable](../basic/variables.md#omitting-var-is-an-error): Do you know that `b = 2` in a nested scope changes the outer `b`, while `var b = 2` creates a new variable?

[Type is important](../basic/variables.md#conceptual-model-of-mojo-variables):
Type is important to a variable. It determines how the value is stored in
memory, how much space it occupies, how it can be interpreted, and how it can be
manipulated.

[Why we should use constructors explicitly](../basic/types#integers): Let's do
an exercise to understand why we should always use constructors explicitly.

[R-value and L-value](../basic/literal#literal-values): Do you know
that a value can be either an r-value or an l-value?

[Floating-point values are inexact](../basic/types#floating-point-numbers): Are
you aware that floating-point values are inexact and can lead to unexpected
results? This is because floating-point values are represented in binary format,
which cannot always be exactly represented in decimal format.

[Chained comparison: Syntax sugar or poison?](../basic/operators.md): Are you
aware that chained comparison can lead to confusion and unintended behavior?

## Strings and lists

[Is character a grapheme cluster or a code point?](../basic/string#grapheme-clusters):
Do you know that a "character" can mean different things? It can be a single
byte, a code point, or a grapheme cluster. So you should be more explicit about
what you mean by "character" in your code.

[Visual checks of valid UTF-8 code points](../basic/string#utf-8-encoding): Do
you know that, in the first byte of a valid UTF-8 code point, the number of
leading ones is equal to the number of bytes for non-single-byte code point.

[Why Mojo dropped negative indices](../basic/composite#index-or-slice-a-list):
Do you know that `lst[-1]` was taken away so that Mojo could afford to check
every list index for you? Since v1.0.0 the two go together: no negative indices,
and an out-of-range index stops the program instead of reading someone else's
memory. Check this section for more details.

## Functions and control flows

[Do not abuse function overloading](../basic/functions.md#function-overloading):
Functional overloading is powerful, but it can lead to confusion if you use it
as a general container for anything. You should always make the function names
self-explanatory.

[Graph: `mut` and `var` arguments in memory](../basic/functions#mutability-of-arguments): These graphs (some of them are in boxes that you can open) illustrate how `mut` and `var` arguments are laid out in memory and how they interact with the variables you pass to the function.

[Arguments and reference - Mojo vs Rust](../basic/functions#two-notes-on-references) (in a box that you can open): Do you know
that the term "reference" means different things in Mojo and Rust?

[Non-exhaustive conditionals - Mojo vs Python](../basic/control#non-exhaustive-conditionals):
Do you know that non-exhaustive conditionals would lead to compile-time errors
in Mojo if you do not handle all possible cases for functions that return a
value? This is different from Python, where non-exhaustive conditionals would
not lead to errors.

## Structs, packages, and Python

[Graph: Memory layout of a struct](../basic/structs#memory-layout-of-struct):
This graph illustrate how a struct is laid out in memory.

[Fetch value of a field in a struct](../basic/structs#memory-layout-of-struct):
Are you curious about how Mojo fetches the value of a field in a struct, e.g.,
`human.age`? It calculates the offset of the field from the start of the struct
in memory, and then reads the value with the address.

[Verify the memory layout of a struct](../basic/structs#memory-layout-of-struct):
Do you know that you can verify the memory layout of a struct by using the
`unsafe_bitcast()` method of a `Pointer`? But use it with caution.

[`main()` function in a package](../basic/packages#write-your-own-packages): Do you know that you can run a file with a `main()` function even when the file is in a package, but it cannot use relative imports such as `from .a import f`? Check this section for more details.

[A wrong index in Mojo also stops Python](../advanced/mojo4py#calls-and-errors): Do you know that an index out of range in a Mojo function ends the whole Python program that calls it, and that `except` cannot prevent this?

## SIMD and compile time

[`Float64` or `SIMD[DType.float64, 1]`](../advanced/simd.md#type-of-simd): You can use either `Float64` or `SIMD[DType.float64, 1]` to represent a double-precision floating-point value, because the former one is just an alias of the latter. In most cases, using the former one is more concise and readable.

[`Bool` is not a SIMD type](../advanced/simd.md#type-of-simd): Do you know that the built-in type `Bool` is not an alias of SIMD? The corresponding SIMD type is actually `SIMD[DType.bool, 1]`. Mojo converts between the two automatically, but `SIMD[DType.bool, 4](True)` is an error, and you have to write `SIMD[DType.bool, 4](fill=True)`. So, don't be surprised if the compiler complains about the type mismatch when you try to use `Bool` in a SIMD context. (`Int`, on the other hand, has been an alias of `SIMD[DType.int, 1]` since Mojo v1.0.0.)

[Materialize a `comptime` list](../advanced/comptime#comptime-values): Do you know that a `comptime` list cannot be used directly at runtime? A `List` cannot be copied implicitly, so you have to write `materialize[my_list]()` to get a runtime copy of it.

[`comptime if` - Mojo vs Python](../advanced/comptime#comptime-if): Do you know that Python also removes some code before running it? With `python -O`, the whole branch of `if __debug__:` disappears from the bytecode. Mojo's `comptime if` does the same for any condition that is known at compile time.

## Traits

[Implicit and explicit trait declaration](../advanced/generic#traits): Do you know that Mojo once allowed you to use traits implicitly? You did not need to put the name of a trait in the struct declaration. As long as you defined all the methods that the trait requires, the compiler would automatically treat the struct as conforming to the trait. However, this implicit trait declaration was deprecated in Mojo v25.4 and removed in Mojo v25.5.

[Use multiple traits in functions](../advanced/generic#use-multiple-traits-for-one-type-in-functions): Do you know that a type parameter can conform to several traits at once? Combine them with `&`, e.g., `T: Animal & Measurable`, and the function can use the methods of both traits.

## Ownership

[You can still be safe without knowing the ownership model](../advanced/ownership.md):
Do you know that you can still be safe without understanding the ownership
model? But this does not apply if you begin to dive into the ocean of unsafe
Mojo.

[Types for which a transfer has no effect](../basic/copy.md#move-values): Do you know that `^` has no effect on some values, e.g., an `Int`? They are small enough to be copied efficiently, so the compiler copies them and gives you a warning.

[A value is destroyed after its last use](../advanced/ownership.md#a-value-is-destroyed-when-its-owner-is-dead): Do you know that Mojo does not wait for the end of a function to destroy a value? It does so right after the last use. However, as long as you use a reference or a safe pointer to a variable, the variable stays alive.

[Messages on ownership](../advanced/ownership.md#when-the-compiler-stops-you): Do you get `use of uninitialized value` or `cannot be implicitly copied`? There is a table that tells you what happened and what you can do.

[Syntax shapes your behavior - Rust vs Mojo in transfer of ownership](../advanced/ownership.md#transfer-or-copy-by-default):
Are you aware that your coding style is influenced by the syntax of the
programming language you use?

[Inconsistent behaviors of copy and move](../advanced/ownership.md#copy-constructor-vs-move-constructor): If you
define different behaviors for the copy constructor `__init__(*, copy: Self)`
and the move constructor `__init__(*, deinit move: Self)` in a struct, you may
encounter unexpected behaviors when you use the assignment operator `=`. This is
because the Mojo compiler will call the move constructor if the variable is not
used after the assignment. So, you should always define the same behavior for
both.

[Historical keywords of references conventions](../advanced/references#conventions-of-references): Do you know that the keywords `imm`, `mut`, and `var` were not always the keywords used to define the ownership and mutability of function arguments? You can find them in the background box of Section [Conventions of references](../advanced/references#conventions-of-references), with the versions of Mojo when they were introduced, deprecated, and removed. For example, `read` was renamed to `imm`, and the old name was removed in Mojo v1.1.0.
