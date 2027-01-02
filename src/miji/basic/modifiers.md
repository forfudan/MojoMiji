---
description: "How a Mojo function treats its arguments, compared with Python: read-only arguments with imm, changes with mut, values of its own with var, and closures that capture variables."
---

# Functions - `imm`, `mut`, and `var`

In the last chapter, we wrote functions that look very similar to those in Python. We also saw that a function can only change your list if you write `mut`. Let's now look at this more closely. In Python, whether a function can change a variable of the caller depends on the type of the value, and you have to read the function or its documentation to be sure. In Mojo, you can see it in the first line of the function.

For this, Mojo has three keywords: `imm`, `mut`, and `var`. In this chapter, we will use them for arguments, and then for nested functions that use the variables around them. These keywords are new for Pythonistas, so take your time. If you know Rust, you can quickly scan this chapter and look at the boxes that compare the two languages.

This chapter covers the following topics:

- [Mutability of arguments](#mutability-of-arguments), with the keywords `imm`, `mut`, and `var`
- [A list as a default value](#a-list-as-a-default-value)
- [Nested functions and closures](#nested-functions-and-closures), with captured variables
- [Two notes on references](#two-notes-on-references)
- [Exercises](#exercises)

## Mutability of arguments

If an argument is mutable, it means that the function can modify the value of
the argument, i.e., the value (belonging to a variable outside the function)
that passed into the function. In Python, this mutability is determined by the
type of the value. In Mojo, however, you have more control over the mutability
of the arguments. Although there is a default behavior, you can always
explicitly define the mutability of the arguments in the function declaration.

The mutability of the arguments is defined by several keywords, namely, `imm`,
`mut`, and `var`. I will also call them "mutability modifiers" in this Miji.
Let's discuss them here one by one. Later, after we have introduced the concept
of ownership, **we will revisit these keywords** and discuss more about the
references system of Mojo in Chapter [References and pointers](../advanced/references.md).

Let's start with something that you do every day in Python: a function that changes a list. The following function adds one to each number:

::: code-group

```mojo
# src/basic/modifiers/add_one.mojo
def add_one(mut numbers: List[Int]):
    for i in range(len(numbers)):
        numbers[i] += 1


def main():
    var a: List[Int] = [1, 2, 3]
    add_one(a)
    print(a)
```

```output mojo
[2, 3, 4]
```

```python
# src/basic/modifiers/add_one.py
def add_one(numbers: list[int]):
    for i in range(len(numbers)):
        numbers[i] += 1


def main():
    a = [1, 2, 3]
    add_one(a)
    print(a)


main()
```

```output python
[2, 3, 4]
```

:::

Great, this works as you would expect. The only new thing is the word `mut` before the argument `numbers`. It allows the function to change the variable of the caller. If you leave it out, `numbers` is read-only, and you get this error:

```console
error: expression must be mutable for in-place operator destination
        numbers[i] += 1
        ~~~~~~~^~~
```

If the function calls a method that changes the list, e.g., `numbers.append(4)`, the same mistake gives you another message: `invalid use of mutating method on rvalue of type 'List[Int]'`. You have met the word "R-value" in Chapter [Literals and type inference](../basic/literal), where it was a value without an address. Here, the compiler uses it more loosely: it just means that you may read `numbers`, but not change it.

The following table shows your three choices:

| You write         | May the function change the argument? | Does the caller see the change? | Use it if the function ...                    |
| ----------------- | ------------------------------------- | ------------------------------- | --------------------------------------------- |
| nothing, or `imm` | No                                    | There is no change              | only reads the value                          |
| `mut`             | Yes                                   | Yes                             | changes the variable of the caller            |
| `var`             | Yes                                   | No                              | needs a value of its own to change or to keep |

You may think that every list argument in Python behaves as if it had `mut`. This is true as long as the function only changes the list in place. Let's see what happens if the function assigns a whole new list to the argument:

::: code-group

```mojo
# src/basic/modifiers/reset.mojo
def reset(mut numbers: List[Int]):
    numbers = [0]


def main():
    var a: List[Int] = [1, 2, 3]
    reset(a)
    print(a)
```

```output mojo
[0]
```

```python
# src/basic/modifiers/reset.py
def reset(numbers: list[int]):
    numbers = [0]


def main():
    a = [1, 2, 3]
    reset(a)
    print(a)


main()
```

```output python
[1, 2, 3]
```

:::

The results are different! In Python, the argument is another sticker on the same list. Thus, `numbers = [0]` only moves this sticker to a new list, and the list of the caller stays as it was. In Mojo, a `mut` argument is an **alias** (body double) of the variable of the caller. Thus, `numbers = [0]` puts a new value into the vault of the caller. The following two figures show the moment after this line:

```values
title: Python: `numbers` is moved to a new list

[names]
a {#a}
numbers {#n}

[heap]
{#old}
  1 | 2 | 3
{#new}
  0 {.hl}

a -> old
n -> new
```

```values
title: Mojo: `numbers` is another name of `a`, and there is only one list

[stack]
`a`, called `numbers` in `reset()`: List[Int] {#a}
  pointer {#p} | length: 1

[heap]
{#new}
  0 {.hl}

p -> new
```

### Keyword `imm`

If an argument is declared with the keyword `imm` ("immutable"), then a
read-only reference of the value is passed into the function. If we apply our
[conceptual model of variables](../basic/variables.md#conceptual-model-of-mojo-variables),
the following things will happen:

1. The argument will get the same address as the variable you passed into the
   function, so it can access the value at that address. A very small value, e.g., an `Int`, may be handed over as a copy instead, because this is just as cheap. You will not notice any difference, since you cannot change it anyway.
1. The value at the address is marked as "immutable", meaning that you cannot
   change it within the function. The value of the variable outside the function
   will thus be protected from being modified.

---

The `imm` convention is memory efficient because a big value, e.g., a long list, is never copied in the
function call. `imm` is also safe because no changes are allowed to be made on
the original address in the memory, so the variable outside the function will
not be unintentionally modified. Therefore, `imm` is the **default behavior** of
arguments in Mojo functions.

To emphasize, if you do not put any keywords before the argument, Mojo will
automatically assume that the argument is modified by the `imm` keyword. This
will generate a read-only reference of the value passed into the function.

Thus, the following two functions are thus equivalent.

::: code-group

```mojo
def foo(imm some: Int) -> None:
    print(some)

def foo(some: Int) -> None:  # default is `imm`
    print(some)
```

:::

---

Here is an example that reads the elements of a list and returns the longest one. Note that
the keyword `imm` can be omitted, as it is the default behavior of arguments.

```mojo
# src/basic/modifiers/longest_word.mojo
def longest(imm words: List[String]) -> String:
    var result = ""
    for word in words:
        if word.byte_length() > result.byte_length():
            result = word
    return result


def main():
    var a: List[String] = ["Mojo", "Miji", "is", "interesting"]
    print(longest(a))
    print(a)
```

```output mojo
interesting
[Mojo, Miji, is, interesting]
```

The following figure shows the variable `a` and the argument `words` while the program runs from top to bottom. The lines of the function are indented below the call. A blue bar means that the variable has a value of its own. A gray bar means that the name is only another name (alias) for a variable, and the dashed arrow shows for which one. Thus, there is still only one value:

```timeline
title: with `imm`, the argument `words` is another name for `a`, and the function can only read the list

`def longest(imm words: List[String])` | `a` | `words` -> `a`
var a: List[String] = ["Mojo", ...]    | #
longest(a)                             | #   | =  => skip: no copy of the list
    for word in words: ...             | #   | =  => yes: reads the list of `a`
print(a)                               | #   |    => skip: the list is still the same
```

Attempting to change the value of an `imm` argument will cause an error at
compile time. See the following example:

::: code-group

```mojo
# src/basic/modifiers/read_keyword_change.mojo
# This code will not compile
def changeit(imm some: List[Int]) -> List[Int]:
    some[0] = 100


def main():
    var a: List[Int] = [1, 2, 3, 4, 5]
    changeit(a)
```

:::

This will cause the following compilation error:

```console
error: expression must be mutable in assignment
    some[0] = 100
    ~~~~^~~
```

::: tip `^` has no effect on an `imm` argument

The transfer operator `^` (see Chapter [Copy and move](../basic/copy)) only helps when the argument takes ownership, i.e., when it is a `var` argument. If the argument only borrows the value (`imm`), there is nothing to transfer, and Mojo warns you about this:

```mojo
def show(lst: List[Int]):
    print(lst)


def main():
    var a: List[Int] = [1, 2, 3]
    show(a^)
```

```console
warning: this value is borrowed here, so the transfer has no effect and can be removed
    show(a^)
          ^
```

:::

::: details The names this keyword has had

This keyword has been renamed twice. It was `borrowed` before Mojo v24.6, then
`read`, and since **Mojo v1.0.0** it is `imm`. There were other proposals along
the way, such as `immut`.

Mojo v1.0.0 made `imm` the preferred spelling, and v1.1.0 removed `read`. Old code that uses it fails with:

```console
error: 'read' was removed; use 'imm'
```

For the history of these keywords and the reasons behind each rename, see the collapsed box "How `borrowed` and `inout` became `imm` and `mut`" in Section [Conventions of references](../advanced/references.md#conventions-of-references) of Chapter [References and pointers](../advanced/references.md).

:::

### Keyword `mut`

::: info `inout` vs `mut`

Do you know that the keyword `mut` was named as `inout` before Mojo version
24.6? The `inout` keyword has been gradually deprecated and faded out in the
Mojo programming language.

:::

The keyword `mut` allows you to pass a mutable reference of the value into the
function. In other words, the following things will happen:

1. The argument will get the same address as the variable you passed into the
   function, so it can access the value at that address.
1. The argument is marked as "mutable", meaning that you can change the value at
   the **address** of the argument within the function. Since the address of the
   argument is the same as that of the variable you passed into the function,
   this means that the value of the variable outside the function will also be
   modified.

The next figure shows what happens in the program `add_one.mojo` above. There is only one list, and it has two names as long as the function runs:

```timeline
title: with `mut`, the argument `numbers` is another name for `a`, and the function can change the list

`def add_one(mut numbers: List[Int])`  | `a` | `numbers` -> `a`
var a: List[Int] = [1, 2, 3]           | #
add_one(a)                             | #   | =  => skip: no copy of the list
    numbers[i] += 1                    | #   | =  => yes: changes the list of `a`
print(a)                               | #   |    => skip: prints [2, 3, 4]
```

If an argument is `mut`, you cannot pass the same list to another argument in the same call. For example, `extend(a, a)` does not compile for `def extend(mut a: List[Int], b: List[Int])`, because the function could change `b` without noticing it. Pass a copy instead, i.e., `extend(a, a.copy())`.

:::::: details What happens in the memory - `mut`

The following example examines the functionality of the `mut` keyword
**from the memory's perspective**, so that you can understand the concepts and
mechanics better. For this purpose, we need to import the `Pointer` class from
the `memory` module, which allows us to print the address of a variable or an
argument.

::: code-group

```mojo
# src/basic/modifiers/mut_keyword.mojo
from std.memory import Pointer


def changeit(mut a: Int8) raises:
    a = 10
    print(
        String(
            "In function call: argument `a` is of the value {} and the"
            " address {}"
        ).format(a, String(Pointer(to=a)))
    )


def main() raises:
    var x: Int8 = 5
    print(
        String(
            "Before change:    variable `x` is of the value {} and the"
            " address {}"
        ).format(x, String(Pointer(to=x)))
    )
    changeit(x)
    print(
        String(
            "After change:     variable `x` is of the value {} and the"
            " address {}"
        ).format(x, String(Pointer(to=x)))
    )
```

```output mojo
Before change:    variable `x` is of the value 5 and the address 0x16b6a8fb0
In function call: argument `a` is of the value 10 and the address 0x16b6a8fb0
After change:     variable `x` is of the value 10 and the address 0x16b6a8fb0
```

:::

Let's use a diagram to illustrate what happens in the memory when you run the
code.

First, you create variable with the name `x` and type `Int8,` and assign value
`5` to it. Mojo assigns a space in the memory, which is of 1-byte (8-bit) length
at the address `16b6a8fb0` and store the value `5` as `00000101` (binary
representation) at the address. See the following illustration.

```memory
[stack] `var x: Int8 = 5` in `main()`
Value   | | | 00000101 {.hl} | | | |
Address | 16b6a8fae | 16b6a8faf | 16b6a8fb0 | 16b6a8fb1 | 16b6a8fb2 | 16b6a8fb3
name    | | | `x`
```

Next, you pass this value into the function `changeit()` with the `mut` keyword.
Mojo will then mark argument `a` as a **mutable** reference of `x`. The argument
`a` is an alias of `x`, which means they are of the same type and has the same
address `16b6a8fb0`. See the following illustration.

```memory
[stack] `a` is passed with `mut`: it is `x` under another name
name    | | | `a`
Value   | | | 00000101 {.hl} | | | |
Address | 16b6a8fae | 16b6a8faf | 16b6a8fb0 | 16b6a8fb1 | 16b6a8fb2 | 16b6a8fb3
name    | | | `x`
```

Then, you assign a value `10` to the `a`. Since `a` is marked as **mutable**,
this re-assignment of value is allowed. The new value `00001010` (binary
representation of the integer 10) is then stored into the memory location at
address `16b6a8fb0`. Now the updated illustration of the memory goes as follows.

```memory
[stack] `a = 10` in `changeit()` changes the byte of `x`
name    | | | `a`
Value   | | | 00001010 {.hl} | | | |
Address | 16b6a8fae | 16b6a8faf | 16b6a8fb0 | 16b6a8fb1 | 16b6a8fb2 | 16b6a8fb3
name    | | | `x`
```

Finally, you go out of the function `changeit()` and back to the `main()`
function. The name `a` can no longer be used. But the value belongs to `x`, which is
still there, and it is now `10`. The final illustration of the memory is
as follows:

```memory
[stack] back in `main()`: `a` is gone, `x` is now 10
Value   | | | 00001010 {.hl} | | | |
Address | 16b6a8fae | 16b6a8faf | 16b6a8fb0 | 16b6a8fb1 | 16b6a8fb2 | 16b6a8fb3
name    | | | `x`
```

::::::

:::::: tip Compared to Rust

You can modify the value of passed-in variable at its original address if you
use `mut` keyword. It is similar to Rust's mutable reference, e.g.,
`fn foo(a: &mut i8)`. But keep in mind that the reference in Mojo is more an
alias than a safe pointer, which means a de-referencing is not needed. We will
cover this topic in detail in Chapter [Ownership](../advanced/ownership) and
[References and pointers](../advanced/references).

Let's re-write the function `changeit()` in Rust for comparison. Note that Rust also shows the change at the call, `changeit(&mut x)`, while in Mojo, you only see it in the first line of the function.

::: code-group

```rust
fn changeit(a: &mut i8) {
    *a = 10;
}

fn main() {
    let mut x: i8 = 5;
    changeit(&mut x);
    println!("x = {}", x);
}
```

```mojo
def changeit(mut a: Int8):
    a = 10

def main():
    var x: Int8 = 5
    changeit(x)
    print("x =", x)
```

:::

::::::

### Keyword `var`

The keyword `var` gives the function a value of its own, which is usually a **copy** of the value that you pass in.
The argument **owns** this value, so the function can change it. Where the value comes from depends on how you call the function:

1. If you pass a copy, e.g., `a.copy()`, there are two values at two addresses. Whatever the function does with its own value, your variable does not change.
1. If you pass `a^`, nothing is copied. The value now belongs to the argument, and you cannot use `a` any more.

::: info the very same `var` keyword

You may notice that the keyword `var` is also used to declare a variable. Yes,
they are the very same keyword. When using `var` in the function declaration, it
indicates that the argument **owns** its value, just
like that you declare a new variable in the function scope that owns its value.

Simplicity is good. That is why Mojo reuses the same keyword here.

:::

For an `Int` or a `String`, you do not need to write `.copy()`, because Mojo copies these types for you. However, recall from Chapter [Copy and move](../basic/copy) that a list is never copied silently. If you pass a list to a `var` argument, you get an error:

```mojo fails
# src/basic/modifiers/with_zero_errors.mojo
# This code will not compile
def with_zero(var numbers: List[Int]) -> List[Int]:
    numbers.append(0)
    return numbers^


def main():
    var a: List[Int] = [1, 2, 3]
    var b = with_zero(a)
    print(a, b)
```

```console
error: value of type 'List[Int]' cannot be implicitly copied, it does not conform to 'ImplicitlyCopyable'
    var b = with_zero(a)
                      ^
```

You have to decide what you want. Either you give the function a copy and keep your list, or you give your list away with `^`:

```mojo
# src/basic/modifiers/with_zero.mojo
def with_zero(var numbers: List[Int]) -> List[Int]:
    numbers.append(0)
    return numbers^


def main():
    var a: List[Int] = [1, 2, 3]
    var b = with_zero(a.copy())  # Give a copy and keep `a`
    print(a, b)
    var c = with_zero(a^)  # Give `a` away
    print(c)
```

```output mojo
[1, 2, 3] [1, 2, 3, 0]
[1, 2, 3, 0]
```

In the second call, the list is handed over without a copy. However, you cannot use `a` any more after `a^`.

The following figure shows the two calls. This time, the argument `numbers` has a blue bar, because it has a list of its own. A solid arrow means that a variable gives its value to a new owner:

```timeline
title: with `var`, the argument `numbers` owns its list

`with_zero(a.copy())`                  | `a` | `numbers` | `b` <- `numbers`
var a: List[Int] = [1, 2, 3]           | #
var b = with_zero(a.copy())            | #   | #  => skip: there are two lists now
    numbers.append(0)                  | #   | #  => yes: changes only the second list
    return numbers^                    | #   | # | #  => skip: gives the second list to `b`
print(a, b)                            | #   |   | #  => skip: `a` is still [1, 2, 3]
---
`with_zero(a^)`                        | `a` | `numbers` <- `a` | `c` <- `numbers`
var a: List[Int] = [1, 2, 3]           | #
var c = with_zero(a^)                  | #   | #  => skip: no copy: gives the list to `numbers`
    numbers.append(0)                  |     | #  => yes: changes the only list
    return numbers^                    |     | # | #  => skip: gives the list to `c`
print(c)                               |     |   | #  => skip: `a` has no value any more
```

:::::: details What happens in the memory - `var`

The following example examines the functionality of the `var` keyword
**from the memory's perspective**. In the function signature of `changeit()`, we
use the `var` keyword to indicate that the argument `a` is an owned copy of the
value passed in.

::: code-group

```mojo
# src/basic/modifiers/var_keyword.mojo
from std.memory import Pointer


def changeit(var a: Int8) raises:
    print(
        String(
            "Within function call: argument `a` is of the value {} and the"
            " address {}"
        ).format(a, String(Pointer(to=a)))
    )
    a = 10
    print("Within function call: change value of a to 10 with `a = 10`")
    print(
        String(
            "Within function call: argument `a` is of the value {} and the"
            " address {}"
        ).format(a, String(Pointer(to=a)))
    )


def main() raises:
    var x: Int8 = 5
    print(
        String(
            "Before function call: variable `x` is of the value {} and the"
            " address {}"
        ).format(x, String(Pointer(to=x)))
    )
    changeit(x)
    print(
        String(
            "After function call:  variable `x` is of the value {} and the"
            " address {}"
        ).format(x, String(Pointer(to=x)))
    )
```

```output mojo
Before function call: variable `x` is of the value 5 and the address 0x16bb384f7
Within function call: argument `a` is of the value 5 and the address 0x16bb38510
Within function call: change value of a to 10 with `a = 10`
Within function call: argument `a` is of the value 10 and the address 0x16bb38510
After function call:  variable `x` is of the value 5 and the address 0x16bb384f7
```

:::

You will see that:

1. The variable passed into the function (`x`) and the argument (`a`) have the
   same value `5` at the beginning of the function call, but they are at
   different addresses in the memory.
1. The value of the argument `a` is changed to `10` within the function, but the
   value of the variable `x` outside the function remains `5`.

Let's use a diagram to illustrate what happens in the memory when you run the
code.

First, you create variable with the name `x` and type `Int8` and assign value
`5` to it. Mojo assigns a space in the memory, which is of 1-byte (8-bit) length
at the address `16bb384f7`, and then store the value `5` as `00000101` (binary
representation) at the address. See the following illustration.

```memory
[stack] `var x: Int8 = 5` in `main()`
Value   | | | 00000101 {.hl} | |
Address | 16bb384f5 | 16bb384f6 | 16bb384f7 | 16bb384f8
name    | | | `x`
```

Next, you pass this variable `x` into the function `changeit()` with the `var`
keyword. Mojo will then copy the value (`0b00000101`) to a new address
`0x16bb38510`, and let the argument `a` to own this new value and the address.
These two variables are completely isolated from each other. See the following illustration.

```memory
[stack] `a` is passed with `var`: a copy at a new address
name    | | | | | | | `a`
Value   | | | 00000101 | | | | 00000101 {.hl} | |
Address | 16bb384f5 | 16bb384f6 | 16bb384f7 | 16bb384f8 | ... | 16bb3850f | 16bb38510 | 16bb38511
name    | | | `x`
```

Then, you re-assign a value `10` to the `a`. Since `a` is marked as **owned**,
it has the exclusive ownership of its value. The re-assignment of value is thus
allowed. The new value `00001010` (binary representation of the integer 10) is
then stored into the memory location at address `16bb38510`. Now the updated
illustration of the memory goes as follows.

```memory
[stack] `a = 10` in `changeit()` changes only the copy
name    | | | | | | | `a`
Value   | | | 00000101 | | | | 00001010 {.hl} | |
Address | 16bb384f5 | 16bb384f6 | 16bb384f7 | 16bb384f8 | ... | 16bb3850f | 16bb38510 | 16bb38511
name    | | | `x`
```

Finally, you go out of the function `changeit()` and back to the `main()`
function. The name `a` can no longer be used, and the
value owned by it is destroyed. But `x` is still there and its value is still `5`. The final
illustration of the memory is as follows:

```memory
[stack] back in `main()`: `a` is destroyed, its byte is uninitialized
Value   | | | 00000101 | | | |  | |
Address | 16bb384f5 | 16bb384f6 | 16bb384f7 | 16bb384f8 | ... | 16bb3850f | 16bb38510 | 16bb38511
name    | | | `x`
```

::::::

### A list as a default value

The keyword `var` is also useful if you want to use a list as a default value. What does the following program print in the two languages? Try to answer it before you look at the output.

::: code-group

```mojo
# src/basic/modifiers/default_list.mojo
def add(x: Int, var items: List[Int] = []) -> List[Int]:
    items.append(x)
    return items^


def main():
    print(add(1))
    print(add(2))
```

```output mojo
[1]
[2]
```

```python
# src/basic/modifiers/default_list.py
def add(x: int, items: list[int] = []) -> list[int]:
    items.append(x)
    return items


def main():
    print(add(1))
    print(add(2))


main()
```

```output python
[1]
[1, 2]
```

:::

If the last line of the Python output surprises you, you are not alone. In Python, the default list is created only once, and all calls share it. The second call gets the list that already contains `1`. Python programmers therefore write `items=None` and create a new list in the function.

In Mojo, each call gets its own list, because `var items` means that the function owns the value of this argument. The other two kinds of arguments do not have this problem either:

- Without `var`, `items` is read-only, so `items.append(x)` does not compile.
- With `mut`, you get the error `'mut' arguments must not have defaults`. If a function changes a variable of the caller, the caller has to pass in a variable.

::: tip Messages of the compiler

The compiler checks these modifiers, so you will meet some new messages, e.g., if you forget `mut`. If you want to look up such a message later, there is a table in Section [When the compiler stops you](../advanced/ownership#when-the-compiler-stops-you) of Chapter Ownership.

:::

---

You have now seen the three modifiers. The following figure puts them side by side. The function `f()` appends `4` to the list, except with `imm`, where it can only read. The caller and the function are two rooms with a wall between them. With `imm`, the function looks at your list through a window. With `mut`, there is an opening in the wall, and the function can change your list. With `var`, the wall is closed, and the function has a list of its own. It is either a copy or the list that you gave away:

```rooms
title: what a function can do with the list `a` of its caller

def f(imm numbers: List[Int]) | f(a)
window | a = [1, 2, 3] | numbers | can only read
afterwards, `a` is [1, 2, 3]

def f(mut numbers: List[Int]) | f(a)
opening | a = [1, 2, 3, _4_] | numbers | can read and change
afterwards, `a` is [1, 2, 3, 4]

def f(var numbers: List[Int]) | f(a.copy())
copy | a = [1, 2, 3] | numbers = [1, 2, 3, _4_] | copy
afterwards, `a` is [1, 2, 3], and the copy is gone

def f(var numbers: List[Int]) | f(a^)
gives | a | numbers = [1, 2, 3, _4_] | given away
afterwards, the list is gone, and you cannot use `a`
```

The first argument of a method, `self`, follows the same rules: it is read-only by default, and you write `mut self` if the method changes the struct. We will see this in Section [Methods that change the struct](../basic/structs#methods-that-change-the-struct) of Chapter Structs.

Later, in Chapter [Ownership](../advanced/ownership.md#four-statuses-of-ownership), we will also give names to what you have seen in the figures: an argument with `imm` or `mut` is in the **referenced status**, because it is another name for the variable of the caller, and an argument with `var` is in the **isolated status**, because it has a value of its own.

## Nested functions and closures

Let's sort a list of numbers by their distance from 10, so that the closest number comes first. The number `10` is stored in a variable of `main()`, and the function `closer()`, which compares two numbers, has to know it. In Python, you would define the function inside `main()`, and it could simply use the variable `target`. Let's try it in Mojo:

```mojo fails
# src/basic/modifiers/capture_errors.mojo
# This code will not compile
def main():
    var numbers: List[Int] = [3, 14, 15, 9]
    var target = 10

    def closer(a: Int, b: Int) -> Bool:
        return abs(a - target) < abs(b - target)

    sort(numbers, closer)
    print(numbers)
```

```console
error: Could not infer capture convention of the captured value target
        return abs(a - target) < abs(b - target)
                       ^
```

The function `closer()` is a **nested function**, i.e., a function inside another function. It uses the variable `target`, which belongs to `main()`. We say that it **captures** this variable. A function together with the variables that it captures is called a **closure**.

Now the error message makes sense. The "convention" is simply the modifier that you already know from arguments, i.e., `imm`, `mut`, or `var`. Mojo asks you: may `closer()` only read `target`, may it change it, or does it get its own copy? You may wonder why Python never asks you this. In Python, the nested function simply looks up the name when it runs. In Mojo, however, a variable is a vault with an owner, so the compiler has to know whether the function may look into this vault, change what is inside, or get a vault of its own. You write the answer in curly brackets after the arguments. Here, reading is enough, so we write `{imm target}`:

::: code-group

```mojo
# src/basic/modifiers/sort_by_distance.mojo
def main():
    var numbers: List[Int] = [3, 14, 15, 9]
    var target = 10

    def closer(a: Int, b: Int) {imm target} -> Bool:
        return abs(a - target) < abs(b - target)

    sort(numbers, closer)
    print(numbers)
    sort(numbers, lambda (a, b): abs(a - target) > abs(b - target))
    print(numbers)
```

```output mojo
[9, 14, 15, 3]
[3, 15, 14, 9]
```

```python
# src/basic/modifiers/sort_by_distance.py
def main():
    numbers = [3, 14, 15, 9]
    target = 10

    def distance(x: int) -> int:
        return abs(x - target)

    numbers.sort(key=distance)
    print(numbers)
    numbers.sort(key=lambda x: -abs(x - target))
    print(numbers)


main()
```

```output python
[9, 14, 15, 3]
[3, 15, 14, 9]
```

:::

It works! Let's look at the details:

1. We pass the function `closer` to `sort()` without parentheses, because we do not call it ourselves. This is the same as in Python.
1. In the second call of `sort()`, we pass a lambda that uses `target`, too. A lambda does not need the curly brackets if it only reads the variable. This time, the farthest number comes first.
1. In Python, you write nothing at all. The nested function can always read the variables around it.

---

What is the difference between the three modifiers? The following example uses all of them:

::: code-group

```mojo
# src/basic/modifiers/captures.mojo
def main():
    var k = 1
    var calls = 0

    def now(x: Int) {imm k, mut calls} -> Int:
        calls += 1
        return x + k

    def then(x: Int) {var k} -> Int:
        return x + k

    k = 100
    print(now(5))
    print(then(5))
    print(now(6))
    print("calls:", calls)
```

```output mojo
105
6
106
calls: 2
```

```python
# src/basic/modifiers/captures.py
def main():
    k = 1
    calls = 0

    def now(x: int) -> int:
        nonlocal calls
        calls += 1
        return x + k

    def then(x: int, k: int = k) -> int:
        return x + k

    k = 100
    print(now(5))
    print(then(5))
    print(now(6))
    print("calls:", calls)


main()
```

```output python
105
6
106
calls: 2
```

:::

Let's see what the two functions see after the line `k = 100`. The first row shows the variables of `main()`. Below it, a cell with a dashed border is an alias of the variable above it, and a cell with a solid border is a copy:

```match
title: `now()` sees the new value of `k`, and `then()` has kept the old one

main()   | k = 100              | calls = 0
now(5)   | k = 100 {.name .yes} | calls = 0 {.name .yes}  => yes: 5 + 100 = 105
then(5)  | k = 1                |                         => yes: 5 + 1 = 6
```

- `{imm k}`: The function `now()` gets a read-only alias of `k`. This is also how Python behaves. If a function only reads the variables around it, you can also write `{imm}` without any names.
- `{mut calls}`: The function `now()` may also change `calls`, and `main()` sees the change. In Python, you need the line `nonlocal calls` for this. If you capture several variables, separate them with commas.
- `{var k}`: The function `then()` gets its own vault with a copy of `k`. The copy is made at the line where the function is defined. In Python, people write `k=k` as a default value to get this result for a number. However, Python does not copy the value, so a list would still be shared.

As with arguments, `{var k}` alone does not compile for a list, because Mojo does not copy it silently. Use `imm` or `mut` instead, or give the list away with `{var k^}`. After that, you cannot use `k` outside the nested function any more.

::: warning Nested functions - Mojo vs Python

Two things that you may know from Python are not possible in Mojo v1.3.0:

- A nested function cannot call itself. If you need recursion, define the function outside `main()`.
- A function cannot simply return a nested function that captures variables, as Python decorators do.

:::

You can also write a function like `sort()` yourself, i.e., a function that takes another function. For this, you have to write down the type of a function, which needs a few more concepts. We will do it in Chapter [Functions as arguments](../advanced/function-arguments) of the advanced part.

## Two notes on references

You can skip these two boxes when you read this chapter for the first time.

::: details You may also see `ref` in other people's code

Besides `imm`, `mut`, and `var`, Mojo has a fourth keyword, `ref`. You will meet
it in the Mojo standard library and in other people's code, so it is good to
recognize it.

The keyword `ref` is mainly used in two other places: to create a reference in
the local scope, as in `ref b = a`, and to return a reference from a function.
It can also be used before an argument. If you write it on its own, the argument
is a read-only reference, just like `imm`:

```mojo
def show(ref x: Int):
    print(x)
```

To make the reference mutable, you have to tell Mojo where the value comes from,
by giving the argument an **origin**:

```mojo
def bump[o: Origin[mut=True]](ref [o] x: Int):
    x += 1
```

This is much more verbose than simply writing `mut x: Int`, and it is why `ref`
is rarely used for arguments. We will come back to `ref` in Chapter
[References and pointers](../advanced/references.md) and to origins in Chapter
[Lifetimes and origins](../advanced/lifetimes.md).

:::

::: details Arguments and reference - Mojo vs Rust

The arguments in Mojo behave very differently from those in Rust.

In Rust, if you pass a value (of a variable) into a function, the function will take over the **ownership** of the value, unless its type is `Copy`, e.g., `i32`. This means that the argument in the function will take over the ownership (type, the address, and the value) from the outside variable that you passed in. After that, the variable, though outside the function, will no longer exist (dead). You can no longer use the variable.

In order to use the value in a function without transferring the ownership to
it, you can pass a reference or mutable reference of the value into the
function, e.g., `&a` or `&mut a`. These references can be thought of as safe
pointers that point to the address of the value (of the variable you passed into
the function). You have to de-reference the reference to get access to the
value, e.g., `*a`, though sometimes the de-referencing is
automatically done by the compiler.

This transfer of ownership is a key feature of Rust's value model, which ensures
memory safety. But it is also very confusing for new users.

In Mojo, if you pass a value (of a variable) into a function, the function (and
the argument) will not take over the ownership of the value, unless you ask for it with `var` and `^`, as in `with_zero(a^)` above. Instead, the
argument will act as an **alias** of the variable you passed in. It has the same
type, value, and sometimes the same address. Since the argument is of the type
of the variable you passed in, it has the same methods and behaves the same. You
can just use the argument as if it is the variable you passed in. No
de-referencing is needed. Moreover, the variable you passed in will still exist
after the function call.

From my perspective, this is a more intuitive model for users and leads to less
mental burden.

Note that the term "reference" means something different in Mojo than in Rust. In
Rust, a reference is a safe pointer to a value. In Mojo, however, it is an alias
(body double) of the variable. For example, an argument can be a (immutable or
mutable) reference of the variable being passed into the function. When
accessing the value of the argument, you do not need to de-reference it.

We will discuss more about the references system in Mojo in the later chapter
[References and pointers](../advanced/references.md).

:::

## Exercises

Have a cup of coffee, and then try the following exercises.

::: tip Exercise: find the error

The following function should add the sum of all numbers to the end of the list, but it does not compile. What does the error message mean, and how do you correct it?

```mojo fails
# src/basic/modifiers/add_total_errors.mojo
# This code will not compile
def add_total(numbers: List[Int]):
    var total = 0
    for x in numbers:
        total += x
    numbers.append(total)


def main():
    var a: List[Int] = [1, 2, 3]
    add_total(a)
    print(a)
```

:::

::: details Answer

The message is `invalid call to 'append': invalid use of mutating method on rvalue of type 'List[Int]'`. It means that the argument `numbers` is read-only, and `append()` would change it. Write `mut` before the name of the argument:

```mojo nocheck
def add_total(mut numbers: List[Int]):
```

Now the program prints `[1, 2, 3, 6]`.

:::

::: tip Exercise: `imm`, `mut`, or `var`?

Which modifier belongs to each of the three arguments? For the function with `var`, how can you call it with a list `names`?

```mojo norun nocheck
def largest(___ numbers: List[Int]) -> Int:
    var result = numbers[0]
    for x in numbers:
        result = max(result, x)
    return result


def clear_negatives(___ numbers: List[Int]):
    for ref x in numbers:
        if x < 0:
            x = 0


def with_title(___ names: List[String]) -> List[String]:
    names.insert(0, "Names")
    return names^
```

:::

::: details Answer

`largest()` only reads the list, so it takes `imm`, which you can also leave out. `clear_negatives()` changes the list of the caller and returns nothing, so it takes `mut`. `with_title()` changes the list and then gives it away with `^`. For this, it has to own the list, so it takes `var`. You can call it with `names.copy()` or with `names^`:

```mojo
# src/basic/modifiers/modifiers_exercise.mojo
def largest(imm numbers: List[Int]) -> Int:
    var result = numbers[0]
    for x in numbers:
        result = max(result, x)
    return result


def clear_negatives(mut numbers: List[Int]):
    for ref x in numbers:
        if x < 0:
            x = 0


def with_title(var names: List[String]) -> List[String]:
    names.insert(0, "Names")
    return names^


def main():
    var numbers: List[Int] = [3, -1, 7]
    clear_negatives(numbers)
    print(numbers, largest(numbers))

    var names: List[String] = ["Ada", "Bob"]
    print(with_title(names.copy()))  # `names` is still there
    print(with_title(names^))  # `names` is given away
```

```output mojo
[3, 0, 7] 7
[Names, Ada, Bob]
[Names, Ada, Bob]
```

:::

::: tip Exercise: what does it print?

What does the following program print? Pay attention to the line `price = 20`.

```mojo
# src/basic/modifiers/captures_exercise.mojo
def main():
    var price = 10
    var total = 0

    def buy(n: Int) {imm price, mut total}:
        total += n * price

    def old_price(n: Int) {var price} -> Int:
        return n * price

    buy(2)
    price = 20
    buy(1)
    print(total)
    print(old_price(3))
```

:::

::: details Answer

It prints `40` and `30`. The function `buy()` reads the current price, so the first call adds `2 * 10` and the second call adds `1 * 20`. The function `old_price()` has copied the price before it was changed, so it returns `3 * 10`.

:::
