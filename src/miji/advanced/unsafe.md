# Unsafe Mojo

> "I am the owner."  
> "But I am the God."  
> -- Yuhao Zhu, *Gate of Heaven*

::: danger Unsafe is not death

**Unsafe** does not mean "death", but it increases the probability of "death".
Do not touch unsafe Mojo unless you know what you are doing and are willing to
take the risk.

:::

In Python, you rarely think about memory. Every object is created, tracked, and freed for you, and you never hold the address of a value in your hand. Mojo lets you go one level lower when you need to: you can point at an address, read and write the memory there, and manage a block of memory on your own. If you only write ordinary programs, you can quickly scan this chapter, but pay attention to the boxes and to Section [Traps of unsafe pointers](#traps-of-unsafe-pointers).

This chapter will cover the following topics:

- [What unsafe Mojo is](#what-is-unsafe-mojo)
- [Pointers, origins, and unsafe pointers](#unsafe-pointers)
- [The operations that skip the compiler's checks](#unsafe-operations)
- [Five traps of unsafe pointers](#traps-of-unsafe-pointers)
- [Allocate memory of your own](#allocate-memory)
- [When to use unsafe pointers](#when-to-use-unsafe-pointers)

## What is unsafe Mojo?

Mojo is designed to be safe, by means of the ownership system and compile-time checks. However, there are some cases that "safe Mojo" is not able to (elegantly) handle. Thus, we have the other side of Mojo: **unsafe Mojo**. In this world, we can directly manipulate the memory and bypass the ownership system by means of unsafe pointers. Finally, it is you, but not the variable, who is the true owner of the values.

Many languages expose pointers directly to users, while others try to hide them. Mojo is in the middle: it gives you one general-purpose pointer type, `Pointer`, and marks the individual **operations** that step outside the ownership system. You are then responsible for ensuring the safety of those operations.

Before **Mojo v1.0.0**, there were two pointer types: a safe `Pointer`, checked against the ownership rules, and an `UnsafePointer` that bypassed them. The name `UnsafePointer` was kept as a deprecated alias until v1.3.0, which removed it. You will still meet it in older code and in older versions of this Miji. Since v1.3.0, using it gives the error `use of unknown declaration 'UnsafePointer'`. Note that once you throw away the origin of a pointer, every later use of that pointer is unchecked. This is why we still speak of unsafe pointers in this chapter.

::: background How `UnsafePointer` became part of `Pointer`

The unsafe pointer was rebuilt twice before the two types were merged.

In v0.25.7 (November 2025), a new `UnsafePointer` replaced the old one, which stayed around for a while as `LegacyUnsafePointer`. The proposal [`UnsafePointer` v2](https://github.com/modular/modular/blob/main/Mojo/proposals/unsafe-pointer-v2.md) is blunt about the old design. It could turn an immutable pointer into a mutable one without a word, and its default origin meant that "any use of it extends *all* lifetimes and bypasses Mojo's ASAP destruction rules". Its verdict: "Overall, Mojo's current `UnsafePointer` is arguably *less safe* than C++ raw pointers." The new version had no default origin, and its mutability was inferred instead of defaulting to mutable. In v1.0.0b1 (May 2026), following the proposal [Non-Nullable UnsafePointer](https://github.com/modular/modular/blob/main/Mojo/proposals/non-null-pointer.md), it became non-null by design. A pointer that may be null is now written as an `Optional` of a pointer.

Mojo v1.0.0 then merged the two types. In the words of the [changelog](https://mojolang.org/releases/v1.0.0/), "`Pointer` and `UnsafePointer` are unified into a single `Pointer` type, with unsafety now marked on the individual operation instead of on the type as a whole." The unsafe operations got the prefix `unsafe_`.

In my view, the change put the line in the right place. A pointer is not dangerous by itself; reading through an address that you computed yourself, or throwing away an origin, is. A marked operation tells you which line to be careful with.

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

## Unsafe pointers

First of all, a pointer is a type, more precisely, a struct in the Mojo standard library. A `Pointer[T, origin]` carries two things: the address of a value of type `T`, and the [origin](../advanced/lifetimes.md) that the value belongs to.

The origin is what makes a pointer safe. As we saw in Chapter [References and pointers](../advanced/references.md), it is how the compiler knows that a pointer does not outlive the value it points at. As long as you build a pointer with `Pointer(to=x)` and read it back with `p[]`, you are in the safe world, and the lifetime checker will stop you from doing anything silly:

```mojo
var a = 42
var p = Pointer(to=a)
print(p[])       # 42, and the compiler knows `a` is still alive
```

A pointer becomes unsafe when its origin is not tracked. Recall that, in Section [Unsafe status](../advanced/ownership.md#unsafe-status) of Chapter [Ownership](../advanced/ownership.md), a pointer of the type `Pointer[UInt8, MutUnsafeUntrackedOrigin]` can modify the value it points at, but the compiler does not know who owns that value.

Let's use a metaphor. A `Pointer` with a tracked origin (owner) is like an address that comes with the name of the owner. A pointer without a tracked origin is like an address without any information about who owns the house. If you renovate the house at such an address without knowing who owns it, the renovation is unsafe: the house may have been sold or torn down, or someone else may be renovating it at the same time. Note that the name exists only for the compiler: at run time, both pointers are just an address.

You get such a pointer when you throw the origin away with `unsafe_origin_cast[MutUnsafeUntrackedOrigin]()`, or when you allocate memory with `unsafe_alloc()`. In this Miji, we call it an **unsafe pointer** (also known as a **raw pointer**). Note that once the origin is untracked, even a plain `p[]` is no longer checked. Before v1.3.0, the origin was called `MutUntrackedOrigin`. The old name still works, and the compiler's messages still use it.

A pointer from `lst.unsafe_ptr()` is in between. Since v1.3.0, it carries an interior origin of the buffer inside `lst`, so the compiler knows when the buffer may have moved. However, it does not know how long the buffer is, so the compiler still cannot catch every mistake, as we will see in Section [Traps of unsafe pointers](#traps-of-unsafe-pointers).

### Unsafe operations

You leave the safe world when you do something the compiler cannot check. These operations all carry `unsafe_` in their name, or take an `unsafe_`-prefixed keyword argument. The main ones are listed in the following table:

| What you want                      | How you write it                                   |
| ---------------------------------- | -------------------------------------------------- |
| A pointer into a list's buffer     | `lst.unsafe_ptr()`                                 |
| The element at offset `i` from `p` | `p[unsafe_offset=i]`                               |
| A pointer at offset `i` from `p`   | `p.unsafe_offset(i)`                               |
| Load numbers (SIMD)                | `p.unsafe_load()`                                  |
| Store numbers (SIMD)               | `p.unsafe_store(value)`                            |
| Reinterpret as another type        | `p.unsafe_bitcast[U]()`                            |
| Throw away the origin              | `p.unsafe_origin_cast[MutUnsafeUntrackedOrigin]()` |
| Allocate raw memory                | `unsafe_alloc[T](n)` (prefer `alloc()`)            |
| Write into raw memory              | `p.unsafe_write(value^)`                           |
| Run the destructor by hand         | `p.unsafe_deinit_pointee()`                        |
| Free the memory                    | `p.unsafe_free()`                                  |

The offset `i` counts elements, not bytes: `p[unsafe_offset=2]` is the third element, counting from `p` itself, whatever the size of each element. The function `unsafe_alloc()` must be imported with `from std.memory.alloc import unsafe_alloc`. We will see the recommended `alloc()` in Section [Allocate memory](#allocate-memory). The others are used on a pointer `p`, except `unsafe_ptr()`, which is a method of `List`, `String`, `Span`, `Allocation`, and other types that own or view a buffer.

There is a real benefit to this naming: **you can find the places where your code leaves the compiler's checks by searching for `unsafe_`**. Note that the search finds the line that creates an unsafe pointer, not each later `p[]` on it. Older code may also use the deprecated spellings `p[i]` and `p + i`, which still compile with a warning. Others, such as `p.free()`, `p - i`, and `p += i`, were removed in v1.3.0. In a code review, "where are the `unsafe_` calls?" is a much better question than "does this file use pointers?".

Here is what it looks like in practice:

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

    # Nothing stops the following line. There is no tenth element.
    print("Out of bounds:  ", ptr[unsafe_offset=9])
```

```output mojo
Safe dereference: 42
First element:  1
Third element:  3
Out of bounds:   0
```

:::

The last line shows the main lesson of this chapter: `lst` has only three elements, but we asked for the tenth. Mojo printed `0` and carried on, cheerfully, because nobody checked. It might have printed anything else or crashed, and on another run, with another allocation, it might behave differently again.

Compare it with the safe indexing `lst[9]`, which stops the program with `Assert Error: index 9 is out of bounds, valid range is 0 to 2`. This is much like an `IndexError` in Python, except that the program stops instead of raising an error that you can catch.

### Traps of unsafe pointers

Once you use these operations, the mistakes that the previous chapters protected you from become possible again. Here are five common traps:

1. **Reading past the end.** We have seen this in the example above: a `List` knows its own length, but a pointer into its buffer from `unsafe_ptr()` does not.
1. **Reading after the owner is gone.** In Chapter [Ownership](../advanced/ownership.md), we saw that a value is destroyed when its owner dies. A safe pointer's origin keeps the owner alive. Even `lst.unsafe_ptr()` carries the origin of `lst`: if you transfer `lst` away with `^` and then use the pointer, the compiler reports `use of uninitialized value 'lst'`. However, an unsafe pointer has no such link to the owner, so it may point at memory that has been freed. Mojo destroys the owner, e.g., `a`, after its own last use, even if you still need the pointer. To keep the owner alive, use it once more after the last use of the pointer, e.g., by writing `_ = a^` at the end.
1. **Reading across a reallocation.** When the list outgrows its capacity, `append()` moves the elements to a new, larger block and frees the old one. A pointer from `lst.unsafe_ptr()` that you took before the `append()` still points at the old block, and even a plain `ptr[]` reads garbage. Before v1.3.0, the compiler let this pass, and in my test, it printed `0` instead of `1`. Since v1.3.0, the pointer carries an interior origin of the buffer, like the references in Section [What interior origins buy you](../advanced/references.md#what-interior-origins-buy-you) of Chapter [References and pointers](../advanced/references.md), so Mojo catches this trap at compile time:

   ```console
   error: use of invalidated interior reference 'lst["element"]'
       print(ptr[])
             ^
   note: origin was invalidated here
       lst.append(4)
                 ^
   ```

   However, the check only works while the pointer keeps its origin. If you throw the origin away with `unsafe_origin_cast()`, the trap is back, and the same code prints `0` again.
1. **Lying about the type.** `unsafe_bitcast[U]()` tells the compiler "read
   these bytes as a `U`". If the bytes are not a `U`, nobody will tell you.
1. **Aliasing.** Aliasing means that two names refer to the same value. In Python, this is common and harmless, e.g., two variables bound to the same list. However, Mojo does not allow you to pass the same value to two `mut` arguments of a function, even through two safe pointers, because the function may assume that the two arguments are different values. The compiler reports `aliasing values passed mutably to 'x' argument and passed mutably to 'y' argument`. With two unsafe pointers to the same address, the compiler cannot see that they alias, so the call compiles, and the function, written on the assumption that `x` and `y` are different values, may silently compute a wrong result.

## Allocate memory

So far, our pointers point into memory that some variable owns, e.g., the buffer of a list. However, you may need a piece of memory of your own, for example, to implement a container.

To **allocate** memory means to ask for a block of memory that is large enough for some values. To **free** (or deallocate) it means to give the block back so that it can be used again. If you forget to free it, the block is lost until the program ends, which is called a **memory leak**. In Python, you never do this, because every object is allocated and freed for you. In Mojo, you can ask for memory with the `alloc()` function from the `std.memory` module.

The `alloc()` function takes a `Layout`, which describes how many values of which type the memory should hold, and it returns an **`Allocation`**, a struct that owns the memory. You have to give the memory back with `dealloc()`. See the following example:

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

1. `alloc(Layout[String](length=3))` allocates memory for three strings. The memory is not initialized yet: the slots hold leftover bytes, not strings.
1. `allocation.unsafe_ptr()` gives a pointer to the first slot, and `unsafe_write()` writes a string into each slot. We do not use an ordinary assignment here, because it would first run the destructor of the old "string" in the slot, which does not exist.
1. `allocation.unsafe_span()` gives a **span**, a view of the three strings, so we can loop over them. A span copies nothing. In this sense, it is closer to Python's `memoryview` than to a list slice, which makes a copy.
1. `unsafe_destroy_n()` runs the destructors of the three strings, because `dealloc()` only frees the memory and does not destroy the values in it.
1. `dealloc(allocation^)` transfers the allocation into `dealloc()`, which frees the memory.

Note that the compiler does not check step 4. If you forget `unsafe_destroy_n()`, the destructors of the strings never run. The short strings in this example are stored inside the `String` struct itself, so nothing leaks here. However, a longer string holds a block of memory of its own, and that block leaks silently.

Recall that Mojo destroys an ordinary value right after its last use. An `Allocation` is an exception: Mojo does not destroy it for you, and you must pass it to `dealloc()` yourself (or turn it into a `ManagedAllocation`, as we will see below). To make sure you do, the compiler checks for the three classic bugs of manual memory management at compile time:

| Bug                      | What the compiler reports                                           |
| ------------------------ | ------------------------------------------------------------------- |
| Forget to free (leak)    | `'allocation' abandoned without being explicitly destroyed: ...`    |
| Free twice (double free) | `use of uninitialized value 'allocation'` at the second `dealloc()` |
| Use after free           | `use of uninitialized value 'allocation'` at `ptr[]`                |

The pointer from `allocation.unsafe_ptr()` carries the origin of `allocation`. This is why the compiler knows that `ptr[]` after `dealloc(allocation^)` is a use after free.

However, these checks cover the allocation as a whole, not its slots. Reading a slot that you never wrote, writing past `len(allocation)`, or forgetting `unsafe_destroy_n()` all compile without a word.

For types whose destructor does nothing, called **trivially destroyable** types, such as `Int`, `alloc(Layout[Int](length=3)).into_managed()` returns a `ManagedAllocation`, which frees its memory after its last use, like an ordinary value. In this case, you do not need to call `dealloc()`.

::: warning `alloc[T](n)` is removed

Older code calls `alloc[T](n)` without a `Layout`. It was deprecated in v1.2.0 and removed in v1.3.0. Now it gives the error `invalid call to 'alloc': value passed to 'layout' cannot be converted from 'IntLiteral[3]' to 'Layout[Int]'`. If you really want a raw pointer, use `unsafe_alloc[T](n)`, which returns a `Pointer[T, MutUnsafeUntrackedOrigin]`, i.e., an unsafe pointer. None of the checks above apply to it, and you have to call `unsafe_free()` yourself.

:::

## When to use unsafe pointers

For most Mojo programs that you write, you will never need unsafe pointers. The `List`, `Dict`, and `String` types already do this work, carefully, on your behalf. The smart pointers `OwnedPointer` and `ArcPointer` from the `std.memory` module also manage memory for you. Reach for unsafe pointers when you are:

- implementing a data structure of your own, where you are the one who must manage the buffer (start with `alloc()` and `Allocation` from Section [Allocate memory](#allocate-memory));
- talking to C, which has no notion of Mojo's ownership;
- working inside a performance-critical loop (a "hot loop"), where you have measured that the bounds check costs you. Note that in a loop over `range(len(lst))`, the compiler already removes the check for you. Before reaching for pointers, try `lst.unsafe_get(i)`, which skips the bounds check of a single access by default.

When you do use them, one habit pays for itself: **wrap the unsafety in a small, safe API**. Keep the `unsafe_` calls inside a handful of methods of your struct, get those right once, and let the rest of your program, and everyone reading it, stay in the safe world.

::: tip Leave the checks on

Mojo already bounds-checks collection accesses for you on the CPU, and this chapter is about the one place where that protection does not reach. Two values of the `-D ASSERT` flag change the setting:

```bash
mojo run -D ASSERT=none my_program.mojo  # Turn the checks off
mojo run -D ASSERT=all my_program.mojo   # Turn on every check, including on GPU
```

Neither option checks unsafe pointers. However, if you leave the collection checks on, they catch the ordinary mistakes early, so you will not waste time hunting for a pointer bug that does not exist.

:::
