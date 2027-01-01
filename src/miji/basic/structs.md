---
description: "Structs in Mojo, compared with Python classes: how to define fields and methods, overload operators, and how a struct lies in memory, with complex numbers as the example."
---

# Structs

> You exist as a free spirit until you join a group, whereupon you are
> rechristened as a ***Spirit von der Gruppe***.  
> -- Yuhao Zhu, *Gate of Heaven*

Though Python does not have the concept of "struct", it has a similar concept
called "class". In many cases, you can use a struct to achieve the same
functionality as a class in Python. These, I put the struct in the "basic" part
of this Miji Book.

[[toc]]

## What is a struct?

A struct is a composite data structure which contains multiple variables
(fields) and functions (methods). The values of the fields are stored in a
contiguous block of memory, and the methods are used to manipulate the data of
the struct. All types in Mojo are structs, including the built-in types like
`Int`, `Float64`, `String`, etc. By defining a struct, you can create your own
data types.

Structs are used to represent (with some abstraction) the real-world entities or
concepts. For example, a point with two coordinates can be represented two
numerical variables, `x` and `y`. But this is not convenient to use. We want a
way to access these values with in single namespace (or, we want to access these
values with a single pointer). Thus, we group these two variables into a struct,
which is called `Point`. We can then access the values by means of `Point.x` and
`Point.y`.

This idea of grouping multiple variables into a single namespace can also be
extended to functions. For example, if we want to calculate the distance between
a point and the origin `(0, 0)`, we can define a function `distance_from_zero()`
that takes a `Point` as an argument and returns the distance:

```mojo
def distance_from_zero(p: Point) -> Float64:
    return (p.x ** 2 + p.y ** 2) ** 0.5
```

However, the formulae to calculate the distance can vary among multiple types of
arguments, e.g. a point, a vector, a complex number, etc. Thus, it is more
convenient bind this function to the `Point` struct, so that we can access it
from a more explicit entry point.

What we do is simply move the function into the `Point` struct and take the
point itself as the first argument. Then we can use the function with
`Point.distance_from_zero()`.

You can see that the thing above are very similar to how fields and methods are
defined in a Python class. It can also implement the basic philosophy of
object-oriented programming (OOP), e.g., encapsulation, abstraction, and
polymorphism.

However, Mojo does not support inheritance like Python does, so we cannot define
a class that inherits from another class (and thus multiple inheritance is also
not possible). In Chapter [Generic and traits](../advanced/generic.md), we will
see that you can use traits as a solution. This is a philosophy called
"composition over inheritance".

::: background Structs now, classes later?

Python users often ask when Mojo will get classes. As of Mojo v1.3.0, the official answer is "eventually". The Mojo Manual page [Structs](https://mojolang.org/docs/manual/structs/) says that "Eventually, Mojo will also support classes to match the behavior of Python classes." It also says what structs give up, and what they gain: "Mojo structs are static: they are bound at compile-time (you cannot add methods at runtime)", and "the static nature of structs helps Mojo run your code faster."

The [Mojo roadmap](https://mojolang.org/project/roadmap/) splits the work into phases, and classes belong to Phase 3, "Dynamic object-oriented programming", together with "untyped variables … inheritance, etc." That phase is marked as not started. The roadmap says that its phases "have no timeline for completion", and that Modular will "defer detailed planning and scoping until the earlier phases are done".

An older design note, [Mojo and Dynamism](https://github.com/modular/modular/blob/main/Mojo/proposals/mojo-and-dynamism.md), sketches two kinds of classes: "fully dynamic" ones as in Python, and "constrained dynamic" ones that use a table of methods (a vtable) and cannot have methods added or removed. Note that its status is still "Proposed", so read it as an idea, not a plan.

Until then, you define your own types with structs (and, since Mojo v1.3.0, with enums and unions). For Mojo's relation to Python as a whole, e.g., whether it will become a superset of Python, see Chapter [Introduction](../intro.md).

:::

The following table summarizes the similarities and differences between Mojo
structs and Python classes:

| Feature                    | Mojo                                    | Python                                                          |
| -------------------------- | --------------------------------------- | --------------------------------------------------------------- |
| Define structs             | `struct StructName[parameters](Trait):` | `class ClassName(ParentClass):`                                 |
| Define fields (attributes) | `var name: Type`                        | No declaration needed, optionally `name: Type` or `name = None` |
| Define methods             | `def method(self):`                     | `def method(self):`                                             |
| Static methods             | `@staticmethod`                         | `@staticmethod`                                                 |
| Initializer method         | `def __init__(out self):`               | `def __init__(self):`                                           |
| Parametrization            | Yes, define parameters in `[]`          | No                                                              |
| Inheritance                | Limited (via default method of trait)   | Supports hierarchical inheritance                               |
| Composition                | Yes, via traits                         | Possible                                                        |
| Constructor                | `var obj = StructName(arg1, arg2, ...)` | `obj = ClassName(arg1, arg2, ...)`                              |
| Call fields (attributes)   | `obj.name`                              | `obj.name`                                                      |
| Call methods               | `obj.method()`                          | `obj.method()`                                                  |

## Define a struct

The keyword `struct` is used to define a struct in Mojo. A general syntax is as
follows:

```mojo
struct StructName[para1: Type1, para2: Type2](Trait1, Trait2):

    # Declare fields (attributes)
    var field1: Type1
    var field2: Type2

    # Define methods (struct functions)
    def __init__(out self, arg1: Type1, arg2: Type2):
        """Initialize the struct with given arguments."""
        ...

    def method1(self, arg1: Type1, arg2: Type2) -> ReturnType:
        """Returns something."""
        ...
```

First, you need to use the `struct` keyword and provide a name for the struct.

Then, optionally, you can define parameters in square brackets `[]`. We will
discuss this in the later Chapter
[Parametrization](../advanced/parameterization).

The struct can also implement one or more traits, which is a way to define
shared behavior across different types. The traits are defined in parentheses
`()`. This syntax is similar to how we define a class that inherits from another
class in Python. We will discuss more about this in Chapter
[Generic and traits](../advanced/generic.md).

Within the code block of the struct, you can declare the fields (attributes) of
the struct using the `var` keyword, followed by the field name and its type. It
is just like declaring a normal variable, but this time,
**we cannot omit the `var` keyword and the type annotation**. These two things
are mandatory for Mojo compiler to know how much memory is needed to store the
struct.

You can also define methods (special functions that are defined within structs) using the `def` keyword. We have already discussed the functions in Chapter [Functions](./functions.md), nothing special here. The only difference is that the first argument of the method is `self`, which means that the function will operate on the instance of the struct.

When we call a method of a struct, we use the dot notation, just like we do in
Python. For example, if we have a variable `obj` of the type `StructName` (we
also say that `obj` is an instance of `StructName`), we can call its method
`method1()` in two ways:

1. `StructName.method1(obj, arg1, arg2)`. This is just like calling a normal
   function. The variable `obj` is passed as the first argument to the method,
   the same as the signature of the method.
1. `obj.method1(arg1, arg2)`. This is equivalent and shorter than the first way,
   but it is more common and elegant. In this way, we can omit the first
   argument `self` and simply call the method with the remaining arguments.

Similar to Python, we have a special method called `__init__()` that is used to
initialize the struct instance. This method allows us to use the name of the
struct as a constructor, for example, `var obj = StructName(arg1, arg2)` as we
have encountered many times in previous chapters
([Data types](../basic/types.md)). The one minor addition is the keyword `out`
is needed before `self` in the `__init__()` method.

## Example struct - complex number

Let's now look at a simple example, a `Complex` struct that represents a complex
number with real and imaginary parts. We will define the struct with two fields,
`real` and `imag`, and some useful methods to manipulate complex numbers, such
as addition and multiplication. For comparison, we will also show the equivalent
Python code at the same time.

### Define fields

First, we define the struct with the name `Complex` and two fields, `real` and
`imag`. We also use the docstring to describe the struct and its fields, for
better documentation and understanding. The Mojo code as well as the Python
equivalent are as follows:

::: code-group

```mojo
# src/basic/structs/complex_number.mojo
struct Complex(Writable):
    """Complex number with real and imaginary parts."""

    var real: Float64
    """Real part of the complex number."""
    var imag: Float64
    """Imaginary part of the complex number."""
```

```python
# src/basic/structs/complex_number.py
class Complex:
    """Complex number with real and imaginary parts."""
    
    # Define fields (attributes)
    # These are not mandatory in Python, but good for documentation.
    real: float  # Real part of the complex number
    imag: float  # Imaginary part of the complex number
```

:::

### Basic methods

Next, we define the `__init__()` method to enable users to use the constructor
to initialize the struct instance with the given real and imaginary parts.

We also define a `write_to()` method to to enable `print()` function to work on
the struct. The Mojo code and Python equivalent are as follows:

::: code-group

```mojo
# src/basic/structs/complex_number.mojo
struct Complex(Writable):
    """Complex number with real and imaginary parts."""

    var real: Float64
    """Real part of the complex number."""
    var imag: Float64
    """Imaginary part of the complex number."""

    def __init__(out self, real: Float64 = 0.0, imag: Float64 = 0.0):
        """Initializes a complex number with real and imaginary parts.

        Args:
            real: The real part of the complex number (default is 0.0).
            imag: The imaginary part of the complex number (default is 0.0).
        """
        self.real = real
        self.imag = imag

    def write_to[T: Writer](self, mut writer: T):
        """Writes the complex number to a writer."""
        if self.imag < 0:
            writer.write(self.real, self.imag, "i")
        else:
            writer.write(self.real, "+", self.imag, "i")


def main():
    var c1 = Complex(3.0, 4.0)
    var c2 = Complex(1.0, -2.0)
    var c3 = Complex()

    print("Complex number c1:", c1)
    print("Complex number c2:", c2)
    print("Complex number c3:", c3)
```

```output mojo
Complex number c1: 3.0+4.0i
Complex number c2: 1.0-2.0i
Complex number c3: 0.0+0.0i
```

```python
# src/basic/structs/complex_number.py
class Complex:
    """Complex number with real and imaginary parts."""
    
    # Define fields (attributes)
    # These are not mandatory in Python, but good for documentation.
    real: float  # Real part of the complex number
    imag: float  # Imaginary part of the complex number

    def __init__(self, real: float = 0.0, imag: float = 0.0):
        """Initialize a complex number with real and imaginary parts."""
        self.real = real
        self.imag = imag

    def __str__(self) -> str:
        """Return a string representation of the complex number."""
        if self.imag < 0:
            return f"{self.real}{self.imag}i"
        else:
            return f"{self.real}+{self.imag}i"
    
def main():
    c1 = Complex(3.0, 4.0)
    c2 = Complex(1.0, -2.0)
    c3 = Complex()
    
    print("Complex Number 1:", c1)
    print("Complex Number 2:", c2)
    print("Complex Number 3:", c3)

main()
```

```output python
Complex Number 1: 3.0+4.0i
Complex Number 2: 1.0-2.0i
Complex Number 3: 0.0+0.0i
```

:::

It is expected, yet several things to note here:

1. The `__init__()` method is defined with the `out` keyword before `self`,
   which is required in Mojo to indicate that `self` is the output of the
   method.
1. We set default values for the `real` and `imag` parameters in the
   `__init__()` method, so that we can create a complex number without providing
   any arguments.
1. The `write_to()` method is defined to enable the `print()` function to work
   on the struct. The `write_to()` method reads in a `Writer` instance, and
   writes the complex number components and necessary symbols to it. Since the
   `writer` object needs to be modified, we use the `mut` keyword to indicate
   that it is mutable.
1. The `write_to()` method is a general method that can be used by many
   different structs. In Mojo, we call a behavior that can be shared among
   different types a **trait**. In this case, we say that the `Complex` struct
   conforms to the `Writable` trait, which means it has a `write_to()` method
   and can be printed using the `print()`.
1. We need to explicitly declare the traits in the struct definition, i.e.,
   `struct Complex(Writable):`. This syntax is similar to how we define a class
   that inherits from another class in Python. We will discuss traits in Chapter
   [Generic and traits](../advanced/generic.md) later.

::: tip Traits and methods

The concept of traits and how to use them will be covered by this Miji as an
advanced topic. However, for now, you just need to remember it in the following
way:

Some special dunder methods, such as `write_to()`, `__int__()`, `__len__()`,
etc, are corresponding to some traits, such as `Writable`, `Intable`, `Sized`,
etc. If you define these methods in your struct, you have to **explicitly** put
the trait name in the struct definition, e.g., `struct Complex(Writable):`.

If you forget to do so, the Mojo compiler will raise an error and remind you
which trait you need to add into the parentheses of the struct definition. So,
don't worry too much about it for now.

If you are interested in which traits are available in Mojo, you can check
Section
[Dunder methods and built-in functions](../advanced/generic#dunder-methods-and-built-in-functions).

:::

::: info Comments on the Python equivalent

The major difference between Mojo and Python in this part is that Mojo uses the
`write_to()` method to enable the `print()` function, while Python uses the
`__str__()` method.

In Mojo, `write_to()` is the only method you need: it powers both `print(c1)` and `String(c1)`. You may still write a `__str__()` method as an ordinary method of your own, but nothing built-in asks for it any more.

:::

::: background Why `print()` asks for `write_to()`, not `__str__()`

For a long time, Mojo did what Python does: `print()` asked each argument for a `String`, through the `Stringable` trait and its `__str__()` method. Mojo v24.5 (September 2024) changed this, and its changelog explains why. For `print(a, b, c)`, each argument first had to be turned into a new `String` on the heap, so the call needed at least three heap allocations, and more if a `__str__()` method glued strings together itself.

Since v24.5, `print()` asks each argument to write itself into the output instead, "avoiding unnecessary intermediate String heap allocations". The trait was first called `Formattable`, with a method `format_to()`. Mojo v24.6 renamed them to `Writable` and `write_to()`, and added a `Writer` trait that brought printing and file writing, in the changelog's words, to "the same speed as C".

For a while, a type often implemented both methods, because `str()` still asked for `Stringable`. The v24.5 changelog showed how to write `__str__()` in terms of the new method, a pattern that, in its words, "minimizes boilerplate and duplicated code". Mojo v0.26.2 (March 2026) deprecated `Stringable` and `Representable` in favor of "the unified `Writable` trait, which provides default implementations". They were removed from the standard library soon after ([commit](https://github.com/modular/modular/commit/d8895f1e3030d364d1e834bdb20ec0dd0863d691)), so Mojo v1.0.0b1 no longer has them, and `write_to()` does both jobs.

:::

::: tip Printing a struct without `write_to()`

If a struct conforms to `Writable` but does not define `write_to()`, it can still be printed. Mojo writes the name of the struct and its fields, like `Complex(real=1.0, imag=2.0)`. This is handy for debugging. Define your own `write_to()` when you want a nicer output, such as `1.0+2.0i`.

If you know Rust, listing `Writable` works like `#[derive(Debug)]`: every field of the struct must also be `Writable`, otherwise the compiler stops with an error.

:::

### Arithmetic operators

Now we have finished the basic IO functionality of the `Complex` struct. The
next step is to implement some arithmetic operators to make it more useful, for
example, addition via `+` and multiplication via `*`, etc.

In Mojo, you can define the behavior of the arithmetic operators by defining
special methods with double underscores, such as:

- `__add__()` for addition (`a + b`)
- `__sub__()` for subtraction (`a - b`)
- `__mul__()` for multiplication (`a * b`)
- `__truediv__()` for division (`a / b`)

It is identical to Python, and we have partially discussed this in Chapter [Operators](../basic/operators.md). For now, we just use our knowledge of Python to define these methods in the `Complex` struct. Later, we will investigate the mechanism behind definement of operators in Section [Dunder methods and operator overloading](../advanced/generic#dunder-methods-and-operator-overloading) of Chapter Generic and traits.

The formulae for basic arithmetic operations on complex numbers are simple. As a
Pythonista, you can try to do this yourself before looking at the code below,
maybe starting with Python code and then converting it to Mojo.

::: code-group

```mojo
# src/basic/structs/complex_number.mojo
struct Complex(Writable):
    """Complex number with real and imaginary parts."""

    var real: Float64
    """Real part of the complex number."""
    var imag: Float64
    """Imaginary part of the complex number."""

    def __init__(out self, real: Float64 = 0.0, imag: Float64 = 0.0):
        """Initializes a complex number with real and imaginary parts.

        Args:
            real: The real part of the complex number (default is 0.0).
            imag: The imaginary part of the complex number (default is 0.0).
        """
        self.real = real
        self.imag = imag

    def write_to[T: Writer](self, mut writer: T):
        """Writes the complex number to a writer."""
        if self.imag < 0:
            writer.write(self.real, self.imag, "i")
        else:
            writer.write(self.real, "+", self.imag, "i")

    def __add__(self, other: Self) -> Self:
        """Adds two complex numbers."""
        return Complex(self.real + other.real, self.imag + other.imag)

    def __sub__(self, other: Self) -> Self:
        """Subtracts two complex numbers."""
        return Complex(self.real - other.real, self.imag - other.imag)

    def __mul__(self, other: Self) -> Self:
        """Multiplies two complex numbers."""
        return Complex(
            self.real * other.real - self.imag * other.imag,
            self.real * other.imag + self.imag * other.real,
        )

    def __truediv__(self, other: Self) raises -> Self:
        """Divides two complex numbers."""
        var denominator: Float64 = (
            other.real * other.real + other.imag * other.imag
        )
        if denominator == 0:
            raise Error("Cannot divide by zero in complex division.")
        return Complex(
            (self.real * other.real + self.imag * other.imag) / denominator,
            (self.imag * other.real - self.real * other.imag) / denominator,
        )


def main() raises:
    var c1 = Complex(3.0, 4.0)
    var c2 = Complex(1.0, -2.0)
    var c3 = Complex()

    print("Complex number c1:", c1)
    print("Complex number c2:", c2)
    print("Complex number c3:", c3)

    print("c1 + c2 =", c1 + c2)
    print("c1 - c2 =", c1 - c2)
    print("c1 * c2 =", c1 * c2)
    print("c1 / c2 =", c1 / c2)

    print("c1 + c3 =", c1 + c3)
    print("c1 - c3 =", c1 - c3)
    print("c1 * c3 =", c1 * c3)
    try:
        print("c1 / c3 =:", c1 / c3)
    except e:
        print("c1 / c3 raised:", e)
```

```output mojo
Complex number c1: 3.0+4.0i
Complex number c2: 1.0-2.0i
Complex number c3: 0.0+0.0i
c1 + c2 = 4.0+2.0i
c1 - c2 = 2.0+6.0i
c1 * c2 = 11.0-2.0i
c1 / c2 = -1.0+2.0i
c1 + c3 = 3.0+4.0i
c1 - c3 = 3.0+4.0i
c1 * c3 = 0.0+0.0i
c1 / c3 raised: Cannot divide by zero in complex division.
```

```python
# src/basic/structs/complex_number.py
class Complex:
    """Complex number with real and imaginary parts."""
    
    # Define fields (attributes)
    # These are not mandatory in Python, but good for documentation.
    real: float  # Real part of the complex number
    imag: float  # Imaginary part of the complex number

    def __init__(self, real: float = 0.0, imag: float = 0.0):
        """Initializes a complex number with real and imaginary parts."""
        self.real = real
        self.imag = imag

    def __str__(self) -> str:
        """Returns a string representation of the complex number."""
        if self.imag < 0:
            return f"{self.real}{self.imag}i"
        else:
            return f"{self.real}+{self.imag}i"
        
    def __add__(self, other: "Complex") -> "Complex":
        """Adds two complex numbers."""
        return Complex(self.real + other.real, self.imag + other.imag)
    
    def __sub__(self, other: "Complex") -> "Complex":
        """Subtracts two complex numbers."""
        return Complex(self.real - other.real, self.imag - other.imag)
    
    def __mul__(self, other: "Complex") -> "Complex":
        """Multiplies two complex numbers."""
        return Complex(
            self.real * other.real - self.imag * other.imag,
            self.real * other.imag + self.imag * other.real
        )
    
    def __truediv__(self, other: "Complex") -> "Complex":
        """Divides two complex numbers."""
        denominator: float = other.real * other.real + other.imag * other.imag
        if denominator == 0:
            raise ZeroDivisionError("Cannot divide by zero in complex division.")
        return Complex(
            (self.real * other.real + self.imag * other.imag) / denominator,
            (self.imag * other.real - self.real * other.imag) / denominator
        )
    
def main():
    c1 = Complex(3.0, 4.0)
    c2 = Complex(1.0, -2.0)
    c3 = Complex()
    
    print("Complex Number 1:", c1)
    print("Complex Number 2:", c2)
    print("Complex Number 3:", c3)

    print("c1 + c2 =", c1 + c2)
    print("c1 - c2 =", c1 - c2)
    print("c1 * c2 =", c1 * c2)
    print("c1 / c2 =", c1 / c2)

    print("c1 + c3 =", c1 + c3)
    print("c1 - c3 =", c1 - c3)
    print("c1 * c3 =", c1 * c3)
    try:
        print("c1 / c3 =:", c1 / c3)
    except ZeroDivisionError as e:
        print("c1 / c3 raised:", e)

main()
```

```output python
Complex Number 1: 3.0+4.0i
Complex Number 2: 1.0-2.0i
Complex Number 3: 0.0+0.0i
c1 + c2 = 4.0+2.0i
c1 - c2 = 2.0+6.0i
c1 * c2 = 11.0-2.0i
c1 / c2 = -1.0+2.0i
c1 + c3 = 3.0+4.0i
c1 - c3 = 3.0+4.0i
c1 * c3 = 0.0+0.0i
c1 / c3 raised: Cannot divide by zero in complex division.
```

:::

Great, it provides the expected results for addition, subtraction, and
multiplication. It also successfully raises an error when we try to divide `c1`
by `c3`, which is a complex number with zero real and imaginary parts (i.e.,
zero). Because `__truediv__()` may raise, it is marked `raises`, and the last
call is wrapped in a `try` block so that the program can report the error and
finish tidily.

Here are some notes:

1. We use `Self` in type annotations. This `Self` is a alias for the type of the
   struct itself, in this case, `Complex`. It is a convenient way to refer to
   the type of the struct without explicitly writing it out. If you rename the
   struct to something else, you do not need to change it everywhere in the
   code.
1. Since we raise an error in the `__truediv__()` method, we need to add the
   `raises` keyword after the return type annotation (`-> Self`) to indicate
   that this method may raise an error. This is similar to Python's `raise`
   statement, but in Mojo, we need to explicitly declare it in the method
   signature.
1. Because we used the division operator `/` in the main function, we also need
   to add the `raises` keyword after the `main()` function signature to indicate
   that the division may raise an error.

::: info Comments on the Python equivalent

There are some differences between Mojo and Python in this part:

1. In Mojo, we use `Self` to refer to the type of the struct itself. You can
   also use the struct name directly. In Python, however, if you want to give a
   type annotation for the struct, you need to use the struct name directly with
   quotation marks, e.g., `other: "Complex"`. From Python 3.11, you can also
   `from typing import Self` and use `Self` in type annotations, which is
   similar to Mojo's way.
1. In Python, you can raise different types of errors, such as `ZeroDivisionError`, `ValueError`, etc., and catch them separately. In Mojo, a function raises the generic `Error` type by default. You can define your own error type, but a function declares at most one error type in its signature. Since Mojo v1.3.0, you can catch different types of errors separately, with one `except` clause for each type, as in Python. See Section [Handle different types of errors](../basic/errors.md#handle-different-types-of-errors) of Chapter [Error handling and raises](../basic/errors.md).

Note that the error message in the Python's output is slightly different from
Mojo's, but it is still clear that the division by zero is not allowed.

```console
Complex Number 1: 3.0+4.0i
Complex Number 2: 1.0-2.0i
Complex Number 3: 0.0+0.0i
c1 + c2 = 4.0+2.0i
c1 - c2 = 2.0+6.0i
c1 * c2 = 11.0-2.0i
c1 / c2 = -1.0+2.0i
c1 + c3 = 3.0+4.0i
c1 - c3 = 3.0+4.0i
c1 * c3 = 0.0+0.0i
Traceback (most recent call last):
  File "/Users/ZHU/Programs/my-first-mojo-project/src/advanced/complex_number.py", line 65, in <module>
    main()
  File "/Users/ZHU/Programs/my-first-mojo-project/src/advanced/complex_number.py", line 63, in main
    print("c1 / c3 =:", c1 / c3)
  File "/Users/ZHU/Programs/my-first-mojo-project/src/advanced/complex_number.py", line 40, in __truediv__
    raise ZeroDivisionError("Cannot divide by zero in complex division.")
ZeroDivisionError: Cannot divide by zero in complex division.
```

:::

After implementing this simple `Complex` struct, I hope that, at this moment,
you have been convinced that Mojo's struct is not difficult. That is great! You
can begin to write your own Mojo structs if case you want to try it out
yourself.

::: tip Take a struct apart

We build a complex number with `Complex(real=0.0, imag=2.0)`. Since v1.2.0, you can also write something similar in a `case` statement to take a complex number apart, e.g., `case Complex(real=0.0, imag=b):` matches every purely imaginary number and binds its imaginary part to `b`. See Section [Struct patterns](../basic/matching#struct-patterns) in the next chapter.

:::

## Memory layout of struct

You may wonder how Mojo stores the struct in memory. In short, Mojo stores the fields of a struct in a **contiguous block of memory** on the stack, in the order in which they are declared. Each field starts at an offset that is a multiple of its **alignment**, which is its own size for a simple type such as `UInt8`, `Float16`, or `Int64`, and 8 bytes for a `String` or a `List`. Thus, there may be unused bytes between two fields, and the size of the whole struct is rounded up to a multiple of the largest alignment of its fields. The block of memory on the stack is **fixed in size** at run time, although it may further point to other blocks of memory on the heap for some fields that are composite types, e.g., `List`, `String`, etc. (see Section [Memory layout of List type](../basic/composite#memory-layout-of-list-type) and Section [Where a String keeps its bytes](../basic/string#where-a-string-keeps-its-bytes)).

Let's see a concrete example: a `Human` struct that represents a human with a
name (string), an age (8-bit unsigned integer ranging from 0 to 255), a height
in meters (16-bit floating number), and a birth date (list of 16-bit unsigned
integers representing year, month, and day). The code is as follows:

::: code-group

```mojo
# src/basic/structs/human.mojo
struct Human:
    """A simple human structure."""

    var name: String
    var age: UInt8
    var height: Float16
    var date: List[UInt16]

    def __init__(
        out self,
        name: String,
        age: UInt8,
        height: Float16,
        var date: List[UInt16],
    ):
        """Initializes a human with a name."""
        self.name = name
        self.age = age
        self.height = height
        self.date = date^
```

:::

We have four fields in the `Human` struct, and their types are fixed and known
at compile time. Note that the `String` and `List` types are composite types,
which means that:

1. Their actual data is stored on contiguous memory blocks (on heap or on
   stack), and the struct only contains a pointer to the data (i.e., `Pointer`).
1. They contain additional metadata (like size and capacity) in addition to the
   actual data.
1. The size of the unsafe pointer, the size and the capacity are 8 bytes each.
1. Since `String` and `List` are also structs, according to the rule mentioned
   above, the size of the `String` and `List` fields takes 24 bytes each
   (summation of the sizes of their own fields).

The size of each field of Human is thus summarized as follows:

| Field    | Type           | Size (bytes) | Note                                                                                 |
| -------- | -------------- | ------------ | ------------------------------------------------------------------------------------ |
| `name`   | `String`       | 24 (8 * 3)   | Contains three fields: data (`Pointer`), length (`Int`), capacity (`Int` with flags) |
| `age`    | `UInt8`        | 1            |                                                                                      |
| `height` | `Float16`      | 2            |                                                                                      |
| `date`   | `List[UInt16]` | 24 (8 * 3)   | Contains three fields: data (`Pointer`), capacity (`Int`), length (`Int`)            |

The total size of all fields of the `Human` struct is `24 + 1 + 2 + 24 = 51` bytes. However, `height` must start at an even offset, and `date` at a multiple of 8, so Mojo leaves one unused byte after `age` and four after `height`. The actual size of the `Human` struct is thus `56` bytes, and the 5 unused bytes are in the middle, not at the end.

When you create an instance of the `Human` struct, Mojo allocates a block of
memory on stack with size 56 bytes, and stores the values of the fields in this
block.

Below is a brief illustration of the memory layout of the `Human` struct. Note that the addresses are made up. The `name` is created from a string literal, so its pointer points to the letters of the literal in the data of the program, not to the heap, and its third word holds only flags (see Section [Where a String keeps its bytes](../basic/string#where-a-string-keeps-its-bytes)). The figure thus shows only the heap block of `date`.

```memory
title: `human: Human` takes 56 bytes on the stack

[stack] `var human = Human(...)`
Field  | `name` {cols=3} | `age` | unused {rows=3} | `height` | unused {rows=3} | `date` {cols=3}
Type   | String {cols=3} | UInt8 {rows=2} | Float16 {rows=2} | List[UInt16] {cols=3}
Part   | pointer | length | capacity | pointer | capacity | length
Offset | 0 | 8 | 16 | 24 | 25 | 26 | 28 | 32 | 40 | 48
Size   | 8 | 8 | 8 | 1 | 1 | 2 | 4 | 8 | 8 | 8
Value  | 0x1000 | 38 | flags | 124 | | 1.70 | | 0x2000 {#dp .hl} | 3 | 3

[heap] the elements of `date`
Element | 1901 {#d0} | 2 | 5
Type    | UInt16 | UInt16 | UInt16
Address | 0x2000-0x2001 | 0x2002-0x2003 | 0x2004-0x2005

dp -> d0 : holds the address of the first element
```

<!-- ::: tip Fetch value of a field in a struct

This may be beyond the scope of this Miji, but you may wonder how Mojo fetches the value of a field in a struct, e.g., `print(human.name)`.

The answer is that Mojo fetches this value at the correct address and with the correct type information.

Mojo always remembers the first address of the struct of `human` in memory, which is `0x00` in the above example. It then uses the above memory layout to calculate the distance of the field `name` from the start of the struct's memory block, which is 24 bytes (8 bytes for `data`, 8 bytes for `size`, and 8 bytes for `capacity`). Such distance is called the **offset** of the field. Mojo calculates the address of the `name` field as `0x00 + 24 = 0x18`, and reads the value from this address.

::: -->

::: danger Verify the memory layout of a struct

You can easily (but not safely) verify whether the above memory layout is correct by casting the values in the memory block to a sequence of bytes or other types. Users of C language may be familiar with this approach. In Mojo, we could use the `unsafe_bitcast()` method of a `Pointer` to achieve this.

Note how many times the word "unsafe" appears in the code below. `UnsafePointer` was removed in Mojo v1.3.0 in favor of `Pointer`. It is the individual *operations* that are marked unsafe, not the type. Reading through a pointer at an offset you calculated yourself is exactly the kind of thing the compiler cannot check for you, so it makes you spell it out. We will look at this properly in Chapter [Unsafe pointers](../advanced/unsafe.md).

But be warned that this is an unsafe operation! You should not touch this unless you are sure about what you are doing.

```mojo
# src/basic/structs/human.mojo
from std.memory import Pointer


struct Human:
    """A simple human structure."""

    var name: String
    var age: UInt8
    var height: Float16
    var date: List[UInt16]

    def __init__(
        out self,
        name: String,
        age: UInt8,
        height: Float16,
        var date: List[UInt16],
    ):
        """Initializes a human with a name."""
        self.name = name
        self.age = age
        self.height = height
        self.date = date^


def main():
    var human = Human(
        "Yuhao Zihong Xianyong Mengzexianke Zhu",
        124,
        1.70,
        [UInt16(1901), UInt16(2), UInt16(5)],
    )
    var ptr = Pointer(to=human).unsafe_bitcast[UInt8]()
    print("Fields of `human: Human` on stack")
    print("Byte 0x00-0x07 should be `data: Pointer`:", end=" ")
    print(ptr.unsafe_offset(0).unsafe_bitcast[Int]()[unsafe_offset=0])
    print("Byte 0x08-0x0f should be `length: Int`:", end=" ")
    print(ptr.unsafe_offset(8).unsafe_bitcast[Int]()[unsafe_offset=0])
    print("Byte 0x18 should be `age: UInt8`:", end=" ")
    print(ptr.unsafe_offset(24).unsafe_bitcast[UInt8]()[unsafe_offset=0])
    print("Byte 0x1a-0x1b should be `height: Float16`:", end=" ")
    print(ptr.unsafe_offset(26).unsafe_bitcast[Float16]()[unsafe_offset=0])
    print("Byte 0x20-0x27 should be `data: Pointer`:", end=" ")
    print(ptr.unsafe_offset(32).unsafe_bitcast[Int]()[unsafe_offset=0])
    print("Byte 0x28-0x2f should be `capacity: Int`:", end=" ")
    print(ptr.unsafe_offset(40).unsafe_bitcast[Int]()[unsafe_offset=0])
    print("Byte 0x30-0x37 should be `length: Int`:", end=" ")
    print(ptr.unsafe_offset(48).unsafe_bitcast[Int]()[unsafe_offset=0])
    print("========================================")
    print("Data of `date: List[UInt16]` on heap")
    var date_ptr = human.date.unsafe_ptr()
    for i in range(0, 3):
        print(date_ptr[unsafe_offset=i], end=" ")
```

This matches the memory layout above:

```output mojo
Fields of `human: Human` on stack
Byte 0x00-0x07 should be `data: Pointer`: 4638916944
Byte 0x08-0x0f should be `length: Int`: 38
Byte 0x18 should be `age: UInt8`: 124
Byte 0x1a-0x1b should be `height: Float16`: 1.7001953
Byte 0x20-0x27 should be `data: Pointer`: 4460953600
Byte 0x28-0x2f should be `capacity: Int`: 3
Byte 0x30-0x37 should be `length: Int`: 3
========================================
Data of `date: List[UInt16]` on heap
1901 2 5 
```

:::

::: tip Why I use such a long name?

The name of the human in the previous example, "Yuhao Zihong Xianyong Mengzexianke Zhu", is quite long. Why did I choose such a long name? Because the `String` type in Mojo can store a short text inside the `String` struct itself, without pointing to a memory block elsewhere. A `String` occupies 24 bytes on a 64-bit machine, and up to 23 bytes of text can be kept inline in this way. A name of 38 bytes never fits, so the `String` always holds a pointer. (In fact, a `String` made from a literal points to the letters of the literal even when the text is short. Only a short text that is built or changed at run time is kept inline. See Section [Where a String keeps its bytes](../basic/string#where-a-string-keeps-its-bytes).)

Actually, this long name is not random. It consists my given name, my courtesy
name(s), my art name, and my family name.

:::

### Nested structs

A field of a struct can itself be a struct. In this case, the fields of the inner struct are stored inside the outer struct, in place, and there is no pointer between them. Only a field such as a `List` or a `String` points to memory elsewhere. Let's see an example:

```mojo
# src/basic/structs/nested_struct.mojo
from std.reflection import reflect
from std.sys import size_of


struct Date(Copyable):
    var year: UInt16
    var month: UInt8
    var day: UInt8

    def __init__(out self, year: UInt16, month: UInt8, day: UInt8):
        self.year = year
        self.month = month
        self.day = day


struct Student:
    var birthday: Date
    var scores: List[Int]

    def __init__(out self, birthday: Date, var scores: List[Int]):
        self.birthday = birthday.copy()
        self.scores = scores^


def main():
    var student = Student(Date(2008, 5, 1), [90, 85, 77])
    print("Date:", size_of[Date](), "bytes")
    print("Student:", size_of[Student](), "bytes")
    print("    birthday at", reflect[Student].field_offset[name="birthday"]())
    print("    scores at", reflect[Student].field_offset[name="scores"]())
    print("student.birthday.year =", student.birthday.year)
    print("student.scores =", student.scores)
```

```output mojo
Date: 4 bytes
Student: 32 bytes
    birthday at 0
    scores at 8
student.birthday.year = 2008
student.scores = [90, 85, 77]
```

`Date` takes 4 bytes: two for the year and one each for the month and the day. `Student` puts `birthday` at offset 0, leaves 4 bytes unused so that `scores` starts at offset 8, and takes 32 bytes in all. The following figure shows `student`. The three fields of `birthday` sit inside `student`, while `scores` points to its elements on the heap.

```values
title: `student` holds `birthday` in place and points to the elements of `scores`

[stack]
student: Student
  birthday: Date {cols=3} | scores: List[Int] {cols=3}
  year: 2008 | month: 5 | day: 1 | pointer {#p} | capacity: 3 | length: 3

[heap] the elements of `scores`
{#e}
  90 | 85 | 77

p -> e
```

In Python, on the other hand, the attribute `student.birthday` would refer to a separate `Date` object elsewhere in memory, in the same way as an item of a Python list refers to its object (see the tip in Section [Memory layout of List type](../basic/composite#memory-layout-of-list-type)). In Mojo, nesting a struct in another struct adds no pointer.

### Order of fields

The order in which you declare the fields matters. Since every field starts at an offset that is a multiple of its alignment, a small field followed by a big one leaves a gap. Let's compare two structs that have the same three fields in different orders:

```mojo
# src/basic/structs/field_order.mojo
from std.reflection import reflect
from std.sys import size_of


struct Loose:
    var a: UInt8
    var b: Int64
    var c: UInt8


struct Tight:
    var b: Int64
    var a: UInt8
    var c: UInt8


def main():
    print("Loose:", size_of[Loose](), "bytes")
    print("    a at", reflect[Loose].field_offset[name="a"]())
    print("    b at", reflect[Loose].field_offset[name="b"]())
    print("    c at", reflect[Loose].field_offset[name="c"]())
    print("Tight:", size_of[Tight](), "bytes")
    print("    b at", reflect[Tight].field_offset[name="b"]())
    print("    a at", reflect[Tight].field_offset[name="a"]())
    print("    c at", reflect[Tight].field_offset[name="c"]())
```

```output mojo
Loose: 24 bytes
    a at 0
    b at 8
    c at 16
Tight: 16 bytes
    b at 0
    a at 8
    c at 9
```

The method `reflect[T].field_offset[name="a"]()` tells us where the field `a` starts. We will meet `reflect` again in Section [Reflection](../advanced/comptime#reflection). The following figure shows the two layouts:

```memory
title: The same three fields take 24 or 16 bytes, depending on their order

[stack] `Loose`: `a`, `b`, `c`
Offset | 0 | 1 to 7 | 8 to 15 | 16 | 17 to 23
Field  | `a: UInt8` | unused {.hl} | `b: Int64` | `c: UInt8` | unused {.hl}

[stack] `Tight`: `b`, `a`, `c`
Offset | 0 to 7 | 8 | 9 | 10 to 15
Field  | `b: Int64` | `a: UInt8` | `c: UInt8` | unused {.hl}
```

In `Loose`, `b` cannot start at offset 1, so Mojo skips 7 bytes after `a`. The size of the struct must also be a multiple of 8 bytes, so 7 more bytes follow `c`. In `Tight`, the two small fields share the 8 bytes after `b`, and only 6 bytes are unused. Mojo keeps the fields in the order in which you write them. Thus, if you create many values of a struct, e.g., in a large `List`, it is worth putting the big fields first.

<!-- ## Additional features of Mojo structs

### Static methods

### lifetime methods

(This part maybe moved to Chapter Advanced-Lifetime) -->
