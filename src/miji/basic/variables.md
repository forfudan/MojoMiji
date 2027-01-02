---
description: "How variables work in Mojo, compared with Python: names and values, the var keyword, type annotations and type inference, re-assignment, and scope."
---

# Variables

> Taiji (☯) generates two Yi's (⚊ ⚋); the two Yi's generate four Xiang's (⚌
> ⚍ ⚎ ⚏); the four Xiang's generate eight Gua's (☰ ☱ ☲ ☳ ☴ ☵ ☶ ☷).  
> 太極生兩儀，兩儀生四象，四象生八卦。  
> -- *Yi-Jing (I Ching)*

A variable is a fundamental concept in programming which allows you to store,
read, and manipulate data. It can be seen as a container of data, enabling you
to refer to the data by a symbolic name rather than the value in the memory
directly. This is essential for writing readable and maintainable code. In this
chapter, we will explore the following topics:

- A first look at variables
- Conceptual model of Mojo variables and two perspectives
- Python variables vs Mojo variables
- Creation of variables
- Re-assignment of variables
- Assignment of values between variables
- Scope of variables
- Exercises

## A first look at variables

Before we look into the theory, let's write a small program:

::: code-group

```mojo
# src/basic/variables/first_look.mojo
def main():
    var name = "Ada"
    var age = 36
    print(name, "is", age)
    age += 1
    print("Next year,", name, "will be", age)
```

```output mojo
Ada is 36
Next year, Ada will be 37
```

```python
# src/basic/variables/first_look.py
def main():
    name = "Ada"
    age = 36
    print(name, "is", age)
    age += 1
    print("Next year,", name, "will be", age)


main()
```

```output python
Ada is 36
Next year, Ada will be 37
```

:::

It works! Except for the word `var`, the body of `main()` looks exactly the same as in Python. Let's now go on writing as we would in Python and see how far we get.

We want to know how many years it will take until Ada turns 40, so we add the line `years = 40 - age`. Here, Mojo stops us:

```console
error: implicit declaration of 'years' is not allowed; add 'var' to declare a new name
    years = 40 - age
    ^~~~~
    var
```

The message already tells us how to fix it. When a name appears for the first time, you write `var` before it. After that, you just use the name, as we did in `age += 1`. We will come back to this in Section [The `var` keyword](#the-var-keyword).

Perhaps Ada does not want to tell us her age any more, and we write `age = "old enough"`. In Python, this is fine. However, Mojo does not compile it, because the type of a variable never changes. Our `age` started as an `Int`, so it remains an `Int` (see Section [Value re-assignment](#value-re-assignment)).

You may meet another surprise when you write your first `if` statement. A variable that you create inside an `if` block, or inside a loop, can only be used in this block. This is different from Python, and Section [Scope of variables](#scope-of-variables) shows you what to do.

For a list, please also write the type, e.g., `var numbers: List[Int] = [1, 2, 3]`. Without the type, Mojo gives you an array, which cannot grow. Thus, `numbers.append(4)` would not compile (see Section [Arrays](../basic/composite#arrays) of Chapter Data types - composite).

With this, you can already write many small programs. If you want to do so now, you can jump to Section [Create variables](#create-variables). However, please come back to the conceptual model before you read Chapters [Copy and move](../basic/copy) and [Ownership](../advanced/ownership), because I will use it there again.

## Conceptual model of Mojo variables

There are various ways to define the term "variable", and the definition varies
across programming languages. In this Miji, I would provide the following
conceptual model which I found easy to understand and remember when I program in
Mojo:

***A variable in Mojo is a quaternary system consisting of a name, a type, an
address, and a value***.

- The **name** of the variable is the unique identifier that you use to refer to
  the variable in your code.
- The **type** of the variable defines what kind of data it can hold, how much
  memory space it occupies, how it can be manipulated, and how the value is
  represented in binary format in memory.
- The **address** of the variable defines where the data is stored in memory.
- The **value** of the variable is a meaningful piece of information that you
  directly or indirectly create or use. It is usually stored in a binary format
  in the memory.

This conceptual model is rather abstract. To facilitate understanding, we can
further view Mojo variables from two different perspectives: an object-oriented
perspective and a safe-vault perspective. The first perspective is more
Pythonista-friendly, focusing on the relationship between the variable name and
the object; the second perspective is more low-level, focusing on how the values
are stored and transferred in memory. We will explore both perspectives in the
following sections.

### Object-oriented perspective

As a Pythonista, you may be more comfortable with understanding everything from
an object-oriented perspective. Good news is that we can definitely do this for
Mojo's variables as well. Let's start by defining a **Mojo object**

A **Mojo object** is an abstract object in memory with three attributes:

1. Type
1. Address.
1. Value

For example, the integer `1` is a Mojo object with type `Int`, value `1`, and an
address in memory (let's say, `0x26c6a898`). The string `"Hello, world!"` is
another Mojo object with type `String`, value `"Hello, world!"`, and another
address in memory (let's say, `0x26c6b00f`).

Then, a Mojo variable can be defined as a **mapping** from a **name** to an
**object**. More intuitively, the variable name is a label that is stuck onto a
Mojo object. See the following illustration:

```memory
title: A variable maps a name to an object

[block]
name      | variable name {cols=3}
Object    | Mojo object (abstract) {cols=3}
Attribute | type | value | address
```

This approach is consistent with the quaternary system introduced above. The
only difference is that we view the **type**, **value**, and **address**
together as an abstract object, which is an extra layer of abstraction.

### Value-vault perspective

Another way to understand a variable is to view it from a low-level,
memory-oriented perspective. Let's start by defining a **value vault**

A **value vault** is an abstract safe vault with three attributes:

1. Name
1. Type
1. Address

The safe vault is located at the address and is immovable. The type defines how
much space the vault occupies in memory and how the value is represented in
binary format in memory. The name is a label stuck onto the vault, allowing you
to refer to the vault in your code.

Then, a Mojo variable can be defined as a **Safe vault with a value inside**.
The value is stored in the vault in a binary format according to the rules
defined by the type. See the following illustration:

![Variable as a vault](/graphs/variable_as_vault.jpg)

This approach is more value-oriented and memory-oriented. It emphasizes how the
values are stored and transferred in memory, which is crucial for understanding
concepts like ownership, mutability, and memory safety in Mojo.

### A concrete example of a variable

Both the object-oriented perspective and the safe-vault perspective are useful
for understanding Mojo variables, and they are consistent with the quaternary
system introduced above. You can choose either one according to your preference.

Now, let's take a look at a concrete example of a variable in Mojo and how it is
laid out in memory:

The variable is of name `a`, of type `Int`, of address `0x26c6a898`, and of value `123456789`. Since the `Int` type is 64 bits (8 bytes) long, it actually occupies the space from `0x26c6a898` to `0x26c6a89f`. In hexadecimal, `123456789` is `0x075BCD15`. Mojo stores it in **little-endian** order, i.e., the lowest byte comes first, so the eight bytes are `00010101 11001101 01011011 00000111 00000000 00000000 00000000 00000000`.

So the memory layout of the variable `a` can be illustrated as follows:

```memory
title: `var a: Int = 123456789` takes 8 bytes in memory, lowest byte first

[memory] local variable `a`
Name           | `a` {cols=8}
Type           | Int {cols=8}
Value          | 123456789 {cols=8}
Value (binary) | 00010101 {.hl} | 11001101 | 01011011 | 00000111 | 00000000 | 00000000 | 00000000 | 00000000
Address        | 0x26c6a898 | 0x26c6a899 | 0x26c6a89a | 0x26c6a89b | 0x26c6a89c | 0x26c6a89d | 0x26c6a89e | 0x26c6a89f
```

---

If we view the variable from the object-oriented perspective, then it is a
mapping from the name `a` to a Mojo object. The object is of type `Int`, value
`123456789`, and address `0x26c6a898`.

---

If we view the variable from the safe-vault perspective, then it is an immovable
safe vault with name `a` and type `Int` at address `0x26c6a898`, and it contains
the value `123456789`. See the following illustration:

![Variable a as a vault](/graphs/variable_vault_a_int_123456789.jpg)

### Always apply the conceptual model

When you program in Mojo, you should always apply the conceptual model and view
a variable as a system consisting of four aspects, a name, a type, an address,
and a value. In this way, you can better understand
**how variables interact with each other**. When you step into the concept
"[ownership](../advanced/ownership.md)", it will save you a lot of effort to
understand it.

For example, when you initialize a variable, you are doing the following things:

1. Specify the **type** of the variable.
1. Ask for an **address**, a memory space, to properly store the data.
1. Store the **value** in the memory space in a binary format.
1. Select a **name** for the variable.

When you use a variable via its name, you are doing the following three things:

1. Find out the information of the variable in the symbol table, which includes
   its name, type, and address in the memory.
1. Go to the memory address to retrieve the value stored there.
1. Interpret the value according to its type.

There can be many, many variables in a program. They will be stored in different
locations in the memory, each with its own name, type, address, and value. The
following figure shows a few variables (as safe vaults) in a program. Note that
some vaults are bigger than others and occupy more space in the memory. Some
addresses are not yet occupied by any vaults.

![Safe memory view](/graphs/safe_memory_view.jpg)

::: tip Type is important

The values of variables stored in the computer's memory are not in a
human-readable format. For example, the value `12.5` does not appear as "12.5"
if you use a microscope to look into your computer's RAM stick. Physically, the
memory is a sequence of units with binary, mutually exclusive states, which can
be represented as `0` and `1` (or, yes and no, sun and moon, yīn and yáng...),
e.g., 00000000 00001100 00000000 00001101... These units are called bits.

How to interpret these bits into a human-readable format? It depends on the type
of the variable. There are pre-defined rules for each type to interpret the bits
into a human-readable value, or translate a human-readable value into bits. For
example, if the value in bit format is `0000000000000010` and the type is
`Int16`, then it is interpreted as the integer **2**. For the same value
`0000000000000010`, if the type is `Float16`, then it is interpreted as a
floating-point number **0.00000011920928955078125**. Certain manipulations can
only be performed on certain types of variables. You can not apply a method that
is defined for `Int` on a variable of type `String`.

In short, the type of a variable is very important as it defines how the program
interprets and manipulates the data.

:::

## Python variables vs Mojo variables

### Conceptual model of Python variables

In Python, a variable is a **name** that refers to an object in memory. The
object itself contains the type information and the value. The memory layout and
the location of the object are not directly accessible, but are abstracted away
from the user. Each object has a unique identifier (which can be obtained using
the built-in `id()` function). In CPython, this number happens to be the memory address of the object, but this is a detail of the implementation. You normally use it only to tell objects apart, not to read or change the memory.

Thus, the conceptual model of a variable in Python can be simplified as the
following system:

1. **name**: a human readable name that is associated with the object
1. **object**: an abstract object in memory with three attributes:
   - **type** of the object
   - **value** of the object
   - **unique ID** of the object

See the following abstract representation of a variable in Python:

```memory
title: A Python variable maps a name to an object

[block]
name      | variable name {cols=3}
Object    | Python object (abstract) {cols=3}
Attribute | type | value | ID
```

At a glance, this quaternary system is very similar to that of Mojo's variable,
except that the "address" in Mojo is replaced by "unique ID".

However, in Python, the **type**, **value**, and **unique ID** are so tightly
coupled together as an object that they **cannot** be separated. Assigning to a name, e.g., `a = 2`, never touches the object: it only changes the relationship between the name and the object. To change the value of an object, you go through the object itself, e.g., `a.append(1)`, `a[0] = 1`, or `a.age = 5`, and the object must be mutable. Be careful with `a += [1]`: it looks like an assignment to a name, but it changes a list in place. Moreover, you **cannot** destroy an object manually.

The fact that Python's object is a well-encapsulated black box is the key to
understanding the **fundamental** difference between the behavior of Python
variables and Mojo variables that we will encounter in the future throughout
this Miji.

---

Here are some concrete examples for you to understand Python variables more
intuitively.

*1984 by George Orwell* can be seen as an **object**. It has a **type** (book),
a **value** (the content of the book), and a unique **identifier** (ISBN
number). The variable name in Python is like a sticker with the name "my
favorite book" that you stick onto the book cover. You can then use the name "my
favorite book" to refer to the book object. As such, the binary system of the
name "my favorite book" and the book object is a variable in Python.

You can also stick another sticker with the name "best_seller" onto the same
book. Now you have two names referring to the same object.

*Macbook Pro 2025* can be seen as another object. It has a **type** (laptop), a
**value** (the hardware and software configuration of the laptop), and a unique
**identifier** (serial number). You can stick a sticker with the name "my
laptop" onto the laptop cover. Now you have a variable in Python consisting of
the name "my laptop" and the laptop object.

Of course, you can also stick other stickers with different names onto the same
laptop object.

### Construction, re-assignment, and use of Python variables

Now, let's apply the conceptual model to understand how Python variables are
created, re-assigned, and used. A sample code is as follows:

```python
a = 1
b = a
c = b
print(a is b)

a = "Hello world!"  # `a` is stuck onto a string object with value `"Hello world!"`
print(a, b, c)

del b
print(c)
```

Let's analyze the code line by line.

When you create a variable in Python, e.g., `a = 1`, Python actually does the
following things:

1. Internally create an object in the memory with the value `1`, type `int`, and
   a unique identifier (let's say, `140703303123456`).
1. Create a label with the name `a` and stick it onto the object.

When you do `b = a`, Python does the following things:

1. Find the object with the name `a` in the memory.
1. Create another label with the name `b` and stick it onto the same object.
   Note that there are now two labels (`a` and `b`) on the same object.

When you do `c = b`, Python does the following things:

1. Find the object with the name `b` in the memory.
1. Create another label with the name `c` and stick it onto the same object.
   Note that there are now three labels (`a`, `b`, and `c`) on the same object.

The following figure shows the three names and the object at this point. Each name is a label that refers to the object, and the object itself holds the type and the value.

```values
title: after `c = b`, three names refer to one `int` object

[names] Python names
a
b
c

[memory] objects
{#one}
  type: int | value: 1

a -> one
b -> one
c -> one
```

When you do `print(a is b)`, Python checks whether the two labels `a` and `b`
refer to the same object in memory. Since they do, it prints `True`.

When you do `a = "Hello world!"`, Python does the following things:

1. Internally create a new object in the memory with the value `"Hello world!"`,
   type `str`, and a unique identifier (let's say, `140703303654321`).
1. Remove the label `a` from the first object (with type `int` and value `1`)
   and stick it onto the new object (with value `"Hello world!"`). Note that the
   labels `b` and `c` are still stuck onto the first object.

Now the names refer to two objects:

```values
title: after `a = "Hello world!"`, `a` refers to a new `str` object

[names] Python names
a
b
c

[memory] objects
{#hello}
  type: str | value: `"Hello world!"`
{#one}
  type: int | value: 1

a -> hello
b -> one
c -> one
```

When you do `print(a, b, c)`, Python retrieves the values of the objects that
the labels `a`, `b`, and `c` refer to, and prints them. It prints
`Hello world! 1 1`.

When you do `del b`, Python removes the label `b` from the first object. Now
only the label `c` is stuck onto the first object.

When you do `print(c)`, Python retrieves the value of the object that the label
`c` refers to, and prints it. It prints `1`.

What do we learn from this example?

1. In Python, assigning to a name, e.g., `a = 2`, never changes the objects in memory. It only moves the label (variable name) to another object, which may be a new one.
1. The objects themselves are hidden from us. We do not need to know where they
   are stored in memory, how much space they occupy, or how they are represented
   in binary format.
1. `del` statement only removes the label from the object but does not delete
   the object itself. The object will be automatically deleted by Python's
   garbage collector when there are no more labels stuck onto it.

### Mojo objects are directly manipulated

Now we can see the fundamental difference between Python variables and Mojo
variables: `a = 2` in Mojo changes the value of the variable at a specific memory location, while `a = 2` in Python only changes the labels (variable names) and the relationship between labels and objects.

As I said before, a Mojo variable is associated with a memory address. When you
do `a = 1`, the variable `a` will be associated with a type `Int`, a value `1`,
and an address in memory. When you do `a = 2`, the variable `a` will still be
associated with the **same address** in memory, but the value will be changed to
`2` (physically, the state of the electrons at that location changed). You can
never do `a = "Hello world!"` because the type of `a` is `Int`, and you cannot
insert a string value into that address.

In other words, the Mojo variable name is a sticker stuck onto a physical memory
address directly, while the Python variable name is a sticker stuck onto an
abstract object in memory.

In the later chapters, we will continue to see how this difference affects the
way we assign values between variables.

::: tip Major difference between Python variables and Mojo variables

Here is a quick glance of some major differences between Python variables and
Mojo variables that result from the different conceptual models. I will
elaborate these differences in details later in this Miji.

- In Python, you can stick multiple stickers (variable names) onto the same
  object (of the same ID). Thus, multiple variable names can refer to the same
  object.
- In Mojo, you can only stick one sticker (variable name) onto one object (at a
  specific memory address). Thus, one variable name can only refer to one memory
  address.
- In Python, you cannot manually destroy an object. You can only remove the
  sticker (variable name) from the object. The object will be automatically
  destroyed by Python's garbage collector when there are no more stickers
  (variable names) stuck onto it.
- In Mojo, you can manually destroy a variable, which will free up the memory
  space occupied by the variable.
- In Python, `a = something` never changes an object. It only moves the sticker `a` to another object. Some objects, e.g., lists and dictionaries, can be changed in place with `a.append(1)` or `a[0] = 1`, and then the change is visible through every sticker on that object. Others, e.g., integers and strings, can never be changed.
- In Mojo, you can directly manipulate the value of the variable at a specific
  memory location. If you re-assign a variable to a new value, you are changing
  the value stored at the same memory address.
- In Python, `b = a` means that you are creating a new sticker (variable name
  `b`) and stick it onto the same object that variable name `a` is stuck onto.
  Thus, both `a` and `b` refer to the same object.
- In Mojo, `b = a` means that you are copying the value of variable `a` into
  variable `b`. Thus, `a` and `b` refer to different memory addresses and thus
  different objects.

:::

## Identifiers

Identifiers are names used to identify variables, functions, structs, classes,
etc.

Mojo has almost the same rules for identifiers as Python does. The main difference is that Python also accepts letters outside ASCII, such as `é` or `名`, while Mojo only accepts ASCII letters. To be more specific, Mojo has the following rules on identifiers:

- Identifiers must consist of letters (both uppercase and lowercase), digits,
  and underscores (`_`), e.g, `my_variable`, `MyVariable`, `my_variable_1`,
  `_temp_variable`, etc.
- Identifiers cannot start with a digit, e.g., `1st_variable` is not a valid
  identifier, but `first_variable` is.
- Identifiers cannot be a keyword (reserved word), e.g, `if`, `for`, `while`,
  `def`, etc. are not valid identifiers.
- Identifiers are case-sensitive.

There is one feature that is **new in Mojo**. You can use the grave accent (``)
to create an identifier that does not follow the rules above. For example, the
following code is valid in Mojo:

```mojo
# src/basic/variables/identifiers.mojo
def main():
    var `var`: Int = 1
    var `123`: Int = 123
    print(`var`)  # Using backticks to escape the keyword 'var'
    print(`123`)  # Using backticks to escape the numeric identifier '123'
```

As you may have learned from Python, variables with prefixes like `_` or `__` have
some special meanings. Mojo also adopts this convention. For example, variables
with a single underscore prefix (e.g., `_temp`) are considered private or
temporary variables, and users should not access them directly (like `private`
keywords in other languages). Variables with a double underscore prefix (e.g.,
`__temp`) are considered private to the classes or structs. Particularly,
variables with double underscores before and after the name (e.g., `__init__`)
are considered special methods for classes or structs, which are called
"double-underscore methods" or "**dunder** methods". These dunder methods
provide a uniform interface for system functions to work on different types,
achieving polymorphism.

## Create variables

Now we look into how to create a variable in Mojo with help of the
conceptual model and the figure introduced above. If you jumped here from the first section, just think of a variable as a safe **vault**: the name, the type, and the address are on the door, and the value is inside (see Section [Value-vault perspective](#value-vault-perspective)).

### Declare and initialize variables

In Mojo, the **complete** syntax to create a variable includes two steps:

1. **Declaration**: The syntax is `var name: Type`. A `var` keyword is followed
   by variable name and type. This tells the Mojo compiler that a new variable with
   the specified name and type shall be created in the current code block
   (scope). It also allocates a memory space for the variable based on its type.
   To declare a variable is also called **to define a variable**, as we have
   provided all information on the variable.
1. **Initialization** The syntax is `name = value`. An equal sign is followed by
   a value. This tells the Mojo compiler to store the value in the allocated memory
   space in a binary format. How to convert the value into binary format depends
   on the type of the variable. To initialize a variable is also called
   **to assign a value to the variable**.

In the syntaxes of these two steps:

- `var` is the keyword to declare a variable.
- `name` is the name of the variable, which must be a valid identifier.
- `Type` is the type of the variable, which must be a valid Mojo type.
- `value` is the value to be assigned to the variable, which must be a literal
  or an expression of a compatible type.

Some examples are as follows:

::: code-group

```mojo
# src/basic/variables/variable_definition_assignment.mojo
def main():
    # Define variables first
    var a: Int
    var b: Float64
    var c: String
    var d: List[Int]

    # Assign values to the variable names in separate lines
    a = 1
    b = 2.5
    c = String("Hello, world!")  # c = "Hello, world!" is also valid
    d = [1, 2, 3]
```

```python
# Python also allows you to give type hints to variables in separate lines
def main():
    # Give type hints first (these lines are ignored by Python interpreter)
    a: int
    b: float
    c: str
    d: list[int]

    # Assign values to the variable names in separate lines
    a = 1
    b = 2.5
    c = str("Hello, world!")  # c = "Hello, world!" is also valid
    d = [1, 2, 3]

main()
```

```rust
// This is similar in Rust
fn main() {
    // Define variables first
    let a: i64;
    let b: f64;
    let c: String;
    let d: Vec<i64>;

    // Assign values to the variable names in separate lines
    a = 1;
    b = 2.5;
    c = "Hello, world!".to_string();
    d = vec![1, 2, 3];
}
```

:::

The above two steps can be combined into one line, *i.e.*,
`var name: Type = value`. This means that the declaration and initialization
take place at the same time. Let's re-write the above examples in this way:

::: code-group

```mojo
# src/basic/variables/variable_creation.mojo
def main():
    var a: Int = 1
    var b: Float64 = 2.5
    var c: String = "Hello, world!"
    var d: List[Int] = [1, 2, 3]
```

```python
# Python also allows you to give type hints in the same line
def main():
    a: int = 1
    b: float = 2.5
    c: str = "Hello, world!"
    d: list[int] = [1, 2, 3]

main()
```

```rust
// This is similar in Rust
fn main() {
    let a: i64 = 1;
    let b: f64 = 2.5;
    let c: String = "Hello, world!".to_string();
    let d: Vec<i64> = vec![1, 2, 3];
}
```

:::

The two ways of creating variables are equivalent. The second example is more
concise and Pythonic. The first example is also useful when you want to show
other people which variables will be used later. Which one is better depends on
your personal preference and the purpose of the code.

::: tip Too verbose

You may find that the complete syntax of variable creation is still verbose,
compared to Python. However, Yuhao still recommends you to always follow this
complete style, as it is more explicit and error-free, especially as inlay
hints are not yet supported by the Mojo extension. Being confident is good, but being
explicit is better.

The only exception, where you can omit the type annotation, is when you use the
explicit constructors of types, such as `var l = List[Int]([1, 2, 3])`,
`var s = String("Hello")`, or `var i = Int128(100)`. In this case, the Mojo
compiler can infer the type of the variable from the constructor.

If you still want to chill a bit and omit the `var` keyword as well, Mojo does not allow it. A new name always needs `var`.

:::

### Initialized and uninitialized variables

If you declare a variable without assigning a value to it, we call that the
variable is **uninitialized**. It is like that you buy a vault (with a name, a
type, and an address printed on the door) but you do not put anything inside it.
When you assign a value into the variable later, then we can say that the
variable is **initialized**.

See the following two figures. If you declare a variable with `var a: Int`, then
Mojo will create a space in the memory at the address `0x26c6a898` (for
example). It is like that you buy a new vault without putting anything inside
it. It is **uninitialized**.

![Uninitialized variable](/graphs/variable_uninitialized.jpg)

When you use the syntax `a = 123456789`, then Mojo will store the value
`123456789` in the memory space at the address `0x26c6a898`. It is like that you
put the value `123456789` into the vault. Now the variable `a` is
**initialized**.

![Initialized variable](/graphs/variable_initialized.jpg)

### The `var` keyword

Mojo uses the `var` keyword to declare a variable. This keyword is not required
in Python.

`var` explicitly tells the Mojo compiler that you want to create a new variable
and the name of the variable must be the first time appearing in the
**current code block** (scope). This implies that you cannot use the `var`
keyword twice for the same variable name in the same scope. For example, the
following code will result in an error:

```mojo
# src/basic/variables/redefinition.mojo
def main():
    var a: Int = 1
    var a: Int = 2  # We use `var` keyword again for variable name `a`
```

```console
error: invalid redefinition of 'a'
    var a: Int = 2  # We use `var` keyword again for variable name `a`
        ^
```

:::::: info Variable shadowing

Though this is not possible within the same scope in Mojo, some other languages allow you to redefine a variable with the same name, even with a different type. For example, the following code is legal in Rust and Python:

::: code-group

```rust
fn main() {
    let a: i32 = 1;
    let a: String = "Hello".to_string();  // Redefine variable `a` with a different type
}
```

```python
def main():
    a = 1
    a = "Hello"  # Bind the name `a` to an object of a different type

main()
```

:::

In Rust, this is called **variable shadowing**: the second `a` is a new variable that hides the first one. Python does something that looks similar, but it simply binds the name `a` to a new object.

In Mojo, this is not allowed within the same scope. I find this a good design choice, as it helps to avoid confusion and potential bugs caused by variable shadowing. If you want to change the type of a variable, please instead use a different name for the new variable.

::::::

### Omitting `var` is an error

In Python, you never write `var`. You just assign, and the variable comes into
being:

```python
a = 1
```

Mojo used to allow this. Since **Mojo v1.1.0**, it is a compile error, and the
compiler offers to insert the `var` for you:

```console
error: implicit declaration of 'a' is not allowed; add 'var' to declare a new name
    a = 1
    ^
    var
```

So the rule for us is simple:
**always write `var` when a name appears for the first time**. After that, a
plain equal sign is how you change the value:

```mojo
def main():
    var a = 1   # First time: declare it.
    a = 2       # From now on: just assign to it.
```

:::: background The history of the optional `var`

Mojo has changed its mind about `var` twice.

In early versions, Mojo followed Swift: `let` declared an immutable variable and `var` a mutable one. In December 2023, Chris Lattner proposed to drop `let` in [Simplifying Mojo🔥 - let's get rid of let](https://github.com/modular/modular/blob/main/Mojo/proposals/remove-let-decls.md). His reasons included that named immutable variables are a new idea for Python programmers, that the name `let` had caused a lot of "heat and debate" (see [let and var Keywords #120](https://github.com/modular/modular/discussions/120)), and that the Swift and Rust design brings no performance benefit. The keyword went away in steps during 2024 and was gone from the language in v24.4 (2024-06-07).

Inside a `def`, `var` was already optional, as in Python. From v24.5 (2024-09-13), it became optional inside `fn` as well (the old keyword for functions, see Chapter [Functions](../basic/functions.md)), to make `fn` and `def` "more similar", as the [release notes](https://mojolang.org/releases/v0.24.5/) put it. Many Magicians did not like the result, for the reason you will see in Section [Re-declaring variables in nested scopes](#re-declaring-variables-in-nested-scopes): when declaration and re-assignment share one syntax, the compiler cannot tell which one you meant, and neither can the reader. In June 2026, a forum thread asked for [an option to require explicit var declarations](https://forum.modular.com/t/provide-an-option-to-require-explicit-var-declarations/3207).

In July 2026, Brad Larson of the Modular team announced on the forum, in [Requiring var for variable declarations](https://forum.modular.com/t/requiring-var-for-variable-declarations/3351), that `var` would be required. He named "silent variable redefinitions on typos" and "issues with variable scope" as the reasons, and wrote that the team wanted "only one way to declare new variables in 1.0", while knowing that many people liked the Python-like way. He left a door open: the old behavior could come back later "as an additive change post-1.0". The plan was a warning in the next nightly and an error before 1.0. In the end, Mojo v1.0.0 (2026-08-11) made a missing `var` a warning, under the heading "Explicit over implicit" in its [release notes](https://mojolang.org/releases/v1.0.0/), and v1.1.0 (2026-09-17) made it an [error](https://mojolang.org/releases/v1.1.0/).

If you read older Mojo code, or older versions of this Miji, you will meet the
following form. It no longer compiles:

```mojo fails
# src/basic/variables/variable_creation_without_var.mojo
# This code will not compile. Since Mojo v1.1.0, a new variable needs `var`.
def main():
    a = 1
    b = 2.5
    c = "Hello, world!"
    d = [1, 2, 3]
```

Adding a type annotation does not help: `d: List[Int] = [1, 2, 3]` gives the
same error.

::::

### Type annotations

Python is a dynamic, strongly-typed language. When we say that it is
strongly-typed, we mean that Python enforces type checking at runtime and there
are less implicit type conversions. When we say that it is dynamic, we mean that
Python does not require you to declare the type of a variable before using it.
You can assign any value to a variable, and Python will determine its type at
runtime. Python also supports type hints, which allow you to annotate the types of function arguments (from Python 3.5) and variables (from Python 3.6), but these are
**optional** and do not affect the runtime behavior and performance of the code^[Compilers like Cython and
mypyc may use type hints for partial optimization.].
Giving incorrect type hints will not cause any errors. Python's type hints
are primarily for static analysis tools and IDEs to help you catch potential
errors before running the code, and it also helps other developers (or yourself
in future) understand your code better.

In contrast, Mojo is statically compiled. Therefore, data types of variables
must be known at compile time so that the compiler can allocate appropriate memory
space.

The syntax for type annotations in Mojo is `var name: Type`, where the type
always follows the variable name with a colon `:`. This is similar to Python's
type hints. Some early programming languages, like C or C++, use the syntax
`Type name` to declare a variable.

### Type inference

As mentioned above, Mojo compiler is smart enough to **infer** the type of
variable based on the literals, expressions, and the returns of functions. Thus,
you do not need to always provide type annotations when you create a variable.
We will discuss this in detail in Chapter
[Literals and type inference](../basic/literal.md).

Nevertheless, it is still recommended that you write the type, especially when you are not sure
about the default types of literals or expressions.

For example, the following code is good because it will lead to no ambiguity:

::: code-group

```mojo
# src/basic/variables/type_annotations.mojo
def main():
    var a: Float64 = 120.0  # Use type annotations for literals
    var b: Int = 24  # Use type annotations for literals
    var c = String("Hello, world!")  # Use explicit constructors
    var d = Int128(100) ** Int128(2)  # Use explicit constructors

    print(a, b, c, d)
```

:::

In an exercise in Chapter [Data types - basic](../basic/types#exercises-on-integer-types), we
will see that absence of type annotations can sometimes lead to unintended
behaviors.

::: tip Inlay hints

Some IDEs provide inlay hints that show the inferred types of variables. You
can use it to check whether the compiler has inferred the data type correctly.
For example, the Rust and Python extensions of Visual Studio Code provide inlay
hints. Mojo does not yet provide this feature.

:::

## Value re-assignment

Once a value is created, we can always change its value using equal sign `=`.
This is called **value re-assignment**. The type of the variable must be
compatible with the new value, otherwise, you will get a compilation error. For
example, the following code is valid:

```mojo
# src/basic/variables/reassign_values.mojo
def main():
    var a: Int = 1
    a = 10
```

Note that the following code is incorrect because `a` is of type `Int` and
cannot be assigned a `String`.

```mojo fails
# src/basic/variables/reassign_values_with_different_types.mojo
def main():
    var a: Int = 1
    a = "Hello!"
```

```console
error: cannot implicitly convert 'StringLiteral["Hello!"]' value to 'Int'
    a = "Hello!"
        ^~~~~~~~
```

You can think of value re-assignment as disposing of the old value from the vault and
putting a new value into it. The name, type, and address printed on the door
of the vault remain unchanged.

The short forms that you know from Python, e.g., `a += 1` or `a *= 2`, also work in Mojo. You can also create two variables in one line with `var a, b = 1, 2`. We will see more of this in Section [Unpack a tuple](../basic/collections#unpack-a-tuple) of Chapter Data types - dict, set, tuple.

## Use of variables

Once a variable is created, you can use it in your code by referring to its
name. This is called using the variable. When you use a variable, the Mojo
compiler will look up the symbol table to find the information of the variable.
Then it will retrieve the value from the memory address.

This name-to-value mapping is straightforward. You do not need to use any extra
syntax or operators. Just write down the name of the variable, and the compiler
will find out the value for you.

You can think of this process with our previous metaphor as follows:

First, you provide the name of the vault (variable) to the Mojo compiler, let's
say, `a`. The Mojo compiler will then look up the room and find the vault with
the specified name `a`.

![symbol table as vaults](/graphs/symbol_table_as_vaults.jpg)

It is in the middle of the first row. The Mojo compiler opens the vault and
retrieves the value stored inside it. You have seen the open vault in the second picture of Section [Initialized and uninitialized variables](#initialized-and-uninitialized-variables).

## Assign values between variables

Recall that, in section
[Conceptual model of Python variables](#conceptual-model-of-python-variables),
we have discussed how variables in Python are fundamentally different from those
in Mojo. This difference also affects how we assign values between variables.

In Python, we can use the syntax `variable_b = variable_a` to bind the name `variable_b` to the object that `variable_a` is referring to. In other
words, if an object with ID `140703303123456` is referred to by the name
`variable_a`, then after the assignment, it will be referred to by both names
`variable_a` and `variable_b`. Thus, both names refer to the **same object** in
memory. For example,

```python
# src/basic/variables/assign_values_between_variables.py
def main():
    a = 1  # `a` is now referring to an int object with value 1
    b = a  # `b` is now referring to an int object with value 1
    print("a =", a)
    print("b =", b)
    print("id(a) = id(b):", id(a) == id(b))

    str1 = "Hello"  # `str1` is now referring to a string object with value "Hello"
    str2 = str1  # `str2` is now referring to the same string object as `str1`
    print("str1 =", str1)
    print("str2 =", str2)
    print("id(str1) = id(str2):", id(str1) == id(str2))

    lst1: list[int] = [1, 2, 3]
    # `lst1` is now referring to a list object with three integers
    lst2: list[int] = lst1  # `lst2` is now referring to the same list object as `lst1`
    print("lst1 =", lst1)
    print("lst2 =", lst2)
    print("id(lst1) = id(lst2):", id(lst1) == id(lst2))


main()
```

```output python
a = 1
b = 1
id(a) = id(b): True
str1 = Hello
str2 = Hello
id(str1) = id(str2): True
lst1 = [1, 2, 3]
lst2 = [1, 2, 3]
id(lst1) = id(lst2): True
```

In Mojo, the syntax `variable_b = variable_a` would lead to a **copy** operation
if the types are implicitly copyable. For now, you may think of implicitly
copyable types as simple data types like integers, floating-point numbers, and
strings.

Do note the difference here: in Python, both `variable_a` and `variable_b` refer
to the same object in memory; in Mojo, the value of `variable_a` is copied to
the memory location of `variable_b`. Thus, after the assignment, `variable_a`
and `variable_b` refer to **different memory locations** with the
**same value**.

For example:

```mojo
# src/basic/variables/assign_values_between_variables.mojo
def main():
    var a = 1  # Put the value 1 into the variable with name `a` and type `Int`
    var b = a  # Copy the value of `a` into the variable with name `b` and type `Int`
    print("a =", a)
    print("b =", b)
    print(
        "a and b have the same address:",
        Pointer(to=a) == Pointer(to=b),
    )

    var str1: String = "Hello"
    var str2 = str1
    print("str1 =", str1)
    print("str2 =", str2)
    print(
        "str1 and str2 have the same address:",
        Pointer(to=str1) == Pointer(to=str2),
    )
```

```output mojo
a = 1
b = 1
a and b have the same address: False
str1 = Hello
str2 = Hello
str1 and str2 have the same address: False
```

Here, `Pointer(to=a)` gives us the address of `a`. Thus, `Pointer(to=a) == Pointer(to=b)` checks whether the two variables are at the same address, like `id(a) == id(b)` in Python. You do not need to know more about pointers now. We will discuss them in Chapter [References](../advanced/references#references-are-not-pointers).

As you can see, even though `a` and `b` have the same value, they are stored in
different memory locations. The same applies to `str1` and `str2`.

The following figure runs three lines in both languages, and each row shows the memory after one line. In Python, the arrows go from the names to the objects, and two names can refer to the same object. In Mojo, each name is on its own vault (and you write `var` in the first two lines). A shaded box is new or has changed. In the end, `a` is `2` and `b` is `1` in both languages. In Python, the name `a` now refers to another object. In Mojo, the value of `a` has changed, and `b` still has its own copy:

```sketch
title: the same three lines in Python and in Mojo
size: 500 322

text 190 14 Python {.bold .middle}
text 405 14 Mojo {.bold .middle}

line 0 32 500 32 {.gray}
text 6 82 `a = 1`
name 160 42 a
arrow 160 64 178 86
box 160 88 56 28 1 {.hl .round}
tag 366 66 a
box 346 88 56 28 1 {.hl}

line 0 126 500 126 {.gray}
text 6 176 `b = a`
name 160 136 a
name 216 136 b
arrow 160 158 178 180
arrow 216 158 198 180
box 160 182 56 28 1 {.round}
tag 366 160 a
box 346 182 56 28 1
tag 446 160 b
box 426 182 56 28 1 {.hl}

line 0 220 500 220 {.gray}
text 6 270 `a = 2`
name 272 230 a
name 216 230 b
arrow 272 252 272 274
arrow 216 252 198 274
box 160 276 56 28 1 {.round}
box 244 276 56 28 2 {.hl .round}
tag 366 254 a
box 346 276 56 28 2 {.hl}
tag 446 254 b
box 426 276 56 28 1
```

When in Mojo, do as Magicians do: be aware of the underground differences
between Python and Mojo variables, and always remember that
`variable_b = variable_a` means copying the value of `variable_a` into
`variable_b`, not making them refer to the same object in memory.

::: info Explicit copyable types

You may wonder why I did not mention lists in the above example. This is because
lists are not implicitly copyable in Mojo. If you want to copy a list, you have
to use the `copy()` method explicitly, like `list_b = list_a.copy()`. We will
discuss this in detail in Chapter [Copy and move](../basic/copy)
later.

:::

## Scope of variables

The scope of a variable is the region of code where the variable can be
accessed. It is determined by the location where the variable is defined (or,
declared). A typical code block is a function, a for loop, a while loop, an if
statement, etc.

If you declare a variable inside a function, then the variable can only be
accessed within that function. If you declare a variable inside a for loop, then
the variable can only be accessed within that loop. See the following example
that won't work:

```mojo
# src/basic/variables/use_variables_of_sub_scopes.mojo
# This code will not compile
def main():
    if True:
        var a: Int = 1
        print(a)
    print(a)  # This will cause an error
```

```console
error: use of unknown declaration 'a'
    print(a)  # This will cause an error
          ^
```

This is because the variable `a` is declared inside the `if` statement and only
accessible within that `if` statement. When the program goes out of the `if`
statement, the name `a` is no longer known. Therefore, when you try to access `a` in the second `print(a)`,
it cannot find the variable `a` anymore.

This is probably the first thing that surprises a Python user. In Python, an `if` block is not a scope of its own, and a variable that is created in it can still be used after it. Let's compare:

::: code-group

```mojo fails
# src/basic/variables/variable_set_in_branches_errors.mojo
# This code will not compile
def main():
    var temperature = 31
    if temperature > 30:
        var advice = "Stay at home"
    else:
        var advice = "Go for a walk"
    print(advice)
```

```python
# src/basic/variables/variable_set_in_branches.py
def main():
    temperature = 31
    if temperature > 30:
        advice = "Stay at home"
    else:
        advice = "Go for a walk"
    print(advice)


main()
```

```output python
Stay at home
```

:::

The Python code works, but the Mojo code gives you the error `use of unknown declaration 'advice'`. In Mojo, each of the two blocks has its own `advice`, and both names are gone when we reach `print(advice)`. The way to fix it is to declare the variable before the `if` statement, and only assign to it in the blocks:

```mojo
# src/basic/variables/variable_set_in_branches.mojo
def main():
    var temperature = 31
    var advice: String  # Declare it here, without a value
    if temperature > 30:
        advice = "Stay at home"
    else:
        advice = "Go for a walk"
    print(advice)
```

```output mojo
Stay at home
```

The following figure shows the lines where the name `advice` can be used. The green part means that the variable has a value, and the dashed part means that it has no value yet, like an empty vault:

```timeline
title: a name can be used until the end of the block in which it is declared

does not compile                  | in `if` | in `else`
var temperature = 31
if temperature > 30:
    var advice = "Stay at home"   | +
else:
    var advice = "Go for a walk"  |         | +
print(advice)                                            => no: no `advice` here
---
compiles                          | `advice`
var temperature = 31
var advice: String                | :
if temperature > 30:              | :
    advice = "Stay at home"       | +
else:                             | :
    advice = "Go for a walk"      | +
print(advice)                     | +                    => yes: has a value
```

Note that there is no `var` before the two assignments, because the name already exists. Mojo also checks that `advice` gets a value in every case. If you forget the `else` block, you get the error `use of uninitialized value 'advice'`. In Python, you only find such a mistake when the program runs into it, with an `UnboundLocalError`.

The same rule applies to other blocks, e.g., `for`, `while`, `with`, and `try`. If you want to use a variable after a loop, give it a first value before the loop, e.g., `var last = 0`, because Mojo cannot know whether the loop runs at all. If a variable gets its value in a `try` block, the `except` block must give it a value, too, or leave the function (see Chapter [Error handling and raises](../basic/errors)).

These rules would have saved me from a mistake of my own. I have written programs that optimize an input method for Chinese characters, i.e., a way to type them on an ordinary keyboard. Each character is made of components (roots), and each root gets a code, e.g., the key `A`. In each round, the program takes one root, tries all codes, and keeps the one with the lowest cost. Here is a simplified version, with the mistake that I made:

```python
# src/basic/variables/best_code.py
def main():
    roots = ["wood", "water"]
    mapping = ["A", "C"]  # the current codes
    current = [5, 2]  # the current costs, lower is better
    codes = ["A", "B", "C"]
    costs = [[5, 3, 4], [7, 8, 2]]  # one row for each root

    for i in range(len(roots)):
        best = current[i]
        for j in range(len(codes)):
            if costs[i][j] < best:
                best = costs[i][j]
                best_code = codes[j]
        mapping[i] = best_code
        print(roots[i], mapping[i])


main()
```

```output python
wood B
water B
```

Do you see the mistake? If no code is better than the current one, the root should keep its old code. Here, `water` should keep `C`. However, `best_code` still has the value from the previous round, so `water` gets the code of `wood`. Python does not complain, and the result is simply wrong.

In Mojo, you would write `var best_code: String` inside the outer loop, so each round has a variable of its own. If you then forget the case where nothing better is found, you get the error `use of uninitialized value 'best_code'`. The correct first value is the old code, i.e., `var best_code = mapping[i]`:

```mojo
# src/basic/variables/best_code.mojo
def main():
    var roots: List[String] = ["wood", "water"]
    var mapping: List[String] = ["A", "C"]  # the current codes
    var current: List[Int] = [5, 2]  # the current costs, lower is better
    var codes: List[String] = ["A", "B", "C"]
    var costs: List[List[Int]] = [[5, 3, 4], [7, 8, 2]]  # one row for each root

    for i in range(len(roots)):
        var best = current[i]
        var best_code = mapping[i]
        for j in range(len(codes)):
            if costs[i][j] < best:
                best = costs[i][j]
                best_code = codes[j]
        mapping[i] = best_code
        print(roots[i], mapping[i])
```

```output mojo
wood B
water C
```

Now `water` keeps its old code, as it should.

So far, we have tried to use a variable outside its block. What about the other direction? Variables declared in the parent scope can be accessed in the
child scope. For example, if you define a variable in a function, you can always
access this variable in a nested for loop inside that function. The code below
will work:

```mojo
# src/basic/variables/use_variables_of_parent_scopes.mojo
def main():
    var a: Int = 1  # Declare a variable in the parent scope
    print(a)  # Access the variable `a` in the parent scope is valid
    for _i in range(5):  # for loop as a child scope
        print(a)  # Access the variable `a` in the child scope is valid
```

However, a function that you define outside `main()` cannot see the variables of `main()`. You have to pass them in as arguments. Mojo also has no global variables, but you can define a constant outside all functions with the keyword `comptime`, e.g., `comptime PI = 3.14159` (see Chapter [Modules and packages](../basic/packages)).

Do not confuse the scope of a variable with its **lifetime**. The scope is the region of code where you can use the name. The lifetime is how long the value exists, and it is often shorter, because Mojo destroys a value right after its last use. This is a very important concept in Mojo. We will see it in action in Section [A first look at the life of a value](../advanced/ownership#a-first-look-at-the-life-of-a-value) of Chapter Ownership, and discuss it in detail in Chapter [Lifetimes and origins](../advanced/lifetimes).

## Re-declaring variables in nested scopes

In the previous section, I mentioned that, if you declare a variable using the
`var` keyword, it means that a variable is being created
**in the current code block (scope)**. Why do we have to emphasize this? Because it means that:

1. You cannot use the `var` keyword to declare a variable with the name of an
   existing variable in the same scope (we have discussed this "shadowing"
   above).
1. However, you can still use the `var` keyword to declare a variable with the
   same name as an existing variable in a **nested scope** (child scope). See
   the following example:

```mojo
# src/basic/variables/redeclare_variables_in_nested_scopes.mojo
def main():
    var a: Int = 1
    print("a =", a, " (before the if block)")
    if a < 10:
        var a: Float64 = 3.1415926
        print("a =", a, " (inside the if block)")
    print("a =", a, " (after the if block)")
```

```output mojo
a = 1  (before the if block)
a = 3.1415926  (inside the if block)
a = 1  (after the if block)
```

The following figure shows which variable the name `a` refers to in each line. The green part means that the name refers to this variable. The striped part means that the outer `a` still has its value, but the inner `a` hides it:

```timeline
title: after `var a` in the `if` block, the name `a` refers to another variable

                               | outer `a` | inner `a`
var a: Int = 1                 | +
print("a =", a, ...)           | +         |   => skip: prints the outer `a`: 1
if a < 10:                     | +         |   => skip: compares the outer `a`
    var a: Float64 = 3.1415926 | /         | +
    print("a =", a, ...)       | /         | + => skip: prints the inner `a`: 3.1415926
print("a =", a, ...)           | +         |   => skip: prints the outer `a`: 1
```

The last line prints `1` again. The reason is that, when you go into a nested scope (child code block), the Mojo
compiler allows you to overwrite the variable name in the parent scope. And the
overwritten variable only exists in the child scope. When you go out of the
child scope, the variable in the parent scope is still there, and you can access
it again. In the above example,

- You first define a variable `a` of type `Int` and value `1` in the `main`
  function.
- Then, you enter the `if` block and declare a new variable `a` of type
  `Float64` and value `3.1415926`. This new variable shadows the original
  variable `a` in the parent scope. Mojo compiler will allocate new memory space
  for this new variable, while keeping the memory space of the original variable
  `a` in the parent scope intact. When you print `a` inside the `if` block, it
  refers to the new variable with value `3.1415926`.
- Next, you go out of the `if` block, and the name `a` no longer refers to the new variable. The
  original variable `a` in the `main` function is still there. When you print
  `a` outside the `if` block, it refers to the original variable with value `1`.

How is this possible? The Mojo compiler will always keep track of the variable
names in different scopes. This means that the true, internal name of a variable
is actually a combination of its name and the scope it is defined in. For
example, the variable `a` in the `if` block has a different internal name
(identifier) from the variable `a` in the `main` function. The compiler will
never mix them up.

:::danger Why does Mojo require `var`?

Variable declaration (`var b = 2`) and variable assignment (`b = 2`) look almost
the same, but they do different things in a child scope. Since a new name always
needs `var`, writing `b = 2` in a child scope always changes the outer `b`; it
never creates a new one. See the following example:

```mojo
# src/basic/variables/unintended_reassignment_in_nested_scopes.mojo
def main():
    var a = 1
    if a == 1:
        a = 2  # Reassign `a` to 2
        # This `a` is the same variable as the outer `a`
        # They both refer to the same address in memory
    print("a=", a)

    var b = 1
    if b == 1:
        var b = 2  # Create a new variable `b` in the local scope
        # This `b` shadows the outer `b`
        # They refer to different addresses in memory
    print("b=", b)
```

```output mojo
a= 2
b= 1
```

The two `if` blocks differ only in the word `var`, but the results are different. The following figure shows why:

```timeline
title: `a = 2` changes the outer variable, and `var b = 2` creates a new one

without `var` in the `if` block | outer `a` | inner `a`
var a = 1            | +
if a == 1:           | +
    a = 2            | +         |   => skip: changes the outer `a`
print("a=", a)       | +         |   => skip: prints the outer `a`: 2
---
with `var` in the `if` block | outer `b` | inner `b`
var b = 1            | +
if b == 1:           | +
    var b = 2        | /         | + => skip: creates the inner `b`
print("b=", b)       | +         |   => skip: prints the outer `b`: 1
```

Let's say, you intend to create a new variable in the child scope, you use `b = 2`, and you think this is the correct way to create a new variable while keeping the variable `b` in the parent scope unchanged. When you run the code, you will be surprised that the value of `b` in the parent scope is changed to `2`. To keep the outer `b` unchanged, you must write `var b = 2`. You can also make the opposite mistake. If you write `var` out of habit, you create a new variable, and the outer one does not change.

This is why Mojo requires `var` for every new variable. There are two main
reasons:

1. **Explicitness**: Using `var` makes it clear that you are declaring a new
   variable. It is particularly helpful when you are working on a large codebase
   or collaborating with others. You can easily identify where variables are
   declared and what their types are. It also allows you to put all variable
   declarations at the beginning of a function, which is a common practice in
   many programming languages.
1. **Error prevention**: Using `var` helps to prevent accidental overwriting of
   the values of variables in the parent scope, as shown in the example above.

:::

## Unused variables

In Mojo, if a variable is declared but not used, the compiler will issue a
warning. This is to help you identify potential mistakes that you may have
overlooked in your code. For example, the following code will generate a
warning:

```mojo
def main():
    var a = "unused variable"
```

```console
warning: assignment to 'a' was never used; assign to '_' instead?
    var a = "unused variable"
            ^
```

In this case, we should consider removing this variable.

Another situation is when you do a loop over a list or a range, but do not use
the loop variable. For example:

```mojo
def main():
    for i in range(5):
        print("Hello, world!")
```

You will get a warning like this:

```console
warning: assignment to 'i' was never used; assign to '_' instead?
    for i in range(5):
                  ^
Hello, world!
Hello, world!
Hello, world!
Hello, world!
Hello, world!
```

In this case, you can use the **underscore** `_` as a prefix to indicate that
this variable is a **temporary variable** that you do not intend to explicitly
use. So the code can be rewritten as follows:

```mojo
def main():
    for _i in range(5):
        print("Hello, world!")
```

## Exercises

Now it is your turn. Try to find the answers before you run the code!

::: tip Exercise: find the three errors

The following program was translated from Python word for word. The translator was in a hurry and forgot three things. Find them, and correct the program so that it prints `A 95 points`.

```mojo fails
# src/basic/variables/find_errors_exercise.mojo
# This code will not compile
def main():
    var score = 80
    bonus = 15
    score = score + bonus
    if score > 90:
        var grade = "A"
    else:
        var grade = "B"
    score = "95 points"
    print(grade, score)
```

:::

::: details Answer

1. `bonus` is a new name, so it needs `var`.
1. `grade` is created in the two blocks and is not known after them. Declare it before the `if` statement.
1. `score` is an `Int` and cannot become a `String`. Use another name for the text.

```mojo
# src/basic/variables/find_errors_exercise_answer.mojo
def main():
    var score = 80
    var bonus = 15
    score = score + bonus
    var grade: String
    if score > 90:
        grade = "A"
    else:
        grade = "B"
    var text = "95 points"
    print(grade, text)
```

```output mojo
A 95 points
```

:::

::: tip Exercise: the lost total

The following program should add up the three prices. It compiles, but the last line is `total: 0`. What do the three lines before it show, and why is the total lost? Correct the program. Then extend it, so that it also prints the last price after the loop.

```mojo
# src/basic/variables/total_exercise.mojo
def main():
    var total = 0
    for price in range(1, 4):
        var total = total + price
        print(total)
    print("total:", total)
```

:::

::: details Answer

The program prints `1`, `2`, `3`, and `total: 0`. With `var total = total + price`, each round of the loop creates a new variable, which hides the `total` outside the loop. It starts from the outer value `0`, adds one price, and is gone at the end of the round. The outer `total` never changes.

Delete the `var` inside the loop. Then `total = total + price` assigns to the outer variable. The loop prints `1`, `3`, `6`, and the last line is `total: 6`.

For the last price, write `var last = 0` before the loop, `last = price` inside it, and print `last` after the loop.

:::
