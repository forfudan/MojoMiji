---
description: "Integers, floating-point numbers, and Booleans in Mojo, compared with Python: fixed sizes, integer overflow, and conversion between types."
---

# Data types - basic

> If we were to have the same ancestor with horses instead of apes, we would > have been able to invent computers much earlier.  
> -- Yuhao Zhu, *Gate of Heaven*

Types of data are the foundation of programming languages. They define how one and zeros in the memory are interpreted as human-readable values. Mojo's data types are similar to Python's, but with some differences due to Mojo's static compilation nature.

In this chapter and several later ones, we will discuss the most common data types in Mojo. They can be categorized into several categories: scalar types (integer, floats), composite types (list, dictionary, set, tuple, SIMD), text types (string), and others types (boolean, literal).

This chapter starts with the scalar types and the boolean type, which are the most basic and simplest data types in Mojo. They represent single values that are stored in the memory with a fixed and relatively small size. The [composite types](../basic/composite), the [dictionaries, sets, and tuples](../basic/collections), the [string type](../basic/string), the [literal types](../basic/literal), and the Mojo-featured [SIMD type](../advanced/simd) will be further discussed in separate chapters. Before we come to them, we will see in Chapter [Copy and move](../basic/copy) how values are passed from one variable to another.

The following topics will be covered in this chapter:

- Glance of data types in Mojo and their differences from Python
- Integers
- Floating-point numbers
- Boolean
- Exercises

## Glance of data types in Mojo

The following table summarizes the most common data types in Mojo and their
corresponding types in Python:

| Python type | Mojo type              | Description                               | Be careful that                                                                |
| ----------- | ---------------------- | ----------------------------------------- | ------------------------------------------------------------------------------ |
| `int`       | `Int`                  | [Integer](#integers)                      | Integers in Mojo have a limited range. Be careful of **overflow**.             |
| `float`     | `Float64`              | [Floating-point](#floating-point-numbers) | Almost the same behavior. You can safely use it.                               |
| `bool`      | `Bool`                 | [Boolean](#boolean)                       | A `Bool` is not a number in Mojo: `True + False` is an error.                  |
| `list`      | `List`                 | List                                      | Elements in `List` in Mojo must be of the same data type.                      |
| `tuple`     | `Tuple`                | Tuple                                     | Very similar, but you cannot iterate over a `Tuple` in Mojo.                   |
| `set`       | `std.collections.Set`  | Set                                       | Elements in `Set` in Mojo must be of the same data type.                       |
| `dict`      | `std.collections.Dict` | Dictionary (hashmap)                      | Keys and values in `Dict` in Mojo must be of the same data type, respectively. |
| `str`       | `String`               | String (text)                             | Similar behaviors. Note that `String` in Mojo is rapidly evolving.             |

You may wonder what happens when you assign a value of these types to another variable. For the simple types in this chapter, `var b = a` copies the value, as we have seen in Chapter [Variables](../basic/variables#assign-values-between-variables). For lists and dictionaries, it is not so simple. We will discuss this in the next chapter, [Copy and move](../basic/copy).

## Integers

In Mojo, the most common integer type is `Int`, which is either a 32-bit or
64-bit signed integer depending on your system. It is ensured to cover the range
of addresses on your system. It is similar to the `numpy.intp` type in Python
and the `isize` type in Rust. Note that it is different from the `int` type in
Python, which is an arbitrary-precision integer type.

Mojo also has other integer types with different sizes in bits, such as `Int8`,
`Int16`, `Int32`, `Int64`, `Int128`, `Int256` and their unsigned counterparts
`UInt8`, `UInt16`, `UInt32`, `UInt64`, `UInt128`, `UInt256`. A value of
each type takes exactly the number of bits in the name of the type, e.g., an `Int8` takes 8 bits (1 byte), and an `Int64` takes 64 bits (8 bytes). This size never changes, no matter how big or small the number is.

The table below summarizes the integer types in Mojo and corresponding integer
types in Python:

| Mojo Type     | Python Type    | Description                                                 |
| ------------- | -------------- | ----------------------------------------------------------- |
| `Int`         | `numpy.intp`   | 32-bit or 64-bit signed integer, depending on the system.   |
| `Int8`        | `numpy.int8`   | 8-bit signed integer. Range: -128 to 127.                   |
| `Int16`       | `numpy.int16`  | 16-bit signed integer. Range: -32768 to 32767.              |
| `Int32`       | `numpy.int32`  | 32-bit signed integer. Range: -2147483648 to 2147483647.    |
| `Int64`       | `numpy.int64`  | 64-bit signed integer. Range: -2^63 to 2^63-1.              |
| `Int128`      | N.A.           | 128-bit signed integer. Range: -2^127 to 2^127-1.           |
| `Int256`      | N.A.           | 256-bit signed integer. Range: -2^255 to 2^255-1.           |
| `UInt`        | `numpy.uintp`  | 32-bit or 64-bit unsigned integer, depending on the system. |
| `UInt8`       | `numpy.uint8`  | 8-bit unsigned integer. Range: 0 to 255.                    |
| `UInt16`      | `numpy.uint16` | 16-bit unsigned integer. Range: 0 to 65535.                 |
| `UInt32`      | `numpy.uint32` | 32-bit unsigned integer. Range: 0 to 4294967295.            |
| `UInt64`      | `numpy.uint64` | 64-bit unsigned integer. Range: 0 to 2^64-1.                |
| `UInt128`     | N.A.           | 128-bit unsigned integer. Range: 0 to 2^128-1.              |
| `UInt256`     | N.A.           | 256-bit unsigned integer. Range: 0 to 2^256-1.              |
| `decimo.BInt` | `int`          | Arbitrary-precision. Binary (base 2^64) representation.     |

Since **Mojo v1.0.0**, `Int` is not a type of its own any more: it is a name for `Scalar[DType.int]`, which is the same thing as `SIMD[DType.int, 1]`. A `SIMD` value holds one or several numbers of the same type, and the processor can compute them all at once. The brackets give the type of the numbers and how many there are, so `SIMD[DType.int, 1]` is a single integer. You do not have to think about this most of the time, but it explains why the compiler sometimes talks about `SIMD` when you thought you were writing an `Int`. We come back to this in Section [Type of SIMD](../advanced/simd.md#type-of-simd) of Chapter [Data type - SIMD](../advanced/simd.md).

::: background Why `Int` is not Python's `int`

Python's `int` never overflows, so you may wonder why Mojo did not copy it. The design proposal [Canonicalize APIs around Int](https://github.com/modular/modular/blob/main/Mojo/proposals/canonicalize-int.md) (December 2025) answers with a quote from Chris Lattner: "Mojo is a performance oriented language, we want the defaults to be fast - so long as that doesn't sacrifice our goal to get to eventual memory safety." From this, the proposal concludes that "Mojo's `Int` will not be an arbitrary precision integer, and therefore it is not an equivalent of Python's `int`". It also says that `Int` operations do not check for overflow, because such checks "would be impractical for core numeric types" in code that needs to be fast.

The same proposal also decided that lists should not take negative indices, because `Int` is not Python's `int` and the check would cost time. Mojo removed them in v1.0.0b1 (see the box "Lists did not always check bounds" in Chapter [Data types - composite](../basic/composite.md)).

How `Int` became an alias of `Scalar[DType.int]` in Mojo v1.0.0, which made some conversions stricter (see Section [Integer conversion](#integer-conversion)), is told in the box "How `Int` joined the SIMD family" in Chapter [Data type - SIMD](../advanced/simd.md#type-of-simd).

:::

### Create an integer

You can create a integer variable in decimal, binary, hexadecimal, or octal
format. If we do not explicitly specify the type of the integer literal, the
compiler will infer it as `Int` by default. If we explicitly specify the type of
the integer, or we use the constructor of the integer type, the compiler will
use that type. The following example shows how to create integer variables in
different formats:

```mojo
# src/basic/types/integers.mojo
def main():
    var a = 0x1F2D  # Hexadecimal
    var b = 0b1010  # Binary
    var c = -0o17  # Octal
    var d = 1234567890  # Decimal
    var e: UInt32 = 184  # 32-bit unsigned Integer
    var f = Int128(12345)  # 128-bit Integer from constructor
    var g: Int8 = Int8(
        12
    )  # 8-bit Integer from constructor and with type annotation
    var h = SIMD[DType.int, 1](10)  # Integer with index type
    print(a, b, c, d, e, f, g, h)
```

---

To allow Mojo to **infer the type of an integer literal** without explicit type
annotation, you can use the following rules:

1. If the integer literal is a decimal number without any prefix or decimal
   point, Mojo will infer it as `Int` by default.
1. If the integer literal starts with `0x` without dot, Mojo will infer it as a
   hexadecimal number and use `Int` as the type.
1. If the integer literal starts with `0b` without dot, Mojo will infer it as a
   binary number and use `Int` as the type.
1. If the integer literal starts with `0o` without dot, Mojo will infer it as an
   octal number and use `Int` as the type.

### Integer overflow

Integral types in Mojo are of fixed size, meaning that they can only hold
values within a specific range. If the value assigned to an integer variable
exceeds the range of the specified type, you may encounter either an error or an
overflow. For example, if you try to assign the value 256 to a variable of type
`UInt8`, you will encounter an overflow.

```mojo
def main():
    var overflow: UInt8 = 256
    print(overflow)
```

```output mojo
0
```

This is because `UInt8` has only 8 bits and can only hold values from 0 to 255. The number 256 needs a ninth bit, which is lost:

```match
title: the 8 bits of a `UInt8`, with the highest bit on the left

256 in binary    | 1 {.no} | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0  => no: needs 9 bits
overflow: UInt8  |         | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0  => yes: 0
```

We say that the number **wraps around** and becomes 0, which is the result of the overflow. This
behavior is similar to that in most programming languages, except Python, which
has arbitrary-precision integers.

Note that there is no error message printed in this case. This is because Mojo
does not perform runtime checks for integer overflows by default. We need to be
very careful when using integer types in Mojo compared to Python. If you really
need to work on big integers that are larger than the capacity of `Int`, you can
consider using the `BigInt` type, which has the similar functionality as the
`int` type in Python.

If the type is signed, such as `Int8`, the result can even be negative. For example, `127 + 1` is `-128`. The following figure shows why we say "wrap around": the numbers of an integer type form a ring, and adding 1 goes one step clockwise. Each dot stands for eight bits. The number inside the ring is their value as a `UInt8`, and the bold number outside is their value as an `Int8`. The two arrows show where the largest number meets the smallest one. Python's `int` has no largest number, so it is drawn as a straight line below the ring:

```sketch
title: the numbers of a Mojo integer type form a ring, while Python's `int` goes on
size: 500 376

circle 250 150 104 {.thick}
dot 284 52
text 290 33 0 {.middle .bold}
text 277 71 0 {.middle}
dot 354 150
text 380 150 64 {.middle .bold}
text 332 150 64 {.middle}
dot 284 248
text 290 267 127 {.middle .bold}
text 277 229 127 {.middle}
dot 216 248
text 210 267 -128 {.middle .bold}
text 223 229 128 {.middle}
dot 146 150
text 120 150 -64 {.middle .bold}
text 168 150 192 {.middle}
dot 216 52
text 210 33 -1 {.middle .bold}
text 223 71 255 {.middle}
text 250 142 inside: `UInt8` {.middle .note}
text 250 162 outside: `Int8` {.middle .note}
arrow 239 71 263 71 {.hl .thick}
text 250 92 255 + 1 = 0 {.middle}
arrow 266 267 240 267 {.hl .thick}
text 250 290 127 + 1 = -128 {.middle .bold}

arrow 30 342 470 342 {.thick}
text 30 318 Python's `int` {.note}
line 60 337 60 347
text 60 360 126 {.middle}
line 110 337 110 347
text 110 360 127 {.middle}
line 160 337 160 347
text 160 360 128 {.middle}
line 210 337 210 347
text 210 360 129 {.middle}
line 290 337 290 347
text 290 360 255 {.middle}
line 340 337 340 347
text 340 360 256 {.middle}
line 390 337 390 347
text 390 360 257 {.middle}
text 250 360 ... {.middle}
text 440 360 ... {.middle}
```

We will discuss about integer overflow and Big Integer type in detail in Chapter
[Arbitrary-precision numbers](../extend/decimo.md).

### Integer conversion

If you want to add up two `Int32` numbers, you can simply use the `+` operator.
The resulting value will be `Int32` as well. However, in Mojo, you are not
allowed to add up two integers of different types, such as `Int32` and `Int64`.
In other words,
**Mojo does not support implicit conversion between integer types**.

For example, the following code will raise an error:

```mojo
# src/basic/types/integer_operations_on_incompatible_types.mojo
# This code will not compile
def main():
    var a: UInt8 = 12
    var b: Int8 = 23
    var c: Int128 = 1234

    print("a + b =", a + b)
    print("a - c =", a - c)
    print("b * c =", b * c)
```

Some of the errors you will see are:

```console
error: invalid call to '__add__': value passed to 'rhs' cannot be converted from 'Int8' to 'UInt8'
    print("a + b =", a + b)
                     ~~~~^
error: invalid call to '__sub__': value passed to 'rhs' cannot be converted from 'Int128' to 'UInt8'
    print("a - c =", a - c)
                     ~~~~^
error: invalid call to '__mul__': value passed to 'rhs' cannot be converted from 'Int128' to 'Int8'
    print("b * c =", b * c)
                     ~~~~^
```

To fix this, you need to explicitly convert the integer types to the same type
before performing the operation. You can do this by using the **constructor**,
which is a special method that initializes a new instance of a specific type.
The constructors are usually of
**the same as the name of the corresponding type**, e.g., `Int8()`, `UInt16()`,
`Int128()`, etc. You can use the constructor to convert an integer to another
type, like this:

```mojo
# src/basic/types/integer_operations_with_type_conversion.mojo
def main():
    var a: UInt8 = 12
    var b: Int8 = 23
    var c: Int128 = 1234

    print("a + b =", UInt16(a) + UInt16(b))  # Type conversion to UInt16
    print("a - c =", Int128(a) - c)  # Type conversion to Int128
    print("b * c =", Int64(b) * Int64(c))  # Type conversion to Int64
```

It compiles now:

```output mojo
a + b = 35
a - c = -1222
b * c = 28382
```

::: warning `Int` is no longer a free pass

Until v1.0.0, `Int` was the one exception to the rule: it converted implicitly
to any other integer type, so you could pass an `Int` to a function expecting an
`Int64` and Mojo would sort it out. That is no longer true. Now that `Int` is
simply `Scalar[DType.int]`, it plays by the same rules as every other integer
type:

```mojo fails
def takes64(x: Int64) -> Int64:
    return x

def main():
    var i: Int = 5
    print(takes64(i))       # error: cannot be converted from 'Int' to 'Int64'
    print(takes64(Int64(i)))  # Write the conversion yourself.
```

If you are porting code that used to compile, this is the change most likely to
have broken it. The fix is always the same: wrap the value in the constructor of
the type you need.

:::

::: danger Downward conversion may lose precision

In Mojo, you can convert an integer to a smaller integer type with narrower
range, e.g., from `Int128` to `Int64` in the previous example. However, you
should be careful when doing this, as it may lead to loss of precision or
overflow. In some other programming languages, such downward conversion may
raise an error or warning.

:::

A constructor also converts between text and numbers. For example, `Int("42")` gives you the integer `42`, and `String(42)` gives you the text `"42"`. If the text is not a number, `Int()` raises an error. Thus, the function that calls it needs the keyword `raises` (see Section [`raises` in function signature](./errors#raises-in-function-signature)).

## Floating-point numbers

Compared to integer types, floating-point numbers in Mojo share more
similarities with Python. The table below summarizes the floating-point types in
Mojo and corresponding types in Python:

| Mojo Type | Python Type     | Description                                                                     |
| --------- | --------------- | ------------------------------------------------------------------------------- |
| `Float64` | `float`         | 64-bit double-precision floating-point number. Default type for floats in Mojo. |
| `Float32` | `numpy.float32` | 32-bit single-precision floating-point number.                                  |
| `Float16` | `numpy.float16` | 16-bit half-precision floating-point number.                                    |

To construct a floating-point number in Mojo, you can do that in three ways:

1. Simply assign a floating-point literal to a variable without type
   annotations. A floating-point literal is a number with a decimal point or in
   scientific notation, e.g, `3.14` or `1e-10`. Mojo will automatically use
   `Float64` as the default type.
1. Use type annotations to specify the type of the floating-point number, e.g.,
   `var a: Float32 = 3.14`.
1. Use the corresponding constructor, e.g., `Float64(3.14)`, `Float32(2.718)`,
   or `Float16(1.414)`.

See the following examples.

::: code-group

```mojo
def main():
    # Float64 by default
    var a = 3.14
    # Float32 with type annotation
    var b: Float32 = 2.718
    # Float16 with constructor
    var c = Float16(1.414)
    
    print(a, b, c)
```

```output mojo
3.14 2.718 1.4140625
```

```python
def main():
    # 64-bit float by default
    a = 3.14
    # Create a 64-bit float with type annotation
    b: float = 2.718
    # Create a float with constructor (Python's built-in `float` is always 64-bit)
    c = float(1.414)

    print(a, b, c)

main()
```

```output python
3.14 2.718 1.414
```

:::

::: warning Floating-point values are inexact

You may find that the output of `Float16(1.414)` is `1.4140625`, which is not
exactly `1.414`. This is because floating-point numbers are inexact
representations of real numbers. This is because floating-point numbers are
internally represented in binary format, while it is printed in decimal format.
Not all decimal numbers can be represented exactly in binary format, and vice
versa. Thus, when you create a floating-point number, e.g., `Float16(1.414)`, it
may be stored as the closest representable value in binary format, which is
`1.4140625` in this case.

This is a common issue in many programming languages, including Python. You can
have two methods to avoid or mitigate this issue:

1. Use higher precision floating-point types, such as `Float64` or `Float32`,
   which can represent more decimal places and reduce the error. Note that the
   values are still inexact, but the error can be negligible.
1. Use the big decimal type, which is internally presented in base 10. It can
   represent decimal numbers exactly, but it is slower than floating-point
   types.

We will discuss more about the inexactness of floating-point numbers and big
decimal types in the chapter [Arbitrary-precision numbers](../extend/decimo.md).

:::

## Boolean

The boolean type is a simple data type that can only have two possible states:
true and false (or, yes and no, 1 and 0...). These two states are mutually
exclusive and exhaustive, meaning that a boolean value can only be either true
or false, and there are no other possible values.

The mojo's boolean type is renamed as `Bool`. The two states are `True` and
`False`. It is comparable to the `bool` type in Python, but with the first
letter capitalized.

The `Bool` type is saved as a single byte in the memory.

### Implicit conversion

Unlike Python, Mojo's Boolean values cannot be implicitly converted to integers
for arithmetic operation, even though the bit representation of `True` is
equivalent to `1` and `False` is equivalent to `0`. Thus, the following code
will **not work** in Mojo:

::: code-group

```mojo fails
# This code will not compile
def main():
    print(True + False)
# Error
```

```python
def main():
    print(True + False)
main()
```

```output python
1
```

:::

## Exercises

### Exercises on integer types

Now we want to calculate the $12345^5$. Since the result is big (around 20 digits), we use `Int128` to avoid overflow. Try to run the following code in Mojo and see what happens. Explain why the result is unexpected and how to fix it.

```mojo
def main():
    var x = 12345
    var a: Int128 = Int128(x ** 5)
    print(a)
```

::: details Answer

The result is `-8429566654717360231`. It is a negative number, which is unexpected. The correct answer should be `286718338524635465625`. Usually, when we see a negative value, we know that it is probably due to an overflow.

The reason is that, when we write `var x = 12345`, we did not explicitly specify the type of the variable. As mentioned above, if we do not explicitly specify the type of the integer literal, the compiler will infer it as `Int` by default. Thus, `x` is saved as an `Int` type (64-bit signed integer on a 64-bit system), and `x ** 5` is also calculated as an `Int`.

Since the result of `x ** 5` exceeds the maximum value of `Int` type (`2^63 - 1`), an overflow occurs. And value of `x ** 5` becomes `-8429566654717360231`. This wrong value is then converted to `Int128` and assigned to the variable `a`.

To fix this, we need to convert `x` to `Int128` before the calculation, like this:

```mojo
def main():
    var x = 12345
    var a = Int128(x) ** 5
    print(a)
```

Now the result will be `286718338524635465625`, which is the correct answer.

Interestingly, `var a: Int128 = 12345 ** 5` gives the correct answer even without any conversion. This is because `12345 ** 5` only contains literals, so the compiler calculates it at compile time with arbitrary precision, and then converts the result to `Int128`. See Chapter [Literals and type inference](../basic/literal.md) for more details.

:::

Please fix the following code to make it work correctly, as well as to avoid
potential overflow issues.

```mojo fails
# src/basic/types/integer_exercise_fix_operations.mojo
def main():
    var a: Int128 = 0x1F2D
    var b: UInt32 = -23941
    var c: Int8 = 3
    var d: UInt8 = 256
    var e: Int64 = -123456789
    var f: Int16 = 1032512358647127389

    print("a + b =", a + b)
    print("c + d =", c + d)
    print("d + e =", d + e)
    print("f - d =", f - d)
```

::: details Answer

```mojo
# src/basic/types/integer_exercise_fix_operations_corrected.mojo
def main():
    var a: Int128 = 0x1F2D  # This is okay
    # var b: UInt32 = -23941
    var b: Int32 = -23941  # Corrected to signed integer
    var c: Int8 = 3  # This is okay
    # var d: UInt8 = 256
    var d: UInt16 = 256  # Corrected to avoid overflow
    var e: Int64 = -123456789
    # var f: Int16 = 1032512358647127389
    var f: Int128 = 1032512358647127389  # Corrected to avoid overflow

    print("a + b =", a + Int128(b))  # Ensure type consistency
    print(
        "c + d =",
        Int32(c) + Int32(d)
        # Int32 is superset of Int8 and UInt16
    )
    print("d + e =", Int64(d) + e)  # Ensure type consistency
    print("f - d =", f - Int128(d))  # Ensure type consistency
```

:::
