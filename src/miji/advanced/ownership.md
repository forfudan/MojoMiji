---
description: "Ownership in Mojo, explained for Python users with an everyday story: one owner for each value, references, transfer and copy, and when a value is destroyed."
---

# Ownership

Perhaps Rust is the programming languages that we should thank the most for
making the concept of **ownership** popular (maybe also the term "lifetime").
The so-called "ownership" is a conceptual model that intuitively describes how
memory is managed and meticulously track the life cycle of values in a program.

We don't have ownership in Python, because Python has a garbage collector system
that automatically manages memory for us, e.g., count the number of references
to a value, free the memory when the reference count reaches zero, and so on.
This is a very convenient feature because we don't have to worry about memory
management at all. We can just focus on writing code and implementing our logic.

However, in Mojo, there is no garbage collector. To ensure memory safety and
performance, we have to set up a conceptual model to help track the life cycle
of values and prevent memory-related issues. These work should even be done as
early as in the compilation stage. This is the reason why we need the ownership
model in Mojo.

Luckily, you do not need to know the ownership model if you just want to write
simple Mojo code. Mojo's design philosophy ensures that you do not need to
encounter tons of compilation errors when you write Mojo code (Rust users may
smile at this). But if you want to write more complex Mojo code, or if you want
to write efficient and safe Mojo code, then you have to understand the ownership
model, more or less.

I have to say that it is difficult. You may find that you are still at a loss
after reading this chapter. Don't worry. You are not alone. What you need is
just to code more and think more. As you accumulated sufficient experience after
a while, you can back to this chapter again or read other materials, and will
eventually manage it.

This chapter will cover the following topics:

- [An intuitive example of ownership](#an-intuitive-example-of-ownership)
- [The ownership model in Mojo](#ownership-in-mojo)
- [Four statuses of ownership: isolated, referenced, pointed, and unsafe](#four-statuses-of-ownership)
- [Rules of ownership](#rules-of-ownership)
- [A value has only one owner: transfer or copy](#a-value-has-only-one-owner)
- [A value is destroyed when its owner is dead](#a-value-is-destroyed-when-its-owner-is-dead)
- [The owner must live longer than its references](#lifetime-of-owner-longer-than-reference)
- [How Mojo enforces the ownership rules](#how-to-enforce-ownership-rules)
- [A metaphor for ownership](#a-metaphor-for-ownership)
- [From the metaphor back to Mojo's ownership](#from-metaphor-to-mojos-ownership)

## An intuitive example of ownership

Why do we need **ownership** in Mojo and why is it so important? Because we want
a better model, a set of rules, to help us ensure memory safety, so that values
are not assessed in an unintended way.

Let me first use a more intuitive example to illustrate these concepts, a
metaphor that is about spies and wars without fire.

In a metropolitan city, there are many, many houses, each with a specific
address and a person living in it. Some of these persons are **secret agents**.
You are also a secret agent, and your task is to find these agents at their
addresses, then either talk to them or do something (good or bad) on them. You
never met these agents before, so you can only find them by their addresses. As
your boss, they cares about that:

1. You should be able to find the correct (intended) person at an address. In
   other words, if a person has not yet moved in or has already left the house,
   you should not try to find him there. (Otherwise, you will meet a wrong
   person. Your secret got exposed or you will be in trouble.)
1. You should not harm, remove, or replace the person at the address, unless you
   are permitted to do so. Without clear permission, you should only talk with
   the person at the address. (Otherwise, you may cause losses to your
   organization.)
1. You should mark the house as "available" as soon as you remove the person (in
   cold or in warm) out of the house, so that other people can use the house
   again. (Otherwise, more and more people become homeless while there are
   increasing number of empty houses in the city.)

To achieve these goals, your bose set up several strict rules on the system that
tracking the addresses and the persons living in them. Any potential violation
of the rules will cause a red flag and you will not be allowed to go on the
mission. But once you are allowed to go on the mission, you can be sure that you
will not meet any wrong person at the address, nor cause any unintended harm to
the person living in the house.

That's it. This is all about memory management and the objective of the
ownership model. Just think that the address of houses is the memory address.
The person living in the house is the value (data). You never want to access a
value that is invalid (e.g., the **dangling-pointer** problem, the
**uninitialized-value** problem), to modify a value unintentionally (e.g., the
**double-free** problem, the **accidental-overwriting** problem, etc), nor to
exhaust the memory (e.g., the **memory-leak** problem). Finally, the rules that
your boss set up are the ownership rules that the Mojo compiler checks at
compile time.

::: warning Safe visits

Below is an abstract representation of the memory and variables (the
vault-metaphor). Each variable is a vault with a name, a type, an address, and a
value. Depending on the type of the variable, the value may occupy a different
number of bytes in memory. Notably, some addresses do not belong to any variable
(no safe vault), which means that they are invalid.

To safely visit the memory to access a value, you have to first know which
variable (safe vault) you are visiting, and then you check the address book to
find out the location of the variable (safe vault). Finally, you go to the
address, open the door, and access the value.

**Unsafe visits** mean that you directly go to an address without checking which
vault is at the address, nor confirming whether a vault exists at the address or
not.

For example, in the following graph, the address `0x01` does not belong to any
variable (safe vault). There might be some garbage at that address. If you just
visit the address `0x01` without conducting any checks, you will get the garbage
data.

![Safe memory view](/graphs/safe_memory_view.jpg)

:::

## Ownership in Mojo

::: info Mojo vs Rust

The ownership model and semantics implemented by Mojo are (significantly)
different from Rust's references and lifetimes (See
[this article](https://gist.github.com/lattner/da647146ea573902782525f3446829ff)
by Chris Lattner). You can also refer to [References](../advanced/references.md)
for more details.

:::

The key of the "ownership" model is that any value (a meaningful piece of information that you directly or indirectly create or use) has an owner. The variable is the owner of the value; the struct is the owner of its fields. The ownership is also hierarchical, meaning that an owner may also have an owner. For example, after `var a: List[List[Int]] = [[1, 2], [3, 4]]`, the variable `a` owns the outer list. The outer list owns its two elements, the inner lists `a[0]` and `a[1]`, and each inner list owns its two numbers.

The following figure shows this tree of owners. Each box is a value with its fields, and each arrow goes from a pointer to the value that it points to:

```values
title: `a` owns the outer list, which owns two inner lists, which own the numbers

[stack]
a: List[List[Int]]
  pointer {#pa} | capacity: 2 | length: 2

[heap]
{#outer}
  [0]: List[Int] {cols=3} | [1]: List[Int] {cols=3}
  pointer {#p0} | capacity: 2 | length: 2 | pointer {#p1} | capacity: 2 | length: 2
{#n0}
  1 | 2
{#n1}
  3 | 4

pa -> outer : owned by `a`
p0 -> n0 : owned by `a[0]`
p1 -> n1 : owned by `a[1]`
```

A value can have only one **owner** throughout its lifetime, from creation to
destruction. The owner has the supreme authority over the value, including the
right to read, modify, and destroy the value. If the owner dies, the value will
also be destroyed.

Any other parties, who want to read or modify a value at an address, have to
firstly check with the owner of the value. A value with no owner should not be
accessed at all. The owner of the value must live at least as long as the life
of the third-party which accesses the value.

During the compilation, the Mojo compiler will check whether the ownership rules
are strictly followed. If not, it will raise an error and refuse to compile the
code. This is to prevent most of the issues mentioned above from occurring at runtime.

::: warning You can be still safe without knowing the ownership model

The ownership model is not something that you have to check yourself. It is a
set of rules that the Mojo compiler checks at compile time. That is to say, even
you do not know anything about the ownership model, you can still write safe and
correct Mojo code. If your code passes the compilation, the most common mistakes in memory management are already ruled out.

Thus, learning the ownership model is not a must, but it is good for the
following reasons:

1. It helps you avoid tons of compilation errors. If you do not know ownership
   model, you are prone to write code that violates the ownership rules, which
   will lead to compilation errors. This would be very frustrating.
1. It helps you to quickly understand the issue and debug your code when you see
   compilation errors. If you do not know ownership model, you will be
   completely lost when you see compilation errors related to ownership. You
   cannot fix these issues quickly and correctly.
1. It helps you to write more efficient and safe code. If do do not know
   ownership model, you may write code that would cause too much unnecessary
   memory allocation, copying, and deallocation. When you are moving from "make
   it right" to "make it fast", you will find that the ownership model is a very
   useful conceptual tool.
1. It helps you to avoid memory-related issues when you are coding with
   **unsafe code**. Unsafe code is sometime powerful, but it bypasses the
   compiler's checks on ownership. If you do not know the ownership model, your
   code may cause severe memory-related issues, such as dangling pointers,
   uninitialized values, and memory leaks. You may not even know that you are
   doing something wrong.

:::

## Four statuses of ownership

If there is only one variable and one value, we do not need ownership at all. We need ownership only when several variables are involved and they may intend to access the same value.

There are many ways to introduce the concept of "ownership". I thought about it for a long time and finally decided to build a conceptual model of ownership based on the **statuses possible statuses of ownership**. This model can help you understand the relationship between variables and values, and then we will discuss how the ownership rules are related to these statuses. The statuses are:

1. **isolated** status: each variable owns its own value. It can be created by a copy of the value or the `var` keyword.
2. **referenced** status: one variable owns a value, while another variable is an alias (body double) of the first variable. It can be created by the `imm` or `mut` keyword in the sub-function scope. From v25.4, it can also be created by the `ref` keyword in the local scope.
3. **pointed** status: one variable owns a value, while another variable is a safe pointer to the address of the value. It can be created by `Pointer(to=a)`.
4. **unsafe** status: one variable is a pointer to the address of a value, but does not track the status of the owner of the value. It occurs when the compiler does not know which variable owns the value, e.g., a `Pointer` whose owner information is thrown away on purpose.

Among these statuses, the isolated status is the safest as no sharing or borrowing is involved. The referenced status and the pointed status have many features and behaviors in common, and for both of them, the Mojo compiler checks the ownership rules for you. The unsafe status does not belong to the safe Mojo realm. We will only introduce it briefly in this chapter, and discuss it in Chapter [Unsafe Mojo](../advanced/unsafe).

In some Mojo documents or discussions, the term "reference" can either mean a pointer or an alias (body double), depending on the context. This may lead to confusion, especially for beginners. In this Miji, **I will use reference to exclusively mean the name alias of a variable**. For a more general concept that describes either referencing or pointing to a value, I will use the term **borrow**. For the reference in Rust, I will use the term **"Rust-style reference"**.

### Isolated status

In the **isolated** status, each variable owns its own value. In other words,
the address of variable `a` is different from the address of variable `b`.

As shown in the following diagram, the variable `a` owns the value `89` which is
stored at the address `0x17ca81f8` in the memory, while the variable `b` owns
the value `117` which is stored at the address `0x17ca81f9` in the memory. The
two values are independent of each other. If you change the value of `a`, it
will not affect the value of `b`, and vice versa. Since it is also a physical
separation, we say this status is the **safest**.

The `UInt16` value `111` next to them takes two bytes. Note that its lower byte, `01101111`, comes first. Most computers today store the bytes of a number from the lowest to the highest, which is called **little-endian**.

```memory
[stack] `a` and `b` each own a value
name             | `a` | `b`
Value (readable) | 89 {.hl} | 117 {.hl} | 111 {cols=2}
Type             | UInt8 | UInt8 | UInt16 {cols=2}
Value (binary)   | 01011001 | 01110101 | 01101111 | 00000000
Address (hex)    | 17ca81f8 | 17ca81f9 | 17ca81fa | 17ca81fb
```

### Referenced status

In the **referenced** status, one variable has the same type and the same
address as another variable, but the former does not have the right to (1)
destroy the value or (2) transfer the ownership to a third-party. In other
words, the variable `a` has the ownership of the value. the variable `b` has the
same type and the address `a`. You can use `b` to access the value of `a`
directly, you can modify the value of `a` through `b` under certain conditions,
but you cannot transfer the ownership of the value from `a` to a third-party via
`b`, nor can you destroy the value of `a` via `b`. If the lifetime of `b` ends,
the value of `a` will not be destroyed.

Let's use a more daily life example. Person A owns a house, and Person B lives
in the house. We say that Person A is the owner of the house, while Person B is
the user of the house. Person B can use the house, make changes to the house,
but cannot destroy the house or sell it to another person. If Person B moves out
of the house, the house will still be owned by Person A and will not be
destroyed.

As shown in the following diagram, the variable `a` is an 8-bit unsigned integer
(`UInt8`) with the value `89` stored at the address `0x17ca81f8` in the memory.
The variable `b` an body-double variable that refers to the variable `a`. For
the referenced status, no additional memory is allocated for the variable `b`.

Using the metaphor of the vault, the variable `a` is the vault that contains the
value `89`, while the variable `b` is just a alias of the vault. No new vaults
are created for `b`.

```memory
[stack] `b` is another name of `a`: no new memory is allocated
name             | `a`
Value (readable) | 89 {.hl} | 117 | 104 | 97 | 111
Type             | UInt8 | UInt8 | UInt8 | UInt8 | UInt8
Value (binary)   | 01011001 | 01110101 | 01101000 | 01100001 | 01101111
Address (hex)    | 17ca81f8 | 17ca81f9 | 17ca81fa | 17ca81fb | 17ca81fc
name             | `b`
```

The referenced status usually occurs when we define a function. The argument of a function is a reference of the variable that is passed to the function. The function can access the value of the variable, but cannot transfer the ownership of the value or destroy it. If the function ends, the argument dies, but the variable will still be valid and can be used later. Moreover, if the argument can modify the value of the variable, it is a **mutable** reference (`mut` keyword), otherwise it is an **immutable** reference (`imm` keyword, the default one).

From Mojo v25.4, the referenced status can also be created in the
**local scope** with the `ref` keyword.

The referenced status is safe. This is because any references will be linked
with a valid variable. The references will never be linked to an invalid address
or an uninitialized variable. In the following figure, a reference can only be
linked with the safe vault `a`, `num`, `val`, or `b`, but cannot be linked with
the address `0x01` directly, since there is no safe vault at that address. In
other words,
**the references access values only if they are stored in safe vaults**.

![Safe memory view](/graphs/safe_memory_view.jpg)

::: info Referenced is not the same as pointed

In the pointed status, the variable `b` is not the same type as the variable
`a`. So you have to dereference `b` to access the value of `a`, e.g.,
`print(b[])`.

In the referenced status, the variable `b` is the same type as the variable `a`.
So you can access the value of `a` directly with `b`, e.g., `print(b)`.

:::

### Pointed status

In the **pointed** status, the value of one variable is the information on
another variable. In other words, the variable `a` owns a value at a certain
address. Variable `b` is a pointer type that contains the information on the
address of `a`. We say that `b` is pointing to `a`'s value.

As shown in the following diagram, the variable `a` is an 8-bit unsigned integer
(`UInt8`) with the value `89` stored at the address `0x17ca81f8` in the memory.
The variable `b` is a pointer object that stores the address of `a`'s value,
i.e., `0x17ca81f8`. You can then use `b[]` to access the value of `a` at the
address `0x17ca81f8`. If you change the value of `a`, it will also affect the
value of `b[]`, and vice versa. This is because `b` is just a pointer to the
value of `a`, not a copy of it.

The pointer `b` itself takes 8 bytes, from `0x17ca8200` to `0x17ca8207`. In this figure, the bytes are written in hexadecimal to save space. Since they are stored from the lowest to the highest (little-endian), `f8 81 ca 17` is the address `0x17ca81f8` read backwards, and the four `00` are the upper half of the 64-bit address. Note also that `b` does not start right after `a`'s neighbors: a pointer starts at an address that is a multiple of 8.

```memory
[stack] `b` holds the address of `a`
name             | `a` | | | | `b`
Value (readable) | 89 {.hl} | 117 | 104 | | 0x17ca81f8
Type             | UInt8 | UInt8 | UInt8 | | `Pointer[UInt8, origin_of(a)]`
Bytes (hex)      | 59 | 75 | 68 | | f8 81 ca 17 00 00 00 00
Address (hex)    | 17ca81f8 {#a} | 17ca81f9 | 17ca81fa | ... | 17ca8200 to 17ca8207 {#b}

b -> a via below : the value of `b` is this address
```

Notably, the type of `b` is `Pointer[UInt8, origin_of(a)]`, which means that `b` is a pointer to an 8-bit unsigned integer **type** (`UInt8`) and that `b` is associated with the variable `a`. The second piece of information is called the **origin** of the pointer. It is the compiler's label for which variable owns the value: `origin_of(a)` means "owned by `a`", so `b` is only valid within the lifetime of `a`. We will discuss origins in more detail in Chapter [Lifetimes](../advanced/lifetimes). These two pieces of information are very important because:

1. By indicating the type of the value that `b` points to, the Mojo compiler can ensure that the value at the address `0x17ca81f8` will be dereferenced correctly. In this case, Mojo will read 8 bits from the address `0x17ca81f8` when you dereference `b`. (In another scenario, if `b` is a pointer to a `UInt16`, then de-referencing will read 16 bits from the address `0x17ca81f8`.)
1. By indicating `origin_of(a)` in the type of the variable `b`, the Mojo compiler knows that **the variable `a` is the ultimate and the only owner** of the value. It will check the rules of ownership at compile time to ensure memory safety. If you use `b[]` after `a` is destroyed, the Mojo compiler will raise an error. We will discuss this later.

::: info Pointer is also a type

In Mojo, as well as other languages, "pointer" is also a type. The value of a
pointer variable is the address of another variable. The pointer variable also
occupies a certain amount of memory.

Thus, pointer is not free and not costless. If assessing a value is through a
pointer with a larger size than the value itself, it may be more efficient to
just do a copy.

:::

Below is an illustration of the pointed status using the metaphor of vaults. One vault with the name `a`, the type `Int`, and the address `0x423565`, contains a value of `10`. Another vault with the name `ptr`, the type `Pointer[Int, origin_of(a)]`, and the address `0x23562`, contains the value `0x423565`. This value is exactly the address of the vault `a`.

The relationship between the vault `a` and the vault `ptr` is the pointed
status: The vault `ptr` is pointing to the vault `a`.

To get the value of the vault `a`, you can take out the value of the vault `ptr`
(which is `0x423565`) and use this value search the vaults by address. Of
course, you will eventually find the vault `a`. Then you open the vault `a` and
get the value inside it (which is `10`). Using the value of a pointer to access
another value at the address is called **dereferencing**. In Mojo, it is done
with the `[]` operator, e.g., `ptr[]`.

![pointed status](/graphs/pointed_status.jpg)

### Unsafe status

The last status is the **unsafe** status. It is similar to the pointed status, but the pointer `b` does not track its origin. For example, the type of `b` can be `Pointer[UInt8, MutUnsafeUntrackedOrigin]`, where `MutUnsafeUntrackedOrigin` means that the value can be modified through `b` ("Mut"), but the compiler does not know who owns it ("Untracked"), so it is up to you to keep it safe ("Unsafe"). Before v1.3.0, it was called `MutUntrackedOrigin`. In other words, the variable `b` is a pointer to an address in memory, but it does not have the information on the owner of the value at that address. Such a pointer is still often called an **unsafe pointer**.

As shown in the following diagram, the unsafe pointer `b` is pointed to the
address `0x17ca81f8` where the value `89` is stored. Currently, variable `a`
owns the value at this address, so you can use `b[]` to access the value of `a`.
However, if the variable `a` is destroyed, the value at the address `0x17ca81f8`
will also be destroyed. If you try to access the value at this address via
`b[]`, it will be an invalid (undefined) value. If later, a new variable `c` is
created at the same address, then `b[]` will access the value of `c`, which is
not what you intended.

Because the unsafe pointer `b` does not contain information about the owner `a`, Mojo cannot check the rules of ownership for you. You have to make sure yourself that the value at the address is valid before you access it.

```memory
title: `b: Pointer[UInt8, MutUnsafeUntrackedOrigin]` keeps pointing at the same address

[stack] `a` owns the value, and `b` points to it
name             | `a`
Value (readable) | 89 {.hl} | 117 | 104 | 97 | 111
Type             | UInt8 | UInt8 | UInt8 | UInt8 | UInt8
Value (binary)   | 01011001 | 01110101 | 01101000 | 01100001 | 01101111
Address (hex)    | 17ca81f8 | 17ca81f9 | 17ca81fa | 17ca81fb | 17ca81fc
name             | `b`

[stack] `a` is destroyed: the value is invalid
Value (readable) | ? {.hl} | 117 | 104 | 97 | 111
Type             | UInt8 | UInt8 | UInt8 | UInt8 | UInt8
Value (binary)   | ???????? | 01110101 | 01101000 | 01100001 | 01101111
Address (hex)    | 17ca81f8 | 17ca81f9 | 17ca81fa | 17ca81fb | 17ca81fc
name             | `b`

[stack] a new variable `c` is created at the same address
name             | `c`
Value (readable) | 255 {.hl} | 117 | 104 | 97 | 111
Type             | UInt8 | UInt8 | UInt8 | UInt8 | UInt8
Value (binary)   | 11111111 | 01110101 | 01101000 | 01100001 | 01101111
Address (hex)    | 17ca81f8 | 17ca81f9 | 17ca81fa | 17ca81fb | 17ca81fc
name             | `b`
```

::: tip Unsafe pointer

Because Mojo cannot help you verify the validity of the value at the address by applying the ownership rules, you have to ensure that the value at the address is valid yourself. Otherwise, you may encounter various memory-related issues as I mentioned above. This is why we call it an **unsafe pointer**. You should use it with caution.

Good news that you can fulfill most of your needs without using unsafe pointers. Unsafe pointers are only needed either when you want to program for some data types for which you have to manage the memory manually, or when you want to program for some data types that needs low-level memory manipulation for performance reasons.

Mojo used to have a separate type `UnsafePointer` for unsafe pointers. It became a deprecated alias of `Pointer` in v1.0.0 and was removed in v1.3.0, so you will only meet it in "ancient" code.

In some other programming languages, such as C and C++, unsafe pointers are the default way to access values in memory and the syntax is simple. In Mojo, however, the operations that drop the compiler's checks carry `unsafe_` in their names, e.g., `unsafe_origin_cast()`, or `p[unsafe_offset=i]` for a pointer `p`. Thus, you do not want to type them unless you really need them. Note that once the origin of a pointer is untracked, even a plain `b[]` is no longer checked. See Chapter [Unsafe Mojo](../advanced/unsafe) for more details.

So, just use the safe pointers and enjoy the benefits that Mojo brings you!

:::

## Rules of ownership

::: info Conceptual

Being "conceptual", the ownership model does not necessarily reflect the actual
implementation of the Mojo compiler or the memory management system. After all,
the programs are down to machine code that manipulates a series of bytes in
memory. These bytes never know who owns them or what they should do.

The ownership model is thus a high-level abstraction that provides programmers
an intuitive picture of how values should be managed and why this is a good way.
Applying this conceptual model at the programming stage and compilation stage
can help us avoid common pitfalls and issues related to memory safety.

Nothing is perfect, so does the ownership model. It is not a golden sword that
can solve all the problems. If you think that a program that passes the
compilation is guaranteed to be safe and correct, you are wrong. The ownership
model may not cover all possible cases, the compiler may not be able to catch
all violations of the rules, and, finally, there are always ways and tricks
bypass the ownership checks. Thus, as a programmer, you should think about the
ownership and not always rely on the compiler to do everything for you. By
keeping ownership in mind, even if you are program in the unsafe mode, you can
still write safe and efficient code.

:::

After knowing the four statuses of ownership, we can now come to the basic rules
of ownership in Mojo. They are either enforced as part of the language (syntax
or semantics) or checked by the Mojo compiler at compile time:

1. A value can have only one owner at a time throughout its lifetime, from
   creation to destruction.
1. If the lifetime of the owner ends, the value will be destroyed.
1. The lifetime of the owner must be at least as long as the lifetime of the
   third-party that accesses the value.

## A value has only one owner

For each value, there can only be one owner throughout its lifetime, from
creation to destruction.

The following figure shows a value `0b00000100` stored at the address
`0x16b6a8fb0` in memory. The variable with the name `a: Int8` owns this value.
You can always use the name `a` to retrieve or modify the value. When the
variable `a` goes out of the scope (after the last time it is used), it will be
destroyed. The value will also be destroyed, and the memory at the address
`0x16b6a8fb0` will be freed.

Since the value is destroyed, this memory block is uninitialized. It can later
be assigned to another owner. For example, a new variable
`b: Int16 = 00000000 00001111` is created at the same address. It will then own
the new value `00000000 00001111`. In memory, its lower byte `00001111` comes first (little-endian).

```memory
[stack] `a: Int8` owns the value
name    | | | `a`
Value   | | | 00000100 {.hl} | | | |
Address | 16b6a8fae | 16b6a8faf | 16b6a8fb0 | 16b6a8fb1 | 16b6a8fb2 | 16b6a8fb3

[stack] `a` is destroyed: the memory is freed and uninitialized
Value   | | | ???????? | | | |
Address | 16b6a8fae | 16b6a8faf | 16b6a8fb0 | 16b6a8fb1 | 16b6a8fb2 | 16b6a8fb3

[stack] `b: Int16` owns a new value at the same address
name    | | | `b` {cols=2}
Value   | | | 00001111 {.hl} | 00000000 {.hl} | | |
Address | 16b6a8fae | 16b6a8faf | 16b6a8fb0 | 16b6a8fb1 | 16b6a8fb2 | 16b6a8fb3
```

### A value can be either transferred or copied

The one-owner rule is enforced by the Mojo's syntax and semantics, which
prohibits the existence of two owners of the same value at the same time. You
may think that the code like `var b = a` can share the ownership of the value
owned by `a` with `b`. However, this is not the case.

In Mojo, a value can either be **transferred** or **copied** to another
variable, but can never be shared.

### Transfer a value

When you **transfer** a value, you are transferring the ownership of the value
from one variable `a` to another variable `b`. The variable `a` will no longer
own the value and will be immediately decommissioned (or we can say "destroyed",
"uninitialized", etc). In other words, the quaternary system `a` consisting a
name, a type, an address, and a value, does not exist anymore. If you try to use
the name `a` later, the Mojo compiler will raise an error.

The transfer of (the ownership of) a value is **usually** done with the `^`
operator, e.g., `var b = a^`. It reads as "transfer the ownership of the value
from the variable `a` to the variable `b`, and then remove the variable `a` from
the scope".

Let's take the nested list `a` in Section [Ownership in Mojo](#ownership-in-mojo) as an example. After `var b = a^`, `b` owns the whole tree. Only the 24 bytes of `a` on the stack, i.e., its pointer, capacity, and length, are copied to `b`. Nothing on the heap is moved or copied: the pointer of `b` points to the same elements, and the inner lists keep their numbers. The variable `a` and its arrow are grayed out, because `a` can no longer be used.

```values
title: after `var b = a^`, the whole tree belongs to `b`

[stack]
a: List[List[Int]] {.moved}
  pointer {#pa} | capacity: 2 | length: 2
b: List[List[Int]]
  pointer {#pb} | capacity: 2 | length: 2

[heap]
{#outer}
  [0]: List[Int] {cols=3} | [1]: List[Int] {cols=3}
  pointer {#p0} | capacity: 2 | length: 2 | pointer {#p1} | capacity: 2 | length: 2
{#n0}
  1 | 2
{#n1}
  3 | 4

pa -> outer
pb -> outer : the same elements
p0 -> n0
p1 -> n1
```

In the following example, we create a list `a` of type `List[Float64]` with four
elements. We then transfer the ownership of the value (4 numbers) from `a` to
`b`. After the transfer, variable `b` now owns the value (4 numbers). `a` is no
longer valid and cannot be used anymore.

```mojo
# src/advanced/ownership/transfer_value_explicitly.mojo
def main():
    var a: List[Float64] = [1.0, 2.0, 3.0, 4.0]
    print(
        "The meta data of the list `a` is stored at address",
        String(Pointer(to=a)),
        "\nThe first element of the list `a` is stored at address",
        a.unsafe_ptr(),
        "\nThe list `a` contains ",
        end="",
    )
    for i in a:
        print(i, end="  ")
    print()

    # Transfer ownership from `a` to `b`
    var b = a^
    print(
        "The meta data of the list `b` is stored at address",
        String(Pointer(to=b)),
        "\nThe first element of the list `b` is stored at address",
        b.unsafe_ptr(),
        "\nThe list `b` contains ",
        end="",
    )
    for i in b:
        print(i, end="  ")
    print()
```

```output mojo
The meta data of the list `a` is stored at address 0x16bb183d8 
The first element of the list `a` is stored at address 0x10b4bc000 
The list `a` contains 1.0  2.0  3.0  4.0  
The meta data of the list `b` is stored at address 0x16bb183c0 
The first element of the list `b` is stored at address 0x10b4bc000 
The list `b` contains 1.0  2.0  3.0  4.0  
```

When you run the above code, we can see that the variable `b` now owns the value
(4 numbers) that was previously owned by `a`. You can then use variable name `b`
to to access the elements of the value.

Since `a` is no longer valid after the transfer, if you try to access `a` after
the transfer, the Mojo compiler will raise an error. For example, if you add the
following code after the transfer:

```mojo
# src/advanced/ownership/transfer_value_and_use_again.mojo
# This code will not compile
def main():
    var a: List[Float64] = [1.0, 2.0, 3.0, 4.0]

    # Transfer ownership from `a` to `b`
    var b = a^

    # After transferring ownership, `a` is no longer valid.
    for i in a:
        print(i, end="  ")
```

You will get an error like this:

```console
error: use of uninitialized value 'a'
    for i in a:
             ^
```

::: info No copy made on list elements during ownership transfer

As we have discussed in Chapter
[Composite data types](../basic/composite#memory-layout-of-list-type), a list is
stored in the memory with two layers:

- The first layer is the meta data of the list, which contains the information about the list, *i.e.*, the **address of the first element**, the capacity of the list, and the length of the list. This meta data is stored on the stack. You can use `Pointer(to=a)` to get the address of the meta data.
- The second layer is the real data of the list (the elements of the list). This is dynamically stored on the heap. The address of the first element is stored in the field `_storage` of the meta data, together with the capacity. You can use `a.unsafe_ptr()` to get the address of the first element of the list.

By reading the code `var b = a^`, Mojo compiler knows that you want to transfer
the ownership of the list elements from `a` to `b`. It will then:

- Allocate sufficient space on the stack that can store the meta data of a
  `List[Float64]` type.
- Bind the name `b` to this space.
- Copy the meta data of `a` to the space allocated for `b`.
- Deinitialize the name `a` (so that `a` is no longer accessible).

After these operations, the pointer to the values of the list elements (which is
stored on the heap) remains unchanged. That is why, in the above console
results, `b[0]` has the same address as `a[0]` before. In other words, the list
elements are never copied to a new place; they just have **another owner**!

The move operation is very efficient because it only involves copying the meta
data of the list (which is small, fixed in size, and located on stack) instead
of copying all the elements of the list (which can be large, variable in size,
and located on heap).

The following diagram shows the memory layout of the lists `a` and `b` before and after the transfer. The rows of `b` are drawn upside down, so that its pointer is next to the elements:

```memory
title: `var b = a^` copies the metadata, and the elements stay where they are

[stack] metadata of `a` at `0x16bb183d8`
Field | _storage {cols=2} | _len {rows=2}
Part  | pointer | capacity
Type  | Pointer[Float64] | Int | Int
Value | 0x10b4bc000 {#pa} | 4 | 4

[heap] list elements from `0x10b4bc000`
Type  | Float64 {#ha} | Float64 | Float64 | Float64
Value | 1.0 {#hb} | 2.0 | 3.0 | 4.0

[stack] metadata of `b` at `0x16bb183c0`
Value | 0x10b4bc000 {#pb} | 4 | 4
Type  | Pointer[Float64] | Int | Int
Part  | pointer | capacity | _len {rows=2}
Field | _storage {cols=2}

pa -> ha : valid before the transfer
pb -> hb : valid after the transfer
```

:::

### Copy a value

When you copy a value, you are creating a new value that is equal but
independent of the original value, and then let `b` to own this new value. After
the copy, `a` will still be valid and can be used as before. If you change the
value of `a`, it will not affect the value of `b`, and vice versa. In other
words, copying is to create an **isolated status**.

The copy of a value (and the ownership) is done with the syntax `b = a.copy()`
and, sometimes, implicitly done with the `=` operator, e.g., `b = a`. We have
covered this before in Chapter [Copy and move](../basic/copy.md).

For the nested list `a` in Section [Ownership in Mojo](#ownership-in-mojo), `var b = a.copy()` builds a second tree. The tree of `a` stays as it was, as in the first figure of that section. The following figure shows the tree of `b` after the copy.

The tree of `b` is new at every level: a new outer list, two new inner lists, and new numbers. Its values are equal to those of `a`, but the two trees share nothing. Thus, `b[0][0] = 100` changes `b` only, and `a[0][0]` is still `1`.

```values
title: `b` owns a new tree, and every box in it is new

[stack]
b: List[List[Int]]
  pointer {#pb} | capacity: 2 | length: 2

[heap]
{#outer}
  [0]: List[Int] {cols=3} | [1]: List[Int] {cols=3}
  pointer {#q0} | capacity: 2 | length: 2 | pointer {#q1} | capacity: 2 | length: 2
{#m0}
  1 | 2
{#m1}
  3 | 4

pb -> outer
q0 -> m0
q1 -> m1
```

We use the previous example, but this time we will copy the value instead of
transferring it:

```mojo
# src/advanced/ownership/copy_value.mojo
from std.memory import Pointer


def main():
    var a: List[Float64] = [1.0, 2.0, 3.0, 4.0]
    print("a at address", String(Pointer(to=a)), "with values:")
    for i in a:
        print(i, end=", ")
    print()

    # Copy the value of `a` and let `b` to own it.
    var b = a.copy()
    print("b at address", String(Pointer(to=b)), "with values:")
    for i in b:
        print(i, end=", ")
    print()

    # Modify `b` to show that it is a copy.
    b[0] = -1.0
    b.append(5.0)
    print("b at address", String(Pointer(to=b)), "with values:")
    for i in b:
        print(i, end=", ")
    print()

    # After copy the value, `a` is still valid.
    print("a at address", String(Pointer(to=a)), "with values:")
    for i in a:
        print(i, end=", ")
    print()
```

```output mojo
a at address 0x16b2488e0 with values:
1.0, 2.0, 3.0, 4.0, 
b at address 0x16b248960 with values:
1.0, 2.0, 3.0, 4.0, 
b at address 0x16b248960 with values:
-1.0, 2.0, 3.0, 4.0, 5.0, 
a at address 0x16b2488e0 with values:
1.0, 2.0, 3.0, 4.0, 
```

We can see that the variable `b` now owns a new value that is equal to the value
owned by `a`, and can access the elements of the value. The variable `a` is
still valid and can be used as before. Moreover, the address of `b` is different
from the address of `a`, and the address of `a` is unchanged after the copy. If
you change the value of `b`, it will not affect the value of `a`, and vice
versa.

The following figure shows the memory right after `var b = a.copy()`. Compare it with the figure of the transfer above. This time, `b` does not take over the elements of `a`. Instead, it gets a new block on the heap, at another address, with a copy of each element. That is why `b[0] = -1.0` and `b.append(5.0)` leave `a` unchanged. It is also why a copy costs more than a transfer, since the work grows with the number of elements.

```memory
title: `var b = a.copy()` copies the metadata and the elements

[stack] metadata of `a` at `0x16b2488e0`
Field | _storage {cols=2} | _len {rows=2}
Part  | pointer | capacity
Value | 0x1052bc020 {#ca} | 4 | 4

[heap] elements of `a` from `0x1052bc020`
Value | 1.0 {#ea} | 2.0 | 3.0 | 4.0

[stack] metadata of `b` at `0x16b248960`
Field | _storage {cols=2} | _len {rows=2}
Part  | pointer | capacity
Value | 0x1052bc040 {#cb .hl} | 4 | 4

[heap] elements of `b` from `0x1052bc040`
Value | 1.0 {#eb} | 2.0 | 3.0 | 4.0

ca -> ea
cb -> eb
```

### Transfer or copy by default?

The default behavior of `=` operator in Mojo is to copy the value, not transfer
it (and the ownership). This is very different from Rust, where the default
behavior of `=` operator is to transfer the ownership of the value. In Mojo, if
you want to transfer the ownership of a value, you have to explicitly use the
`^` operator (and sometimes it is ignored by the compiler, see below).

This design pattern has the following concerns and advantages:

1. **Familiar to Python users**: After doing `var b = a`, you can still use `a` as before, as in Python. Note that the reason is different: Mojo copies the value, while Python lets both names refer to the same object. This works for types that can be copied with `=`, such as `Int` and `String`. For a `List`, you have to write `a.copy()`. In Rust, `let b = a` makes `a` invalid for types such as `String`, and you cannot use it anymore.
1. **Efficient for small structs**: For small structs located on the stack,
   copying the value is not that expensive. The transfer of ownership is needed
   mainly for large structs with data located on the heap.
1. **Less mental burden**: You do not have to worry about whether a variable is
   invalid due to assignment or due to function calls. You do not need to use
   pointers (in Rust, reference `&` or mutable reference `&mut`) to access the
   value. You do not need to call a method, such as `clone()` in Rust, to copy a small value or a string. You do not need to
   deal with tons of compilation errors due to transfer of ownership. The
   default behavior of `=` operator, which is always safe and simple to use.

However, this design pattern also has a disadvantage: a value that can be copied with `=` may be copied more often than necessary, without you noticing it. For this reason, Mojo does not copy big objects, such as a `List` or a `Dict`, with `=`. You have to write `.copy()` or `^`. In contrast, Rust's design pattern makes you use pointers more, which increases the re-use of values.

::: tip Syntax shapes your behavior - Rust vs Mojo in transfer of ownership

Many people are not aware that their coding behavior is largely shaped or
influenced by the syntax of the programming language they use.

For example, in Rust, the default behavior of `=` operator is to transfer the
ownership of a value (except for simple types, such as integers, which are copied), after which the variable becomes invalid. In order not to
lose the variable, you tend to use safe pointers (Rust-type references) more,
e.g., `let b = &a` or `let b = &mut a`, even for some small structs. The more
you use pointers, the more you encounter compilation errors due to lifetime
issues (e.g., the pointer `b` may still refer to a value that has been
destroyed).

In Mojo, the default behavior of `=` operator is to copy the value, which is safe and simple. You do not need to use safe pointers because they are also more verbose compared to Rust, e.g., `var b = Pointer(to=a)`. Since small values and strings are copied by default, you encounter fewer compilation errors due to ownership issues. For big objects, Mojo asks you to write `.copy()` or `^`. However, it is tempting to write `.copy()` everywhere just to satisfy the compiler, which leads to performance issues.

Which design is better? Maybe I would say Mojo. It
**starts with "make it work"**, enable you to write code quickly, even though
you made some unnecessary copies. Later, you can **make it fast** by using
`Pointer` or `^` operator to avoid unnecessary copies.

In Rust, however, you have to think about ownership and lifetime from the very
beginning, which brings more mental burden and frustrating you at the stage when
you should focus on writing code and implementing your logic.

:::

::: warning Types for which a transfer has no effect

We have covered this in Chapter [Copy and move](../basic/copy.md), but let's
rewind a bit here.

For some types, a transfer has no effect, because the value is simply copied. These are the small built-in types like `Int`, `Float64`, and `Bool`. If you try to use `^` on these types, e.g., `var b = a^`, the Mojo compiler will give you a warning as in the following example:

```mojo
# src/advanced/ownership/non_transferable_value.mojo
def main():
    var a: Int = 1
    var b = a^
    print("a =", a)
    print("b =", b)
```

```console
warning: transfer from a value of trivial register type 'Int' has no effect and can be removed
    var b = a^
             ^
a = 1
b = 1
```

This is because the value is small enough to be copied efficiently, and
transferring it does not help gain performance (remember that the address of an
object is already 64-bit). In this case, the `^` operator is ignored by the
compiler.

:::

### Copy constructor vs move constructor

We have discussed about the assignment expressions in Chapter
[Copy and move](../basic/copy.md) and Chapter
[Operators](../basic/operators.md). You may remember that each assignment
expression is implemented as a constructor call. A struct has two special
constructors for this: a **copy constructor**, which copies the value, and a
**move constructor**, which transfers the ownership of the value. Both of them
are written as overloads of `__init__()`, distinguished by a keyword-only
argument:

```mojo
struct MyType(ImplicitlyCopyable):
    ...

    def __init__(out self, *, copy: Self):
        self.value = copy.value  # Copy the value from `copy` to `self`
        ...

    def __init__(out self, *, deinit move: Self):
        self.value = move.value^  # Transfer the ownership of the value to `self`
        ...
```

`ImplicitlyCopyable` is a built-in trait that indicates that the struct can be
copied without calling the `copy()` method. When you do `var y = x`, the Mojo
compiler will call the copy constructor to copy the value from `x` to `y`.

When you do `var y = x^`, the Mojo compiler will call the move constructor to
transfer the ownership of the value from `x` to `y`. After that, `x` will no
longer be valid and cannot be used anymore.

::: background Why copy and move became `__init__()`

If you read Mojo code written before 2026, you will find the two constructors written as separate dunder methods:

```mojo
    fn __copyinit__(out self, other: Self):        # now __init__(*, copy: Self)
    fn __moveinit__(out self, deinit other: Self):  # now __init__(*, deinit move: Self)
```

The proposal [Init unification](https://github.com/modular/modular/blob/main/Mojo/proposals/remove_move_and_copy_init.md) (December 2025) asked why one job had three names. Its answer: "these naming differences don't reflect foundational differences. Copying and moving are properties of *value flow* and not distinct categories of constructors." It put the principle in one line: "Same idea; same spelling" beats "Same idea; different spellings".

Mojo v0.26.2 followed the proposal, with the keyword-only arguments `copy` and `take`, and for a while accepted both spellings. The proposal says that `take` was "inspired from `UnsafePointer`'s `take_pointee`". The name did not last: [v1.0.0b2](https://mojolang.org/releases/v1.0.0b2/) renamed it to `move`, so the move constructor is now `__init__(out self, *, deinit move: Self)`.

:::

Since **v1.0.0b1**, the old names `__copyinit__()` and `__moveinit__()` are no longer rewritten for you, and a struct that still uses them fails to compile. In v1.3.0, the error is `'None' has no attributes`, which does not tell you much. Note also that the keyword `fn` has been removed. Use `def` instead.

::: warning Name the arguments `copy` and `move`

Note the keyword names: the copy constructor's argument must be called `copy`, and the move constructor's must be called `deinit move`. If you name the second one anything else, Mojo does not recognise it as a move constructor. It only warns, and your initializer is never called when the value is moved:

```console
warning: 'deinit' argument 'take' does not define a move constructor;
         declare it as '__init__(*, deinit move)'
```

:::

Nevertheless, there are some exceptions. You **do not need to memorize them**,
but it is good to be aware that they exist:

1. **Types for which a transfer has no effect**: For `Int`, `Float64`, `Bool`, and other small built-in types, a move constructor is not necessary. In this case, the Mojo compiler will ignore the `^` operator and copy the value instead. Moreover, you will also receive a message from the compiler that the transfer has no effect and can be removed.
1. **Internal optimization**: In some situations, the value on heap does not
   need to be copied. For example, after the assignment `y = x`, the variable
   `x` is never used again. In this case, "move" is more efficient than "copy".
   The Mojo compiler will then try to use the move constructor instead of the
   copy constructor, even if you do not use the `^` operator, since it is more
   efficient.

::: danger Inconsistent behaviors of copy and move

The second exception, though improving the performance and efficiency, may lead
to some potential issues, especially when the following two conditions are met:

1. The struct is implicitly-copyable (i.e., it implements the
   `ImplicitlyCopyable` trait).
2. The behaviors of `copy` and `move` are inconsistent.

Here is an example to illustrate this issue:

```mojo
# src/advanced/ownership/copy_move_inconsistency.mojo
struct Team(ImplicitlyCopyable):
    var names: List[String]

    def __init__(out self, var *names: String):
        # Copy the incoming names into the List
        self.names = List[String]()
        for name in names:
            self.names.append(name)

    def __init__(out self, *, copy: Self):
        self.names = copy.names.copy()

    def __init__(out self, *, deinit move: Self):
        self.names = move.names^
        # When move, add another person
        self.names.append("Yuhao")


def main():
    var a = Team("Akari", "Bob", "Coco", "David")
    var b = a

    print("New team `b` contains the following people: ")
    for i in b.names:
        print(i, end=", ")
```

```output mojo
New team `b` contains the following people: 
Akari, Bob, Coco, David, Yuhao,
```

In this example, we define a implicitly-copyable struct `Team` that has a list
of names (representing the team members). The copy constructor copies the names
from one `Team` object to another. The move constructor transfers the ownership
of the names from one `Team` object to another, but also adds a new name "Yuhao"
to the list.

In the main function, we create a `Team` object `a` with four names. We then
assign the value of `a` to variable `b`. Since there is no transfer operator
`^`, you may think that a copy is made. So you run the code and want to see four
names printed. However, a fifth name comes out.

A new person is added into the list. Why? Because the second exception mentioned
above applies here. The Mojo compiler optimizes the assignment `var b = a` into
a move, calling the move constructor instead of the copy constructor!

You may wonder why the Mojo compiler does this. This is because the variable `a`
is not used after the assignment, so it is more efficient to move the value
instead of copying it.

Although this optimization improves the performance, it leads to unexpected
behaviors in this case. The behaviors of `copy` and `move` are inconsistent. The
copy constructor does not add a new person, while the move constructor does. In
other words, the value is changed after the move.

If you want to achieve a true "copy" instead of a "move", you have two options:

The first option is to use the `copy()` method to make an **explicit copy**. For
example, you can change the main function to:

```mojo
# src/advanced/ownership/copy_move_inconsistency_explicit_copy.mojo
struct Team(ImplicitlyCopyable):
    var names: List[String]

    def __init__(out self, var *names: String):
        # Copy the incoming names into the List
        self.names = List[String]()
        for name in names:
            self.names.append(name)

    def __init__(out self, *, copy: Self):
        self.names = copy.names.copy()

    def __init__(out self, *, deinit move: Self):
        self.names = move.names^
        # When move, add another person
        self.names.append("Yuhao")


def main():
    var a = Team("Akari", "Bob", "Coco", "David")
    var b = a.copy()  # Make an explicit copy of `a`

    print("New team `b` contains the following people: ")
    for i in b.names:
        print(i, end=", ")
```

```output mojo
New team `b` contains the following people: 
Akari, Bob, Coco, David,
```

The second option is to ensure that the variable `a` is still used after the
assignment, so that the Mojo compiler cannot optimize the assignment to a move
operation. For example, you can change the main function to:

```mojo
# src/advanced/ownership/copy_move_inconsistency_use_again.mojo
struct Team(ImplicitlyCopyable):
    var names: List[String]

    def __init__(out self, var *names: String):
        # Copy the incoming names into the List
        self.names = List[String]()
        for name in names:
            self.names.append(name)

    def __init__(out self, *, copy: Self):
        self.names = copy.names.copy()

    def __init__(out self, *, deinit move: Self):
        self.names = move.names^
        # When move, add another person
        self.names.append("Yuhao")


def main():
    var a = Team("Akari", "Bob", "Coco", "David")
    var b = a

    print("New team `b` contains the following people: ")
    for i in b.names:
        print(i, end=", ")

    print("\nOld team `a` contains the following people: ")
    for i in a.names:
        print(i, end=", ")
```

```output mojo
New team `b` contains the following people: 
Akari, Bob, Coco, David, 
Old team `a` contains the following people: 
Akari, Bob, Coco, David,
```

This time, the output is as expected. The copy constructor is called, and there
are only four people in the team `b`.

---

Let's recap the two reasons that lead to the unexpected behavior:

1. The Mojo compiler optimizes the assignment `var b = a` to a move operation,
   by assuming that the value of `a` is not modified during the assignment.
1. There is inconsistency of the behaviors defined by `copy` and `move`. The
   copy constructor does not add a new person, while the move constructor does.
   In other words, the value is changed after the move.

Which cause is more severe? I would say the second one. The first one is just an
optimization, but the second one is a design flaw that can lead to unexpected
behaviors. It is better to keep the behaviors of `copy` and `move` of your own
structs consistent, so that you can avoid such issues.

---

Luckily, most of the composite data types provided by Mojo, such as `List`,
`Dict`, `Set`, `String`, etc, are designed to be explicitly-copyable and have
consistent behaviors for `copy` and `move`. Thus, you may not encounter this
issue often in practice. Maybe only pay attention when you define your own
structs and when you are using third-party libraries.

:::

## A value is destroyed when its owner is dead

When the lifetime of the owner of a value ends, the value will also be
destroyed. This is to ensure that the memory is freed in time and would not be
leaked. You can hand over this task to the Mojo compiler, which will
automatically destroy the value when the owner goes out of scope. For example,

```mojo
# src/advanced/ownership/destroy_value.mojo
# This code will not compile
def main():
    var a: Int = 1

    if True:
        var b: Int = 100
        print("b =", b)

    print("a =", a)
    print("b= ", b)  # Lifetime of b ends, the value is destroyed too
```

This generates the following output:

```console
error: use of unknown declaration 'b'
    print("b= ", b)  # Lifetime of b ends, the value is destroyed too
                 ^
```

This is because the lifetime of the variable `b` ends after the `if` block
is finished. The Mojo compiler automatically destroys the variable `b` and the
value it owns. If you try to use `b` after the `if` block, the Mojo compiler
will raise an error.

## Lifetime of owner longer than reference

The lifetime of the owner must be at least as long as the lifetime of the
third-party that accesses the value. This is to ensure that the value is valid
when it is accessed by the third-party.

The following example shows how the Mojo compiler checks the lifetime of the
owner and the reference:

```mojo
# src/advanced/ownership/lifetime_owner_reference.mojo
# This code will not compile
def main():
    var a = String("Hello, Mojo!")
    var ptr = Pointer(to=a)

    print("a is at address", String(ptr), "with de-referenced value:", ptr[])

    var b = a^  # Lifetime of `a` ends here
    print("The ownership is transferred to `b` with value: ", b)

    print(ptr[])
```

In this example, we create a variable `a` of `String` type. We then create a
safe pointer `ptr` that points to the address of the value of `a`. We then
transfer the ownership of the value from `a` to `b`. After the transfer, the
lifetime of `a` ends, and the value is destroyed. If you try to access the
pointer `ptr` after the transfer, the Mojo compiler will raise an error:

```console
error: use of uninitialized value 'a'
    print(ptr[])
             ^
```

This is because the lifetime of the owner `a` ends after the transfer, but the
lifetime of the pointer `ptr` that accesses the value of `a` is longer (until
the line `print(ptr[])`). This violates the ownership rules, and the Mojo
compiler raises an error to prevent potential memory safety issues.

To fix this issue, we can either remove the `^` operator to keep the ownership
of `a`, or we remove the last line that accesses the pointer `ptr` after the
transfer. For example, we can change the code to:

```mojo
# src/advanced/ownership/lifetime_owner_reference_fixed.mojo
def main():
    var a = String("Hello, Mojo!")
    var ptr = Pointer(to=a)

    print("a is at address", String(ptr), "with de-referenced value:", ptr[])

    var b = a  # A copy is made, a is still valid
    print("The value of `a` is copied to `b`. `b` is with value:", b)

    # Dereferencing the pointer still gives the value of `a`
    print("a is at address", String(ptr), "with de-referenced value:", ptr[])
```

```output mojo
a is at address 0x16d4d4958 with de-referenced value: Hello, Mojo!
The value of `a` is copied to `b`. `b` is with value: Hello, Mojo!
a is at address 0x16d4d4958 with de-referenced value: Hello, Mojo!
```

::: danger ASAP Destruction Policy

Compared to Rust, Mojo is more aggressive in destroying variables. Rust variables end their lifetime at the end of the current scope (code block), but Mojo destroys a variable immediately after its last use. This is called [ASAP destruction](https://mojolang.org/docs/manual/lifecycle/death).

You may then wonder, in the previous example, why the pointer `ptr` is still valid after the last use of `a`, i.e., `var b = a`?

This is because the Mojo compiler will also check whether there are any safe pointers or references to the value of `a`, if so, the `a` is still regarded as **in use** and will not be destroyed immediately. In other words, **the lifetime of a variable is extended if there are still safe pointers or references to the value it owns**, unless you explicitly make it invalid by using the `^` operator. We will discuss this in more detail in Chapter [Lifetime](../advanced/lifetimes).

Nevertheless, it is only valid for pointers whose origin is tracked, such as `Pointer(to=a)`. It also works for the `unsafe_ptr()` method of a `List` or a `String`: for a string `s`, `s.unsafe_ptr()` has the type `Pointer[UInt8, origin_of(s["bytes"])]`, so Mojo knows that it points into the bytes of `s`. This is called an interior origin, see Section [What interior origins buy you](../advanced/references.md#what-interior-origins-buy-you).

However, if you throw away the origin of a pointer on purpose, e.g., with `unsafe_origin_cast[MutUnsafeUntrackedOrigin]()`, the immediate destruction rule may cause trouble. In the following example, `b` points to data in `a`, but the Mojo compiler no longer knows this. Thus, `a` is destroyed immediately after its last use, and `b` becomes a dangling pointer to already freed memory.

```mojo norun nocheck
# Pseudo code
def main():
    ...
    var a = SomeType()
    var b = Pointer(to=a.buffer).unsafe_origin_cast[MutUnsafeUntrackedOrigin]()  # a's last use, immediately destroyed
    
    print(b[])  # b points to already freed memory
```

You can manually extend the lifetime of `a` by putting `var _ = a^` at the end
of the code block.

```mojo norun nocheck
# Pseudo code
def main():
    ...
    var a = SomeType()
    var b = Pointer(to=a.buffer).unsafe_origin_cast[MutUnsafeUntrackedOrigin]()  # a is used again below, so it stays alive
    
    print(b[])  # b points to a's data, no problem
    var _ = a^  # a appears here, manually extending its lifetime to this point
```

:::

## How to enforce ownership rules?

So far, we have discussed the ownership model in Mojo, including the four
statuses of ownership, the rules of ownership, and how to transfer or copy
values. However, how can the Mojo compiler enforce these rules in practice? How
can Mojo compiler know when a value is not used by references anymore and can be
destroyed?

The answer is that the Mojo's design ensures that:

1. The lifetime of the owner of a value is properly tracked by the compiler.
2. Any borrower (reference or pointer) always contain the information about the
   owner of the value.

The information above will form a chained graph of ownership and lifetime, which
is used by the Mojo compiler to check the ownership rules and ensure memory
safety.

We will discuss more about how these features are implemented in the following
chapters [Reference system](../advanced/references) and
[Lifetime system](../advanced/lifetimes).

## A metaphor for ownership

::: info Just a metaphor

It is just a metaphor to help you understand the concept of ownership. You can
safely skip this if you do not like too long stories.

:::

In this section, I will show you a metaphor for ownership. Later, I will
demonstrate how this metaphor can be linked with programming.

There is an island surround by water. It is completed owned by a governor. The
governor is very wise and want to build a big encyclopedia in one year, from 1
January to 31 December. For this purpose, he need some resources.

The first type of resource is **notebook** which can be used for drafting.
Luckily, there is a number of notebooks on the island. Each notebook contains a
specific type of information, e.g., a number, a character, a poem, or the
location of another notebook. The governor knows the exact locations of all
notebooks, can change the texts on them, but cannot destroy them.

The second type of resource is **worker**. The governor needs workers to help
him fulfilling this dream. Luckily, the island is not far from a famous
university, so there are almost unlimited people who are educated enough to help
him.

The governor's power on the island is huge. He can freely bring persons in out
out of the island, he can assign notebooks to workers, he can write something on
notebooks himself, and he can ask workers to write something on notebooks.

However, everything to be done within this year should be planned beforehand.
After the work starts, the workers, as well as the governor, have to act
according to the plan. If something goes wrong in the middle, the projects
starts again.

The governor carefully divided the tasks into pieces, and made a complicated
plan, e.g., on which day he needs to bring in more people, on which day who
should do what, on which day who can leave the island.

Initially, the governor set up the following rules of planning:

::: tip Rules of planning version 1

1. Every worker is assigned and owns a notebook.
1. Every worker can modify the texts on notebooks.
1. Every worker returns the notebook when he leaves the island.

:::

After setting up the house rules, the governor could not wait to start the work.
Soon, he found out something was not working well.

::: warning Problem 1: Too much copying

Workers cannot access the notebook from others. When they want to read the
information on other notebooks, the governor has to first copy the texts for
them. This is too much work for the governor and it is not efficient at all. The
work cannot be done in one year.

:::

Thus, the governor decided to add one item to the rules and restart the work:

::: tip Rules of planning version 2

1. Every worker is assigned and owns a notebook.
1. Every worker can modify the texts on notebooks.
1. Every worker returns the notebook when he leaves the island.
1. (new) A worker can assess to another notebook if he knows the location of
   that notebook.

:::

Now workers are happy, so is the governor. As long as the workers know the
location of another notebook, they can access to that notebook as well as the
information on it. The governor does not need to make a copy every time.

The work started again. Everything looked so good. But after some time, the
governor detected other problems.

::: warning Problem 2: Do not change my texts!

**Worker A** owns **Notebook X**, which records numbers. On 15 January,
**Worker A** suddenly noticed that the number on the notebook was modified from
1 to 1000. This is not intended at all!

They came to the governor and reported this issue. The governor checked the
planning, and found out the reason:  

**Worker B** knows the location of **Notebook X** too (the location of
**Notebook X** is written in the notebook of **Worker B**). In principal,
**Worker B** shall only read **Notebook X** but not modify the number on it.
However, the governor made a mistake in the planning which asks **Worker B** to
change the number on **Notebook X** on 15 January.

:::

To avoid this kind of problem, the governor modified the house rules so that
workers can only read other notebooks. If they want to modify other notebooks,
they need special permission.

::: tip Rules of planning version 3

1. Every worker is assigned and owns a notebook.
1. (changed) Every worker can modify the texts on their own notebook.
1. Every worker returns the notebook when he leaves the island.
1. A worker can read another notebook if he knows the location of that
   notebook.
1. A worker can write on another notebook if he knows the location of that
   notebook and has a special permission.

:::

Workers cannot modify other notebooks without permissions. This is good. But
then another problem occurred.

::: warning Problem 3: Use of notebook after reassignment

**Worker A** is planned to read **Notebook X** on 1 March and come back to the
governor with what he sees. **Notebook X** belongs to **Worker B**, and there
should be a poem on it.

**Worker A** came back soon, telling the governor that there was a number on
**Notebook X**, instead of a poem.

The governor was shocked. He checked all records and found out the reason:

- **Notebook X** is assigned to **Worker B** to hold a poem on 1 January.
- **Worker B** finishes his work and leave the island on 1 February. The
  governor takes back the **Notebook X** from **Worker B**.
- **Notebook X** is re-assigned to **Worker C** to record a number on 15
  February.
- **Worker A** is assigned to read **Notebook X** as a poem on 1 March.

That is way **Worker A** got a number instead not a poem. He used the notebook
after reassignment.

:::

The governor want to avoid this problem. He decided that, if a worker wants to
access to another notebook, he must do this via the owner of the notebook. At
the planning stage, the governor checkes whether the owner left the island
before other worker assess the notebook.

He modified the house rule as follows:

::: tip Rules of planning version 4

1. Every worker is assigned and owns a notebook.
1. Every worker can modify the texts on their own notebook.
1. Every worker returns the notebook when he leaves the island.
1. (changed) A worker can read another notebook if he knows the owner of that
   notebook.
1. (changed) A worker can write on another notebook if he knows the owner of
   that notebook and has a special permission.
1. (new) A worker should not leave the island if other workers are planned to
   read or write on his notebook in future.

:::

Now the problem is resolved: At the planning stage, **Worker A** is planned to
read **Worker B's notebook** on 1 March and come back to the governor with what
he sees. governor then checks the stay-time of **Worker B** on the island. He
notices that **Worker B** is planned to leave the island on 1 February. This
violates the house rules. He then extend the stay of **Worker B** until 1 March.

The governor restarts the project again at 1 January. Things go well until 30
June.

::: warning Problem 5: Insufficient notebooks

On 30 June, the governor suddenly found there were insufficient notebooks on the
island. Within days, new workers are not able to receive a notebook book for
work.

This is very weird, but according to his estimation, the workload should never
exhaust the resources on the island.

He then visited every corner of the island. He found out that many workers,
after finishing their work, did not return the notebooks and leave the island.
Therefore, the number of notebooks in idleness increases as time passes by.

:::

To solve this problem, the governor change the rules of planning so that workers
always return the notebooks and leave the island once their work finishes.

::: tip Rules of planning version 5

1. Every worker is assigned and owns a notebook.
1. Every worker can modify the texts on their own notebook.
1. Every worker returns the notebook when he leaves the island.
1. A worker can read another notebook if he knows the owner of that notebook.
1. A worker can write on another notebook if he knows the owner of that notebook
   and has a special permission.
1. A worker should not leave the island if other workers are planned to read or
   write on his notebook in future.
1. (new) A worker should leave the island when his work is done and when nobody
   will read or write on his notebook anymore.

:::

The governor then, according to the new rules, examined his plan again. All
workers are planned to leave the island as soon as possible.

He restarted the project. This time, everything works well. After 12 months, the
encyclopedia is finished!

<a id="from-metaphor-to-mojos-ownership"></a>

## From metaphor to Mojo's ownership

Then we can come back to Mojo and see how the social model applies in Mojo. You
can do the following mapping of the terminologies:

- Worker: a variable (name).
- Notebook: a block of space on memory, a value.
- Location of notebook: The address of the corresponding memory (byte).
- Read notebook: Read the data at the address.
- Write notebook: Change the data at the address.
- Leave the island: Lifetime ends. Be destroyed.
- Assign notebook: Allocate memory.
- Return notebook: Free memory. The value is destroyed.

Then, the rule of planning can be translated into the language ownership model
in safe Mojo as follows:

::: tip Rules of ownership

1. Every variable is the owner of a value.
1. Every variable can modify their own value.
1. The value is destroyed if its owner is destroyed.
1. A variable can read another value via the owner of that value.
1. A variable can modify another value via the owner of that value under special
   permission.
1. The life time of a variable should not end if other variable will read or
   write on his value.
1. The variable will be destroyed when it is not used anymore and no other
   variable will read or write its value.

:::

These rules of ownership are checked at compile time, and they prevent the most common mistakes in memory management.
