---
title: "Lifetimes and origins in Mojo"
---

# Lifetimes and origins

> I do not fear death. I fear only you dying after me.  
> -- Yuhao Zhu, *Gate of Heaven*

Lifetime is a concept that describes how long a value (of a variable) exists in memory. It is central to the ownership model because accessing a value after it has been destroyed can lead to undefined behavior, e.g., double free, use after free, dangling pointers, etc. Recall that in Chapter [Ownership](../advanced/ownership#lifetime-of-owner-longer-than-reference), we discussed one of the ownership rules: **the lifetime of the owner must be longer than the lifetime of the reference**. This is a fundamental rule that ensures that references are always valid.

Many people think that lifetime is a complex concept, as well as how to denote
it in your code. Indeed, in Rust, lifetime annotation seems to be complex, and
failing to understand it can lead to many compiler errors. In Mojo, however, the
syntax related to lifetime is much simpler and more intuitive.

This chapter will cover the following topics:

- [The core philosophy of lifetime](#core-philosophy-of-lifetime)
- [When a lifetime starts and ends](#start-and-end-of-lifetime)
- [Object lifetime vs binding lifetime](#object-lifetime-vs-binding-lifetime)
- [How Mojo tracks the lifetime of the owner](#tracking-lifetimes-of-origins)
- [Lifetimes through chained references](#chained-lifetime)
- [Origins as parameters of a type](#parameterized-lifetime)
- [The `Origin` type and the `origin_of()` function](#origin-and-origin_of)
- [A pointer that may point to one of two owners](#manual-lifetime-management-and-annotation)
- [Return a reference with several origins](#lifetimes-in-returns-of-functions)
- [Origins of string views](#origins-of-string-views)
- [Origins of iterators](#origins-of-iterators)
- [Return a pointer instead of a reference](#lifetime-in-functions-ref-vs-pointer)
- [Lifetime annotation in Mojo and Rust](#lifetime-annotation-mojo-vs-rust)

::: warning Future changes expected

The lifetime system in Mojo is still evolving. The syntax and semantics
described in this document are subject to change in future versions of Mojo.

:::

## Core philosophy of lifetime

The core philosophy of the lifetime system of Mojo is that **the lifetime of a safe pointer or reference (alias) shall not be longer than the lifetime of the variable it points to** ([which is exactly the third ownership rule](../advanced/ownership#lifetime-of-owner-longer-than-reference)). In other words, **the owner of a value must outlive all the borrowers of that value**.

To start with, let's first discuss the start and the end of a lifetime.

## Start and end of lifetime

The lifetime of a variable is the period during which its value is valid and can be safely accessed (directly or indirectly). In Mojo, the lifetime of a variable starts when it is declared and initialized, and ends when its ownership is transferred out, or when it and all its references are used for the last time. Let's illustrate the scenarios with an example. Consider the following code:

```mojo
# src/advanced/lifetimes/lifetime_scenarios.mojo
def main():
    var a: List[Int] = [1, 2, 3]
    var x = String("I am a string.")

    ref b = a
    ref y = x
    var c = Pointer(to=a)
    var z = Pointer(to=x)

    print("0-th element of `a` via `b`:", b[0])
    print("1-st element of `a` via `c`:", c[][1])

    var d = a^

    for i in range(0, 3):
        var e = d[i]
        print("Idx", i, "of `d` is:", e)

    x += " and I am modified."
    print(y)
    print(z[])

    print("The end of the example.")
```

```output mojo
0-th element of `a` via `b`: 1
1-st element of `a` via `c`: 2
Idx 0 of `d` is: 1
Idx 1 of `d` is: 2
Idx 2 of `d` is: 3
I am a string. and I am modified.
I am a string. and I am modified.
The end of the example.
```

We can see that:

1. `a` and `x` are variables that own their values.
1. `b` and `y` are references to `a` and `x` respectively, while `c` and `z` are safe pointers to `a` and `x` respectively.
1. `a` transfers the ownership of the value to `d` using the `^` operator.
1. `i` is a loop variable that is used to iterate over the elements of `d`, with
   values `0`, `1`, and `2`.
1. `e` is a variable that holds the value of the `i`-th element of `d` in the
   scope of the loop.
1. `x` is modified by appending a string to it, and `y` and `z` are used to
   print the modified value.

Now, let's analyze the lifetime of each variable in this code. The lifetime of a variable is determined by when it is created and when it is destroyed. As mentioned above, a variable's lifetime starts when it is initialized (assigned a value) and ends when its ownership is transferred out, or when all its references (and itself) are used for the last time. The following table summarizes the start and end of lifetime for each variable in the code:

| Name | Stage  | Lifetime starts or ends after     | Type      | Code                                        |
| ---- | ------ | --------------------------------- | --------- | ------------------------------------------- |
| `a`  | Starts | Initialization (assigned a value) | Owner     | `var a: List[Int] = [1, 2, 3]`              |
| `b`  | Starts | Initialization                    | Reference | `ref b = a`                                 |
| `x`  | Starts | Initialization (assigned a value) | Owner     | `var x = String("I am a string.")`          |
| `y`  | Starts | Initialization                    | Reference | `ref y = x`                                 |
| `c`  | Starts | Initialization                    | Pointer   | `var c = Pointer(to=a)`                     |
| `z`  | Starts | Initialization                    | Pointer   | `var z = Pointer(to=x)`                     |
| `b`  | Ends   | Last used                         | -         | `print("0-th element of a via b:", b[0])`   |
| `c`  | Ends   | Last used                         | -         | `print("1-st element of a via c:", c[][1])` |
| `d`  | Starts | When ownership is transferred in  | Owner     | `var d = a^`                                |
| `a`  | Ends   | When ownership is transferred out | -         | `var d = a^`                                |
| `i`  | Starts | When the loop starts              | Owner     | `for i in range(0, 3):`                     |
| `e`  | Starts | Initialization (each loop)        | Owner     | `var e = d[i]`                              |
| `d`  | Ends   | Last used (in the last loop)      | -         | `var e = d[i]`                              |
| `e`  | Ends   | Last used (in each loop)          | -         | `print("Idx", i, "of d is:", e)`            |
| `i`  | Ends   | Last used (in the last loop)      | -         | `print("Idx", i, "of d is:", e)`            |
| `y`  | Ends   | Last used                         | -         | `print(y)`                                  |
| `z`  | Ends   | Last used                         | -         | `print(z[])`                                |
| `x`  | Ends   | Last used via pointer `z`         | Owner     | `print(z[])`                                |

Note that, although the name `x` last appears in the line `x += " and I am modified."`, it is not destroyed until `print(z[])` because `z` is pointing to it. The lifetime of `x` is extended until all its references are used for the last time. After `print(z[])`, `x` is immediately destroyed, and so is the pointer `z`.

We will use comments to denote the start and end of lifetime in the above code.

```mojo
# src/advanced/lifetimes/lifetime_scenarios_with_comments.mojo
def main():
    var a: List[Int] = [1, 2, 3]  # Lifetime of `a` starts here
    var x = String("I am a string.")  # Lifetime of `x` starts here

    ref b = a  # Lifetime of `b` starts here, sharing `a`
    ref y = x  # Lifetime of `y` starts here, sharing `x`
    var c = Pointer(to=a)  # Lifetime of `c` starts here, pointing to `a`
    var z = Pointer(to=x)  # Lifetime of `z` starts here, pointing to `x`

    print(
        "0-th element of `a` via `b`:", b[0]
    )  # Lifetime of `b` ends here, last used
    print(
        "1-st element of `a` via `c`:", c[][1]
    )  # Lifetime of `c` ends here, last used

    var d = a^  # Lifetime of `d` starts here, transferring ownership from `a`
    # Lifetime of `a` ends here, ownership transferred to `d`

    for i in range(0, 3):  # Lifetime of `i` starts here
        var e = d[i]  # Lifetime of `e` starts here, each loop iteration
        print(
            "Idx", i, "of `d` is:", e
        )  # Lifetime of `e` ends here, last used

    x += " and I am modified."
    print(y)  # Lifetime of `y` ends here, last used
    print(z[])  # Lifetime of `z` ends here, last used
    # Lifetime of `x` ends here, last used via `z`

    print("The end of the example.")
```

Recall that Mojo destroys a variable right after its last use (see Section [A value is destroyed when its owner is dead](../advanced/ownership#a-value-is-destroyed-when-its-owner-is-dead)). The term "last use" does not refer to where the name last appears in the code. A use via a reference or a safe pointer also counts.

::: background Why Mojo destroys values at their last use

Mojo made this choice before its first public release in May 2023. The [changelog of April 2023](https://mojolang.org/releases/2023-04/), which introduced destructors, says that they run "as soon as possible" after the last use of a value, so they are "not suitable for use in C++-style RAII patterns (use the `with` statement for that […])". In other words, if you need something to happen at a fixed point, such as closing a file or releasing a lock, use `with`, as you would in Python.

The reasons are in the design document [Value ownership design for Mojo](https://github.com/modular/modular/blob/main/Mojo/proposals/value-ownership.md), written in January 2023. It asked where a local variable should be destroyed, and listed two options: "End of scope, ala C++ (and I think Rust)", or "After last use, ala Swift and Val". It chose the second one: "It reduces memory use, and I haven't seen it cause problems in practice". It also gave a reason that has to do with ownership: "you want (e.g.) immutable borrows to die early so you can form mutable borrows in other statements." The document admitted the cost, too: early destruction "could be surprising to C++ programmers". Its answer was Python's `with` statement. A later note in the document says that the idea "was pushed forward during implementation to the 'ASAP' model that Mojo uses."

The Modular blog post [Mojo vs. Rust: is Mojo faster than Rust?](https://www.modular.com/blog/mojo-vs-rust-is-mojo-faster-than-rust) by Jack Clayton (February 2024) shows the practical side. In AI work, "freeing an object early can mean deallocating a GPU tensor earlier, therefore fitting a larger model in GPU RAM."

:::

## Object lifetime vs binding lifetime

I believe that, if you understand the previous example, you already have some basic understanding of the concept of lifetime. Now, let's discuss the two types of lifetime: Object lifetime and binding lifetime.

- **Object lifetime** refers to the period during which the value of a variable is created and destroyed in memory. It is determined by when the variable is initialized and when it is used for the last time.
- **Binding lifetime** refers to the period during which a variable binding (name, reference, or pointer) is valid. It lasts from the creation of the binding to its last use.

In short, the object lifetime is about the value, while the binding lifetime is
about how we access the value.

Most memory issues happen when the object lifetime **mismatches** the binding lifetime. For example, if you have a reference that is still alive (binding lifetime) but the object has been destroyed (object lifetime), then you will have a dangling reference, which can lead to undefined behavior if you try to access it. Consider a `String` object with the name `a` that is created at time t3 and destroyed at time t7. We also have some references `b`, `c`, `d`, and `e` to `a` that are created at different times and used at different times. The timeline of the object lifetime and the binding lifetime can be illustrated as follows:

```txt
t1: reference `b` to `a` is created
t2: reference `b` is used
t3: String object is created, with the name `a`
t4: reference `c` to `a` is created
t5: reference `c` is used
t6: reference `d` to `a` is created
t7: String object is destroyed
t8: reference `e` to `a` is created
t9: reference `d` is used
t10: reference `e` is used

time →   t1  t2  t3  t4  t5  t6  t7  t8  t9  t10
object           └───────────────┘
a                └───────────────┘
b        └───┘
c                    └───┘
d                            └───────────┘
e                                    └───────┘
```

In this timeline, we can see an object lifetime: a String object with the name `a` is created at time t3 and destroyed at time t7. We also have some binding lifetimes: `b` is created at time t1 and used at time t2, `c` is created at time t4 and used at time t5, `d` is created at time t6 and used at time t9, and `e` is created at time t8 and used at time t10. (Of course, the variable name `a` is also a binding, but we can ignore it for simplicity.)

Here, we can see some mismatches between the object lifetime and the binding
lifetime:

1. The binding `b` is created and used before the object `a` is created. This means that `b` is accessing or storing a memory address that has not been allocated yet, which can lead to undefined behavior if you try to access it. This is a case of **use before initialization**.
1. The binding `c` is created after the object `a` is created, but it is used
   before the object `a` is destroyed. This means that `c` is valid and can
   access the value of `a`, which is fine.
1. The binding `d` is created after the object `a` is created, but it is used
   after the object `a` is destroyed. This means that `d` is a dangling
   reference, which can lead to undefined behavior if you try to access it. This
   is a case of **use after free**.
1. The binding `e` is created after the object `a` is destroyed, which means
   that it is also a dangling reference, and it can lead to undefined behavior
   if you try to access it. This is another case of **use after free**.

To be safe, we should ensure that the object lifetime always **covers** the
binding lifetime. This is also the philosophy of the lifetime system of Mojo:
The owner of a value must outlive all the borrowers of that value. In other
words, the object lifetime must last longer than the binding lifetime.

As long as you are using **Safe Mojo**, the compiler will always track the object lifetime and the binding lifetime, and it will ensure that the object lifetime always covers the binding lifetime. If a binding is used after the last use of the owner, Mojo simply keeps the owner alive longer. A compilation error is raised only when this is impossible, e.g., when the ownership of the owner has already been transferred out with `^`.

---

For Pythonistas and many other programmers, we often implicitly assume that the
object lifetime is the same as the binding lifetime, since we seldom need to
manually manage the memory. For other programmers who have experience with
C/C++, they may be more aware of the difference between the two types of
lifetime, since they need to manually manage memory. No matter which type of
programmers you are, it is important to understand the difference between object
lifetime and binding lifetime, because it can help you to better understand why
Mojo's lifetime system is designed the way it is, and how to use it effectively
in your code.

## Tracking lifetimes of origins

How does Mojo ensure, in the first example of this chapter, that the lifetime of `x` is extended until all its references are used for the last time? The answer is **to track the lifetime of the original owner in its references and safe pointers**.

When you create a reference or a safe pointer to a variable, the reference will
carry a piece of information on "who is the **original** owner variable" as a
parameter. Let's say the owner variable is `a`, and you create several
references, e.g., `b`, `c`, `d`, etc, to it. Then all these references will
carry the information that `a` is the **original** owner of the value.

During compilation, Mojo will do these steps:

1. It first finds out all the variables that contain information on `a`.
1. It then finds out the location where these references, as well as the owner
   variable `a`, are last used in your code.
1. It extends the lifetime of the owner variable `a` until this location, and
   immediately destroys it after this line.

This way, Mojo ensures that the owner variable `a` is always valid when its references are used, and it will not be destroyed until all its references are used for the last time. If the owner variable `a` is **manually destroyed** (transferring the ownership out) before this location, a compilation error will be raised. For example, if you transfer the ownership with `var d = a^` and then use the pointer `c` to `a` with `print(c[])`, the compiler reports `use of uninitialized value 'a'` at `c[]`.

## Chained lifetime

We have discussed chained references in Chapter [References and pointers](../advanced/references#chained-references). We can extend this chaining rule to lifetime as well.

In Mojo, the lifetime of a variable can be chained through references. For example, if you have a reference `b` to a variable `a`, and then you create another reference `c` to `b`, then `c` will contain the information on the lifetime (as well as the **mutability**) of the original owner `a`. This means that `c` can only be used as long as `a` is valid.

Let's illustrate this with an example:

```mojo
# src/advanced/lifetimes/chained_lifetime.mojo

def main():
    var a = String("I am owned by `a`")
    ref b = a
    ref c = b
    var d = Pointer(to=c)
    var e = Pointer[T=String, origin = origin_of(a)](to=a)
    print("`a`:", a, "at", String(Pointer(to=a)))
    print("`b`:", b, "at", String(Pointer(to=b)))
    print("`c`:", c, "at", String(Pointer(to=c)))
    print("`d[]`:", d[], "at", String(Pointer(to=d[])))
    print("`e[]`:", e[], "at", String(Pointer(to=e[])))
```

```output mojo
`a`: I am owned by `a` at 0x16dc281b0
`b`: I am owned by `a` at 0x16dc281b0
`c`: I am owned by `a` at 0x16dc281b0
`d[]`: I am owned by `a` at 0x16dc281b0
`e[]`: I am owned by `a` at 0x16dc281b0
```

Because `b`, `c`, `d`, and `e` are all references or safe pointers to `a`, they all contain the information on the original owner `a`. This means that Mojo compiler will extend the lifetime of `a` until all these references are used for the last time.

In the VS Code editor, you can hover over the variables to see their lifetime
information:

| Variable | Information displayed at hover                    |
| -------- | ------------------------------------------------- |
| `a`      | `(variable) var a: String`                        |
| `b`      | `(variable) var b: ref[a] String`                 |
| `c`      | `(variable) var c: ref[a] String`                 |
| `d`      | `(variable) var d: Pointer[String, origin_of(a)]` |
| `e`      | `(variable) var e: Pointer[String, origin_of(a)]` |

Here, the `[a]` in `ref[a] String` means that the values of `b` and `c` are originally owned by `a`.

`Pointer[String, origin_of(a)]` means that the pointer instance `d` carries the information on the origin as a **parameter**. Note that the hover text shows the origin (the variable that owns the value) of a reference in the short form `[a]`, and the origin of a pointer in the full form `origin_of(a)`. Both mean that the origin is the variable `a`.

## Parameterized lifetime

You can see from the previous section that, when you look at the type information of the pointer variable `d`, it is `Pointer[String, origin_of(a)]`. This means that the pointer variable `d` carries the information on the original owner `a` as a **parameter**.

This way of tracking the original owner of a value as a parameter of the child
types is called **parameterized lifetime**.

Let's look at an example:

```mojo
var a = String("Hello, Python!")
var b = String("Hello, Mojo!")
var c = Pointer[T=String, origin = origin_of(a)](to=a)
var d = Pointer[T=String, origin = origin_of(b)](to=b)
```

You can think of what happens in the Mojo compiler as follows:

- First, the compiler puts the parameters into the types. You can imagine that the variable `c` is now of the type `Pointer_String_Origin_a`, and the variable `d` is of a type `Pointer_String_Origin_b`.
- Then, the compiler will check the ownership rules. It knows that `c` is bound
  to the original owner `a`, and `d` is bound to the original owner `b`. It will
  ensure that the lifetime of `c` is not longer than `a`, and the lifetime of
  `d` is not longer than `b`.

Note that, although `c` and `d` are both "a safe pointer to a string type", they
are actually different types in Mojo because the lifetime information of them
differs. So the following code will not compile:

```mojo
# src/advanced/lifetimes/copy_values_of_different_origins.mojo
# This will not compile


def main():
    var a = String("Hello, Python!")
    var b = String("Hello, Mojo!")
    var c = Pointer[T=String, origin = origin_of(a)](to=a)
    var d = Pointer[T=String, origin = origin_of(b)](to=b)
    c = d
```

You will receive an error message like this:

```console
error: cannot implicitly convert 'Pointer[String, origin_of(b)]' value to 'Pointer[String, origin_of(a)]'
    c = d
        ^
```

Parameterized lifetime is a powerful feature that allows the compiler to track
the lifetime of variables and their references more precisely, ensuring memory
safety while providing flexibility in how you manage lifetimes in your code.
However, it may also require you to be more **aware of** the lifetime of your
variables and their references. You should not be surprised if you see some
compilation errors related to lifetime when you first start using Mojo,
especially when you are trying to copy or assign values of different origins.
With practice, you will get used to it and learn how to manage lifetimes
effectively in your code.

<a id="origin-and-origin_of"></a>

## `Origin` and `origin_of()`

In Section [Chained lifetime](#chained-lifetime), the pointer `d` is of the type `Pointer[String, origin_of(a)]`. We can see there are two items in the square brackets: `String` and `origin_of(a)`.

- `String` is the type of the value it points to.
- `origin_of(a)` is the **origin** of the value. It names `a`, the original owner of the value, which is where the value originates from.

If you investigate how the `Pointer` type is defined in Mojo's standard library,
you will find that it is defined as follows:

```mojo
# Mojo standard library
# https://github.com/modular/modular/blob/main/Mojo/stdlib/std/memory/pointer.mojo

struct Pointer[
    mut: Bool, //,
    T: AnyType,
    origin: Origin[mut=mut],
    *,
    address_space: AddressSpace = .generic,
](Comparable, ImplicitlyCopyable, Intable, Writable, ...):
    ...
```

Matched by the position of the parameters, we can see that `origin_of(a)` in `Pointer[String, origin_of(a)]` corresponds to the parameter `origin`. (The parameter `mut` comes before `//`, so it is inferred and does not take a position. The `*` makes `address_space` a keyword-only parameter, as in a Python signature.)

What is this `origin` parameter, which is of the type `Origin[mut=mut]`?

Well, it is a type in the standard library that carries the information on two things:

1. The owner of the value, in other words, the ultimate object where the value
   originates from.
1. The mutability of the value.

The `origin` parameter can be automatically **inferred** by the compiler when
you create a pointer. You can also explicitly **specify** it when you create a
pointer. In other words, you can define the origin of a pointer a specific
owner.

To do this, you need to use the `origin_of()` function. This function takes the owner variable(s) as arguments and returns an `Origin` object that contains the information on the original owner(s) of the value. Then, you can pass this `Origin` object as the `origin` parameter in the square brackets, e.g., `Pointer[Int, origin_of(a, b)](to=a)`. Note that `origin_of()` works at compile time: it does not run or evaluate its argument, but only looks at which variable(s) the argument names. See the following examples:

```mojo
var d = Pointer(to=c)
# The compiler will automatically infer the origin of `d` as `a`

var e = Pointer[T=String, origin=origin_of(a)](to=a)
# You manually specify that the origin of the variable `e` is the variable `a`
# by using the `origin_of()` function
```

::: background Why it is called an origin, not a lifetime

Until Mojo v24.6 (December 2024), the type `Origin` was called `Lifetime`, and `origin_of()` was called `__lifetime_of()`. The name came from Rust. In the words of the proposal [Resyntaxing argument conventions and References](https://github.com/modular/modular/blob/main/Mojo/proposals/resyntaxing-arg-conventions-and-refs.md), "We chose the word 'Lifetime' for this concept following Rust's lead when the feature was being prototyped."

The same proposal explains why the name did not fit. The lifetime of a value is the stretch of code in which it can be used, and it can have holes: a variable can be destroyed after its last use and get a new value later. Moreover, because of ASAP destruction, the references to a value change where Mojo destroys it. What the parameter really records is where a reference might point, its "provenance". The proposal chose **`Origin`**, "a short and specific word that we can define in a uniquely-Mojo way", after weighing `Memory`, `Region`, `Target`, and `Provenance`, the last of which it found "verbose and technical".

The [v24.6 changelog](https://mojolang.org/releases/v0.24.6/) sums it up in one sentence: the new name makes clear that these parameters "indicate where a reference is derived from, not the more complicated notion of where a variable is initialized and destroyed." The operator `__origin_of()` became the function `origin_of()` in v0.25.7. This is why this chapter needs both words: the lifetime is how long a value lives, and the origin is where a reference comes from.

:::

## Manual lifetime management and annotation

Mojo will automatically track the lifetime of variables and their references, as
we discussed above. However, there are cases where you may want to manually
manage the lifetime of a variable, especially when a pointer may point to either
an owner `a` or an owner `b`.

Let's illustrate this with an example: The user is asked to input two integers,
then the program will create a pointer that points to the smaller of the two
integers (the if-statement), finally, the program will print the values of the
two integers and the smaller one.

Since the type of `c` must contain an origin, and `c` points to `a` in the first branch, you may immediately come to the following code:

```mojo
# src/advanced/lifetimes/combined_lifetime_wrong.mojo
# This code will not compile
def main() raises:
    var a: Int = Int(input("Type the first integer `a`: "))
    var b: Int = Int(input("Type the second integer `b`: "))
    var c: Pointer[Int, origin_of(a)]

    if a < b:
        c = Pointer(to=a)
    else:
        c = Pointer(to=b)

    print(
        "The first integer you give is", a, "at address", String(Pointer(to=a))
    )
    print(
        "The second integer you give is", b, "at address", String(Pointer(to=b))
    )
    print("The smaller of the two integers is", c[], "at address", String(c))
```

If you try to compile this code, you will see the following error message:

```console
error: cannot implicitly convert 'Pointer[Int, origin_of(b)]' value to 'Pointer[Int, origin_of(a)]'
        c = Pointer(to=b)
            ~~~~~~~^~~~~~
```

If you leave out the origin and write only `var c: Pointer[Int]`, the compiler stops even earlier, with `'Pointer' failed to infer parameter 'origin'`.

Alas! Why does this error happen? Let's analyze the case carefully:

What we initially hope is that the Mojo compiler can automatically infer the
lifetime of `c` based on the branches of the `if` statement, so that,

- If `a` is smaller than `b`, then `c` should point to `a` and record the original owner of the value as `a`. `a` should live as long as `c` is alive (the last line of the code).
- If `b` is smaller than `a`, then `c` should point to `b` and record the original owner of the value as `b`. `b` should live as long as `c` is alive (the last line of the code).

However, the Mojo compiler cannot know in advance which branch of the `if`
statement will be executed at runtime. So, it **cannot automatically infer** the
lifetime of `c` based on something that will happen in the future.

As a programmer, you cannot make any assumption on which branch will be executed by users, either. This is like a situation called Schrödinger's cat: The final state of `c` is unknown until the `if` statement is executed by users in the future.

Then, how can we fix this error?

The answer is quite simple: **to prepare for both cases together**. Since we do
not know which branch will be executed, we just assume that both branches will
be executed. We tie the lifetime of `c` to both `a` and `b`, so that Mojo
compiler will extend the lifetime of both `a` and `b` to be as long as `c` is
alive.

To do this, we can use the `origin_of()` function. This function returns an object (of `Origin` type) that records the original owner(s). Then you can pass this object as the `origin` parameter of the `Pointer` type. Let's rewrite the code as follows:

```mojo
# src/advanced/lifetimes/combined_lifetime.mojo
def main() raises:
    var a: Int = Int(input("Type the first integer `a`: "))
    var b: Int = Int(input("Type the second integer `b`: "))
    var c: Pointer[Int, origin = origin_of(a, b)]

    if a < b:
        c = Pointer[Int, origin = origin_of(a, b)](to=a)
    else:
        c = Pointer[Int, origin = origin_of(a, b)](to=b)

    print(
        "The first integer you give is", a, "at address", String(Pointer(to=a))
    )
    print(
        "The second integer you give is", b, "at address", String(Pointer(to=b))
    )
    print("The smaller of the two integers is", c[], "at address", String(c))
```

```output mojo
Type the first integer `a`: -10
Type the second integer `b`: 10
The first integer you give is -10 at address 0x16d619af0
The second integer you give is 10 at address 0x16d619af8
The smaller of the two integers is -10 at address 0x16d619af0
```

In this code, we explicitly specify the original owner of the value that `c`
points to as `origin_of(a, b)`. This means that the lifetime of `c` is tied to
both `a` and `b`. Mojo compiler will then ensure that both `a` and `b` are alive
as long as `c` is alive.

This solution may not be the most efficient one, because both `a` and `b` are kept alive until the last use of `c`, even though `c` points to only one of them. However, it is the safest. In the output above, we typed `-10` and `10`.

If we input `20` and `2`, we will see the following output:

```console
Type the first integer `a`: 20
Type the second integer `b`: 2
The first integer you give is 20 at address 0x16b449af0
The second integer you give is 2 at address 0x16b449af8
The smaller of the two integers is 2 at address 0x16b449af8
```

The output is as expected, we always get the smaller of the two integers, the
pointer `c` points to the address of the smaller one, and the owner is alive
until the last line of the code.

---

Let's see another example. We ask the user to input two words (strings), then
the program will print the shorter one. The code is as follows:

```mojo
# src/advanced/lifetimes/combined_lifetime_string.mojo
def main() raises:
    var a: String = input("Type the first word `a`: ")
    var b: String = input("Type the second word `b`: ")
    var c: Pointer[String, origin = origin_of(a, b)]

    if a.byte_length() < b.byte_length():
        c = Pointer[String, origin = origin_of(a, b)](to=a)
    else:
        c = Pointer[String, origin = origin_of(a, b)](to=b)

    print("The first word you give is", a, "at address", String(Pointer(to=a)))
    print("The second word you give is", b, "at address", String(Pointer(to=b)))
    print("The shorter of the two words is", c[], "at address", String(c))
```

```output mojo
Type the first word `a`: beautiful
Type the second word `b`: pretty
The first word you give is beautiful at address 0x16dab5ad0
The second word you give is pretty at address 0x16dab5ae8
The shorter of the two words is pretty at address 0x16dab5ae8
```

The code is similar to the previous one, except that we use the `String` type instead of the `Int` type. In the output above, we typed `beautiful` and `pretty`.

You can see that the output is as expected: The pointer `c` points to the
address of the shorter word (in this case, variable `b`), even though which word
is shorter is only determined at runtime. By using `origin_of(a, b)`, we tell
the compiler that the pointer `c` may point to either `a` or `b`, so that both
`a` and `b` are alive until the last line of the code.

In case we input `Mojo` and `Python`, we will see the following output:

```console
Type the first word `a`: Mojo
Type the second word `b`: Python
The first word you give is Mojo at address 0x16b881ad0
The second word you give is Python at address 0x16b881ae8
The shorter of the two words is Mojo at address 0x16b881ad0
```

The output is still as expected: The pointer `c` points to the address of the
shorter word (in this case, variable `a`).

## Lifetimes in returns of functions

In the previous example, we create a pointer `c` in the local scope of the `main()` function that may point to either `a` or `b`. Although it works, it is somewhat tedious to write the type `Pointer[Int, origin = origin_of(a, b)]` by hand. (In the assignments, you can also write just `c = Pointer(to=a)`, because the compiler converts the origin `origin_of(a)` to the wider `origin_of(a, b)`. However, the declaration of `c` still needs both owners.)

Mojo provides an alternative way, yet more concise and elegant, to achieve the same goal: Encapsulate the logic in a function that returns a reference (instead of a pointer) by use of the `ref` keyword.

We have already discussed returning references in the previous chapter [References and pointers](../advanced/references). Recall that, when you return a reference from a function, the syntax is as follows:

```mojo
def function_name(arg: TypeOfArg, ...) -> ref[arg] TypeOfReturn:
```

The `ref[arg] TypeOfReturn` means that the returned reference will carry the information on the argument `arg` as the original owner of the value.

In this chapter, we further extend this syntax to support multiple arguments as the original owners of the returned reference. For example, `ref[a, b] TypeOfReturn` means that the returned reference may point to either argument `a` or argument `b`, and it will carry the information on both `a` and `b` as the possible origins.

Thus, the previous example can be rewritten, by adding an auxiliary function `shorter()`, as follows:

```mojo
# src/advanced/lifetimes/lifetime_function_ref.mojo
def shorter(a: String, b: String) -> ref[a, b] String:
    if a.byte_length() < b.byte_length():
        return a
    else:
        return b


def main() raises:
    var a: String = String("beautiful")
    var b: String = String("pretty")

    ref c = shorter(a, b)

    print(
        String('The first word you give is "{}" at address {}').format(
            a, String(Pointer(to=a))
        )
    )
    print(
        String('The second word you give is "{}" at address {}').format(
            b, String(Pointer(to=b))
        )
    )
    print(
        String('The shorter of the two words is "{}" at address {}').format(
            c, String(Pointer(to=c))
        )
    )
```

```output mojo
The first word you give is "beautiful" at address 0x16d546c80
The second word you give is "pretty" at address 0x16d546c98
The shorter of the two words is "pretty" at address 0x16d546c98
```

In this code, we use `ref[a, b] String` as the return type of the function `shorter()`. To be more specific:

- `ref` means that the return is a **referenced value** but not an
  **owned value**.
- `String` is the type of the returned value.
- `[a, b]` is a parameterization that indicates the reference is tied to the lifetime and mutability of both the arguments `a` and `b` (the origins). `[a, b]` is a shortcut for `[origin_of(a, b)]`, which is the complete syntax to indicate that the lifetime and mutability of the reference originate from the arguments `a` and `b`. Such a combined origin is mutable only if all its parts are mutable. Here, both arguments are immutable, so the returned reference is immutable.

In this way, the returned value can either be a reference to `a` or be a
reference to `b`, so Mojo compiler will ensure that both `a` and `b` are alive
as long as the returned reference is alive.

Later in the `main()` function, we use `ref c = shorter(a, b)` to let `c` hold the returned reference from the function `shorter()`. The lifetime of `c` is then tied to the lifetime of both `a` and `b`, so both `a` and `b` will be alive until `c` is used for the last time in the last line of the code.

::: warning Note on `ref c = shorter(a, b)`

Note that we use `ref c = shorter(a, b)` instead of `var c = shorter(a, b)`.
This is because the return type of the function `shorter()` is a reference, so
we need to use `ref` to declare `c` as a reference too. If we use
`var c = shorter(a, b)`, then an **implicit copy** will be made and `c` will be
an owned value instead of a reference, which is not what we want.

:::

## Origins of string views

Now that we know what an origin is, we can go back to a type that we met much
earlier, in Chapter
[Data type - string](../basic/string#string-stringspan-and-staticstring): the `StringSpan`.

Recall that a `StringSpan` does not own its characters. It only looks at
characters that some other variable owns. That is exactly the situation the
origin system was built for. A `StringSpan` carries an origin that says which
variable its characters belong to, and the compiler uses that origin to make
sure that the view never outlives its owner.

Most of the time you never write the origin down, because the compiler works it
out for you. In Chapter [Data type - string](../basic/string), every example we wrote simply
said `StringSpan`, and everything compiled. The origin was there all along,
quietly inferred.

You will notice it, however, as soon as you try to do something unsound. In the
following code, we try to return a view of a local variable, and we claim that
the result is a `StaticString`, that is, a view of something that lives for the
whole run of the program:

```mojo
def dangling() -> StaticString:
    var local = String("temporary")
    return StringSpan(local)     # local dies at the end of this function


def main():
    print(dangling())
```

The compiler stops us. The message is long, and the following lines are the ones that matter:

```console
error: invalid call to '__init__': lacking evidence to prove correctness
    return StringSpan(local)     # local dies at the end of this function
           ~~~~~~~~~~^~~~~~~
...
note: constraint declared here needs evidence for 'identical(origin_of(local["bytes"]), ImmStaticOrigin) and identical(origin_of(local["bytes"]), ImmStaticOrigin)': ...
```

Read the note slowly, because it tells us two useful things at once.

First, `StringSpan(local)` has the origin `origin_of(local["bytes"])`. This is the origin being inferred: the compiler knows that this view belongs to the bytes inside `local`, and it has written that fact into the type without us asking. Since v1.3.0, this is an interior origin, a part of `local` rather than the whole variable, see Section [What interior origins buy you](../advanced/references#what-interior-origins-buy-you).

Second, `StaticString` is just a nickname for `StringSpan[ImmStaticOrigin]`, that is, a string span whose origin is the whole program. So our function promised a view that lives forever, and we tried to hand it a view that dies at the end of the function. The compiler cannot prove that the two origins are identical, and the conversion is refused.

The right way to write such a function is to tie the origin of the result to the
origin of the argument, so that the caller's own variable is what keeps the
result alive:

```mojo
# src/basic/string/string_first_word.mojo
def first_word(text: StringSpan) -> StringSpan[text.origin]:
    if case .some(idx) = text.find(" "):
        return text[byte=0:idx]
    return text

def main():
    var sentence = String("Mojo is a fast language")
    print(first_word(sentence))
    print(first_word("hello world"))
    print(first_word("Mojo"))
```

Note that `text.find(" ")` returns an `Optional[Int]`: the index of the first space, or nothing if there is no space. The line `if case .some(idx) = ...` takes the index out when there is one, see Chapter [Pattern matching](../basic/matching). Before v1.3.0, `find()` returned `-1` when nothing was found, as it does in Python.

The return type `StringSpan[text.origin]` says: "whatever this view is looking at, it is the same thing that `text` is looking at". It is the same idea as the `ref[a, b]` syntax that we saw above, written for a view type instead of for a reference. Note that `text.origin` is the origin of the characters that `text` looks at, not the origin of the argument `text` itself. Thus, do not write `StringSpan[origin_of(text)]` here.

When the caller passes `sentence`, the result borrows from `sentence`. When the
caller passes a string literal, the result borrows from the compiled program. In
both cases the compiler knows exactly how long the answer is allowed to live,
and not a single character was copied to produce it.

## Origins of iterators

In Chapter [Your own structs in `for` and `with`](../basic/iteration#iterables-and-iterators), we built a warehouse and a conveyor belt. The belt copied each product twice: once when `__iter__()` copied the list, and once when `__next__()` gave us the product. With origins, we can write a conveyor belt that does not copy anything:

::: code-group

```mojo
# src/advanced/lifetimes/conveyor_belt.mojo
@fieldwise_init
struct Warehouse:
    var products: List[String]

    def __iter__(self) -> ConveyorBelt[origin_of(self.products)]:
        return ConveyorBelt(Pointer(to=self.products), 0)


@fieldwise_init
struct ConveyorBelt[origin: Origin]:
    var products: Pointer[List[String], Self.origin]
    var index: Int

    def __next__(mut self) raises StopIteration -> ref[self.products[][0]] String:
        if self.index == len(self.products[]):
            raise StopIteration()
        self.index += 1
        return self.products[][self.index - 1]


def main():
    var warehouse = Warehouse(["tea", "coffee", "biscuits"])
    for product in warehouse:
        print(product)
```

```output mojo
tea
coffee
biscuits
```

:::

Two things have changed:

1. The belt does not own a list any more. It holds a `Pointer` to the list of the warehouse, and its parameter `origin` says who owns this list. In `__iter__()`, the origin is `origin_of(self.products)`. Thus, the compiler keeps the warehouse alive as long as the belt is running.
1. `__next__()` returns a reference to the product instead of a copy. The return type `ref[self.products[][0]] String` looks as if we read the first product. However, Mojo only uses this expression to find the origin of the products. It does not read anything, so it also works if the warehouse is empty. With this belt, you can read the products, but you cannot change them. If you write `ref self` instead of `self` in `__iter__()`, `for ref product in warehouse` can also change them.

Since the belt points to the products in the warehouse, the compiler can also protect us from a common mistake. Let's add a product while the belt is running:

```mojo fails
# src/advanced/lifetimes/conveyor_belt_append_errors.mojo (only the loop)
    for product in warehouse:
        warehouse.products.append("more biscuits")
        print(product)
```

```console
error: use of invalidated interior reference 'warehouse.products["element"]'
        print(product)
              ^
note: origin was invalidated here
        warehouse.products.append("more biscuits")
                                 ^
```

When a list grows, it may move its products to another place in the memory. Then, `product` would refer to the old place, so the compiler does not let you use it any more (see Section [What interior origins buy you](../advanced/references#what-interior-origins-buy-you)). However, the compiler only complains because we use `product` after the list has changed. If you print the product first and append afterwards, the program compiles. The loop then never ends, because there is always one more product on the belt, and the list grows until the memory is full. Please do not try it.

::: danger Do not append to a list while you loop over it

In a loop over a built-in list, the compiler does not help you at all. In Mojo v1.3.0, the following program compiles, in whatever order you write the two lines:

```mojo nocheck
def main():
    var numbers: List[Int] = [1, 2, 3, 4]
    for number in numbers:
        numbers.append(100 + number)
        print(number, end=" ")
```

It printed `0 2 3 4` on our computer. The list moved to another place when it grew, but the loop still read the old place, where the first number had already been overwritten. Thus, put the new elements into a second list, and add them after the loop.

:::

## Further reading

### Lifetime in functions: ref vs Pointer

You may now wonder whether you can also use `Pointer` as the return type of a
function, just like using `ref` as the return type. The answer is yes.

In the following example, we create a function `shorter()` that takes two
strings (words) as input, and returns a pointer to the shorter one. We then call
this function in the `main()` function. The code is as follows.

```mojo
# src/advanced/lifetimes/lifetime_function_pointer.mojo
def shorter(
    word1: String, word2: String
) -> Pointer[String, origin_of(word1, word2)]:
    if word1.byte_length() < word2.byte_length():
        return Pointer[String, origin_of(word1, word2)](to=word1)
    else:
        return Pointer[String, origin_of(word1, word2)](to=word2)


def main() raises:
    var a: String = String("beautiful")
    var b: String = String("pretty")

    var c = shorter(a, b)

    print(
        String('The first word you give is "{}" at address {}').format(
            a, String(Pointer(to=a))
        )
    )
    print(
        String('The second word you give is "{}" at address {}').format(
            b, String(Pointer(to=b))
        )
    )
    print(
        String('The shorter of the two words is "{}" at address {}').format(
            c[], String(Pointer(to=c[]))
        )
    )
```

```output mojo
The first word you give is "beautiful" at address 0x16f25ac80
The second word you give is "pretty" at address 0x16f25ac98
The shorter of the two words is "pretty" at address 0x16f25ac98
```

The code is very similar to the previous example where a reference is returned,
but this time we return a pointer instead.

One thing worth noting is that the return type of the function is
`Pointer[String, origin_of(word1, word2)]`, which means that the returned
pointer will point to either argument `word1` or `word2`. Therefore, the
lifetime of the returned pointer shall not be longer than the lifetime of the
arguments `word1` and `word2`.

We have also learned previously that the arguments `word1` and `word2` are
immutable references of the variables in the caller function `main()`. This
means that the lifetime of the arguments `word1` and `word2` is the same as the
lifetime of the variables `a` and `b` in the caller function.

Using the **chained lifetime rule**, we know that the lifetime of the returned pointer, which is assigned to `c`, should be no longer than the lifetime of either `a` or `b` in the caller function. In other words, both `a` and `b` are destroyed only after `c` is used for the last time in the caller function.

Nevertheless, compared to returning a reference, returning a pointer is more
verbose and less convenient. You need to write the `Pointer` type with the
`origin_of()` function in both the return type and the return statements.
Moreover, you need to use `c[]` to dereference the pointer when you want to
access the value.

Thus, when a function only needs to give access to a value, returning a reference is the better choice.

### Lifetime annotation: Mojo vs Rust

If you have used Rust before, you may notice that the above example is very
popular in Rust books. Usually a similar example would appear as the first
example in the chapter about lifetime.

Let's rewrite this example in Rust to see what it looks like, but firstly, an incorrect implementation that would not pass the Rust compiler:

```rust
fn shorter(word1: &String, word2: &String) -> &String {
    if word1.len() < word2.len() {
        word1
    } else {
        word2
    }
}

fn main() {
    let a: String = String::from("Beautiful");
    let b: String = String::from("Pretty");

    let c: &String = shorter(&a, &b);

    println!(r#"The first word you give is "{}" at address {:p}"#, a, &a);
    println!(r#"The second word you give is "{}" at address {:p}"#, b, &b);
    println!(r#"The shorter of the two words is "{}" at address {:p}"#, c, c);
}
```

This code will not compile in Rust. The compiler reports the following error. If you use an IDE with rust-analyzer, the same error appears after you save the file.

```console
error[E0106]: missing lifetime specifier
 --> combined_lifetime.rs:1:47
  |
1 | fn shorter(word1: &String, word2: &String) -> &String {
  |                   -------         -------     ^ expected named lifetime parameter
  |
  = help: this function's return type contains a borrowed value, but the signature does not say whether it is borrowed from `word1` or `word2`
help: consider introducing a named lifetime parameter
  |
1 | fn shorter<'a>(word1: &'a String, word2: &'a String) -> &'a String {
  |           ++++         ++                 ++             ++

error: aborting due to 1 previous error

For more information about this error, try `rustc --explain E0106`.
```

The reason is already in the error message: **the function's return type
contains a borrowed value, but the signature does not say whether it is borrowed
from `word1` or `word2`**. In Rust, you need to explicitly annotate the lifetime
in the function signature to indicate that the return value should have the same
lifetime as either argument `word1` or `word2`. The correct implementation
should look like this:

```rust
fn shorter<'a>(word1: &'a String, word2: &'a String) -> &'a String {
    ...
}
```

Here, you use the lifetime annotation `'a` in the function signature, in the type annotation of the arguments, and in the type annotation of the return value. `'a` is a formal lifetime parameter which can be any name, but it is conventionally named `'a` in Rust.

This way, you tell the Rust compiler that the lifetime of the return value is `'a`, and it is the same as the lifetime of either `word1` or `word2`. This way, the compiler can ensure that the return value will not outlive the arguments.

After this change, the code will compile successfully in Rust. The final Rust
code looks like this:

```rust
fn shorter<'a>(word1: &'a String, word2: &'a String) -> &'a String {
    if word1.len() < word2.len() {
        word1
    } else {
        word2
    }
}

fn main() {
    let a: String = String::from("beautiful");
    let b: String = String::from("pretty");

    let c: &String = shorter(&a, &b);

    println!(r#"The first word you give is "{}" at address {:p}"#, a, &a);
    println!(r#"The second word you give is "{}" at address {:p}"#, b, &b);
    println!(r#"The shorter of the two words is "{}" at address {:p}"#, c, c);
}
```

```output rust
The first word you give is "beautiful" at address 0x16b2ae8d0
The second word you give is "pretty" at address 0x16b2ae8e8
The shorter of the two words is "pretty" at address 0x16b2ae8e8
```

The output is similar to that of our Mojo code: `c` points to the address of `b`.

---

We may want to compare the design philosophy of lifetime annotation in Mojo and
Rust:

```mojo
def shorter(
    word1: String, word2: String
) -> Pointer[String, origin_of(word1, word2)]:
    ...
```

```rust
fn shorter<'a>(word1: &'a String, word2: &'a String) -> &'a String {
    ...
}
```

In **Mojo**, the origin is a parameter of the borrower's own type, that is, the type of the pointer or the reference. For example, the return type is `Pointer[String, origin_of(word1, word2)]` or `ref[word1, word2] String`, while the arguments need no annotation.

Moreover, a pointer of one origin cannot be assigned to a pointer of another origin. If you try to do so, as in Section [Parameterized lifetime](#parameterized-lifetime), the IDE shows the error while you are still editing the code.

This means that, if your code causes no warning message in the IDE, then it is highly likely that the code will pass the compiler without lifetime errors.

In **Rust**, a reference type also carries a lifetime parameter, e.g., `&'a String`. However, `'a` is an abstract name, not a variable. To say where the returned reference comes from, you declare `'a` in the function signature and attach it to the arguments as well as to the return type. The compiler then links them through the shared name `'a`.

The design philosophy of Mojo and Rust lifetime systems is different. Different
people may prefer one over the other. From my perspective, I prefer Mojo's
design for the following reasons:

1. The type of the pointer or reference names the owner variables directly, e.g., `[word1, word2]`, so the relationship between the owner and the borrower is more explicit and clear.
1. You do not need to declare an extra lifetime name, such as `'a`, and attach it to every argument.
1. The syntax is more elegant and Pythonic, since `&'a` looks quite strange.

## Next step

The next chapter, [Unsafe Mojo](../advanced/unsafe), is about pointers without a tracked origin. You can skip it on your first reading and go on with Chapter [Use Mojo in Python](../advanced/mojo4py).
