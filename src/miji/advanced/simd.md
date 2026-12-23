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
- [Performance of SIMD](#performance-of-simd)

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

This approach is straightforward and simple. Compared to Python, plain iteration
in Mojo is also much, much faster, since Mojo stores the values of elements of
list contiguously in memory. You can safely use plain iteration in Mojo to
achieve good performance.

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

``` txt
        ┌────────┬────────┬────────┬────────┬────────┐
Element │  89    │  117   │  104   │  97    │  111   │
        ├────────┼────────┼────────┼────────┼────────┤
Type    │ UInt8  │ UInt8  │ UInt8  │ UInt8  │ UInt8  │
        ├────────┼────────┼────────┼────────┼────────┤
Value   │01011001│01110101│01101000│01100001│01101111│
        ├────────┼────────┼────────┼────────┼────────┤
Address │17ca81f8│17ca81f9│17ca81fa│17ca81fb│17ca81fc│
        └────────┴────────┴────────┴────────┴────────┘
            ↓ (Iterator goes to me[0] and adds 1)
        ┌────────┬────────┬────────┬────────┬────────┐
Element │  90    │  117   │  104   │  97    │  111   │
        ├────────┼────────┼────────┼────────┼────────┤
Type    │ UInt8  │ UInt8  │ UInt8  │ UInt8  │ UInt8  │
        ├────────┼────────┼────────┼────────┼────────┤
Value   │01011010│01110101│01101000│01100001│01101111│
        ├────────┼────────┼────────┼────────┼────────┤
Address │17ca81f8│17ca81f9│17ca81fa│17ca81fb│17ca81fc│
        └────────┴────────┴────────┴────────┴────────┘
                     ↓ (Iterator goes to me[1] and adds 1)
        ┌────────┬────────┬────────┬────────┬────────┐
Element │  90    │  118   │  104   │  97    │  111   │
        ├────────┼────────┼────────┼────────┼────────┤
Type    │ UInt8  │ UInt8  │ UInt8  │ UInt8  │ UInt8  │
        ├────────┼────────┼────────┼────────┼────────┤
Value   │01011010│01110110│01101000│01100001│01101111│
        ├────────┼────────┼────────┼────────┼────────┤
Address │17ca81f8│17ca81f9│17ca81fa│17ca81fb│17ca81fc│
        └────────┴────────┴────────┴────────┴────────┘
                              ↓ (Iterator goes to me[2] and adds 1)
        ┌────────┬────────┬────────┬────────┬────────┐
Element │  90    │  118   │  105   │  97    │  111   │
        ├────────┼────────┼────────┼────────┼────────┤
Type    │ UInt8  │ UInt8  │ UInt8  │ UInt8  │ UInt8  │
        ├────────┼────────┼────────┼────────┼────────┤
Value   │01011010│01110110│01101001│01100001│01101111│
        ├────────┼────────┼────────┼────────┼────────┤
Address │17ca81f8│17ca81f9│17ca81fa│17ca81fb│17ca81fc│
        └────────┴────────┴────────┴────────┴────────┘
    (Iterator goes to me[3] and adds 1) ↓ 
        ┌────────┬────────┬────────┬────────┬────────┐
Element │  90    │  118   │  105   │  98    │  111   │
        ├────────┼────────┼────────┼────────┼────────┤
Type    │ UInt8  │ UInt8  │ UInt8  │ UInt8  │ UInt8  │
        ├────────┼────────┼────────┼────────┼────────┤
Value   │01011010│01110110│01101001│01100010│01101111│
        ├────────┼────────┼────────┼────────┼────────┤
Address │17ca81f8│17ca81f9│17ca81fa│17ca81fb│17ca81fc│
        └────────┴────────┴────────┴────────┴────────┘
            (Iterator goes to me[4] and adds 1) ↓
        ┌────────┬────────┬────────┬────────┬────────┐
Element │  90    │  118   │  105   │  98    │  112   │
        ├────────┼────────┼────────┼────────┼────────┤
Type    │ UInt8  │ UInt8  │ UInt8  │ UInt8  │ UInt8  │
        ├────────┼────────┼────────┼────────┼────────┤
Value   │01011010│01110110│01101001│01100010│01110000│
        ├────────┼────────┼────────┼────────┼────────┤
Address │17ca81f8│17ca81f9│17ca81fa│17ca81fb│17ca81fc│
        └────────┴────────┴────────┴────────┴────────┘
```

After the iteration, the list `me` has the values `[90, 118, 105, 98, 112]`.

Now we switch to the idea of SIMD. Instead of iterating over each element one by
one, we can use a single instruction, i.e., "to add 1", to multiple elements at
once. The process would look like this:

``` txt
        ┌────────┬────────┬────────┬────────┬────────┐
Element │  89    │  117   │  104   │  97    │  111   │
        ├────────┼────────┼────────┼────────┼────────┤
Type    │ UInt8  │ UInt8  │ UInt8  │ UInt8  │ UInt8  │
        ├────────┼────────┼────────┼────────┼────────┤
Value   │01011001│01110101│01101000│01100001│01101111│
        ├────────┼────────┼────────┼────────┼────────┤
Address │17ca81f8│17ca81f9│17ca81fa│17ca81fb│17ca81fc│
        └────────┴────────┴────────┴────────┴────────┘
                              │
                              │ (add 1)
            ┌────────┬────────┼────────┬────────┐
            ↓        ↓        ↓        ↓        ↓
        ┌────────┬────────┬────────┬────────┬────────┐
Element │  90    │  118   │  105   │  98    │  112   │
        ├────────┼────────┼────────┼────────┼────────┤
Type    │ UInt8  │ UInt8  │ UInt8  │ UInt8  │ UInt8  │
        ├────────┼────────┼────────┼────────┼────────┤
Value   │01011010│01110110│01101001│01100010│01110000│
        ├────────┼────────┼────────┼────────┼────────┤
Address │17ca81f8│17ca81f9│17ca81fa│17ca81fb│17ca81fc│
        └────────┴────────┴────────┴────────┴────────┘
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
  types we discussed in the previous Chapter [Data types](../basic/types.md),
  but they are all in lowercase.

If you do, then you can find out the answer by continuing reading this chapter.

:::::: tip Uninitialized values - before Mojo v0.25.6

*This part is only relevant to versions of Mojo before v0.25.6. You can very
well skip this part.*

Before Mojo v0.25.6, you can create an `SIMD` object whose indicated size is
larger than the number of elements you provided to the constructor. For example,
the following code works without any error message:

```mojo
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

```txt
        local variable `simd_of_uint8` of type SIMD[DType.uint8, 8]
            ↓ (allocate 8 bytes of contiguous memory on the stack)
        ┌────────┬────────┬────────┬────────┬────────┬────────┬────────┬────────┐
Type    │ UInt8  │ UInt8  │ UInt8  │ UInt8  │ UInt8  │ UInt8  │ UInt8  │ UInt8  │
        ├────────┼────────┼────────┼────────┼────────┼────────┼────────┼────────┤
Value   │00100001│00111010│00000011│00110110│00000000│00001100│01011001│00000000│
        ├────────┼────────┼────────┼────────┼────────┼────────┼────────┼────────┤
Address │17ca81f8│17ca81f9│17ca81fa│17ca81fb│17ca81fc│17ca81fd│17ca81fe│17ca81ff│
        └────────┴────────┴────────┴────────┴────────┴────────┴────────┴────────┘
```

Next, the Mojo compiler will sequentially copy the values you provided in the
constructor, i.e., `1`, `2`, `3`, and `4`, into the first four addresses of the
memory, but in a binary format. Now, the memory block looks like this:

```txt
            1        2        3         4
            ↓        ↓        ↓         ↓ (change the values at the first four addresses)
        ┌────────┬────────┬────────┬────────┬────────┬────────┬────────┬────────┐
Type    │ UInt8  │ UInt8  │ UInt8  │ UInt8  │ UInt8  │ UInt8  │ UInt8  │ UInt8  │
        ├────────┼────────┼────────┼────────┼────────┼────────┼────────┼────────┤
Value   │00000001│00000010│00000011│00000100│00000000│00001100│01011001│00000000│
        ├────────┼────────┼────────┼────────┼────────┼────────┼────────┼────────┤
Address │17ca81f8│17ca81f9│17ca81fa│17ca81fb│17ca81fc│17ca81fd│17ca81fe│17ca81ff│
        └────────┴────────┴────────┴────────┴────────┴────────┴────────┴────────┘
```

Note that the values of the first four addresses are modified according to the
values you provided. While the last four addresses remain unchanged, they are
still uninitialized.

Using uninitialized values is dangerous and can lead to unexpected behavior in
your program (not only for SIMD, but also for any other data structure). The
following code is an example,

```mojo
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

You can see that there is more than one way to split the data into smaller SIMDs. The optimal size of SIMD? I have no definitive answer for that. It depends on the specific use cases. Maybe you need to experiment with different sizes to find the best one for your application.

:::

---

From v0.25.6, this is no longer allowed. You must provide exactly the same number of elements as the size you indicated. This change is made to help you avoid using uninitialized values inadvertently.

Note that the compiler does not check it for you (as of Mojo v1.2.0). If the numbers do not match, the program compiles, but crashes at runtime with only `error: execution crashed` and a stack trace. To see the reason, run it again with assertions turned on, e.g., `pixi run mojo run -D ASSERT=all file.mojo`. Then you will get:

```console
Assert Error: mismatch in the number of elements in the SIMD variadic constructor
```

::::::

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
*"I am sure that I saw this table in the previous chapter!"*

Yes, you are right! We have seen this table in the previous Chapter
[Data types](../basic/types) under the sections for integer and floats.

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

::: warning `Bool` is not a SIMD type

Nevertheless, there is one important exception that you need to be aware of: `Bool` type is not an `SIMD` type. This means that `Bool` and `SIMD[DType.bool, 1]` are two completely different things. You cannot vectorize operations on `Bool` objects. If you want to use SIMD with boolean values, you need to use `SIMD[DType.bool]`.

Mojo converts a `Bool` into a `SIMD[DType.bool, 1]` and back automatically, so you will rarely notice the difference for a single value. However, a `Bool` cannot fill a longer SIMD in the constructor: `SIMD[DType.bool, 4](True)` is an error. Write `SIMD[DType.bool, 4](fill=True)` instead.

So, don't be surprised if the compiler complains about the type mismatch when
you try to use `Bool` in a SIMD context.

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
1. `a.lt(b)` compares the two SIMDs element-wise and returns a `SIMD[DType.bool, 4]`, which we call a mask. The method `select()` then takes the element from `a` where the mask is `True`, and from `b` where it is `False`.
1. `cast[DType.int32]()` converts every element into another data type.
1. `slice[2, offset=0]()` takes two elements starting from index 0, and `join()` puts two SIMDs together into a longer one.

::: warning Comparing two SIMDs - Mojo vs NumPy

In NumPy, `a < b` on two arrays gives you an array of booleans. In Mojo, `a < b` on two SIMDs with more than one element is a compile error:

```console
constraint failed: Strict inequality is only defined for `Scalar`s; did you mean to use `SIMD.lt(...)`?
```

For element-wise comparisons, use the methods `lt()`, `le()`, `gt()`, `ge()`, `eq()`, and `ne()`. Moreover, `a == b` does not compare element-wise either. It returns a single `Bool`, which is `True` only if all elements are equal.

:::

## Performance of SIMD

Now we finally come to see how SIMD can help us to achieve high performance in numerical computing. Let's re-write our previous example of adding two lists element-wise, but this time, using SIMDs.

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

---

We can make a quick comparison between the performance of the two approaches. In the mojo file `src/advanced/simd/simd_performance.mojo`, we will implement two approaches to repeatedly add up `[1.0, 2.0, 3.0, 4.0, 5.0, 6.0, 7.0, 8.0]`, element-wise, for 1,000,000 times. The expected result is `[1000000.0, 2000000.0, 3000000.0, 4000000.0, 5000000.0, 6000000.0, 7000000.0, 8000000.0]`.

- The first approach is to use plain iteration. We simply iterate over each
  element and add them into the result at the same index. This is similar to the
  traditional approach we discussed earlier.
- The second approach is to use the `+` operator on two SIMD objects.

To calculate the time taken for each approach, we use both the `time` module and the `benchmark` module of the standard library.

### Comparison with `time` module

The `time` module in Mojo provides several functions to record the current time. You can then use the difference between two time points to calculate the elapsed time for a specific operation. For this comparison, we will use the `perf_counter_ns()` function, which returns the current time in nanoseconds. This is a high-resolution timer that is suitable for measuring short durations.

```mojo
# src/advanced/simd/simd_performance.mojo
from std.time import perf_counter_ns


def main():
    var number_of_iterations = 1000000
    var a = SIMD[DType.float64, 8](1.0, 2.0, 3.0, 4.0, 5.0, 6.0, 7.0, 8.0)

    # We will add up `a` element-wise for 1,000,000 times.

    # Use plain iterations
    var t0 = perf_counter_ns()
    var result_iter = SIMD[DType.float64, 8](0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0)
    for _i in range(number_of_iterations):
        for _j in range(8):
            result_iter[_j] += a[_j]
    var t_delta = perf_counter_ns() - t0
    print("Use plain iterations over all elements:")
    print("Result is", result_iter, "in", t_delta, "nano-seconds.")

    print()

    # Use SIMD operation
    t0 = perf_counter_ns()
    var result_simd = SIMD[DType.float64, 8](0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0)
    for _ in range(number_of_iterations):
        result_simd += a
    t_delta = perf_counter_ns() - t0
    print("Use vectorized operation on all elements:")
    print("Result is", result_simd, "in", t_delta, "nano-seconds.")
    print()
```

```output mojo
Use plain iterations over all elements:
Result is [1000000.0, 2000000.0, 3000000.0, 4000000.0, 5000000.0, 6000000.0, 7000000.0, 8000000.0] in 34409000 nano-seconds.

Use vectorized operation on all elements:
Result is [1000000.0, 2000000.0, 3000000.0, 4000000.0, 5000000.0, 6000000.0, 7000000.0, 8000000.0] in 502000 nano-seconds.
```

Run it with `pixi run mojo run src/advanced/simd/simd_performance.mojo`.

The results are correct for both approaches, but the time taken for the vectorized operation is significantly less than that of the plain iteration. In this case, the vectorized operation is about 68 times faster than the plain iteration.

### Comparison with `benchmark` module

The `benchmark` module provides a convenient way to measure the performance of your code by running it many times. Its `run()` function calls your function again and again inside your program and reports the statistics, e.g., the mean time of each call. Note that everything inside the function is timed, including `print()`. Thus, we do not print anything in the functions. Instead, we pass the result to the `keep()` function, which tells the compiler that the result is used, so that the compiler does not optimize the whole loop away. The code is as follows:

```mojo
# src/advanced/simd/simd_performance_benchmark.mojo
import std.benchmark
from std.benchmark import keep


def plain_iterations[iter: Int, a: SIMD[DType.float64, 8]]():
    var result = SIMD[DType.float64, 8](0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0)
    for _i in range(iter):
        for _j in range(8):
            result[_j] += a[_j]
    keep(result)


def simd_operation[iter: Int, a: SIMD[DType.float64, 8]]():
    var result = SIMD[DType.float64, 8](0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0)
    for _ in range(iter):
        result += a
    keep(result)


def main() raises:
    comptime a = SIMD[DType.float64, 8](1.0, 2.0, 3.0, 4.0, 5.0, 6.0, 7.0, 8.0)
    comptime iter = Int(10_000_000)

    var report_plain_iter = std.benchmark.run(plain_iterations[iter, a])
    var report_simd_operation = std.benchmark.run(simd_operation[iter, a])

    print("Plain iterations:", report_plain_iter.mean(), "seconds")
    print("SIMD operation:  ", report_simd_operation.mean(), "seconds")
    print("Speedup:", report_plain_iter.mean() / report_simd_operation.mean())
```

```output mojo
Plain iterations: 0.34307164864864864 seconds
SIMD operation:   0.0050577439082656475 seconds
Speedup: 67.8309647287562
```

Run it with `pixi run mojo run src/advanced/simd/simd_performance_benchmark.mojo`.

Thus, the mean time taken for the two approaches is:

- Plain iteration: 0.343 seconds
- SIMD operation: 0.00506 seconds

The vectorized operation is about 68 times faster than the plain iteration. This
result is similar to the previous one.
