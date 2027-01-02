---
title: "Unsafe Mojo"
description: "Unsafe Mojo for Python users: pointers without a tracked origin, five traps, allocating memory with alloc(), and a small struct that owns its memory."
---

# Unsafe Mojo

> "I am the owner."  
> "But I am the God."  
> -- Yuhao Zhu, *Gate of Heaven*

::: danger Unsafe is not death

**Unsafe** does not mean "death", but it increases the probability of "death".
Do not touch unsafe Mojo unless you know what you are doing and are willing to
take the risk.

:::

In Python, you rarely think about memory, because Python creates and frees every object for you. In Mojo, you can also do this work yourself when you need to: you ask for a block of memory, write values into it, and free it at the end.

You can skip this chapter on your first reading. If you only want to know what can go wrong, read until the end of Section [When to use unsafe pointers](#when-to-use-unsafe-pointers). Before you start, please read the chapters [Ownership](../advanced/ownership.md) and [Lifetimes and origins](../advanced/lifetimes.md).

This chapter will cover the following topics:

- [What unsafe Mojo is](#what-is-unsafe-mojo)
- [Pointers, origins, and unsafe pointers](#unsafe-pointers)
- [The operations that skip the compiler's checks](#unsafe-operations)
- [Five traps of unsafe pointers](#traps-of-unsafe-pointers)
- [When to use unsafe pointers](#when-to-use-unsafe-pointers)
- [Allocate memory of your own](#allocate-memory)
- [A struct that owns its memory](#a-struct-that-owns-its-memory)

## What is unsafe Mojo?

Mojo is designed to be safe, by means of the ownership system and compile-time checks. However, there are some cases that "safe Mojo" is not able to (elegantly) handle. Thus, we have the other side of Mojo: **unsafe Mojo**. In this world, we can directly manipulate the memory and bypass the ownership system by means of unsafe pointers. Finally, it is you, but not the variable, who is the true owner of the values.

Many languages expose pointers directly to users, while others try to hide them. Mojo is in the middle: it gives you one general-purpose pointer type, `Pointer`, and marks the individual **operations** that step outside the ownership system. You are then responsible for ensuring the safety of those operations.

In older code, you will also meet the type `UnsafePointer`, which was removed in v1.3.0.

::: background How `UnsafePointer` became part of `Pointer`

Before Mojo v1.0.0, there were two pointer types, a safe `Pointer` and an `UnsafePointer`. The unsafe one was rebuilt in v0.25.7 (November 2025), because the old design was, according to the [proposal](https://github.com/modular/modular/blob/main/Mojo/proposals/unsafe-pointer-v2.md), "arguably *less safe* than C++ raw pointers". In v1.0.0b1 (May 2026), it became [non-null](https://github.com/modular/modular/blob/main/Mojo/proposals/non-null-pointer.md). A pointer that may be null is now written as an `Optional` of a pointer.

Mojo v1.0.0 (August 2026) then merged the two types, "with unsafety now marked on the individual operation instead of on the type as a whole" ([changelog](https://mojolang.org/releases/v1.0.0/)).

:::

::: info Is "unsafe" a bad word?

Some people do not like the term "unsafe" because it implies that the code is
inherently dangerous or flawed. They prefer to use other, more neutral words
like "raw pointers" or "trusted pointers" to describe the same concept.

However, the term "unsafe" does not necessarily mean that memory issues will certainly happen, but it means that the probability of memory issues happening is higher than in safe Mojo. It serves more as a "reminder" than a "description". When you see this term, you will be alerted that you are entering a world where the compiler will not help you, and you need to be careful about what you are doing.

:::

---

Recall that we have [four ownership statuses](../advanced/ownership.md#four-statuses-of-ownership) in Mojo: isolated, referenced, pointed, and unsafe. The first three statuses are safe, either by duplicating the value or by tracking the information of the owner.

The last, however, is unsafe. It neither gets a copy of the value, nor tracks the information of the owner. Like a safe pointer, it directly points to an address, a space, in the memory. Unlike a safe pointer, nobody but you knows whose value lives there. It is like a ghost that enters the house through the wall, reading the newspaper, changing the furniture, or even destroying everything. Nobody knows that it has come and gone, except for one person, you, the programmer.

You have to ensure, on your own, that the address is still inside a live block of memory (not freed, not out of bounds), that the memory there holds an initialized value of the type you expect, and that the value is not unintentionally modified by your access. You will manually validate whether the rules of ownership are followed.

Luckily, most programs do not need this, because the standard library already does the work for you. For example, you can use a `List` for many values, an `OwnedPointer` for one value on the heap, and an `ArcPointer` if this value has several owners. If you want to look at the elements of a list without a copy, you can use a `Span`.

## Unsafe pointers

First of all, a pointer is a type, more precisely, a struct in the Mojo standard library. A `Pointer[T, origin]` carries two things: the address of a value of type `T`, and the [origin](../advanced/lifetimes.md) that the value belongs to.

A pointer is safe because the compiler knows its origin. With the origin, the compiler can check that the pointer does not outlive the value it points at (see Chapter [References and pointers](../advanced/references.md)).

A pointer becomes unsafe when its origin is not tracked (see Section [Unsafe status](../advanced/ownership.md#unsafe-status) of Chapter [Ownership](../advanced/ownership.md)). Let's use a metaphor. A `Pointer` with a tracked origin (owner) is like an address that comes with the name of the owner. A pointer without a tracked origin is like an address without any information about who owns the house. Note that the name exists only for the compiler: at run time, both pointers are just an address.

You get such a pointer when you throw the origin away with `unsafe_origin_cast[MutUnsafeUntrackedOrigin]()`, or when you allocate memory with `unsafe_alloc()`. The long name means that you may change the value (`Mut`), that nobody tracks its owner (`Untracked`), and that it is up to you to keep it safe (`Unsafe`). In this Miji, we call it an **unsafe pointer** (also known as a **raw pointer**). Note that once the origin is untracked, even a plain `p[]` is no longer checked.

### Unsafe operations

Some operations on pointers cannot be checked by the compiler. They all carry `unsafe_` in their name, or take a keyword argument that starts with `unsafe_`. Let's see an example:

::: code-group

```mojo
# src/advanced/unsafe/pointer_operations.mojo
from std.memory import Pointer


def main():
    var a = 42
    var p = Pointer(to=a)
    print("Safe dereference:", p[])

    var lst: List[Int] = [1, 2, 3]
    var ptr = lst.unsafe_ptr()
    print("First element: ", ptr[unsafe_offset=0])
    print("Third element: ", ptr.unsafe_offset(2)[unsafe_offset=0])

    # There is no tenth element
    print("Out of bounds:  ", ptr[unsafe_offset=9])
```

```output mojo
Safe dereference: 42
First element:  1
Third element:  3
Out of bounds:   0
```

:::

In the last line, we asked for the tenth element, but `lst` has only three. Mojo printed `0` and carried on, because nobody checked the index. You cannot rely on this `0`. When a program reads memory in this way, any result is possible, and the program may also crash. This is called **undefined behavior**. Compare it with the safe indexing `lst[9]`, which stops the program with `Assert Error: index 9 is out of bounds, valid range is 0 to 2`.

In the following figure, the three shaded boxes are the elements of the list. The pointer `ptr` points to the one at offset 0. Each `Int` takes 8 bytes, so the element at offset 2 begins 16 bytes later. Only the offsets 0 to 2 are valid. The boxes with a question mark do not belong to the list, but nobody stops the pointer from reading them:

```memory
title: the offset counts elements, and nobody checks where the list ends

[heap] memory from the first element of `lst`
Value            | 1 {.hl} | 2 {.hl} | 3 {.hl} | ? | ... | ?
Offset           | 0 | 1 | 2 | 3 | ... | 9
Bytes from `ptr` | 0 | 8 | 16 | 24 | ... | 72
name             | elements of `lst` {cols=3} | not part of `lst` {cols=3}
```

Despite its name, `lst.unsafe_ptr()` does not return an unsafe pointer. The pointer still carries the origin of the list, so the compiler still checks its lifetime. However, nobody checks the offset that you use with it.

The following table lists the main operations:

| What you want                      | How you write it                                   |
| ---------------------------------- | -------------------------------------------------- |
| A pointer to the first element     | `lst.unsafe_ptr()`                                 |
| The element at offset `i` from `p` | `p[unsafe_offset=i]`                               |
| A pointer at offset `i` from `p`   | `p.unsafe_offset(i)`                               |
| Load `n` numbers as a SIMD         | `p.unsafe_load[width=n]()`                         |
| Store a SIMD                       | `p.unsafe_store(value)`                            |
| Reinterpret as another type        | `p.unsafe_bitcast[U]()`                            |
| Throw away the origin              | `p.unsafe_origin_cast[MutUnsafeUntrackedOrigin]()` |
| Allocate a block of memory         | `unsafe_alloc[T](n)` (prefer `alloc()`)            |
| Write a first value                | `p.unsafe_write(value^)`                           |
| Destroy `n` values                 | `unsafe_destroy_n(p, n)`                           |
| Free the memory                    | `p.unsafe_free()`                                  |

The offset `i` counts elements, not bytes: `p[unsafe_offset=2]` is the third element, counting from `p` itself, whatever the size of each element. The method `unsafe_ptr()` exists for `List`, `String`, `Span`, and some other types.

Because of these names, you can search for `unsafe_` to find the lines where unsafe code begins. However, a later `p[]` on an unsafe pointer does not show up in this search.

## Traps of unsafe pointers

Once you use these operations, the mistakes that the previous chapters protected you from become possible again. Here are five common traps:

1. **Out of bounds.** We have seen this in the example above: a `List` knows its own length, but a pointer to its elements does not. A write is worse than a read, because it can change the value of another variable.
1. **Dangling pointer.** The value is destroyed, but the pointer still holds the address. Reading it is also called **use after free**.
1. **Reallocation.** When a list outgrows its capacity, `append()` moves the elements to a new, larger block and frees the old one. A pointer that you took before the `append()` still points at the old block (see the figure in Chapter [References and pointers](../advanced/references#what-interior-origins-buy-you)).
1. **Wrong type.** `unsafe_bitcast[U]()` reads the same bytes as a value of the type `U`. Mojo does not check whether these bytes really are a `U`, so you have to know it yourself. In a collapsed box of Chapter [Structs](../basic/structs#memory-layout-of-struct), we read the fields of `Human` in this way, and it worked only because we knew the type and the position of each field.
1. **Aliasing.** Two pointers hold the address of the same value, but the code assumes that there are two different values.

Whether the compiler can help you depends on the origin. The following table shows what it reports as long as the origin is tracked. Once you throw the origin away, it reports none of the five.

| Trap             | What the compiler reports                            |
| ---------------- | ---------------------------------------------------- |
| Out of bounds    | No error                                             |
| Dangling pointer | The owner is kept alive, or you get an error         |
| Reallocation     | `use of invalidated interior reference`              |
| Wrong type       | No error                                             |
| Aliasing         | `aliasing values passed mutably to 'x' argument ...` |

### Dangling pointers

Recall that Mojo destroys a value right after its last use. If a pointer has a tracked origin, the owner stays alive as long as you use the pointer. An unsafe pointer does not keep it alive. See the following example:

::: code-group

```mojo
# src/advanced/unsafe/dangling_pointer.mojo
struct Notebook:
    var title: String

    def __init__(out self, var title: String):
        self.title = title^

    def __deinit__(deinit self):
        print(self.title, "is destroyed")


def main():
    var a = Notebook("poems")
    var p = Pointer(to=a).unsafe_origin_cast[MutUnsafeUntrackedOrigin]()
    print("before the last look")
    print("read", p[].title)
    print("end of main")
```

```output mojo
poems is destroyed
before the last look
read poems
end of main
```

:::

The last line that mentions `a` is the one that creates `p`. Thus, Mojo destroys the notebook right after this line, although `p` still holds the address. Recall the ghost that enters the house through the wall. Here, `p` is the ghost: the owner has gone, but it is still reading the old letters. Luckily, the letters are still there, because nothing has overwritten them yet.

To keep the owner alive, use it once more after the last use of the pointer, e.g., with `_ = a^`. The following figure compares the two programs:

```timeline
title: an unsafe pointer does not keep its owner alive

the program above               | a | p -> a
var a = Notebook("poems")       | #
var p = Pointer(to=a). ...      | # | =
print("before the last look")   |   | !
print("read", p[].title)        |   | !    => no: `a` is destroyed
---
with one more line              | a | p -> a
var a = Notebook("poems")       | #
var p = Pointer(to=a). ...      | # | =
print("before the last look")   | # | =
print("read", p[].title)        | # | =    => yes: `a` is alive
_ = a^                          | #
```

This trap is easy to fall into. I met it in the early days of NuMojo, where the buffer of an array was a plain unsafe pointer, and I met it again in my own library [Linamo](../extend/linamo). The function `matmul()` created a temporary list and worked on it through a raw pointer. The line that created the pointer was also the last line that mentioned the list. Thus, the list was destroyed before the calculation began. The first row of a product should have been `19 22`, but it was `19 41`, and the numbers grew with every call. There was no error, and all the tests passed. Luckily, a user found it and [reported it](https://github.com/mojomath/linamo/issues/1). The correction was one line: `_ = temp^`.

In the current version of Mojo, this is less likely to happen. The method `unsafe_ptr()` of a list now returns a `Pointer` that carries the origin of the list, so the list stays alive as long as you use the pointer. You only fall into the trap if you throw the origin away, as we did with `unsafe_origin_cast` for the notebook.

### Aliasing

In Python, two names for the same value are common, e.g., two variables bound to the same list. A change through one name is visible through the other, which may surprise you. In Mojo, you cannot pass the same value to two `mut` arguments of a function, because the function may assume that they are different values. With unsafe pointers, the compiler cannot see that the two values are the same:

::: code-group

```mojo
# src/advanced/unsafe/aliasing.mojo
def add_twice(mut x: Int, mut y: Int):
    x += y
    x += y


def main():
    var a = 1
    var b = 1
    add_twice(a, b)
    print("Two variables:", a)

    var c = 1
    var p = Pointer(to=c).unsafe_origin_cast[MutUnsafeUntrackedOrigin]()
    var q = p
    add_twice(p[], q[])
    print("One variable: ", c)
```

```output mojo
Two variables: 3
One variable:  4
```

:::

In the second case, the first `x += y` also changes `y`, so the second one adds `2`. Do not count on the `4`, either. If you run the same program with `mojo run -O1`, it prints `1`, because the compiler assumes that `x` and `y` are different values.

## When to use unsafe pointers

You may need unsafe pointers in these cases:

- You implement a data structure of your own and manage its block of memory yourself. In this case, start with `alloc()` and `Allocation`, which we will see in the next section.
- You talk to C, which has no notion of Mojo's ownership.
- You have measured that the bounds check costs you time in a loop. Try `lst.unsafe_get(i)` first, which skips the check of a single access. In a loop over `range(len(lst))`, the compiler already removes the check for you.

If you have to use them, keep all `unsafe_` calls inside the methods of one struct, as we will do in `Shelf` below. Then you only need to check these few methods, as long as nobody uses the fields of the struct from outside. An underscore in the name of a field, e.g., `_memory`, tells other people not to use it, as in Python, but Mojo does not enforce it. Above a line that the compiler cannot check, write a short comment on why it is correct.

If you do not want to manage memory on your own, you can stop here. Before you go, try programs 1 to 3 of the [first exercise](#exercises). Then continue with Chapter [Matrix library in Mojo](../apply/matrix.md). The rest of this chapter shows how a container such as `List` works inside.

## Allocate memory

When you create a `List`, it asks for a block of memory on the heap, and gives it back when it is destroyed. If you want to implement a container of your own, you have to do this yourself.

To **allocate** memory means to ask for a block of memory on the heap that is large enough for some values. We call the place of one value a **slot**. To **free** (or deallocate) it means to give the block back so that it can be used again. If you forget to free it, the block is lost until the program ends, which is called a **memory leak**.

In Mojo, you can ask for memory with the `alloc()` function from the `std.memory` module. It takes a `Layout`, which describes how many values of which type the memory should hold, and it returns an **`Allocation`**, a struct that owns the memory. You have to give the memory back with `dealloc()`. See the following example:

::: code-group

```mojo
# src/advanced/unsafe/allocation.mojo
from std.memory import alloc, dealloc, Layout, unsafe_destroy_n


def main():
    var allocation = alloc(Layout[String](length=3))
    var ptr = allocation.unsafe_ptr()
    for i in range(len(allocation)):
        ptr.unsafe_offset(i).unsafe_write(String("Mojo ") + String(i))

    for s in allocation.unsafe_span():
        print(s)

    unsafe_destroy_n(allocation.unsafe_ptr(), len(allocation))
    dealloc(allocation^)
```

```output mojo
Mojo 0
Mojo 1
Mojo 2
```

:::

In this example:

1. The new slots do not hold strings yet, only leftover bytes. `allocation.unsafe_ptr()` gives a pointer to the first slot, and `unsafe_write()` writes a string into each slot. We do not use an ordinary assignment here, because it would first run the destructor of the old "string" in the slot, which does not exist. Once a slot holds a string, use an ordinary assignment to change it, because `unsafe_write()` does not destroy the old value.
1. `allocation.unsafe_span()` gives a **span**, a view of the three strings, so we can loop over them. A span copies nothing.
1. `unsafe_destroy_n()` runs the destructors of the three strings, because `dealloc()` only frees the memory and does not destroy the values in it.

The following figure shows the two states of the slots, and how you get from one to the other:

```flow
title: destroy the values in the slots before you free the memory

`alloc()` {#alloc}
slots without values {#raw}
  only leftover bytes
the memory is freed {#freed} | slots with values {#val .yes}
                             | `"Mojo 0"`, `"Mojo 1"`, `"Mojo 2"`

alloc -> raw
raw -> freed : `dealloc()`
raw -> val {.yes} : `unsafe_write()`
val -> raw : `unsafe_destroy_n()`
```

Note that the compiler does not check step 3. The short strings in this example are stored inside the slots, so nothing leaks here if you forget `unsafe_destroy_n()`. However, a longer string holds a block of memory of its own, and that block leaks silently.

Mojo does not destroy an `Allocation` for you, so you must pass it to `dealloc()` yourself. If you make a mistake, the compiler will tell you:

| Bug                      | What the compiler reports                                           |
| ------------------------ | ------------------------------------------------------------------- |
| Forget to free (leak)    | `'allocation' abandoned without being explicitly destroyed: ...`    |
| Free twice (double free) | `use of uninitialized value 'allocation'` at the second `dealloc()` |
| Use after free           | `use of uninitialized value 'allocation'` at `ptr[]`                |

However, these checks do not look at the individual slots. If you read a slot that you never wrote, or write past `len(allocation)`, you get no error.

The function `unsafe_alloc[T](n)` returns an unsafe pointer, a `Pointer[T, MutUnsafeUntrackedOrigin]`. None of the checks above apply to it, and you have to call `unsafe_free()` yourself.

## A struct that owns its memory

In the last example, `main()` had to do everything. This becomes difficult when a function between `alloc()` and `dealloc()` can raise an error. The error would skip `dealloc()`, so the program does not even compile. It is better to put these steps into a struct of our own, because Mojo calls its destructor for us, even if an error is raised. Let's write a small container for strings with a fixed number of slots, and call it `Shelf`. In a real program, you would just use a `List[String]`.

::: code-group

```mojo
# src/advanced/unsafe/shelf.mojo
from std.memory import alloc, dealloc, Allocation, Layout, unsafe_destroy_n


struct Shelf:
    var _memory: Allocation[String]

    def __init__(out self, length: Int):
        self._memory = alloc(Layout[String](length=length))
        for i in range(length):
            self._memory.unsafe_ptr().unsafe_offset(i).unsafe_write("empty")

    def __deinit__(deinit self):
        # Every slot holds a string since `__init__()`
        unsafe_destroy_n(self._memory.unsafe_ptr(), len(self._memory))
        dealloc(self._memory^)
        print("The memory is freed")

    def __getitem__(self, i: Int) -> String:
        return self._memory.unsafe_span()[i]

    def __setitem__(mut self, i: Int, var value: String):
        self._memory.unsafe_span()[i] = value^


def main():
    var shelf = Shelf(3)
    shelf[0] = "poems"
    shelf[2] = "novels"
    for i in range(3):
        print(shelf[i])
    print("end of main")
```

```output mojo
poems
empty
novels
The memory is freed
end of main
```

:::

In this example:

1. `__init__()` allocates the memory and writes the string `"empty"` into every slot. Before that, the slots do not hold strings, so we need `unsafe_write()`.
1. `__deinit__()` destroys the strings and frees the memory. In Chapter [Ownership](../advanced/ownership#a-first-look-at-the-life-of-a-value), the destructor of `Notebook` did not free `title`, because Mojo destroys the fields of a struct for you. It does not do so for an `Allocation`. If you forget the destructor, you get the error `field '_memory' has non-'Deinitable' type 'Allocation[String]'`, which means that Mojo cannot destroy this field by itself.
1. `__getitem__()` and `__setitem__()` are called when you write `shelf[0]` and `shelf[0] = "poems"`, as in Python. Here, we can use an ordinary assignment, because every slot already holds a string, and the old one is destroyed first. The span knows its length. Thus, `shelf[3]` stops the program, as it does for a list.

Note that `main()` does not contain any `unsafe_` call.

For types such as `Int`, whose destructor does nothing, `alloc(Layout[Int](length=3)).into_managed()` returns a `ManagedAllocation` (import it from `std.memory.alloc`), which frees its memory by itself.

### Copy a struct that owns its memory

What happens if we copy the shelf? Let's make it `Copyable`. The compiler refuses:

```console
error: cannot synthesize copy constructor because field '_memory' has non-copyable type 'Allocation[String]'
```

To see why, let's replace the `Allocation` with an unsafe pointer and call the struct `RawShelf`. Now it compiles, but the copy has the same address as the original, as in the following figure:

```values
title: `a` and `b` share one block of memory, and both will free it

[stack]
a: RawShelf
  _memory {#am}
b: RawShelf
  _memory {#bm}

[heap]
{#block}
  7 {.hl} | 0 | 0

am -> block
bm -> block
```

::: details The program with `RawShelf`

```mojo norun
# src/advanced/unsafe/raw_shelf.mojo
from std.memory.alloc import unsafe_alloc


struct RawShelf(Copyable):
    var _memory: Pointer[Int, MutUnsafeUntrackedOrigin]

    def __init__(out self, length: Int):
        self._memory = unsafe_alloc[Int](length)
        for i in range(length):
            self._memory.unsafe_offset(i).unsafe_write(0)

    def __deinit__(deinit self):
        self._memory.unsafe_free()
        print("The memory is freed")

    def __getitem__(self, i: Int) -> Int:
        return self._memory[unsafe_offset=i]

    def __setitem__(mut self, i: Int, value: Int):
        self._memory[unsafe_offset=i] = value


def main():
    var a = RawShelf(3)
    var b = a.copy()
    b[0] = 7
    print("a:", a[0])
    _ = a^  # `a` is destroyed here
    print("b:", b[0])
    _ = b^  # `b` is destroyed here
    print("end of main")
```

```output mojo
a: 7
The memory is freed
b: 0
The memory is freed
end of main
```

:::

When we run the program in the box, three things go wrong, one after another:

1. We write `7` through `b`, but `a[0]` is `7`, too.
1. `a` is destroyed and frees the memory. However, `b` still has the address, so `b[0]` reads memory that is already freed. It printed `0` here.
1. `b` is destroyed and frees the same memory again, which is called a **double free**. In this run, nothing was reported. With `RawShelf(100000)`, the same program printed `b: 7`, and then it crashed.

Note that a transfer does not have this problem. After `var b = a^`, only `b` has the address, and the destructor runs once.

Suppose that you write the shelf as a Python class with a list inside. Then `copy.copy()` also gives you a second shelf that shares the list with the first one. However, Python counts the references to the list and frees it only once, when nobody uses it any more.

Thus, a struct that owns its memory needs its own copy constructor, which allocates a second block. This is the second exercise below.

If you have come this far, congratulations! You have written a small container that owns its memory. The `List` that you have used since the first chapters does the same work, only with many more methods.

## Exercises

Now it is your turn. In the first exercise, you are the compiler.

::: tip Exercise: does the compiler notice?

Each of the following programs contains one of the five traps. Which trap is it? Which programs does the compiler stop?

```mojo nocheck
# Program 1
def main():
    var lst: List[Int] = [1, 2, 3]
    var p = lst.unsafe_ptr()
    lst.append(4)
    print(p[])
```

```mojo nocheck
# Program 2
def main():
    var lst: List[Int] = [1, 2, 3]
    var p = lst.unsafe_ptr().unsafe_origin_cast[MutUnsafeUntrackedOrigin]()
    lst.append(4)
    print(p[])
    print(lst[0])
```

```mojo nocheck
# Program 3
def main():
    var x = 1.0
    var p = Pointer(to=x).unsafe_bitcast[Int]()
    print(p[])
```

```mojo nocheck
# Program 4
from std.memory import alloc, dealloc, Layout


def main():
    var memory = alloc(Layout[Int](length=3))
    var p = memory.unsafe_ptr()
    p.unsafe_write(1)
    dealloc(memory^)
    print(p[])
```

:::

::: details Answer

The compiler stops programs 1 and 4.

1. Reallocation. The error is `use of invalidated interior reference 'lst["element"]'`.
1. Reallocation again. However, the origin is thrown away, so the program compiles. It printed `0` instead of `1` here. The last line keeps the list alive. Without it, `p` would be a dangling pointer, too.
1. Wrong type. The program compiles and prints `4607182418800017408`. These are the bytes of `1.0`, read as an integer.
1. Dangling pointer. The error is `use of uninitialized value 'memory'`.

:::

::: tip Exercise: copy the shelf

Make `Shelf` a `Copyable` type and write its copy constructor, so that each shelf has its own block of memory. Remove the `print()` from the destructor. The following `main()` should print `a: poems` and `b: novels`:

```mojo nocheck
def main():
    var a = Shelf(3)
    a[0] = "poems"
    var b = a.copy()
    b[0] = "novels"
    print("a:", a[0])
    print("b:", b[0])
```

:::

::: details Answer

Write `struct Shelf(Copyable):` and add the following method. The rest stays the same. The full program is in `src/advanced/unsafe/copy_shelf.mojo`.

```mojo nocheck
    def __init__(out self, *, copy: Self):
        var length = len(copy._memory)
        self._memory = alloc(Layout[String](length=length))
        for i in range(length):
            self._memory.unsafe_ptr().unsafe_offset(i).unsafe_write(copy[i])
```

The copy constructor allocates a new block and copies the strings one by one.

If you wrote `self._memory.unsafe_span()[i] = copy[i]`, your program may print the same lines, but it is wrong. The new slots do not hold strings yet, and an ordinary assignment first destroys the old value. The first value of a slot needs `unsafe_write()`.

However, if you first wrote `self = Self(len(copy._memory))`, then `self[i] = copy[i]` is correct, because the other constructor has already filled every slot.

:::

## Next step

This is the end of the advanced part, and the hardest part of this Miji is behind you. You do not need to remember everything, and you can always come back. In the next part, we will use what we have learned to write a [matrix library](../apply/matrix.md) and a [Chinese calendar](../extend/chinese-calendar.md). There are no ghosts in them.
