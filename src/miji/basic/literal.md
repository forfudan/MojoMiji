# Literals and type inference

In this section, we will learn about **literal types** and **type inference** in
Mojo. Literals are values that you write in the source code, and type inference
is the process by which the Mojo compiler automatically determines the data type
of a value based on its context.

[[toc]]

## Literal values

We have used the term "literal" and "literal value" in the previous sections.
Literals are values that you write in the source code, *as it is*, such as
`0x1F2D`, `1234567890`, `3.14`, or `"I am a sentence."` in the following
example:

::: code-group

```mojo
def main():
    var a = 0x1F2D  # 0x1F2D is a literal
    var b = 1234567890  # 1234567890 is a literal
    abs(3.14)  # 3.14 is a literal
    print("I am a sentence.")  # "I am a sentence." is a literal
```

```python
def main():
    a = 0x1F2D  # 0x1F2D is a literal
    b = 1234567890  # 1234567890 is a literal
    abs(3.14)  # 3.14 is a literal
    print("I am a sentence.")  # "I am a sentence." is a literal
```

:::

When can see that a literal has some features:

1. It usually appears in the **right-hand side** of an assignment, or as an
   argument to a function.
1. It is not linked to a name, so you are not able to re-use it in other parts
   of the code, nor can you modify it.

Thus, the literal can be seen as a temporary value and is only used once. They
are used to construct variables or pass arguments to functions.

::: tip R-value and L-value

Literals are usually **R-values** that does not have a memory address and you
cannot use any address-related operations on it. The name "R-value" comes from
the fact that they usually appear on the right-hand side of an assignment. On
contrary, **L-values** are values that have a memory address and can be assigned
to a variable. Although being called "L-value", they can appear on both sides of
an assignment.

For example, `var a = 123` is an assignment where `a` is an L-value and `123` is
an R-value (as you can use `Pointer(to=a)` to get the address of `a` but you
cannot do that for the literal `123`). In the expression `var c = a + b`, `a`,
`b`, `c` are all L-values (as you can find the addresses of these variables).

Back to literals again. As said before, literals are usually R-values. However,
some literals can be L-values, e.g., string literals. This is because string
literals are stored in a memory location at runtime and can be referenced by
their address.

:::

## Literal types

What happens to literal values when you run the code?

Mojo will first store these literal values into specific **literal types**
according to their values and contexts. For example, `12` will be stored with
the type `IntLiteral`, `3.14` will be stored with the type `FloatLiteral`
(because there is a decimal point), and `"I am a sentence."` will be stored as a
`StringLiteral` (because there are quotation marks), etc.

These literal types are primitive types that are built into the Mojo language or
in the standard library and they are **not directly exposed** to users. The
instances of these literal types are usually pointing to some locations in the
memory where the compiled source code is stored, and thus, they are immutable.

If you follow the correct patterns, prefixes, or formats, your input iterals
will always be correctly inferred by the Mojo compiler and transferred into the
corresponding literal types.

During compilation, these literals will also be evaluated by the compiler, with
some optimizations if possible. For example, in the following code, the string
literal is split into multiple lines for better readability. During compilation,
the compiler will automatically concatenate these lines into a single string
literal:

::: code-group

```mojo
def main():
    print(
        "This is a very long string that will be split into multiple lines for"
        " better readability. But it is still one string literal."
    )
```

:::

## Type inference

The Mojo compiler will infer the type of the literal based on its value and
context, including **patterns**, **prefixes**, and **formats**. This is called
**type inference**.

The table below summarizes the literal types and their corresponding patterns,
prefixes, or formats:

| Literal Type    | Pattern, prefix, or format                                             | Example                            |
| --------------- | ---------------------------------------------------------------------- | ---------------------------------- |
| `IntLiteral`    | Starts with a digit or `0b` (binary), `0o` (octal), `0x` (hexadecimal) | `123`, `0b1010`, `0o755`, `0x1F2D` |
| `FloatLiteral`  | Contains a decimal point or in scientific notation                     | `3.14`, `2.71828e-10`, `1.0`       |
| `StringLiteral` | Enclosed in single quotes, double quotes, or triple quotes             | `"Hello"`, `'World'`, `"""Mojo"""` |
| List literal    | Enclosed in square brackets with elements separated by commas          | `[1, 2, 3]`, `["a", "b", "c"]`     |

If your literal does not match any of the patterns, prefixes, or formats, you
will get an error message during compilation.

## Conversion of literal types at declaration

When you run the code, these literal types will be converted into common data
types depending on the context of the code. There are three scenarios:

```flow
title: the same literal becomes an `Int` or a `UInt8`

`42` {#lit}
  an `IntLiteral` inside the compiler
`var a = 42` {#a}        | `var a: UInt8 = 42` {#b} | `var a = UInt8(42)` {#c}
  no type annotation     | with type annotation     | with a constructor
  becomes an `Int`       | becomes a `UInt8`        | becomes a `UInt8`

lit -> a
lit -> b
lit -> c
```

### No type annotation

If you **do not explicitly annotate the data type** during variable declaration,
the literal types will be **automatically converted** into the default data
types shown in the table below.

| Literal Type    | Default Data Type<br>to be converted into | Description                            |
| --------------- | ----------------------------------------- | -------------------------------------- |
| `IntLiteral`    | `Int`                                     | 32-bit or 64-bit signed integer        |
| `FloatLiteral`  | `Float64`                                 | 64-bit double-precision floating-point |
| List literal    | `Array`                                   | Fixed-length array of the same type    |
| `StringLiteral` | `String`                                  | Mutable, UTF-8 encoded string          |

This conversion has a name: **materialization**. A literal lives inside the compiler, and the moment it has to become a value that your program carries around at run time, it "materializes" into the default data type in the table above. For example, the following code converts the `IntLiteral`, `FloatLiteral`, list literal, and `StringLiteral` into `Int`, `Float64`, `Array`, and `String` respectively. Note that a list literal has no type name of its own, and it becomes an `Array`, not a `List`, unless you say otherwise (see Section [Arrays](../basic/composite.md#arrays) of Chapter [Data types - composite](../basic/composite.md)):

::: code-group

```mojo
def main():
    var a = 42  # `IntLiteral` to `Int`
    var b = 0x1F2D  # `IntLiteral` to `Int`
    var c = 3.14  # `FloatLiteral` to `Float64`
    var d = 2.71828e-10  # `FloatLiteral` to `Float64`
    var e = [1, 2, 3]
    # `e` is a list literal of `IntLiteral` and is converted to `Array[Int, 3]` by default
    var f = [[1.0, 1.1, 1.2], [2.0, 2.1, 2.2]]
    # `f` is a list literal of list literals of `FloatLiteral` and
    # is converted to `Array[Array[Float64, 3], 2]` by default
    var h = "Hello, World!"
    # `h` is inferred as `StringLiteral` and is converted to `String` by default
```

:::

::: details Evidence: how the compiler knows where to send a `StringLiteral`

Each of these literal types carries a `@__nonmaterializable(...)` decorator that
names the type it should materialize into. For string literals, the decorator
points at `String`:

```mojo
# Mojo standard library
# https://github.com/modular/modular/blob/main/Mojo/stdlib/std/builtin/string_literal.mojo

@__nonmaterializable(String)
struct StringLiteral[value: __mlir_type.`!kgen.string`](...):
    """This type represents a string literal."""
```

Notice also that the text of the literal is a **parameter** of the struct, not a
field. The struct itself has no fields at all: everything the literal knows is
stored in its type. That is why `StringLiteral` can only exist during
compilation, and why you cannot write it down as a type annotation:

```mojo
def main():
    comptime lit: StringLiteral = "hello"  # This will not compile
```

```console
error: 'StringLiteral[_]' is not concrete, use '[]' to bind missing parameters
    comptime lit: StringLiteral = "hello"
                  ^
```

:::

::: background Why `var h = "Hello"` used to stay a `StringLiteral`

Before Mojo v25.5 (2025-08-05), `StringLiteral` was the exception in the table above: it was **not** converted into a `String`. A variable declared as `var h = "Hello, World!"` stayed a `StringLiteral`, and you had to write `String("Hello, World!")` or `var h: String = "Hello, World!"` before you could use string methods such as `format()` on it.

In November 2024, a user reported in [issue #3820](https://github.com/modular/modular/issues/3820) that `s = s + " " + s` failed with "failed to legalize operation", an error that means nothing to a Python user. Chris Lattner replied that this was "/really/ old code". He sketched the fix: `StringLiteral` should stand for the text of the literal at compile time, with no run-time form of its own, and at run time it should turn into a `String` by default, "so that `var x = "foo"` produces a mutable string value".

The design proposal [Fixing Simple Literals in Mojo](https://github.com/modular/modular/blob/main/Mojo/proposals/fixing-simple-literals.md) (March 2025) worked this out for integer, float and string literals. It keeps the value of a literal as a parameter of its type, not as a field, and that is why the `StringLiteral` struct above has no fields. The proposal also admits that `StringLiteral` "doesn't materialize to `String` for historical reasons", and calls the failure on basic string literals "pretty embarrassing".

Mojo v25.5 made the change. Its [release notes](https://mojolang.org/releases/v0.25.5/) say that a `StringLiteral` "now automatically materializes to a `String` when used at runtime". Such a `String` "initially points to static constant memory, and does not perform any allocation until the first mutation", so the new default costs nothing until you change the string. We explain how this works in Section [String literals and String](../basic/string#string-literals-and-string) of Chapter [Data type - string](../basic/string).

:::

::: warning Too-large integer literals

You may expect an error message if an integer literal is too big to fit into the default data type. However, Mojo does not complain. For example, the following code compiles, but it prints a wrong value:

```mojo
def main():
    var a = 10000000000000000000000000000000
    print(a)
```

```output mojo
-4570789518076018688
```

This is because the default data type for integer literals is `Int`, which is a 64-bit signed integer. The literal `10000000000000000000000000000000` requires 104 bits to store, so it overflows silently when it becomes an `Int`. If you need such a big number, annotate the variable with a larger type, e.g., `var a: Int128 = 10000000000000000000000000000000`, or use an arbitrary-precision integer type, e.g., `BigInt` (see Chapter [Arbitrary-precision numbers](../extend/decimo.md)).

:::

### With type annotation

If you annotate the data type during variable declaration, the literal types
will be converted into the **specified** data types.

In the following example, we use type annotations to specify the data type of
each variable. The literal types will be converted into the specified data types
even though these types are not the default data types.

::: code-group

```mojo
def main():
    var a: UInt8 = 42  # IntLiteral `42` is converted to `UInt8`
    var b: UInt32 = 0x1F2D  # IntLiteral `0x1F2D` is converted to `UInt32`
    var c: Float16 = 3.14  # FloatLiteral `3.14` is converted to `Float16`
    var d: Float32 = (
        2.71828e-10  # FloatLiteral `2.71828e-10` is converted to `Float32`
    )
    var e: List[Float32] = [1, 2, 3]
    # The list literal of `IntLiteral` is converted to `List[Float32]`
    var f: String = "Hello, World!"  # `StringLiteral` is converted to `String`
    var g: StaticString = "Hello, World!"
    # `StringLiteral` is converted to `StaticString` instead
```

:::

Notably, the variable `e` is annotated as a list of floating-point numbers; even
though the literal is a list of integers, it will still be successfully
converted to a list of `Float32` numbers. This is because a integer literal is
**compatible** with a floating-point type.

The variables `f` and `g` are worth a second look. They are constructed from the
same string literal, but they are of two different types. `String` is the
default one, the type you get when you write no annotation at all.
`StaticString` is the other type that a string literal is happy to become: it
does not own the characters, it just remembers where they sit inside your
compiled program. We compare the two in Section
[String, StringSpan, and StaticString](../basic/string#string-stringspan-and-staticstring)
of Chapter [Data type - string](../basic/string).

If your type annotation is **incompatible** with the type of the literal, things
will be different: you will get an error message. For example, you try to assign
a float literal to an `Int` variable:

::: code-group

```mojo
# src/basic/types/incompatible_literal_type_and_annotation.mojo
# This code will not compile
def main():
    var a: Int = 42.5
    print(a)
```

:::

Running the code will give you an error message like this:

```console
error: function instantiation failed
note: call expansion failed
    var a: Int = 42.5
                 ^
note: constraint failed: the SIMD type must be floating point
```

We will explain this error message in the tip at the end of this section.

::: warning Incompatible type annotation in Python

Note that the error above will not happen in Python. The type annotation in
Python is just a **hint** for users and type checkers, but it does not affect
the runtime behavior of the code. In other words, when there are conflicts
between the type annotation and the literal type of the value, Python will take
the literal type of the value and ignore the type annotation.

If you want to ensure that the type annotation is compatible with the literal
type, you can use a type checker like `mypy` to check your code before running
it.

:::

### By constructors

The last scenario is when you use a **constructor** to create a variable. In
this case, the literal types will be converted into the data types specified in
the constructor.

To call a constructor, we can simply use the name of the type followed by
parentheses `()`, and then pass the literal into it. The above code can be
re-written with constructors as follows:

::: code-group

```mojo
def main():
    var a = UInt8(42)  # IntLiteral `42` is converted to `UInt8`
    var b = UInt32(0x1F2D)  # IntLiteral `0x1F2D` is converted to `UInt32`
    var c = Float16(3.14)  # FloatLiteral `3.14` is converted to `Float16`
    var d = Float32(
        2.71828e-10  # FloatLiteral `2.71828e-10` is converted to `Float32`
    )
    var e: List[Float32] = [1, 2, 3]
    # The list literal of `IntLiteral` is converted to `List[Float32]`
    var f = String("Hello, World!")  # `StringLiteral` is converted to `String`
```

:::

In Mojo as well as in Python, a constructor is a special method of the
corresponding type that initializes a new instance of the type, defined by the
method `__init__()`. Calling a constructor by its type name is just a shortcut
for calling the `__init__()` method of the type.

For example, the built-in `Int` type is an alias of `SIMD[DType.int, 1]` (see Chapter [Data type - SIMD](../advanced/simd.md#type-of-simd)), and `SIMD` has a `__init__()` method that takes a single argument `IntLiteral`. See the following code (simplified) from the standard library of Mojo:

```mojo
# Mojo standard library
# https://github.com/modular/modular/blob/main/Mojo/stdlib/std/simd.mojo

comptime Int = Scalar[DType.int]

struct SIMD[dtype: DType, length: SIMDLength](...):
    ...

    @implicit
    def __init__(out self, value: IntLiteral, /):
        """Initializes the SIMD vector with an integer."""
        ...
```

This allows you to create a new instance of `Int` by using the syntax `Int(value)`, where `value` is an `IntLiteral`.

You can also define such a `__init__()` method in **your own types** to allow
users to create instances from any literal types.

::: tip Convert a float literal to `Int`

In the code above, `var a: Int = 42.5` does not compile. The reason is that `Int` is an alias of `SIMD[DType.int, 1]`, and the `__init__()` method of `SIMD` that accepts a `FloatLiteral` checks at compile time whether the data type is a floating-point type (with a `comptime assert`, see Section [Check parameters](../advanced/comptime.md#check-parameters-comptime-assert-and-where) of Chapter [Compile-time programming](../advanced/comptime.md)). `DType.int` is not, so the compilation fails with "constraint failed: the SIMD type must be floating point".

Using the constructor, e.g., `var a = Int(42.5)`, does not help either. It calls the same `__init__()` method, and you get the same error. To convert a float literal into an integer, you have to first convert it into a floating-point type, and then into `Int`:

```mojo
def main():
    var a = Int(Float64(42.5))  # This will compile successfully
    print(a)  # Output: 42
```

In this case, the following steps will be performed:

1. `42.5` is inferred as `FloatLiteral`.
1. The `FloatLiteral` is converted into `Float64` by the constructor `Float64()`.
1. The `Float64` value is passed to the constructor `Int()`, which converts a SIMD value of another data type into `Int`. The decimal part is dropped.

:::
