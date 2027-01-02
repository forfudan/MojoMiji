# Operators and assignment expressions

> Sugar is good, but bad.  
> -- Yuhao Zhu, *Gate of Heaven*

Operators are symbols that perform operations on one or more operands. They are
fundamental building blocks of any programming language, including Mojo and
Python. Operators allow you to perform calculations, comparisons, logical
operations, and more.

The Mojo's operators and assignment expressions are very similar to Python's. If
you are already familiar with Python, just scan through this chapter and focus
on the differences.

This chapter covers the following topics:

- Operators in Mojo and how they differ from Python's
- Chained comparison
- Assignment expressions, including the operator `^` for the transfer of ownership

## Operators

In Python, we have arithmetic operators (`+`, `-`, `*`, `/`, `%`, `**`),
comparison operators (`==`, `!=`, `<`, `>`, `<=`, `>=`), logical operators
(`and`, `or`, `not`), bitwise operators (`&`, `|`, `^`, `~`), and assignment
operators (`=`, `+=`, `-=`, etc.).

Mojo starts from **the same operator system** as Python, and most operators have the same meaning. The difference you are most likely to meet is `/` between two integers, which gives an integer in Mojo, not a float (see below). Integer operators also work on fixed-size integers, so they can overflow (see Section [Integer overflow](../basic/types.md#integer-overflow) of Chapter [Data types - basic](../basic/types.md)), and `**` with a negative exponent is an error for integers. The **operator precedence and associativity** are also the same in both languages.

Moreover, there some additional operators in Mojo that are not available in
Python. These operators are used to support Mojo's unique features.

The following table summarizes the most important operators in Mojo, ranking
from highest to lowest precedence. Within the same precedence level, the
operators associativity is applied from left to right, except for the
exponentiation operator `**`, which is right associative, e.g., `2**3**4` is
evaluated as `2**(3**4)`.

| Operator                                                         | Description                                                             | Dunder                                                                       | Notes                                         |
| ---------------------------------------------------------------- | ----------------------------------------------------------------------- | ---------------------------------------------------------------------------- | --------------------------------------------- |
| `()`                                                             | Parentheses                                                             |                                                                              |                                               |
| `x[]`                                                            | De-referencing (a pointer)                                              |                                                                              | **Not in Python**; equivalent to `*x` in Rust |
| `x[i]`, `x[i:j]`, `x[i:j:k]`                                     | Indexing (subscription) and slicing                                     | `__getitem__()`                                                              |                                               |
| `**`                                                             | Power (exponentiation)                                                  | `__pow__()`                                                                  |                                               |
| `-x`, `~x`                                                       | Negative and bitwise not                                                | `__neg__()`, `__invert__()`                                                  |                                               |
| `*`, `@`, `/`, `//`, `%`                                         | Multiplication, matrix multiplication, division, floor division, modulo | `__mul__()`, `__matmul__()`,  `__truediv__()`, `__floordiv__()`, `__mod__()` | On integers, `/` truncates; see below         |
| `+`, `-`                                                         | Addition and subtraction                                                | `__add__()`, `__sub__()`, `__radd__()`, `__rsub__()`                         |                                               |
| `<<`, `>>`                                                       | Bitwise left and right shift                                            | `__lshift__()`, `__rshift__()`                                               |                                               |
| `&`                                                              | Bitwise and                                                             |                                                                              |                                               |
| `^`                                                              | Bitwise exclusive or                                                    |                                                                              |                                               |
| `\|`                                                             | Bitwise or                                                              |                                                                              |                                               |
| `in`, `not in`, `is`, `is not`, `<`, `<=`, `>`, `>=`, `==`, `!=` | Comparisons                                                             | `__lt__()`, `__le__()`, `__gt__()`, `__ge__()`, `__eq__()`, `__ne__()`       |                                               |
| `not x`                                                          | Boolean not (unary)                                                     |                                                                              |                                               |
| `and`                                                            | Boolean and (binary)                                                    |                                                                              |                                               |
| `or`                                                             | Boolean or (binary)                                                     |                                                                              |                                               |
| `y if x else z`                                                  | Conditional expression (ternary)                                        |                                                                              |                                               |

The bitwise operators work on the individual bits of an integer. You will seldom need them at the beginning. Section [Bit operations](../extend/chinese-calendar.md#bit-operations) of Chapter Chinese calendar in Mojo explains them with an example.

::: warning `/` between integers

In Python, `/` always gives a `float`, so `-7 / 2` is `-3.5`. In Mojo, `/` between two integer values gives an integer of the same type, rounded toward zero. `//` and `%` work as in Python, so `//` rounds down. For example, if `x` is `-7` and `y` is `2`, the exact result `-3.5` is rounded in two directions:

```match
title: `/` rounds toward zero, and `//` rounds down

exact result | -4 {.any}  | -3.5      | -3 {.any}  | -2 {.any} | -1 {.any} | 0 {.any}
`x // y`     | -4 {.yes}  | ← {.any}
`x / y`      |            | → {.any}  | -3 {.yes}
```

The remainder `x % y` is `1`. If you want `-3.5`, convert first, e.g., `Float64(x) / Float64(y)`. Integer literals are an exception: `print(-7 / 2)` prints `-3.5`, because the compiler computes it with literal types.

:::

::: background Why `/` between integers gives an integer

In Python, `7 / 2` is always `3.5`. Mojo once did the same for `Int`: `Int` division returned a `Float64`. However, the other integer types, such as `Int32` or `UInt8`, already returned an integer of their own type. The design proposal [Division Semantics](https://github.com/modular/modular/blob/main/Mojo/proposals/truediv.md) (January 2026) says that this inconsistency "creates problems for generic programming and can lead to subtle bugs".

The proposal gives four reasons to change `Int`. First, `Int` was about to become a `SIMD` type (see Chapter [Data types - basic](../basic/types.md)), so the two had to behave alike. Second, "System programmers and kernel engineers expect integer division to yield an integer." Third, the old `/=` on `Int` did floor division while `/` did float division, which was confusing. Fourth, a strict rule can be relaxed later without breaking anyone's code, so it is the safer choice for 1.0. It also says plainly: "Semantic compatibility with Python numerics is not a goal of Mojo".

Mojo v0.26.2 (2026-03-19) made the change. The [release notes](https://mojolang.org/releases/v0.26.2/) say that `Int.__truediv__()` "now performs truncating integer division, returning `Int`". Truncating means rounding toward zero, as in C and Rust. The proposal left the literal types out on purpose, because they "generally won't be used in generic algorithms", which is why `-7 / 2` written with literals still gives `-3.5`. For more examples, see Section [Division of integers](../extend/decimo.md#division-of-integers) of Chapter [Arbitrary-precision numbers](../extend/decimo.md).

:::

Similar to Python, Mojo also supports **operator overloading**. You can define
custom behavior for operators by implementing the corresponding dunder methods
in your structs. We will cover this topic in more detail in Chapter
[Structs](../basic/structs) and Chapter [Generic and traits](../advanced/generic.md).

## Chained comparison

In Mojo, you can chain comparison operators (e.g., `>`, `<`, `>=`, `<=`, `==`,
`!=`) together, similar to Python. For example, `(a < b) and (b < c)` can be
shortened as `a < b < c`. This feature is known as **chained comparison**.

More specifically, the compiler will do the following transformation when it
sees a chained comparison:

`a operator1 b operator2 c` => `(a operator1 b) and (b operator2 c)`

The chained comparison can be extended to even more than operands. The compiler
will compare each consecutive pair of operands and then combine the results with
`and`s. For example, `a < b < c < d < e` will be transformed into
`(a < b) and (b < c) and (c < d) and (d < e)`.

This feature is actually closer to the `mathematical` definition. In
mathematics, when we use multiple comparison operators, we mean that
**all consecutive pairs of comparisons are true at the same time**. For example,

$$a < b < c = d \le e < f$$

means $a < b$, $b < c$, $c = d$, $d \le e$, and $e < f$ are all true at the same
time.

::: danger Chained comparison: Syntax sugar or poison?

I would say that I love almost every piece of Python syntax, except for two
things: (1)
[no optional block ending keyword](../move/common#code-blocks)
and (2) chained comparison.

Some people may find chained comparison a very sweet and useful syntax sugar.
For example, you can use `a < b < c` instead of writing `(a < b) and (b < c)`,
which is more intuitive. Other people, including me, may find this syntax sugar
rather toxic, which may cause confusion and unintended behavior. For example,
the following code may not behave as you expect:

```mojo
print(True == False == False)
```

Since the two `==` operators are of the same precedence, you may naturally think
that the code will be evaluated from left to right as
`(True == False) == False`, which is then evaluated as `False == False`,
resulting in `True`.

However, the output is actually `False` (in both Python and Mojo). Why?

This is because `==` is also a comparison operator, and the chained comparison
will be applied here. The expression `True == False == False` will first be
transformed into `(True == False) and (False == False)`, which is then evaluated
as `False and True`, resulting in `False`.

This phenomenon can be confusing, especially when you previously programmed in
other languages that do not support chained comparison. So you need to be very
careful when using chained comparison in Mojo. If you are not sure, always use
parentheses to make the order of evaluation explicit, e.g.,
`(True == False) == False`.

:::

## Assignment expressions

Mojo's assignment expressions are also similar to Python's, with one more
operator for transfer of ownership. Below is a summary of the assignment
expressions in Mojo. Note that the dunders for the augmented assignment
operators starts with `i`, which stands for "in-place".

| Operator              | Description                           | Dunder                           | Notes                                                         |
| --------------------- | ------------------------------------- | -------------------------------- | ------------------------------------------------------------- |
| `y = x`               | Assignment                            | `__init__(*, copy: Self)`        | Different from Python. It copies values instead of references |
| `y = x^`, `y = f(x^)` | Assignment with transfer ownership    | `__init__(*, deinit move: Self)` | **Not available in Python**, similar to `x = y` in Rust       |
| `y += x`              | Augmented assignment (addition)       | `__iadd__()`                     |                                                               |
| `y -= x`              | Augmented assignment (subtraction)    | `__isub__()`                     |                                                               |
| `y *= x`              | Augmented assignment (multiplication) | `__imul__()`                     |                                                               |
| `y /= x`              | Augmented assignment (division)       | `__itruediv__()`                 |                                                               |
| `y //= x`             | Augmented assignment (floor division) | `__ifloordiv__()`                |                                                               |

We can see that Mojo has an additional assignment operator `x = y^`, which is
used to transfer ownership of the value from `y` to `x`. This operator is not
available in Python, but it is very useful in Mojo especially when we want to
avoid excessive copying of large data structures. This is an advanced feature
and you do not need to use it in most cases. We have briefly discussed it in
Chapter [Copy and move](../basic/copy) earlier and will cover this topic in more
detail in Section
[Copy constructor vs move constructor](../advanced/ownership#copy-constructor-vs-move-constructor) of
Chapter [Ownership](../advanced/ownership.md).

::: tip The walrus operator `:=`

Python's walrus operator `:=` assigns a value inside an expression, and it creates the name if it does not exist yet. Mojo also has `:=`, but it only assigns to a variable that already exists. So you need to declare it with `var` first:

```mojo
def main():
    var n: Int
    if (n := 5) > 3:
        print("n =", n)
```

```output mojo
n = 5
```

:::
