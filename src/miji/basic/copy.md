---
description: "Why a list is not copied by = in Mojo: explicit and implicit copies, the copy() method, moving values with ^, and how this differs from references in Python."
---

# Copy and move

We have briefly touched the topic of value assignment between variables in
Chapter [Variables](./variables). In this chapter, we will take a deeper look
into how values are transferred between variables in Mojo. More advanced topics
such as ownership and borrowing will be covered in later chapters.

This chapter focuses on the following topics:

- Why `b = a` is different in Python and in Mojo
- The stack and the heap
- Explicit copy of values
- Implicit copy of values
- Move (transfer) of values
- Comparison between Mojo and Rust on value assignment
- How to write your own copy constructor
- Exercises

## Copy or reference (Python vs Mojo)

Let's start with a program that surprises many Python users. We create a list, assign it to a second variable, and then change the first element:

::: code-group

```mojo fails
# src/basic/copy/implicit_copy_between_variables_errors.mojo
# This does not compile since Mojo v1.0.0
def main():
    var lst1: List[Int] = [1, 2, 3]
    var lst2 = lst1
    lst1[0] = -1
    print("lst1 =", lst1)
    print("lst2 =", lst2)
```

```python
# src/basic/copy/copy_values_or_references.py
def main():
    lst1 = [1, 2, 3]  # `lst1` is now referring to a list object with three integers
    lst2 = lst1  # `lst2` is now referring to the same list object as `lst1`
    lst1[0] = -1  # This modifies the list object that both `lst1` and `lst2` refer to
    print("lst1 =", lst1)
    print("lst2 =", lst2)


main()
```

```output python
lst1 = [-1, 2, 3]
lst2 = [-1, 2, 3]
```

:::

In Python, the program runs, and the change is visible through both names, because there is only one list. In Mojo, the program does not even compile:

```console
error: value of type 'List[Int]' cannot be implicitly copied, it does not conform to 'ImplicitlyCopyable'
    var lst2 = lst1
               ^~~~
note: consider transferring the value with '^'
note: you can copy it explicitly with '.copy()'
```

The reason is that, in Mojo, `var lst2 = lst1` would mean a copy of the whole list, which can be expensive. Mojo does not do this silently, but asks you to say what you want. You have three choices:

| What you want                     | What you write           | See Section                                       |
| --------------------------------- | ------------------------ | ------------------------------------------------- |
| Two independent lists             | `var lst2 = lst1.copy()` | [Explicitly copy values](#explicitly-copy-values) |
| One list, `lst1` no longer needed | `var lst2 = lst1^`       | [Move values](#move-values)                       |
| One list with two names           | `ref lst2 = lst1`        | [Variables in Mojo](#variables-in-mojo)           |

The third one is the closest to what Python does. Let's now see why the two languages are different.

Note that we write the type `List[Int]` in Mojo. Without it, `[1, 2, 3]` is an `Array`, which has a fixed length. We will discuss this in Chapter [Data types - composite](./composite#arrays).

### Variables in Python

As discussed in Chapter [Variables](./variables), Python variables are
**references to objects** but not directly linked with a space in the memory.
When you create a variable, e.g., `a = 10.0`, Python actually does the following
things:

1. Create a new object in the memory with the value `10.0`, the type `float`,
   and a unique ID.
1. Put a sticker with the name `a` onto the object.

When you do `a = 20.0`, Python does the following things:

1. Create a new object in the memory with the value `20.0`, the type `float`,
   and a unique ID.
1. Remove the sticker with the name `a` from the old object.
1. Put a sticker with the name `a` onto the new object.

When you do `b = a`, Python does the following things:

1. Find the object with the name `a` in the memory.
1. Put another sticker with the name `b` onto the same object.

This means that, for simple or immutable data types, changing the value of a
variable always **creates a new object**. Thus, if you change the value of `a`
after `b = a`, `b` will not be affected because `b` is still pointing to the old
object.

However, for some complex data types like lists, dictionaries, or custom
classes, if you try to change the element, this can lead to some unexpected
behaviors. In the example at the beginning of this section, `lst2` is also changed when we change the first element of `lst1`.
This is because both `lst1` and `lst2` are referring to the same list object in
the memory. Let's see what Python does when you run the code above:

1. `lst1 = [1, 2, 3]`: Create a new list object in the memory with the value
   `[1, 2, 3]` and type `list`. Put a sticker with the name `lst1` onto the
   object.
1. `lst2 = lst1`: Find the object with the name `lst1` in the memory. Put
   another sticker with the name `lst2` onto the same object.
1. `lst1[0] = -1`: Find the object with the name `lst1` in the memory. Modify
   the first element of the object to `-1`.

Note that in the third step, Python does not create a new object. Instead, it
just modifies the existing object that `lst1` is referring to, since the list
type is mutable. Because `lst2` is also referring to the same object, it is also
affected by the change.

The behavior introduced above is called **reference assignment**. It has
advantages and disadvantages. The advantage is that it saves memory space, as
you do not need to create a new object every time you change the value of a
variable. The disadvantage is that it can lead to unexpected behaviors, as shown
in the example above.

If you want to copy the values of the list instead of the reference, you can use
the `copy()` method, e.g., `lst3 = lst1.copy()`. This will create a new list
object with the same values as `lst1` and put a sticker with the name `lst3`
onto the new object. Now, if you change `lst1`, `lst3` will not be affected, as
they are referring to different objects in the memory.

### Variables in Mojo

Mojo, on the other hand, does not have this reference assignment behavior. When
you do `var lst2 = lst1.copy()`, Mojo will do the following things:

1. Create a new variable `lst2` of the type `List[Int]` at a new address.
1. Find a new place in the memory for the elements of `lst2`, and copy all the elements of `lst1` into it.

This means that `lst1` and `lst2` are now referring to completely different
memory spaces. If you change the value of `lst1`, `lst2` will not be affected,
and vice versa. The code below illustrates this:

```mojo
# src/basic/copy/copy_values_or_references.mojo
def main():
    var lst1: List[Int] = [1, 2, 3]
    # `lst1` is a variable of type `List[Int]` at Address 1
    var lst2 = lst1.copy()
    # `lst2` is a variable of type `List[Int]` at Address 2
    lst1[0] = -1
    print("lst1 =", lst1)
    print("lst2 =", lst2)
```

```output mojo
lst1 = [-1, 2, 3]
lst2 = [1, 2, 3]
```

To see what is copied here, you need to know two words that appear many times in this Miji:

::: info The stack and the heap

A program keeps its data in two parts of the memory. The **stack** holds the local variables of a function. The size of each of them is known before the program runs. The **heap** holds data whose size can change while the program runs, for example, the elements of a list that you append to.

An `Int` is completely on the stack. A `List` is in both parts: 24 bytes are on the stack, and they say where the elements are, how many elements fit, and how many there are. The elements themselves are on the heap.

```values
title: `a` is on the stack, while `lst` has its elements on the heap

[stack]
a: Int
  100
lst: List[Int]
  pointer {#p} | capacity: 3 | length: 3

[heap]
{#e}
  1 | 2 | 3

p -> e
```

This is why some values are cheap to copy and others are not. To copy `a`, Mojo copies 8 bytes. To copy `lst`, Mojo has to find a new place on the heap and copy all the elements, and there can be millions of them. In Python, you do not see this difference, because a variable only refers to an object, and the objects are on the heap.

:::

The following figure shows the two lists after `lst1[0] = -1`. Each list has its own block of elements on the heap, so the change goes into the block of `lst1` only.

```values
title: after `lst1[0] = -1`, only the elements of `lst1` change

[stack]
lst1: List[Int]
  pointer {#p1} | capacity: 3 | length: 3
lst2: List[Int]
  pointer {#p2} | capacity: 3 | length: 3

[heap]
{#e1}
  -1 {.hl} | 2 | 3
{#e2}
  1 | 2 | 3

p1 -> e1
p2 -> e2
```

To summarize, in Mojo, `=` never makes two variables share one value, as it does in Python. For simple types like `Int`, `var b = a` copies the value. For types like `List`, it does not compile, and you have to write `.copy()` or `^`. After a copy, the two variables are in an **isolated status**: they are independent of each other, and changing one will not affect the other.

If you still want to create a reference to an existing variable, you can use the
`ref` keyword. This is similar to Python's reference assignment. For example,
the following code will create a reference to the variable `lst1`.

```mojo
# src/basic/copy/create_reference_of_a_variable.mojo
def main():
    var lst1: List[Int] = [1, 2, 3]
    # `lst1` is a variable of type `List[Int]` at Address 1
    ref lst2 = lst1
    # `lst2` is a reference to the variable `lst1` of type `List[Int]` at Address 1
    lst1[0] = -1
    print("lst1 =", lst1)
    print("lst2 =", lst2)
```

```output mojo
lst1 = [-1, 2, 3]
lst2 = [-1, 2, 3]
```

There is one important difference from Python. In Python, `lst2 = [7, 8]` would put the sticker `lst2` onto a new list, and `lst1` would not change. In Mojo, `lst2` is always another name of `lst1`, so `lst2 = [7, 8]` also replaces the value of `lst1`.

We will discuss more about "copy at assignment" in Chapter
[Ownership](../advanced/ownership#four-statuses-of-ownership), and we will also
see how the reference system works in Mojo in Chapter
[References](../advanced/references).

## Explicitly copy values

In Mojo, you can explicitly copy the value of a variable to another variable
using the `copy()` method. This applies to all the built-in types that you have met so far, and to your own structs if they conform to the trait `Copyable`. The syntax is as follows:

```mojo
var b = a.copy()
```

The `copy()` method in Mojo creates a new object in memory with the same value
as the original object. This means that after copying, the two variables will
refer to different memory locations (different objects), and changing one will
not affect the other.

Mojo's `copy()` method is similar to Python's `copy.deepcopy()` function: it copies every level of the value, which is called a **deep copy**. Be careful that the `copy()` method of a Python list and the function `copy.copy()` make a **shallow copy**: only the outer list is new, and the objects in it are still shared. For example, if `m = [[1, 2], [3, 4]]` and `s = m.copy()`, then `m[0][0] = -1` also changes `s` in Python, but not in Mojo.

The following table summarizes the differences between Mojo's `copy()` method
and Python's copying methods:

| Item                   | Mojo                      | Python                                                                      |
| ---------------------- | ------------------------- | --------------------------------------------------------------------------- |
| How to copy explicitly | `copy()` method           | `copy()` method or `copy` module                                            |
| Copy behavior          | Deep copy                 | Shallow (`copy()`, `copy.copy()`) or deep (`copy.deepcopy()`)               |
| Applicable types       | Types that are `Copyable` | `copy()` method: lists, dictionaries, sets. `copy` module: nearly all types |
| New object created?    | Yes                       | Yes for lists, dictionaries, and sets. No for simple types                  |

::: tip Copy behavior

The `copy()` method performs a deep copy for composite types (e.g., lists, structs). This means that every level is copied: a new list gets its own block of elements on the heap, and each element is copied in turn. There is one exception that you do not see: a copied `String` shares its bytes with the original, and it gets bytes of its own only when one of the two is changed (see Section [Where a String keeps its bytes](../basic/string#where-a-string-keeps-its-bytes)). Either way, changing the copy never changes the original.

:::

The following code illustrates how to explicitly copy values between variables
in Mojo and Python. Pay attention to the differences in syntax and behavior.

::: code-group

```mojo
# src/basic/copy/explicit_copy_between_variables.mojo
def main():
    var a = 1
    var b = a.copy()  # Explicitly copy the value of `a` into a new variable `b`
    print("a =", a)
    print("b =", b)
    print(
        "a and b has the same address:",
        Pointer(to=a) == Pointer(to=b),
    )

    var str1: String = "Hello"
    var str2 = (
        str1.copy()
    )  # Explicitly copy the value of `str1` into a new variable `str2`
    print("str1 =", str1)
    print("str2 =", str2)
    print(
        "str1 and str2 has the same address:",
        Pointer(to=str1) == Pointer(to=str2),
    )

    var lst1: List[Int] = [1, 2, 3]
    var lst2 = lst1.copy()
    # Explicitly copy the value of `lst1` into a new variable `lst2`
    print("lst1 =", lst1)
    print("lst2 =", lst2)
    print(
        "lst1 and lst2 has the same address:",
        Pointer(to=lst1) == Pointer(to=lst2),
    )
```

```output mojo
a = 1
b = 1
a and b has the same address: False
str1 = Hello
str2 = Hello
str1 and str2 has the same address: False
lst1 = [1, 2, 3]
lst2 = [1, 2, 3]
lst1 and lst2 has the same address: False
```

```python
# src/basic/copy/explicit_copy_between_variables.py
import copy


def main():
    a = 1
    b = copy.deepcopy(a)  # Explicitly copy the value of `a` into a new variable `b`
    print("a =", a)
    print("b =", b)
    print(
        "a and b are the same object:",
        id(a) == id(b),
    )

    str1: str = "Hello"
    str2 = copy.deepcopy(
        str1
    )  # Explicitly copy the value of `str1` into a new variable `str2`
    print("str1 =", str1)
    print("str2 =", str2)
    print("str1 and str2 are the same object:", id(str1) == id(str2))

    lst1: list[int] = [1, 2, 3]
    # `lst1` is now referring to a list object with three integers
    lst2: list[int] = (
        lst1.copy()
    )  # `lst2` is now referring to a new list object with the same items
    print("lst1 =", lst1)
    print("lst2 =", lst2)
    print("lst1 and lst2 are the same object:", id(lst1) == id(lst2))


main()
```

```output python
a = 1
b = 1
a and b are the same object: True
str1 = Hello
str2 = Hello
str1 and str2 are the same object: True
lst1 = [1, 2, 3]
lst2 = [1, 2, 3]
lst1 and lst2 are the same object: False
```

:::

Note that Mojo always creates a new object in memory when using the `copy()`
method, regardless of the type of the variable.

Note that Python does not necessarily create a new object for primitive types like integers and strings. This is because integers and strings are immutable: nobody can change them, so a copy would be useless. Thus, Python simply returns the same object. However, for composite types like lists, Python always creates a new object when using the `copy()` method.

::: background Why copies became explicit

Before Mojo v0.25.6 (2025-09-22), almost every type was implicitly copyable. The trait `Copyable` meant "can be copied with `=`", and a second trait, `ExplicitlyCopyable`, was for types that could only be copied with `.copy()`. So `var b = a` copied a whole list, just as `var b = a.copy()` does today.

The [release notes of v0.25.6](https://mojolang.org/releases/v0.25.6/) describe the problem as "a long-standing issue with Mojo effectively forcing implicit copyability upon all types": a type that could only be copied explicitly could not be used with all of the standard library. There is also a cost you cannot see. With implicit copies, a plain `=` may copy a large list without any sign in the code.

Mojo v0.25.6 swapped the default: "This swaps the default behavior from being implicitly copyable to being only explicitly copyable." `Copyable` now means "can be copied with `.copy()`", and a type must opt in with the marker trait `ImplicitlyCopyable` before `=` may copy it. The notes expect "fewer performance and correctness issues caused by accidental implicit copies". Because `List` and `Dict` are used everywhere, an implicit copy of them was only a warning in v0.25.6, and became an error later.

Users had argued for a similar design before. In December 2024, a thread on the Modular forum, [Do the traits for copyability need revisiting?](https://forum.modular.com/t/do-the-traits-for-copyability-need-revisiting/380), suggested that `Copyable` should mean explicit copying, because "implicit copyability is nothing more than syntactic sugar". Other users replied that generic code still needs to tell cheap copies from expensive ones. The thread does not say whether it shaped the final design.

If you read Mojo code from before September 2025, a plain `var b = a` on a list is a copy. Today it is an error, and you write `a.copy()`, or move the list with `a^`.

:::

## Implicitly copy values

On the one hand, it would be tedious if you have to use the `copy()` method
every time you want to copy a value between variables. On the other hand, if
"copy" can always done implicitly, you may unknowingly create multiple copies of
the same data, and this leads to performance issues, especially when dealing
with large data structures. We need a balance between convenience and
performance.

Mojo achieves this balance by providing a shortcut, an implicit copy mechanism,
for types that are "cheap" to copy. These types include primitive types (e.g.,
`Int`, `Float64`, `Bool`), SIMD types (e.g., `SIMD[DType.int, 4]`, `SIMD[DType.float32, 8]`),
and some composite types (e.g., small structs that conform to the trait `ImplicitlyCopyable`). They are usually small in size
and are stored on the stack. Copying these types does not involve heap
allocation or deep copying, so it is efficient and does not lead to significant
performance overhead.

To perform an implicit copy, you can simply assign the value of one variable to
another with the assignment operator `=`, without calling the `copy()` method
explicitly. For example:

```mojo
var b = a  # Implicitly copy the value of `a` into a new variable `b`
# By default, this is the same as `var b = a.copy()`
```

The following table summarizes the differences between Mojo and Python when it
comes to the syntax `b = a`:

| Item                | Mojo                                   | Python                                             |
| ------------------- | -------------------------------------- | -------------------------------------------------- |
| Behavior            | Implicit copy                          | Assignment - bind the name to the object in memory |
| Applicable types    | "small" types (implicitly copyable)    | All types                                          |
| New object created? | Yes                                    | No                                                 |
| Potential errors?   | Yes if type is not implicitly copyable | No                                                 |

::: tip `ImplicitlyCopyable` trait

Whether a type is implicitly copyable is determined by the `ImplicitlyCopyable`
trait. If a struct conforms to this trait, it means that the type is cheap to
copy and can be copied implicitly. For your own user-defined types, you can make
them implicitly copyable by implementing the `ImplicitlyCopyable` trait. We will
discuss traits in Chapter [Generic and traits](../advanced/generic).

:::

We have seen an example in Section [Assign values between variables](./variables#assign-values-between-variables) of Chapter [Variables](./variables): after `var b = a`, the two variables have the same value, but different addresses.

For composite types like lists, dictionaries, or user-defined structs that are not implicitly copyable, you cannot use the assignment operator `=` to copy their values. You get the error that we have seen at the beginning of this chapter, and you have to call the `copy()` method explicitly.

## Move values

As a Python user, you may be unfamiliar with the concept of "move" in
programming. In Mojo, "move" means handing over the value of a variable to another variable. After the move, the original
variable becomes uninitialized and cannot be used anymore. This is different
from copying, where both variables remain valid and independent of each other.

Moving is useful for types that are "expensive" to copy. These types include composite types (e.g., lists, dictionaries, structs) and certain user-defined types. They are usually large in size, and many of them, such as lists and dictionaries, store their data on the heap. Moving these types avoids the overhead of copying large amounts of data. For `Int`, `Float64`, and `Bool`, a move has no advantage: Mojo simply copies the value and gives you a warning.

After you move a list, its elements stay where they are in memory. The new variable has an address of its own, and it only takes over the information on where the elements are. Thus, no element is copied, and no new memory is allocated for the elements. This makes move operations very efficient, especially for large data structures.

Based on the effect of the move operation, at this stage, you can very well
think that "move" is a way to **rename the object**.

To perform a move operation in Mojo, you can use the transfer operator `^` after
the variable name. The syntax is as follows:

```mojo
var b = a^  # Move the value of `a` into a new variable `b`
```

The following table summarizes the syntax `b = a^`:

| Item                   | `Int`, `Float64`, `Bool`         | Other types, e.g., lists   |
| ---------------------- | -------------------------------- | -------------------------- |
| Behavior               | Copy value                       | Move value to the new name |
| Potential errors?      | Yes, a warning will be displayed | No                         |
| New object created?    | Yes                              | No                         |
| New memory allocated?  | Yes                              | Not for the elements       |
| Original variable name | Remains valid                    | Becomes uninitialized      |

::: warning Using a variable after moving it is an error

After you move a list, a string, or another composite value out of a variable with `^`, the variable has no value. Using it again is an error, and the compiler tells you so. Try to run the following code:

```mojo fails
def main():
    var a: List[Int] = [1, 2, 3]
    var b = a^   # `a` is moved into `b` and has no value afterwards
    print(a)     # This does not compile
```

```console
error: use of uninitialized value 'a'
    print(a)     # This does not compile
          ^
```

The fix is to say what you meant. If you want both variables to stay alive,
copy:

```mojo
def main():
    var a: List[Int] = [1, 2, 3]
    var b = a.copy()   # `a` is still yours afterwards
    var c = a^         # `a` is gone from here on
    print(b, c)
```

:::

Let's see some examples of moving values between variables in Mojo.

```mojo
# src/basic/copy/move_between_variables.mojo
def main():
    var lst1: List[Int] = [1, 2, 3]
    var lst2 = lst1^  # Move the value of `lst1` into a new variable `lst2`
    print("lst2 =", lst2)

    var str1: String = "Hello"
    var str2 = str1^  # Move the value of `str1` into a new variable `str2`
    print("str2 =", str2)
```

```output mojo
lst2 = [1, 2, 3]
str2 = Hello
```

The following figure shows the list after `var lst2 = lst1^`. `lst2` now holds the pointer, the capacity, and the length that `lst1` held, while the elements stay where they are on the heap. Nothing is allocated or copied on the heap. `lst1` is drawn in gray because its value has been moved out.

```values
title: after `var lst2 = lst1^`, the elements belong to `lst2`

[stack]
lst1: List[Int] {.moved}
  pointer {#p1} | capacity: 3 | length: 3
lst2: List[Int]
  pointer {#p2} | capacity: 3 | length: 3

[heap]
{#e}
  1 | 2 | 3

p1 -> e
p2 -> e
```

---

If you try to move a variable of type `Int`, `Float64`, or `Bool`, Mojo simply copies the value. It also displays a warning message to inform you that `^` has no effect. For example:

```mojo
# src/basic/copy/move_between_variables_errors.mojo
# This code will compile but with warnings
def main():
    var a = 1
    var b = a^  # Move the value of `a` into a new variable `b`
    print("a =", a)
    print("b =", b)
    print(
        "a and b has the same address:",
        Pointer(to=a) == Pointer(to=b),
    )
```

This code will compile and run, but it will produce the following warning:

```console
warning: transfer from a value of trivial register type 'Int' has no effect and can be removed
    var b = a^  # Move the value of `a` into a new variable `b`
             ^
             
a = 1
b = 1
a and b has the same address: False
```

`^` also has no effect on an argument that only borrows the value; see [Functions](../basic/functions#keyword-imm).

## Types and their behaviors

Based on what we have learnt in the previous sections, a quick conclusion may
immediately come to your mind: If a type is not implicitly copyable, then you
must either explicitly copy it using the `copy()` method or move it using the
move operator `^`. This is indeed the case. Let's summarize the behaviors of
different types in Mojo when it comes to value assignment between variables.

| Type    | `b = a`            | `b = a.copy()` | `b = a^`          |
| ------- | ------------------ | -------------- | ----------------- |
| Int     | ✅ (Implicit) copy | ✅ Copy        | ⚠️ Copy (warning) |
| Float64 | ✅ (Implicit) copy | ✅ Copy        | ⚠️ Copy (warning) |
| Bool    | ✅ (Implicit) copy | ✅ Copy        | ⚠️ Copy (warning) |
| SIMD    | ✅ (Implicit) copy | ✅ Copy        | ⚠️ Copy (warning) |
| String  | ✅ (Implicit) copy | ✅ Copy        | ✅ Move           |
| List    | ❌ Error           | ✅ Copy        | ✅ Move           |
| Set     | ❌ Error           | ✅ Copy        | ✅ Move           |
| Dict    | ❌ Error           | ✅ Copy        | ✅ Move           |

Since **Mojo v1.0.0b2**, a collection no longer requires its elements to be
copyable at all. `List`, `Dict`, `Set`, `Deque`, and `Array` ask only that the
element type be movable. So a type of yours that models a unique resource, and
deliberately cannot be copied, can now live in a `List`. Before, putting a value
in a container forced that value, and everything inside it, to become copyable.

`String` is somewhat special because it allows both implicit copy and move operations. A long `String` keeps its bytes on the heap, like a `List`, but it is still cheap to copy: the copy shares the bytes with the original, and they are only copied when one of the two is changed.

::: tip Small types are not always implicitly copyable

Being small or being on the stack is not enough to be copied with `=`. The type must conform to the trait `ImplicitlyCopyable`, as `Int`, `Float64`, and the SIMD types do. For example, an `Array` of three integers is on the stack, but you still have to write `.copy()`. This is similar to Rust, where a type must implement the trait `Copy`.

The topic of ownership will be further explained in Chapter [Ownership](../advanced/ownership#transfer-a-value).

:::

---

You may ask: is a list also copied when you pass it to a function? The answer is **no**. By default, a function in Mojo only borrows the value. It can read the list, but it neither copies nor changes it. Thus, you need neither `.copy()` nor `^` to pass a long list to a function. We will discuss this in Chapter [Functions](../basic/functions#keyword-imm).

The same rules apply to an element of a list. If `m` is a `List[List[Int]]`, then `var row = m[0]` is an error. Write `var row = m[0].copy()` to get a row of your own, or `ref row = m[0]` to read and change the row inside `m`.

## Copy or move value (Rust vs Mojo)

If you are familiar with Rust, you may notice immediately that the behavior of
variable assignment with `b = a` in Mojo is different from that in Rust, when it
comes to **complex data types** like lists (vectors in Rust), dictionaries (hash
maps in Rust), and user-defined structs.

- In Mojo, `b = a` would lead to an error message during compilation. You have
  to either explicitly copy the value using `b = a.copy()` or move the value
  using `b = a^`.
- In Rust, however, a move operation will be performed by default, and the
  original variable will become unusable. As an example, the following code in
  Rust will not compile:

```rust
fn main() {
    let a = "Hello".to_string();
    let b = a;
    println!("{a}");
    println!("{b}");
}
```

It will produce the following compilation error:

```console
2 |     let a = "Hello".to_string();
  |         - move occurs because `a` has type `String`, which does not implement the `Copy` trait
3 |     let b = a;
  |             - value moved here
4 |     println!("{a}");
  |               ^^^ value borrowed here after move
```

The compilation error occurs because the identifier `a` transfers its ownership
of the string value to the identifier `b`, making a unusable.

The following table summarizes the differences between common data types in Rust
and Mojo when it comes to value assignment `b = a`:

| Mojo type               | Rust type    | `b = a` behavior in Mojo | `b = a` behavior in Rust |
| ----------------------- | ------------ | ------------------------ | ------------------------ |
| `Int`, `Int32`, `Int64` | `i32`, `i64` | 🟢 Copy                  | 🟢 Copy                  |
| `Float32`, `Float64`    | `f32`, `f64` | 🟢 Copy                  | 🟢 Copy                  |
| `Bool`                  | `bool`       | 🟢 Copy                  | 🟢 Copy                  |
| `String`                | `String`     | 🟢 Copy                  | 🟡 Move                  |
| `List[...]`             | `Vec<...>`   | 🔴 Error                 | 🟡 Move                  |

::: info Is explicit copy and move better?

In Rust, when it comes to `b = a`, whether a copy or move is performed depends
on whether the type implements the `Copy` trait. It may be confusing to know
whether a copy or move operation is performed, especially for beginners. This
would cause extra mental burden during programming.

Compared to Rust, the copy and move operations in Mojo are more explicit. If
`b = a` is always a copy if it is allowed. Otherwise, you have to explicitly
choose between copy and move. This makes the behavior of variable assignment
more predictable and easier to understand.

The downside of Mojo's semantic is that you have to use an extra `^` sigil every
time for move operations.

:::

## Copy constructor and the `copy()` method

This section is about the copy behavior of your own types. If you have not read Chapter [Structs](./structs) yet, go directly to the [Exercises](#exercises) and come back later.

We have seen that, for types like `Int` and `String`, `var b = a` and `var b = a.copy()` always give the same result. You may then think that they are two ways to write
the same thing. This is not true. They call two different functions of a type:

- `var b = a` calls the **copy constructor** of the type, which is written as
  `__init__(out self, *, copy: Self)`.
- `var b = a.copy()` calls the **`copy()` method** of the type, which is
  written as `copy(self) -> Self`.

If your type conforms to the trait `Copyable`, e.g., `struct Date(Copyable):`, and you do not write these two functions yourself, Mojo will create them for you. The copy constructor copies the value of each field of the object, one by one. The `copy()` method simply calls the copy constructor. This is why the two ways always give the same result for the built-in types.

Whether such a copy is deep depends on the fields. If a field is a `List`, its own copy constructor is called, and it copies the elements to a new place on the heap. If a field is a pointer, only the address is copied, and both objects share the same data.

You can also write these two functions yourself. If you do so, you have to make
sure that they behave in the same way. Mojo does not check this for you. The
following code shows what happens when they do not match.

```mojo
# src/basic/copy/copy_constructor_and_copy_method.mojo
struct Money(ImplicitlyCopyable, Movable):
    var amount: Int

    def __init__(out self, amount: Int):
        self.amount = amount

    # This is the copy constructor. `var b = a` calls this function.
    def __init__(out self, *, copy: Self):
        print("The copy constructor is called.")
        self.amount = copy.amount

    # This is the `copy()` method. `var c = a.copy()` calls this function.
    # We make it different on purpose: it adds 1 to the amount.
    def copy(self) -> Self:
        print("The copy() method is called.")
        return Self(self.amount + 1)


def main():
    var a = Money(100)
    var b = a
    var c = a.copy()
    print("a =", a.amount)
    print("b =", b.amount)
    print("c =", c.amount)
```

```output mojo
The copy constructor is called.
The copy() method is called.
a = 100
b = 100
c = 101
```

The copy constructor copies the amount as it is, but the `copy()` method adds 1
to the amount. Thus, `b` is 100 while `c` is 101. The compiler does not give
you any warning. Such a bug is difficult to find.

Of course, this "bug" can also be a feature, if you intend to have different
behaviors for them.

Which function Mojo actually calls follows a fallback chain. The table below
summarizes it:

| Syntax             | Mojo first looks for                    | If not defined, fall back to                           | If still not defined                    |
| ------------------ | --------------------------------------- | ------------------------------------------------------ | --------------------------------------- |
| `var b = a`        | `def __init__(out self, *, copy: Self)` | Auto field-by-field copy, if `ImplicitlyCopyable`      | Compilation error                       |
| `var b = a.copy()` | `def copy(self) -> Self`                | `def __init__(out self, *, copy: Self)`, if `Copyable` | Auto field-by-field copy, if `Copyable` |

Note that `var b = a` always requires the type to conform to the
`ImplicitlyCopyable` trait. If a type is only `Copyable`, then `var b = a` does
not compile, even if you write the copy constructor yourself. On the other
hand, `var b = a.copy()` works whenever the `copy()` method exists, no matter
which trait the type conforms to.

::: details Can I make `var b = a` shallow and `var b = a.copy()` deep?

Yes, you can. In Python, `b = a` binds a new name to the same object, while
`copy.deepcopy(a)` creates a new object. You can build the same behavior in
Mojo, but you have to put the data behind an `ArcPointer`.

An `ArcPointer` is a pointer that counts how many variables are using the value
it points to. When you copy an `ArcPointer`, this count increases by one, and
no new value is created on the heap. When the last user is destroyed, the value
is freed. This is why several variables can share the same list safely.

```mojo
# src/basic/copy/shallow_copy_and_deep_copy.mojo
from std.memory import ArcPointer


struct Buffer(ImplicitlyCopyable, Movable):
    var data: ArcPointer[List[Int]]

    def __init__(out self, var values: List[Int]):
        self.data = ArcPointer(values^)

    # Only this function is written by hand. It creates a new list.
    def copy(self) -> Self:
        return Self(self.data[].copy())


def main():
    var a = Buffer([1, 2, 3])
    var b = a  # Shallow copy: `b` shares the list with `a`
    var c = a.copy()  # Deep copy: `c` has its own list

    b.data[][0] = 999
    print("a[0] =", a.data[][0])
    print("b[0] =", b.data[][0])
    print("c[0] =", c.data[][0])
```

```output mojo
a[0] = 999
b[0] = 999
c[0] = 1
```

`a` and `b` share the same list, so changing `b` also changes `a`. `c` has its
own list, so changing `c` does not affect the other two.

The following figure shows the three variables after `b.data[][0] = 999`. The `data` fields of `a` and `b` point to the same block on the heap, which holds the count of users and the list. (A second count, for weak pointers, is left out of the figure.) The list of `c` is in a block of its own, with a count of 1.

```values
title: `a` and `b` share one list, while `c` has its own

[stack]
a: Buffer
  data {#ad}
b: Buffer
  data {#bd}
c: Buffer
  data {#cd}

[heap]
shared block {#shared}
  count: 2 {rows=2} | List[Int] {cols=3}
  pointer {#sp} | capacity: 3 | length: 3
block of `c` {#own}
  count: 1 {rows=2} | List[Int] {cols=3}
  pointer {#op} | capacity: 3 | length: 3
{#se}
  999 {.hl} | 2 | 3
{#oe}
  1 | 2 | 3

ad -> shared
bd -> shared
cd -> own
sp -> se
op -> oe
```

Note that only the `copy()` method is written by hand. The copy constructor is
still created by Mojo, and it copies the `ArcPointer` field as it is. That is
already the shallow copy we want.

You have to use an `ArcPointer` here instead of a raw pointer. With a raw
pointer, both `a` and `b` would free the same list when they are destroyed, and
your program would crash.

Finally, keep in mind that such a type behaves differently from all built-in
types of Mojo, where `var b = a` and `var b = a.copy()` always give the same
result. If you design your type in this way, write it down in the
documentation of your type, so that users of your type are not surprised.

:::

::: tip Write the copy constructor only

For your own types, the safest way is to write the copy constructor only, and
let Mojo create the `copy()` method for you. In this way, `var b = a` and
`var b = a.copy()` are always consistent.

:::

::: tip Move constructor

There is also a **move constructor**, `__init__(out self, *, deinit move: Self)`, which is called by `var b = a^`. Note that the argument name must be `move`. If you do not write one, Mojo provides a default one that moves each field.

Since **Mojo v1.0.0**, every struct you write is `Movable` by default, so you rarely have to think about this. If you want a type that must *not* be moved, say so with `not Movable` in its definition, e.g., `struct Lock(not Movable):`. Using `^` on such a value is then an error.

:::

## Exercises

::: tip Exercise: a copy and a reference

What does the following program print? Try to answer before you run it.

```mojo
# src/basic/copy/copy_exercise.mojo
def main():
    var a: List[Int] = [1, 2, 3]
    var b = a.copy()
    ref c = a
    a.append(4)
    b[0] = 0
    print(a)
    print(b)
    print(c)
```

:::

::: details Answer

```console
[1, 2, 3, 4]
[0, 2, 3]
[1, 2, 3, 4]
```

`b` is a copy, so it does not get the new element, and changing `b[0]` does not affect `a`. `c` is another name of `a`, so it shows the same list as `a`.

:::

::: tip Exercise: find the error

One line of the following program causes an error. Which line is it, and how do you correct the program?

```mojo fails
def main():
    var name: String = "Ada"
    var scores: List[Int] = [90, 85]
    var other_name = name
    var other_scores = scores^
    print(name, scores)
    print(other_name, other_scores)
```

:::

::: details Answer

The error is in the line `print(name, scores)`. The value of `scores` has been moved into `other_scores`, so `scores` has no value any more. `name` is fine, because a `String` is implicitly copied by `=`. We want to use both names afterwards, so we copy the list instead of moving it:

```mojo
# src/basic/copy/move_exercise.mojo
def main():
    var name: String = "Ada"
    var scores: List[Int] = [90, 85]
    var other_name = name
    var other_scores = scores.copy()
    print(name, scores)
    print(other_name, other_scores)
```

```output mojo
Ada [90, 85]
Ada [90, 85]
```

`ref other_scores = scores` also works here. However, there is then only one list with two names, so a later change of `scores` also appears in `other_scores`.

:::
