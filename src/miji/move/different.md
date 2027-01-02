---
description: "Where Mojo behaves differently from Python: integers, floating-point numbers, strings, lists, and a table of other differences in syntax and built-in features."
title: "How Mojo differs from Python"
---

# Things that are different

The last chapter of the Miji showed you how much Mojo is similar to Python. In
most situations, you can safely rely on your Python knowledge and experience to
write Mojo code. This chapter continues to show you the differences between the
two languages, so that you won't be surprised when you encounter error messages
or strange results.

If you only want to look up how to write something in Mojo, see the page [From Python to Mojo](../misc/from-python).

This chapter will cover the following topics:

- [Data types](#data-types)
- [Other difference](#other-difference)

## Data types

In previous chapter, we introduced common data types in Mojo and Python, such as
`int`, `float`, `str`, `list`, `tuple`, `set`, and `dict`. In this chapter, we
will focus on the differences (nuances) between these data types in Mojo and
Python.

A table is better than hundreds of words. Let's first summarize the differences
in the following table:

| Python type  | Default Mojo type      | Be careful that                                                                                                                           |
| ------------ | ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `numpy.intp` | `Int`                  | Integers in Mojo have ranges. Be careful of overflow.                                                                                     |
| `int`        | `decimo.BInt`          | Arbitrary-precision integer type not supported by Mojo's stdlib, need to import third-party [Decimo](https://github.com/forfudan/decimo). |
| `float`      | `Float64`              | Almost the same behavior. You can safely use it.                                                                                          |
| `str`        | `String`               | Similar behavior, but there is no `len(s)`, and you have to say which unit you index, e.g., `s[codepoint=i]`.                             |
| `bool`       | `Bool`                 | A `Bool` is not a number in Mojo: `True + False` is an error.                                                                             |
| `list`       | `List`                 | Elements in `List` in Mojo must be of the same data type.                                                                                 |
| `tuple`      | `Tuple`                | Very similar, but you cannot iterate over a `Tuple` in Mojo.                                                                              |
| `set`        | `std.collections.Set`  | Elements in `Set` in Mojo must be of the same data type. You need `from std.collections import Set` to use it.                            |
| `dict`       | `std.collections.Dict` | Keys and values in `Dict` in Mojo must be of the same data type, respectively. `Dict` is built in, so you do not need to import it.       |

### Integer

In Mojo, there are multiple types for representing integers, but the most common
integer type (or integral type) is `Int`, which is either a 32-bit or 64-bit
signed integer depending on your system. It is ensured to cover the range of
addresses on your system. It is similar to the `numpy.intp` type in Python and
the `isize` type in Rust. Mojo also has other integer types with different sizes
in bits, such as `Int8`, `Int16`, `Int32`, `Int64`, `Int128`, `Int256` and their
unsigned counterparts.

You may think that this `Int` type is the same as the `int` type in Python, but it is not true. The `int` type in Python is an arbitrary-precision integer type, which means it can grow as large as the memory allows, e.g., 1 followed by 1000 zeros. In contrast, the `Int` type in Mojo is a fixed-size integer type, which means it has a limited range of values. On a 64-bit system, the range of `Int` of Mojo is from `-2^63` to `2^63 - 1`. If you try to conduct operations that exceed this range, you will encounter an overflow.

Thus, you need to always be careful when you are doing big integer calculations
in Mojo. If you really need to work on big integers that are larger than the
capacity of `Int`, you can consider using the `BigInt` type in the
[decimo package](../extend/decimo.md), which has the similar functionality as
the `int` type in Python.

::: info More on integers

We will discuss integral types in more detail in Section
[Integer](../basic/types#integers) of Chapter [Data types - basic](../basic/types.md).

:::

### Floating-point number

In Mojo, there are several types for representing floating-point numbers. They differ in the number of bits they use to store the value, such as `Float16`, `Float32`, and `Float64`. The most commonly used type is `Float64`, which is a double-precision floating-point number. It is similar to the `float` type in Python. If you do not specify the type of a floating-point number, Mojo will automatically use `Float64` as the default type.

In short, Mojo's `Float64` type is almost the same as Python's `float` type. You
can safely use it without worrying about the differences. Mojo also provides
other floating-point types with different sizes. You can wisely choose the
appropriate type based on your needs (desired precision and range).

::: info More on floats

We will discuss floating-point types in more detail in Section
[Floating-point number](../basic/types#floating-point-numbers) of Chapter
[Data types - basic](../basic/types.md).

:::

### String

::: info More on string

We will discuss the string type in more detail in Chapter
[Data type - string](../basic/string).

:::

Mojo's `String` type is similar to Python's `str` type, representing a sequence
of Unicode characters. However, there are some key differences that you should
be aware of:

| Functionality                           | Python `str`                          | Mojo `String`                                                                         |
| --------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------------- |
| Constructed string from string literals | Just write it, it is already a `str`  | Just write it, e.g., `var s = "Hello"`, or use `String()`                             |
| Use string methods on string literals   | Yes, a string literal is a `str`      | Most of them. For others, e.g., `replace()`, write `String("...")`                    |
| Non-owning view into a string           | N.A.                                  | `StringSpan`, and `StaticString` for constants                                        |
| Print string with `print()`             | Yes.                                  | Yes.                                                                                  |
| Format string with `format()`           | Yes, use `{}`.                        | Yes, use `{}`.                                                                        |
| Named fields and formatting styles      | Yes, e.g., `{name}` and `{:.2f}`.     | Not supported.                                                                        |
| f-strings                               | Yes.                                  | Not supported, but there are t-strings, e.g., `t"{name}"`.                            |
| Iteration over characters               | Yes, use `for i in s:` directly.      | Yes, use `for i in s:` directly.                                                      |
| Length of a string                      | `len(s)`, counted in code points.     | `s.byte_length()`, `s.count_codepoints()`, or `s.count_graphemes()`, and no `len(s)`. |
| UTF8-assured indexing and slicing       | Yes, use `s[i]` or `s[i:j]` directly. | Yes, but you must say which unit, e.g., `s[codepoint=i]`.                             |

When you assign a string literal to a variable in Mojo, e.g., `var s = "Hello"`, it becomes a `String`. You can also call most string methods directly on the literal, just as you would in Python:

```mojo
def main():
    var a = 18
    print("The value of a is {}".format(a))  # This works
```

Where Mojo still differs from Python is in the details of formatting. You cannot
name your fields inside the curly brackets, and you cannot indicate a formatting
style such as `.2f` for floating-point numbers or `.3%` for percentages.

Mojo also has no f-strings. It has **t-strings** instead, which you write with a
`t` prefix. They look the same as Python's f-strings, but they only assemble the
text at the moment it is actually needed:

```mojo
def main():
    var name = "Mojo"
    print(t"Hello, {name}!")
```

```output mojo
Hello, Mojo!
```

To iterate over the characters of a `String`, you write the same `for` loop as
in Python. The difference is what one step of the loop gives you: Python gives
you one **code point**, while Mojo gives you one **grapheme cluster**, which is
what a human being would call "one character" on the screen. For plain text the
two are the same thing, and you will not notice any difference:

```python
def main():
    s: str = "Hello, world! 你好，世界！"
    for c in s:
        print(c, end="")
main()
```

```output python
Hello, world! 你好，世界！
```

```mojo
def main():
    var my_string = String("Hello, world! 你好，世界！")
    for char in my_string:
        print(char, end="")
```

```output mojo
Hello, world! 你好，世界！
```

Indexing and slicing also work, but Mojo makes you say which unit you are
counting in, because a position in a UTF-8 string can mean a byte, a code point,
or a grapheme cluster. Instead of Python's `s[i]`, you write `s[byte=i]`,
`s[codepoint=i]`, or `s[grapheme=i]`. For the same reason, `len(s)` does not
exist in Mojo at all; you choose between `s.byte_length()`,
`s.count_codepoints()`, and `s.count_graphemes()`.

::: info Byte, code point, grapheme cluster

These three words will keep coming back. Sections
[Unicode and code points](../basic/string#unicode-and-code-points) and
[Grapheme clusters](../basic/string#grapheme-clusters) of Chapter
[Data type - string](../basic/string) explain them with figures. Sections
[Which unit are you iterating over?](../basic/string#which-unit-are-you-iterating-over),
[String length](../basic/string#string-length), and
[String indexing and slicing](../basic/string#string-indexing-and-slicing) then
show the three units at work.

:::

### List

In Python, a `list` is a mutable sequence type that can hold Python objects of
**any type**. In Mojo, a `List` is also a mutable sequence type but can only
hold objects of the **same type**. Here are some key differences between
Python's `list` and Mojo's `List`:

| Functionality      | Mojo `List`                           | Python `list`       |
| ------------------ | ------------------------------------- | ------------------- |
| Type of elements   | Homogeneous type                      | Heterogeneous types |
| Initialization     | `List[Type]()`, or `:List[Type] = []` | `list()` or `[]`    |
| Printing           | Use `print()`                         | Use `print()`       |
| Iterating          | Use `for` loop                        | Use `for` loop      |
| Slicing            | Return `Span`                         | Return a `list`     |
| Iterator returns   | Reference to element                  | The element itself  |
| List comprehension | Supported                             | Supported           |

The following things are common between `List` in Mojo and `list` in Python:

- You can retrieve the elements of a `List` in Mojo using **indexing**.
- You can also **append** elements to a `List` in Mojo using the `append()`
  method.
- You can use the `+` operator to concatenate two `List` objects.

Note that `+` takes over the list on the right, so you need to write `a + b.copy()` if you still need `b`, or `a + b^` if you do not. The `^` after a name hands over the value, and you cannot use the name `b` afterwards (see Section [Move values](../basic/copy#move-values)).

The other functionalities of `List` in Mojo would be different. Your knowledge
of Python's `list` may not always help you in Mojo. For example, to construct a
`List` in Mojo, you need to, sometimes, specify the type of the elements in the
list. See the following code:

```mojo
def main():
    var my_list_of_integers: List[Int] = [1, 2, 3, 4, 5]
    var my_list_of_floats: List[Float64] = [0.125, 12.0, 12.625, -2.0, -12.0]
    var my_list_of_strings: List[String] = ["Mojo", "is", "awesome"]
    var my_list_of_8bit_uint: List[UInt8] = [0, 255, 128]

    var an_array = [1, 2, 3, 4, 5]  # No annotation: this is an `Array[Int, 5]`
```

Since Mojo v1.0.0, a bare list literal gives you an `Array`, which cannot grow. To get a `List`, annotate the variable. See Section [Arrays](../basic/composite#arrays) for the difference. Since Mojo v1.2.0, an `Array` can also be sliced, e.g., `an_array[1:3]`, which gives you a `Span` (a view into the array).

We will discuss the list type in more detail in Chapter [Data types - composite](../basic/composite#lists), where Section [Memory layout of List type](../basic/composite#memory-layout-of-list-type) also compares the memory layouts of a list in Python and Mojo.

## Other difference

In addition to the differences in data types, there are some other differences
(maybe nuances) between Mojo and Python that you should be aware of:

| feature                                     | python                                                                  | mojo                                                                    |
| ------------------------------------------- | ----------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Variable definition                         | No keyword                                                              | `var` (required)                                                        |
| Variable re-definition possible?            | Yes                                                                     | Not in the same scope                                                   |
| Function definition                         | `def`                                                                   | `def`                                                                   |
| Argument behavior depends on?               | Whether the object is mutable                                           | Modifiers, e.g., `imm`, `mut`, `var`                                    |
| Argument passed by?                         | New name for the same object                                            | Value (`var`) or reference (`imm`, `mut`)                               |
| Default argument value                      | Evaluated once and shared by all calls                                  | Never changed by a call: read-only, or a new copy for each call (`var`) |
| Raises in the function signature            | No need                                                                 | Needed (`raises`)                                                       |
| Catch a specific type of error              | `except ValueError as e:`                                               | `except IOError as e:` (v1.3.0+), no exception hierarchy                |
| A main function is needed                   | No                                                                      | Yes                                                                     |
| Function overloading                        | No                                                                      | Yes                                                                     |
| Lambda expressions                          | `lambda x: x * 2`                                                       | `lambda (x: Int): x * 2`, types inferred from context (v1.3.0+)         |
| Chained comparison                          | Yes                                                                     | Yes                                                                     |
| `a = b` for lists                           | Copy reference                                                          | Error, use `b.copy()` (deep copy) or `b^` (transfer)                    |
| Define a type                               | `class`                                                                 | `struct`                                                                |
| Class or struct inheritable?                | Yes                                                                     | No                                                                      |
| Define attributes in class / struct         | No, but can use type annotation                                         | Yes, use `var`                                                          |
| Compile time parameterization               | No                                                                      | Yes                                                                     |
| Generic and traits                          | Mostly for type checkers, e.g., `Protocol`, or `def f[T](x: T)` (3.12+) | Yes                                                                     |
| Dunder methods to access built-in functions | Yes                                                                     | Yes, via traits                                                         |
| Operators overloading                       | Yes                                                                     | Yes, via dunder methods                                                 |
| Pattern matching                            | `match`/`case` (3.10+)                                                  | `match`/`case` (v1.2.0+), no mapping or positional class patterns       |
| Enumerations                                | `enum` module, `class Color(Enum)`                                      | `enum` and `union` keywords (v1.3.0+)                                   |
| Early exit with `guard`                     | No                                                                      | `guard` statement (v1.3.0+)                                             |
| Transfer ownership of variables             | No                                                                      | Yes, use `a = b^`                                                       |

::: warning Code that compiles, but gives a different result than in Python

Most differences are easy to notice, because Mojo gives you an error. The following lines are more dangerous. Once you have declared the variables with `var` (and the list of lists as a `List[List[Int]]`), they compile, but the result is not what you know from Python:

| Code                                                      | Python                 | Mojo                  |
| --------------------------------------------------------- | ---------------------- | --------------------- |
| `a / b`, where `a` is `7` and `b` is `2`                  | `3.5`                  | `3`                   |
| `2 ** 64`                                                 | `18446744073709551616` | `0`                   |
| `s.find("z") == -1`, where `s` does not contain `z`       | `True`                 | `False`               |
| `b = a.copy()` for a list of lists, then `b[0].append(5)` | `a` also changes       | `a` does not change   |
| `i = 10`, then `for i in range(3): pass`, then `print(i)` | `2`                    | `10`                  |
| `max([1, 9])`                                             | `9`                    | `[1, 9]`              |
| `assert x > 0`, where `x` is `-1`                         | Raises an error        | No error by default   |
| write to a file opened with `"r"`                         | Raises an error        | The text is lost      |
| write to a file in a folder that does not exist           | Raises an error        | The folder is created |

The reasons are as follows:

- An `Int` has only 64 bits, and `/` between two `Int` variables gives an `Int`.
- `find()` does not return `-1`. It returns an `Optional`, a box that holds either the position or nothing.
- `copy()` of a list also copies the inner lists.
- The variable of a `for` loop is a new variable that only exists in the loop.
- `max()` compares its arguments with each other, but it does not look into `[1, 9]`.
- `assert` only stops the program if you switch the check on.
- For the last two rows, see the box in Section [Modes of files](../basic/files#modes-of-files).

We will come back to these points later.

:::

::: info Where these are explained

Do not try to remember these two tables. Every row of the table of features gets a chapter of its own later in the Miji: [Variables](../basic/variables) for `var`, re-definition, and scopes; [Functions](../basic/functions) for `def` and lambda expressions; [Functions - `imm`, `mut`, and `var`](../basic/modifiers) for the argument modifiers; [Structs](../basic/structs) for `struct` and its fields; [Error handling and raises](../basic/errors) for `raises` and typed `except` clauses; [Pattern matching](../basic/matching) for `match`, `case`, and the `guard` statement; [Enums and unions](../basic/enums) for `enum` and `union`; [Ownership](../advanced/ownership) for copying and for the transfer operator `^`; [Parameterization](../advanced/parameterization) for compile-time parameters; and [Generic and traits](../advanced/generic) for traits, dunder methods, and operator overloading.

:::
