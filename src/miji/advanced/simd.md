---
description: "SIMD in Mojo, explained for Python users: what SIMD is, the SIMD type, its size and element type, its operations, and how to measure its performance."
title: "SIMD in Mojo"
---

# Data type - SIMD

> Just do what I have ordered, all of you, together!  
> -- Yuhao Zhu, *Gate of Heaven*

Although SIMD is considered a "small" struct and is, perhaps, the most
fundamental data type in Mojo, I still make a separate chapter for it and put it
in the "advanced" part. This is because there is not a counterpart of SIMD in
Python and it is not even a built-in type for many other programming languages.
Luckily, Mojo includes this type as a fundamental numerical type and makes it
built-in. This type helps Mojo to achieve high performance in numerical
computing, especially in vectorized operations.

This chapter will cover the following topics:

- [Why SIMD?](#why-simd)
- [What is SIMD?](#what-is-simd)
- [The SIMD type in Mojo](#the-simd-type-in-mojo)
- [Create an SIMD](#create-an-simd)
- [Size of SIMD](#size-of-simd)
- [Type of SIMD](#type-of-simd)
- [Other operations on SIMD](#other-operations-on-simd)
- [Arithmetic on SIMDs](#arithmetic-on-simds)
- [SIMD on a long list](#simd-on-a-long-list)

## Why SIMD?

Consider the following example where we want to add two lists element-wise. If
we use a traditional approach, we would iterate over each element of the lists
and perform the addition one by one.

```mojo
# src/advanced/simd/add_lists.mojo
def add_lists(a: List[Float64], b: List[Float64]) -> List[Float64]:
    var result = List[Float64]()
    for i in range(len(a)):
        result.append(a[i] + b[i])
    return result^


def main():
    var a: List[Float64] = [1.0, 2.0, 3.0, 4.0]
    var b: List[Float64] = [5.0, 6.0, 7.0, 8.0]
    var result = add_lists(a, b)
    for i in result:
        print(i, end=", ")
```

```output mojo
6.0, 8.0, 10.0, 12.0,
```

This approach is straightforward and simple. Compared to Python, plain iteration in Mojo is also much faster, since the loop is compiled and Mojo stores the elements of a list contiguously in memory. You can safely use plain iteration in Mojo to achieve good performance.

However, our pioneers in computer science are never satisfied with the status
quo. They always want to make things faster and more efficient. So the question
is:

**Can we instruct multiple elements of the lists to be added simultaneously?**

The answer is yes! This is where SIMD comes into play.

:::info Iterations in Python

In Python, I am very cautious about using plain iteration, because Python's list does not store the values contiguously. A list is a contiguous row of pointers, but the objects they point to can be stored in different locations in memory. The program has to dereference each pointer to access the values of the elements.

That is why people recommend using NumPy or other libraries that provide
vectorized operations for numerical computing in Python. These libraries provide
list-like data structures that are stored contiguously in memory, allowing for
efficient vectorized operations. However, iterating over these data structures
is still slow(er) because the items have to be wrapped into Python objects.

In Mojo, you do not need to worry about this in most cases. Just use plain
iterations if you want to.

:::

## What is SIMD?

SIMD stands for "Single Instruction, Multiple Data". The name is
self-explanatory: It is a type of ***parallel computing*** that allows a single
instruction to be applied to multiple data points simultaneously. This is
particularly useful in numerical computing, where operations can often be
performed simultaneously on multiple elements of an array or vector.

Let me illustrate this concept with the following graphical representation.
Suppose we have a list `me: List[UInt8] = [89, 117, 104, 97, 111]`. The elements
are stored contiguously in memory, and we want to add 1 to each element. In a
**traditional approach**, we would iterate over each element and perform the
addition one by one. The process would look like this:

```memory
title: The loop adds 1 to one element at a time

[heap] the elements of `me`, one row per step
Address      | 17ca81f8 | 17ca81f9 | 17ca81fa | 17ca81fb | 17ca81fc
start        | 89 | 117 | 104 | 97 | 111
`me[0] += 1` | 90 {.hl} | 117 | 104 | 97 | 111
`me[1] += 1` | 90 | 118 {.hl} | 104 | 97 | 111
`me[2] += 1` | 90 | 118 | 105 {.hl} | 97 | 111
`me[3] += 1` | 90 | 118 | 105 | 98 {.hl} | 111
`me[4] += 1` | 90 | 118 | 105 | 98 | 112 {.hl}
```

After the iteration, the list `me` has the values `[90, 118, 105, 98, 112]`.

Now we switch to the idea of SIMD. Instead of iterating over each element one by
one, we can use a single instruction, i.e., "to add 1", to multiple elements at
once. The process would look like this:

```memory
title: One SIMD instruction adds 1 to all five elements at once

[heap] the elements of `me` before
Element | 89 | 117 | 104 | 97 | 111
Value   | 01011001 | 01110101 | 01101000 | 01100001 | 01101111
Address | 17ca81f8 {#s0} | 17ca81f9 {#s1} | 17ca81fa {#s2} | 17ca81fb {#s3} | 17ca81fc {#s4}

[heap] the elements of `me` after
Element | 90 {#t0 .hl} | 118 {#t1 .hl} | 105 {#t2 .hl} | 98 {#t3 .hl} | 112 {#t4 .hl}
Value   | 01011010 | 01110110 | 01101001 | 01100010 | 01110000
Address | 17ca81f8 | 17ca81f9 | 17ca81fa | 17ca81fb | 17ca81fc

s0 -> t0
s1 -> t1
s2 -> t2
s3 -> t3
s4 -> t4 : add 1
```

Because the instruction "add 1" is applied to five elements at the same time,
this process is much faster than the traditional approach.

That's it.

You may find this a bit too simple. But this is the essence of SIMD:
Simultaneity. This concept can also be called "vectorization".

## The SIMD type in Mojo

As a programming language for the era of AI, Mojo provides a built-in,
open-boxed SIMD type that allows users to perform vectorized operations on
multiple data points. This is a powerful feature and a shining point of Mojo
that most other programming languages do not have built in.

The SIMD type in Mojo is called `SIMD`. It is a container, a generic type that can hold multiple elements of the same type, similar to `List`. However, the elements of a `SIMD` are stored contiguously in one small, fixed-size block, which can be kept in the CPU registers or on the stack. This allows for efficient memory access and manipulation.

Here is a summary of the `SIMD` type:

|                    | Mojo `SIMD` type                                    |
| ------------------ | --------------------------------------------------- |
| Type of elements   | Homogeneous type defined by `DType`                 |
| Mutability         | Mutable                                             |
| Initialization     | `SIMD[DType, length]()`                             |
| Indexing           | Use brackets `[]`                                   |
| Slicing            | Use `v.slice[n, offset=k]()`, not `[a:b]`           |
| Extending by items | Not possible, the length is fixed                   |
| Concatenation      | Use `a.join(b)` (`+` adds element-wise)             |
| Printing           | Use `print()`                                       |
| Iterating          | Use `for i in range(len(v))` and index with `v[i]`  |
| Memory layout      | Contiguous, in registers or on stack                |

## Create an SIMD

To create a `SIMD` object, you can use the general syntax
`SIMD[DType, length]()`, where `DType` is the data type of the elements and
`length` is the number of elements in the SIMD. For example, in the following
code, we create four different `SIMD` objects with different data types and
sizes:

1. An SIMD of `DType.float64` with 4 elements.
1. An SIMD of `DType.int64` with 8 elements.
1. An SIMD of `DType.bool` with 2 elements.
1. An SIMD of `DType.float32` with 1 element. However, we do not explicitly
   specify the size.

```mojo
# src/advanced/simd/create_simd.mojo
def main():
    var a = SIMD[DType.float64, 4](1.0, 2.0, 3.0, 4.0)
    var b = SIMD[DType.int64, 8](89, 117, 104, 97, 111, 90, 104, 117)
    var c = SIMD[DType.bool, 2](True, False)
    var d = SIMD[DType.float32](1.0)
    print("a =", a)
    print("b =", b)
    print("c =", c)
    print("d =", d)
```

```output mojo
a = [1.0, 2.0, 3.0, 4.0]
b = [89, 117, 104, 97, 111, 90, 104, 117]
c = [True, False]
d = 1.0
```

No error message is raised, but you may notice something intriguing:

- You may notice that the sizes of the SIMD that I passed to the constructor are
  always the power of two.
- You may notice that, although I did not specify the size of the SIMD `d`, it
  still works and prints the value `1.0`.
- You may notice that the variable `d` is printed as if it is of a `Float32`
  type.
- You may notice that the fields in `DType` are very similar to the numeric data
  types we discussed in Chapter [Data types - basic](../basic/types.md),
  but they are all in lowercase.

If you do, then you can find out the answer by continuing reading this chapter.

The data type and the number in the square brackets `[]` are parameters of the `SIMD` type itself, not of its constructor. They specify the data type and the length of the SIMD instance. `SIMD[DType.float64, 4]` is already a complete type, and `(1.0, 2.0, 3.0, 4.0)` is the call to its constructor. As with `Repeater[2]` in Chapter [Parameterization](../advanced/parameterization.md#define-a-parameterized-struct), the compiler puts in the values at compile time.

Just like in a function call, you can name the parameters of `SIMD` by keyword. The constructors in the previous example can also be written as:

```mojo
# src/advanced/simd/create_simd_with_keyword_parameters.mojo
def main():
    var a = SIMD[dtype=DType.float64, length=4](1.0, 2.0, 3.0, 4.0)
    var b = SIMD[dtype=DType.int64, length=8](
        89, 117, 104, 97, 111, 90, 104, 117
    )
    var c = SIMD[dtype=DType.bool, length=2](True, False)
    var d = SIMD[dtype=DType.float32, length=1](1.0)

    print("a =", a)
    print("b =", b)
    print("c =", c)
    print("d =", d)
```

:::::: details Uninitialized values - before Mojo v0.25.6

*This part is only relevant to versions of Mojo before v0.25.6. You can very
well skip this part.*

Before Mojo v0.25.6, you can create an `SIMD` object whose indicated size is
larger than the number of elements you provided to the constructor. For example,
the following code works without any error message:

```mojo norun nocheck
var simd_of_uint8 = SIMD[DType.uint8, 8](1, 2, 3, 4)
print(simd_of_uint8)
```

This prints:

```console
[1, 2, 3, 4, 0, 12, 89, 0]
```

In this example, you indicate that you want to create a `SIMD` object with 8
elements, but you only provide 4 elements as input.

If you run your code several times, you will see that the last four elements are
different each time (mostly zeros). This is because the last four elements are
**uninitialized**.

We have discussed **uninitialized variables** in Chapter
[Variables](../basic/variables), which means that the variables are declared but
not assigned any value. In the case of `SIMD`, the same applies: a memory block
is allocated for the last 4 elements of the SIMD, but no values are assigned to
them. The values at these addresses are random and unpredictable, which can lead
to unexpected behavior in your program.

To help you understand this, let me use graphs to illustrate what has happened
in the memory when you created the variable `simd_of_uint8` in the code above.

When you define the variable `simd_of_uint8` and indicate that it is a
`SIMD[DType.uint8, 8]`, the Mojo compiler will allocate 8 bytes (one byte for
each element) of contiguous memory on the stack (e.g., from the address
`17ca81f8` to `17ca81ff`), which is just enough to hold 8 elements of type
`UInt8`.

At this time, the memory block may still contain some random values which are
leftover from other programs or functions. For example, the memory address
`17ca81fc` and `17ca81ff` are zeros, while the other addresses contain non-zero
values. These values are all random and unpredictable. You should never assume
any specific value for them. In Mojo, we call that the values at these addresses
are **uninitialized**. The memory block looks like this:

```memory
[stack] 8 bytes are allocated, and they still hold leftover values
name    | `simd_of_uint8: SIMD[DType.uint8, 8]` {cols=8}
Type    | UInt8 | UInt8 | UInt8 | UInt8 | UInt8 | UInt8 | UInt8 | UInt8
Value   | 00100001 | 00111010 | 00000011 | 00110110 | 00000000 | 00001100 | 01011001 | 00000000
Address | 17ca81f8 | 17ca81f9 | 17ca81fa | 17ca81fb | 17ca81fc | 17ca81fd | 17ca81fe | 17ca81ff
```

Next, the Mojo compiler will sequentially copy the values you provided in the
constructor, i.e., `1`, `2`, `3`, and `4`, into the first four addresses of the
memory, but in a binary format. Now, the memory block looks like this:

```memory
[stack] the values 1, 2, 3 and 4 are written into the first four bytes
name    | `simd_of_uint8: SIMD[DType.uint8, 8]` {cols=8}
Type    | UInt8 | UInt8 | UInt8 | UInt8 | UInt8 | UInt8 | UInt8 | UInt8
Value   | 00000001 {.hl} | 00000010 {.hl} | 00000011 {.hl} | 00000100 {.hl} | 00000000 | 00001100 | 01011001 | 00000000
Address | 17ca81f8 | 17ca81f9 | 17ca81fa | 17ca81fb | 17ca81fc | 17ca81fd | 17ca81fe | 17ca81ff
```

Note that the values of the first four addresses are modified according to the
values you provided. While the last four addresses remain unchanged, they are
still uninitialized.

Using uninitialized values is dangerous and can lead to unexpected behavior in
your program (not only for SIMD, but also for any other data structure). The
following code is an example,

```mojo norun nocheck
def main():
    var result = Float64(0)
    var d = SIMD[DType.float64, 64](1.0, 2.0, 3.0, 4.0)
    for i in range(len(d)):
        result += d[i]
    print("Sum of SIMD elements by iteration:", result)
    print("Sum of SIMD elements by method `reduce_add()`:", d.reduce_add())
    print("Expected: 10.0")
```

```output mojo
Sum of SIMD elements by iteration: 1.8676994148579432e+200
Sum of SIMD elements by method `reduce_add()`: 3.16e-322
Expected: 10.0
```

The code runs without an error, but the output is not what you expected.

Since the size of the `SIMD` must be a power of two, but you may not always
provide the exact number of elements that matches the size, in most cases, the
last few elements of the `SIMD` will be uninitialized. You have to be very
careful when using the `SIMD` type to avoid using uninitialized values.

To avoid this problem:

1. Always verify that the valid number of elements in a SIMD is equal to
   the size of it. Only apply the methods, e.g., `reduce_add()`, on the SIMD
   with no uninitialized values.
1. If there are uninitialized values, you should iter until the valid number of
   elements in the SIMD. Things like `for i in range(len(d))` is not
   recommended.

::: tip Bigger or smaller SIMDs?

One of the best practices to avoid creating too many uninitialized values in SIMD is to use many smaller SIMDs instead of a big one. For example, if you have 513 elements, you can either create:

- One SIMD of size 1024. There will be 513 initialized values and 511 uninitialized values.
- Nine SIMDs of size 64. 8 SIMDs are fully initialized. 1 SIMD has 1 initialized value and 63 uninitialized values.

For the first option, you not only waste precious memory on stack, but also risk using uninitialized values. If you, instead, iterate over the valid elements in the SIMD, you lose the performance benefit of SIMD. Thus, it is not a good approach.

For the second option, you can apply vectorized operations on the first 8 SIMDs sequentially, and then use the iteration to process the last SIMD. This way, you not only save memory space (63 uninitialized values vs 511 in the first approach), but also gain performance by applying vectorized operations on the first 8 SIMDs.

:::

From v0.25.6, this is no longer allowed. This change is made to help you avoid using uninitialized values inadvertently.

::::::

::: warning Give exactly as many elements as the size

You must provide exactly the same number of elements as the size you indicated. The only exception is a single value, which fills all elements, e.g., `SIMD[DType.float64, 4](0.0)` gives four zeros. Note that the compiler does not check the number for you (as of Mojo v1.3.0). If the numbers do not match, the program compiles, but crashes at runtime with only `error: execution crashed` and a stack trace. To see the reason, run it again with assertions turned on, e.g., `pixi run mojo run -D ASSERT=all file.mojo`. Then you will get:

```console
Assert Error: mismatch in the number of elements in the SIMD variadic constructor
```

Since v1.3.0, there is a safer spelling: a list literal, e.g., `var a: SIMD[DType.int32, 4] = [1, 2, 3, 4]`. With a list literal, the compiler counts the elements for you. If you write `[1, 2, 3]` instead, the program does not compile, and the compiler reports `constraint failed: expected 4 elements in the SIMD list literal, found 3`.

:::

## Size of SIMD

For a `List` type, you do not need to specify a size at the time of creation. This is because `List` is a dynamic data structure, being created at runtime, that can grow and shrink as needed. In contrast, `SIMD` is a fixed-size data structure whose size in memory is determined at compile time. You cannot change the size of it after creation. While being less flexible, it is more efficient in terms of performance.

Therefore, you need to specify the size of the `SIMD` at the time of creation, so that Mojo compiler can allocate the exact amount of memory needed for the `SIMD` object.

There are two things that you need to know:

1. The size of the `SIMD` must be a power of two, i.e., 1, 2, 4, 8, 16, 32, etc. You may have noticed this from the example above. If you pass a size that is not a power of two, Mojo will raise an error at compile time and indicate that "SIMD vector length must be a power of two between 1 and 2^15". This also means that a `SIMD` can hold at most 32768 elements.
1. If you do not specify the size of the `SIMD`, Mojo will automatically set the
   size to 1. This is useful when you want to create a SIMD with a single
   element, such as `SIMD[DType.float32](1.0)`.

::: info The parameter is spelled `length` since v1.0.0

Throughout this chapter we speak of the "size" of a SIMD, because that is what
it is: how many elements it holds. The **parameter** that carries it, however,
was renamed from `size` to `length` in Mojo v1.0.0. Writing the parameters
positionally, as `SIMD[DType.float64, 8]`, is unaffected. If you name it, write
`length=8`; `size=8` is an error.

Reading it back off a value as `v.size` is no longer possible: it was removed in Mojo v1.1.0. To get the number of elements, use `len(v)`. There is also `v.length`, but it is of the `SIMDLength` type and cannot be printed directly.

There is also a new type, `SIMDLength`, for the length itself. You need it when
you write a function that is generic over how long the SIMD is:

```mojo
def frob[w: SIMDLength](v: SIMD[DType.int, w]):
    ...
```

Use `Int` everywhere else.

:::

## Type of SIMD

The type of a `SIMD` is also important as it determines how much memory is
needed for each element and what operations can be performed on the elements.

The type of a `SIMD` is defined by the `DType` type, which is a special type
that enumerates all possible data types that SIMD can hold.

For example, `DType.float64` represents a 64-bit floating-point number. Note
that `DType.float64` is not a type per se, but a field of the `DType` type.

::: tip Omit `DType` in the brackets

Inside the brackets of `SIMD`, you can omit `DType` and write only the field with a leading dot, e.g., `SIMD[.float64, 4]` instead of `SIMD[DType.float64, 4]`. The compiler knows that the first parameter must be a `DType`. You will also see this short form in the error messages, e.g., `SIMD[.int8, 4]`. In this Miji, we still write `DType` in full to be explicit.

:::

The most common data types are:

| Field of `DType` | Description                                                    |
| ---------------- | -------------------------------------------------------------- |
| `DType.int8`     | 8-bit signed integer                                           |
| `DType.int16`    | 16-bit signed integer                                          |
| `DType.int32`    | 32-bit signed integer                                          |
| `DType.int64`    | 64-bit signed integer                                          |
| `DType.int128`   | 128-bit signed integer                                         |
| `DType.int256`   | 256-bit signed integer                                         |
| `DType.uint8`    | 8-bit unsigned integer                                         |
| `DType.uint16`   | 16-bit unsigned integer                                        |
| `DType.uint32`   | 32-bit unsigned integer                                        |
| `DType.uint64`   | 64-bit unsigned integer                                        |
| `DType.uint128`  | 128-bit unsigned integer                                       |
| `DType.uint256`  | 256-bit unsigned integer                                       |
| `DType.float16`  | 16-bit floating-point number                                   |
| `DType.bfloat16` | 16-bit "brain" floating-point number, common in AI             |
| `DType.float32`  | 32-bit floating-point number                                   |
| `DType.float64`  | 64-bit floating-point number                                   |
| `DType.bool`     | Boolean value                                                  |
| `DType.int`      | Signed integer as wide as `Int` (64-bit on 64-bit machines)    |
| `DType.uint`     | Unsigned integer as wide as `UInt` (64-bit on 64-bit machines) |

*"Wait a moment, Yuhao!"* you may say,
*"I am sure that I saw this table in an earlier chapter!"*

Yes, you are right! We have seen this table in Chapter
[Data types - basic](../basic/types) under the sections for integer and floats.

*"Then what is the difference?"* you may ask.

The answer may be surprising to you:
**Those numeric types are just SIMD types with size 1!**

Your brain may be burning right now, but let me explain: In Mojo, the basic
numeric types are just an alias for the SIMD types with corresponding data types
and the size of 1. For example,

- `Int8` is an alias for `SIMD[DType.int8, 1]`.
- `Int16` is an alias for `SIMD[DType.int16, 1]`.
- `Float32` is an alias for `SIMD[DType.float32, 1]`. This explains why the
  variable `d` in the previous example is printed as if it is of a `Float32`
  type. Because it is just a `Float32` object that we are familiar with.
- `Int` is an alias for `SIMD[DType.int, 1]` (since Mojo v1.0.0), and `UInt` is an alias for `SIMD[DType.uint, 1]`.

**SIMD is the first-class type** in Mojo. This may sound a little bit
exaggerated, but it is true.

This also solves the riddle from Chapter [Literals and type inference](../basic/literal.md#by-constructors). There, `var a: Int = 42.5` gave us the error `the SIMD type must be floating point`, although we had only written `Int`. The following code (simplified) from the standard library of Mojo shows why:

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

`Scalar` is a SIMD with one element, so `Int(42)` calls the method `__init__()` of `SIMD`. There is another `__init__()` for a `FloatLiteral`. It first checks whether the data type is a floating-point type, and `DType.int` is not.

::: warning `Bool` is not a SIMD type

Nevertheless, there is one important exception that you need to be aware of: `Bool` type is not an `SIMD` type. This means that `Bool` and `SIMD[DType.bool, 1]` are two completely different things. You cannot vectorize operations on `Bool` objects. If you want to use SIMD with boolean values, you need to use `SIMD[DType.bool]`.

Mojo converts a `Bool` into a `SIMD[DType.bool, 1]` and back automatically, so you will rarely notice the difference for a single value. However, a `Bool` cannot fill a longer SIMD in the constructor: `SIMD[DType.bool, 4](True)` is an error. Write `SIMD[DType.bool, 4](fill=True)` instead.

So, don't be surprised if the compiler complains about the type mismatch when
you try to use `Bool` in a SIMD context.

:::

::: background How `Int` joined the SIMD family

`Int` and `UInt` were not always SIMD types. Both used to be separate structs. Mojo v0.26.1 (January 2026) replaced the `UInt` struct with an alias of `Scalar[DType.uint]`, and v1.0.0 (August 2026) did the same for `Int`, which became `Scalar[DType.int]`.

The release notes of v0.26.1 give a short reason: the change to `UInt` enables "more powerful generic programming over unsigned SIMD data types". The notes of v1.0.0 only say that "Duplicated *types* are consolidated too". A design proposal from December 2025, [Canonicalize APIs around `Int`](https://github.com/modular/modular/blob/main/Mojo/proposals/canonicalize-int.md), shows what kind of type `Int` was meant to be: an integer with a fixed width that is fast by default, and not an equivalent of Python's `int`. You can read more about this in the box "Why `Int` is not Python's `int`" in Chapter [Data types - basic](../basic/types.md#integers).

The proposal also mentions a longer-term project, "SIMD unification", which "aims to remove the dedicated `Int`, `UInt` and `Bool` types in favor of aliases to corresponding flavors of `Scalar`." `Int` and `UInt` have made the move. `Bool` has not, so it is still the exception in the warning above. The proposal gives no date for the rest.

:::

::: tip `Float64()` vs `SIMD[DType.float64, 1]()`, which to use?

If you look into the source code of the standard library, you will find that
`Float64` is defined as an alias for `SIMD[DType.float64, 1]`. This applies to
many other numeric types as well. As an alias, `Float64()` and
`SIMD[DType.float64, 1]()` are equivalent in terms of functionality.

You may wonder which one you should use in your code for type annotation or
variable construction. I would recommend using `Float64()` when you want to deal
with a single floating-point number. This is more concise, more readable, and
more Pythonic.

Finally, the Mojo compiler will replace `Float64()` with
`SIMD[DType.float64, 1]()` at compile time, so let's do save time here and
enjoy a cup of coffee instead. 😉

:::

## Other operations on SIMD

Apart from the arithmetic operators, which we will see in the next section, `SIMD` provides many methods that work on all elements at once. Let's see some useful ones:

```mojo
# src/advanced/simd/simd_operations.mojo
def main():
    var a = SIMD[DType.float64, 4](1.0, 5.0, 3.0, 7.0)
    var b = SIMD[DType.float64, 4](4.0)
    print("a =", a)
    print("b =", b)
    print("Sum of a:", a.reduce_add())
    print("Max of a:", a.reduce_max())
    var mask = a.lt(b)
    print("a.lt(b):", mask)
    print("Smaller ones:", mask.select(a, b))
    print("a as int32:", a.cast[DType.int32]())
    print("a == b:", a == b)
    print("First two of a:", a.slice[2, offset=0]())
    print("a joined with b:", a.join(b))
```

```output mojo
a = [1.0, 5.0, 3.0, 7.0]
b = [4.0, 4.0, 4.0, 4.0]
Sum of a: 16.0
Max of a: 7.0
a.lt(b): [True, False, True, False]
Smaller ones: [1.0, 4.0, 3.0, 4.0]
a as int32: [1, 5, 3, 7]
a == b: False
First two of a: [1.0, 5.0]
a joined with b: [1.0, 5.0, 3.0, 7.0, 4.0, 4.0, 4.0, 4.0]
```

In this example:

1. `SIMD[DType.float64, 4](4.0)` fills all four elements with the same value.
1. `reduce_add()` and `reduce_max()` combine all elements into one value, i.e., the sum and the maximum.
1. `a.lt(b)` compares the two SIMDs element-wise and returns a `SIMD[DType.bool, 4]`, which we call a mask. The method `select()` then uses the mask to choose between `a` and `b` (see the figure below).
1. `cast[DType.int32]()` converts every element into another data type.
1. `slice[2, offset=0]()` takes two elements starting from index 0, and `join()` puts two SIMDs together into a longer one.

```match
title: `select()` takes the element from `a` where the mask is `True`, and from `b` where it is `False`
guides: no

a                   | 1.0 {.yes}  | 5.0        | 3.0 {.yes}  | 7.0
b                   | 4.0         | 4.0 {.no}  | 4.0         | 4.0 {.no}
`mask = a.lt(b)`    | True {.yes} | False {.no} | True {.yes} | False {.no}
`mask.select(a, b)` | 1.0 {.yes}  | 4.0 {.no}  | 3.0 {.yes}  | 4.0 {.no}
```

::: warning Comparing two SIMDs - Mojo vs NumPy

In NumPy, `a < b` on two arrays gives you an array of booleans. In Mojo, `a < b` on two SIMDs with more than one element is a compile error:

```console
constraint failed: Strict inequality is only defined for `Scalar`s; did you mean to use `SIMD.lt(...)`?
```

For element-wise comparisons, use the methods `lt()`, `le()`, `gt()`, `ge()`, `eq()`, and `ne()`. Moreover, `a == b` does not compare element-wise either. It returns a single `Bool`, which is `True` only if all elements are equal.

:::

::: background Why `a == b` gives one `Bool`

Until Mojo v0.25.6 (September 2025), `a == b` on two SIMDs did what it does in NumPy: it returned a mask. This had a cost. A trait such as `Comparable` asks for an `__eq__()` that returns a `Bool`, so `SIMD`, and with it `Int8`, `Float64`, and the other numeric types, could not be used in generic code that asks for `Comparable` or `Equatable`. In the forum thread [Why is float not comparable](https://forum.modular.com/t/why-is-float-not-comparable/1479) (May 2025), a user found that a generic function bounded by `Comparable` refused `Float64`. The answer was: "due to a limitation in our current type system, SIMD is not Comparable." Chris Lattner replied that he would be "in favor of renaming the simd-returning comparisons", since "SIMD-returning comparisons are pretty rare".

The design proposal [Making `SIMD` `Comparable`](https://github.com/modular/modular/blob/main/Mojo/proposals/simd-comparable.md) (August 2025) weighed two options. The first was to let comparison traits return anything that can become a `Bool`, which would keep the mask. The second, which was chosen, was to make the operators return a `Bool` and to move the element-wise versions into methods such as `eq()` and `lt()`. The proposal is open about the price: "the reduction semantics of `==` and `!=` might not fully align with some users' mental model of SIMD semantics". It chose this option because it "keeps the `*Comparable` trait system simpler" and lets `SIMD` be used "in generic algorithms and data structures like search and hashmaps."

For `<` and `>`, an "all elements" rule would break the usual rule that `a < b` means `not a >= b`, and a lexicographic order would need "more or less arbitrary decisions", e.g., about `nan`. So the proposal restricted these operators to a single element, which is the error message you saw above. It adds that this "isn't a one-way door". In return, as the [release notes of v0.25.6](https://mojolang.org/releases/v0.25.6/) say, you can now put SIMD values in a `Set` or use them as keys of a `Dict`.

:::

## Arithmetic on SIMDs

Now, let's re-write our previous example of adding two lists element-wise, but this time, using SIMDs.

```mojo
# src/advanced/simd/add_simds.mojo
def main():
    var a = SIMD[DType.float64, 4](1.0, 2.0, 3.0, 4.0)
    var b = SIMD[DType.float64, 4](5.0, 6.0, 7.0, 8.0)
    var result = a + b
    print(result)
```

```output mojo
[6.0, 8.0, 10.0, 12.0]
```

It is just as easy as adding up two numbers. The `+` operator for the `SIMD`
type is to perform element-wise addition. You can also use other operators such
as `-`, `*`, `/`, etc. to perform element-wise subtraction, multiplication, and
division, respectively. Note that these operations are done in parallel for all
elements in the SIMD.

::: warning Do not loop over the elements of a SIMD

You can read and change a single element of a SIMD, e.g., `a[0]`. However, if you do this for every element in a loop, it is much slower than the same loop over a list. Thus, use a SIMD when you can work on all elements at once.

:::

## SIMD on a long list

Now we finally come to see how SIMD can help us to achieve high performance in numerical computing. A SIMD holds only a few numbers, but a list may hold millions. How can we use SIMD to add them up? We go through the list in steps and take, e.g., four numbers at a time. The numbers that remain at the end are added one by one. In the following figure, `sums` is a SIMD of size 4, which holds one sum for each column:

```match
title: the sum of ten numbers with a SIMD of size 4

numbers       | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10
step 1        | 1 {.yes} | 2 {.yes} | 3 {.yes} | 4 {.yes}
step 2        |   |   |   |   | 5 {.yes} | 6 {.yes} | 7 {.yes} | 8 {.yes}
the remaining |   |   |   |   |   |   |   |   | 9 {.name} | 10 {.name}
---
`sums`        | 1 + 5 {.yes} | 2 + 6 {.yes} | 3 + 7 {.yes} | 4 + 8 {.yes}
```

In the end, `reduce_add()` adds up the four sums, which gives 36, and the remaining 9 and 10 make it 55.

Let's write this as a program and compare it with a plain loop. To calculate the time, we use the function `perf_counter_ns()` of the `time` module, which returns the current time in nanoseconds. We also pass each result to the function `keep()` of the `benchmark` module. It tells the compiler that the result is used, so that the compiler does not optimize the whole loop away.

```mojo
# src/advanced/simd/sum_list.mojo
from std.benchmark import keep
from std.time import perf_counter_ns


def total_loop(numbers: List[Float64]) -> Float64:
    var result = 0.0
    for number in numbers:
        result += number
    return result


def total_simd(numbers: List[Float64]) -> Float64:
    var sums = SIMD[DType.float64, 4](0.0)
    var end = len(numbers) // 4 * 4
    for i in range(0, end, 4):
        sums += [numbers[i], numbers[i + 1], numbers[i + 2], numbers[i + 3]]
    var result = sums.reduce_add()
    for i in range(end, len(numbers)):  # The remaining numbers
        result += numbers[i]
    return result


def main():
    var numbers = [Float64(i % 10) for i in range(10_000_000)]

    var t0 = perf_counter_ns()
    var result = total_loop(numbers)
    keep(result)
    print("Loop:", result, "in", perf_counter_ns() - t0, "nanoseconds")

    t0 = perf_counter_ns()
    result = total_simd(numbers)
    keep(result)
    print("SIMD:", result, "in", perf_counter_ns() - t0, "nanoseconds")
```

```output mojo
Loop: 45000000.0 in 6312000 nanoseconds
SIMD: 45000000.0 in 1455000 nanoseconds
```

Two lines of `total_simd()` need a closer look:

1. `len(numbers) // 4 * 4` is the largest multiple of 4 that is not greater than the length, since `//` rounds down. For ten numbers, it is 8. This is where the first loop stops, and the second loop adds the rest.
1. In Python, `+=` with a list literal would make a list longer. Here, the four numbers in the brackets become a SIMD, because `sums` is a SIMD of size 4, and `+=` adds them to the four sums element-wise.

The results are the same, but the version with SIMD is about four times as fast on my machine (Apple M4 Pro).

You may ask: why does the compiler not do this by itself? The answer is that we have changed the order of the additions. Recall that [floating-point values are inexact](../basic/types.md), so each addition may round a little. For a list of ten times `0.1`, `total_loop()` returns `0.9999999999999999`, while `total_simd()` returns `1.0`. This does not mean that SIMD is more exact: for twelve times `0.1`, the loop returns `1.2`, and the SIMD returns `1.2000000000000002`. The compiler should not change your result without asking, so it keeps your order. If the last digits do not matter to you, you can change the order yourself, as we did here.

We took four numbers at a time, but you can also take two or eight. The optimal size of SIMD? I have no definitive answer for that. It depends on the specific use cases. Maybe you need to experiment with different sizes to find the best one for your application.
