---
description: "Structs in Mojo, compared with Python classes: how to define fields and methods, change a struct with mut self, copy and compare structs, and how a struct lies in memory."
---

# Structs

> You exist as a free spirit until you join a group, whereupon you are
> rechristened as a ***Spirit von der Gruppe***.  
> -- Yuhao Zhu, *Gate of Heaven*

Though Python does not have the concept of "struct", it has a similar concept
called "class". In many cases, you can use a struct to achieve the same
functionality as a class in Python. Thus, I put the struct in the "basic" part
of this Miji Book.

This chapter covers the following topics:

- What a struct is, and how it differs from a Python class
- How to define a struct with fields and methods
- How to print a struct, and how to use `+`, `-`, `*`, and `/` with it
- Methods that change the struct, with `mut self`
- The decorator `@fieldwise_init`, which saves you some typing
- Copy and compare structs
- A list of structs
- Static methods and constants
- The memory layout of a struct
- Exercises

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
| Parameterization           | Yes, define parameters in `[]`          | For type checkers only, e.g., `class Box[T]` (3.12+)            |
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
[Parameterization](../advanced/parameterization).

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

You can also define methods (special functions that are defined within structs) using the `def` keyword. We have already discussed the functions in Chapter [Functions](./functions.md), nothing special here. The only difference is that the first argument of the method is `self`, which means that the function will operate on the instance of the struct. If the method has to change the struct, `self` needs another keyword. We will come back to this in Section [Methods that change the struct](#methods-that-change-the-struct).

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
([Data types - basic](../basic/types.md)). The one minor addition is the keyword `out`
is needed before `self` in the `__init__()` method.

Two things are stricter than in Python. First, each field must have a value at the end of the `__init__()` method. For example, if a struct `Point` has the fields `x` and `y`, and you forget `y`, you get the error `'self.y' is uninitialized at the implicit return from this function`. Second, the fields that you declare are all the fields that there will ever be. In Python, you can add an attribute to an object of your own class at any time, e.g., `p.name = "Ada"`. In Mojo, you get the error `'Point' value has no attribute 'name'`. This also protects you from your own typos: in Python, `p.nmae = "Ada"` runs without any complaint.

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

We would also like to print a complex number. For this, it is enough to write `Writable` in the parentheses after the name of the struct:

```mojo
# src/basic/structs/complex_number_writable.mojo
struct Complex(Writable):
    var real: Float64
    var imag: Float64

    def __init__(out self, real: Float64 = 0.0, imag: Float64 = 0.0):
        self.real = real
        self.imag = imag


def main():
    var c1 = Complex(3.0, 4.0)
    print("Complex number c1:", c1)
```

```output mojo
Complex number c1: Complex(real=3.0, imag=4.0)
```

Mojo writes the name of the struct and its fields, as Python does for a data class. This is handy for debugging, and often it is all you need. The only condition is that every field is `Writable`, too. If you know Rust, this works like `#[derive(Debug)]`.

However, in a math book, this number is written as 3.0+4.0i. To decide yourself how the struct is printed, you define a method with the name `write_to()`. The Mojo code and Python equivalent are as follows:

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

    def write_to(self, mut writer: Some[Writer]):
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
        """Initializes a complex number with real and imaginary parts."""
        self.real = real
        self.imag = imag

    def __str__(self) -> str:
        """Returns a string representation of the complex number."""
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
1. We set [default values](../basic/functions#default-values) for the `real` and `imag` parameters in the
   `__init__()` method, so that we can create a complex number without providing
   any arguments.
1. The `write_to()` method decides how the struct is printed. It reads in a `Writer` instance, and
   writes the complex number components and necessary symbols to it. Since the
   `writer` object needs to be modified, we use the `mut` keyword to indicate
   that it is mutable. Its type `Some[Writer]` means "some type that we can write text to". You can copy this line as it is. We will come back to `Some[...]` in Chapter [Generic and traits](../advanced/generic.md#traits).
1. The `write_to()` method is a general method that can be used by many
   different structs. In Mojo, we call a behavior that can be shared among
   different types a **trait**. In this case, we say that the `Complex` struct
   conforms to the `Writable` trait, which means it has a `write_to()` method
   and can be printed using the `print()`. If you do not write the method yourself, you get the default one from above.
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

It is identical to Python, and we have partially discussed this in Chapter [Operators and assignment expressions](../basic/operators.md). For now, we just use our knowledge of Python to define these methods in the `Complex` struct. Later, we will investigate the mechanism behind definement of operators in Section [Dunder methods and operator overloading](../advanced/generic#dunder-methods-and-operator-overloading) of Chapter Generic and traits.

The formulae for basic arithmetic operations on complex numbers are simple. As a
Pythonista, you can try to do this yourself before looking at the code below,
maybe starting with Python code and then converting it to Mojo.

::: code-group

```mojo norun nocheck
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
```

```python nocheck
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
            self.real * other.imag + self.imag * other.real,
        )

    def __truediv__(self, other: "Complex") -> "Complex":
        """Divides two complex numbers."""
        denominator: float = other.real * other.real + other.imag * other.imag
        if denominator == 0:
            raise ZeroDivisionError("Cannot divide by zero in complex division.")
        return Complex(
            (self.real * other.real + self.imag * other.imag) / denominator,
            (self.imag * other.real - self.real * other.imag) / denominator,
        )
```

:::

Now we add some calculations to `main()`, among them a division by zero, and run the program again:

```mojo norun nocheck
def main() raises:
    # ... as before, and then
    print("c1 / c2 =", c1 / c2)
    try:
        print("c1 / c3 =", c1 / c3)
    except e:
        print("c1 / c3 raised:", e)
```

You can find the whole program in the box below. This time, it prints:

```console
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

::::: details The whole program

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

    def write_to(self, mut writer: Some[Writer]):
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
        print("c1 / c3 =", c1 / c3)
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
            self.real * other.imag + self.imag * other.real,
        )
    
    def __truediv__(self, other: "Complex") -> "Complex":
        """Divides two complex numbers."""
        denominator: float = other.real * other.real + other.imag * other.imag
        if denominator == 0:
            raise ZeroDivisionError("Cannot divide by zero in complex division.")
        return Complex(
            (self.real * other.real + self.imag * other.imag) / denominator,
            (self.imag * other.real - self.real * other.imag) / denominator,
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
        print("c1 / c3 =", c1 / c3)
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

:::::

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
   `raises` keyword before the return type annotation (`-> Self`) to indicate
   that this method may raise an error. This is similar to Python's `raise`
   statement, but in Mojo, we need to explicitly declare it in the method
   signature.
1. Because we used the division operator `/` in the main function, we also need
   to add the `raises` keyword after the parentheses of `main()` to indicate
   that the division may raise an error.

::: info Comments on the Python equivalent

There are some differences between Mojo and Python in this part:

1. In Mojo, we use `Self` to refer to the type of the struct itself. You can
   also use the struct name directly. In Python, you can also use the class name, but before Python 3.14, you usually have to put it in quotation marks, e.g., `other: "Complex"`. From Python 3.11, you can also `from typing import Self` and use `Self` in type annotations, which is similar to Mojo's way.
1. In Python, you can raise different types of errors, such as `ZeroDivisionError`, `ValueError`, etc., and catch them separately. In Mojo, a function raises the generic `Error` type by default. You can define your own error type (see Section [A struct as the error type](../basic/enums.md#a-struct-as-the-error-type) of Chapter Enums and unions), but a function declares at most one error type in its signature. Since Mojo v1.3.0, you can catch different types of errors separately, with one `except` clause for each type, as in Python. See Section [Handle different types of errors](../basic/errors.md#handle-different-types-of-errors) of Chapter [Error handling and raises](../basic/errors.md).

:::

After implementing this simple `Complex` struct, I hope that, at this moment,
you have been convinced that Mojo's struct is not difficult. That is great! You
can begin to write your own Mojo structs in case you want to try it out
yourself.

## Methods that change the struct

The methods of `Complex` only read the two numbers and return a new one. However, many structs have to change their own fields. Let's go back to the library that we visited in Section [Iterate over a list](../basic/composite#iterate-over-a-list) of Chapter Data types - composite, and write a struct for a book. When I was a librarian in high school, the loans were already kept in a computer, and a book usually had a barcode on its last page. However, some of the books still had an old paper pocket, with a card that recorded their past loans. Our struct is like one of these old books: it carries its own record. Thus, if we lend it, we have to write something into the book itself. It should remember its title, whether it is lent at the moment, and how many times it has been lent. In Python, you would simply write `self.times_lent += 1` in a method. Let's try the same in Mojo:

```mojo fails
# src/basic/structs/book_errors.mojo
# This code will not compile
struct Book(Writable):
    var title: String
    var is_lent: Bool
    var times_lent: Int

    def __init__(out self, title: String):
        self.title = title
        self.is_lent = False
        self.times_lent = 0

    def lend(self):
        self.times_lent += 1


def main():
    var book = Book("Strange Tales")
    book.lend()
```

Mojo refuses to compile it:

```console
error: expression must be mutable for in-place operator destination
        self.times_lent += 1
        ~~~~^~~~~~~~~~~
```

Why? Recall that `book.lend()` is a shorter way to write `Book.lend(book)`. Thus, `self` is an ordinary argument, and everything that we have learned in Section [Mutability of arguments](../basic/modifiers#mutability-of-arguments) is also true for `self`. Without a keyword, an argument is read-only. If a method has to change the struct, you need to write `mut` before `self`:

::: code-group

```mojo
# src/basic/structs/book.mojo
struct Book(Writable):
    var title: String
    var is_lent: Bool
    var times_lent: Int

    def __init__(out self, title: String):
        self.title = title
        self.is_lent = False
        self.times_lent = 0

    def lend(mut self) raises:
        if self.is_lent:
            raise Error("The book is already lent")
        self.is_lent = True
        self.times_lent += 1

    def take_back(mut self):
        self.is_lent = False


def main() raises:
    var book = Book("Strange Tales")
    book.lend()
    book.take_back()
    book.lend()
    print(book)

    try:
        book.lend()
    except e:
        print(e)
```

```output mojo
Book(title=Strange Tales, is_lent=True, times_lent=2)
The book is already lent
```

```python
# src/basic/structs/book.py
class Book:
    def __init__(self, title: str):
        self.title = title
        self.is_lent = False
        self.times_lent = 0

    def lend(self):
        if self.is_lent:
            raise ValueError("The book is already lent")
        self.is_lent = True
        self.times_lent += 1

    def take_back(self):
        self.is_lent = False

    def __str__(self) -> str:
        return f"Book(title={self.title}, is_lent={self.is_lent}, times_lent={self.times_lent})"


def main():
    book = Book("Strange Tales")
    book.lend()
    book.take_back()
    book.lend()
    print(book)

    try:
        book.lend()
    except ValueError as e:
        print(e)


main()
```

```output python
Book(title=Strange Tales, is_lent=True, times_lent=2)
The book is already lent
```

:::

It works, and the two programs look very similar. The method `lend()` first checks whether the book is already lent. If so, it raises an error, and the book does not change. Otherwise, it changes two fields of the book. The method `take_back()` changes only one of them.

You have now seen three ways to write `self`:

| You write  | The method            | Examples                  |
| ---------- | --------------------- | ------------------------- |
| `self`     | only reads the struct | `write_to()`, `__add__()` |
| `mut self` | may change the struct | `lend()`, `take_back()`   |
| `out self` | creates the struct    | `__init__()`              |

You may find it a little annoying to type the extra `mut`. However, it is also useful when you read code. For example, you can see from the first line of `lend()` that it may change the book. In Python, you have to read the whole method to find this out, or trust its author.

::: warning Functions that change a struct - Mojo vs Python

In Python, a function can change any mutable object that you pass to it, e.g., a list or an object of your own class. In Mojo, an argument without a keyword is read-only, so a function with the argument `book: Book` cannot call `book.lend()` either. You will get the following error:

```console
error: invalid call to 'lend': invalid use of mutating method on rvalue of type 'Book'
```

Recall from Section [Mutability of arguments](../basic/modifiers#mutability-of-arguments) that "rvalue" just means that you may read `book`, but not change it. Write `mut book: Book`, and the function can lend the book.

:::

## Decorator `@fieldwise_init` {#decorator-fieldwise-init}

In many structs, the `__init__()` method does nothing but copy its arguments into the fields, one line for each field. This is boring to write. In Python, you can use the decorator `@dataclass` and leave this work to Python. In Mojo, you can use the decorator `@fieldwise_init`. It creates an `__init__()` method with one argument for each field, in the order in which the fields are declared:

::: code-group

```mojo
# src/basic/structs/fieldwise_init.mojo
@fieldwise_init
struct Point(Writable):
    var x: Int
    var y: Int


def main():
    print(Point(1, 2))
    print(Point(x=3, y=4))
```

```output mojo
Point(x=1, y=2)
Point(x=3, y=4)
```

```python
# src/basic/structs/fieldwise_init.py
from dataclasses import dataclass


@dataclass
class Point:
    x: int
    y: int


def main():
    print(Point(1, 2))
    print(Point(x=3, y=4))


main()
```

```output python
Point(x=1, y=2)
Point(x=3, y=4)
```

:::

Note that `@fieldwise_init` creates only the `__init__()` method, while `@dataclass` also creates methods for printing and comparing. In Mojo, you get these with traits. We have already used `Writable` for printing, and the next section is about comparing.

In a Python data class, you can also give a field a default value, e.g., `y: int = 0`. In Mojo, `var y: Int = 0` does not compile in a struct. If you need default values, leave the decorator out and write the `__init__()` method yourself, as we did for `Complex`. In this Miji, you will often see the whole `__init__()` method, even where the decorator would do, so that you can see what happens.

## Copy and compare structs

Now we have a struct `Point`. Can we copy a point with `var b = a`, and can we compare two points with `a == b`? Not yet. Recall from Chapter [Copy and move](../basic/copy) that a list is not copied by `=`. The same is true for a struct of your own. It does not even have a `copy()` method, and `==` does not compile either. By default, you can only move it with `^`.

Fortunately, you do not have to write these methods yourself. You just list the traits that you want to have, and Mojo writes the methods for you, as long as all fields can be copied or compared themselves:

::: code-group

```mojo
# src/basic/structs/copy_and_compare.mojo
@fieldwise_init
struct Point(Copyable, Equatable, Writable):
    var x: Int
    var y: Int


def main():
    var a = Point(1, 2)
    var b = a.copy()
    print(a == b)
    b.x = 10
    print(a, b)
    print(a == b)
```

```output mojo
True
Point(x=1, y=2) Point(x=10, y=2)
False
```

```python
# src/basic/structs/copy_and_compare.py
from copy import deepcopy
from dataclasses import dataclass


@dataclass
class Point:
    x: int
    y: int


def main():
    a = Point(1, 2)
    b = deepcopy(a)
    print(a == b)
    b.x = 10
    print(a, b)
    print(a == b)


main()
```

```output python
True
Point(x=1, y=2) Point(x=10, y=2)
False
```

:::

The trait `Copyable` gives us the method `copy()`, and the trait `Equatable` gives us `==` and `!=`. Two points are equal if all their fields are equal. The following table shows the traits that you will need most often:

| Trait                                   | What it gives you                                                               | In Python                                                                     |
| --------------------------------------- | ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `Copyable`                              | `b = a.copy()` is an independent copy                                           | `b = copy.deepcopy(a)`                                                        |
| `ImplicitlyCopyable`                    | `b = a` is an independent copy, too                                             | `b = a` is another name of the same object                                    |
| `Equatable`                             | `==` and `!=` compare the fields                                                | The same with `@dataclass`, otherwise `==` asks whether it is the same object |
| `Copyable`, `Equatable`, and `Hashable` | The struct can be a [key of a dictionary](../basic/collections#hashes-and-keys) | `@dataclass(frozen=True)`, while a normal data class cannot be a key          |

`ImplicitlyCopyable` is convenient, but use it only for small structs, such as a point. Mojo can write this copy for you only if all fields are `ImplicitlyCopyable` as well. Thus, if a struct has a list, just adding the trait does not compile. Moreover, every copy takes time, and you may make one without noticing it. For example, if `points` is a list of points, `var p = points[0]` looks as if `p` were the first point of the list. It is a copy, and if you change `p`, the list stays as it was. Without this trait, Mojo does not compile the line, and you have to say what you want: `ref p = points[0]` or `var p = points[0].copy()`.

Mojo writes both kinds of copies field by field. If a struct is `Copyable` and has a `List` field, `a.copy()` copies the elements of the list as well, so the two structs share nothing. You do not need more than this for now. If you want to write the copy yourself, see Section [Copy constructor and the `copy()` method](../basic/iteration#copy-constructor-and-the-copy-method) of Chapter Structs - special methods.

## A list of structs

A library with only one book is a little sad. Let's write a second struct, `Library`, which keeps a list of books. We want to add a book, and to lend a book by its title. We can use the struct `Book` from above without any change, except that it has to be `Copyable` now:

::: code-group

```mojo
# src/basic/structs/library.mojo
struct Book(Copyable, Writable):
    var title: String
    var is_lent: Bool
    var times_lent: Int

    def __init__(out self, title: String):
        self.title = title
        self.is_lent = False
        self.times_lent = 0

    def lend(mut self) raises:
        if self.is_lent:
            raise Error("The book is already lent")
        self.is_lent = True
        self.times_lent += 1

    def take_back(mut self):
        self.is_lent = False


struct Library:
    var books: List[Book]

    def __init__(out self):
        self.books = []

    def add(mut self, var book: Book):
        self.books.append(book^)

    def lend(mut self, title: String) raises:
        for ref book in self.books:
            if book.title == title:
                book.lend()
                return
        raise Error("We do not have this book")


def main() raises:
    var library = Library()
    library.add(Book("Journey to the West"))
    library.add(Book("Strange Tales"))
    library.lend("Strange Tales")
    for book in library.books:
        print(book)
```

```output mojo
Book(title=Journey to the West, is_lent=False, times_lent=0)
Book(title=Strange Tales, is_lent=True, times_lent=1)
```

```python
# src/basic/structs/library.py
class Book:
    def __init__(self, title: str):
        self.title = title
        self.is_lent = False
        self.times_lent = 0

    def lend(self):
        if self.is_lent:
            raise ValueError("The book is already lent")
        self.is_lent = True
        self.times_lent += 1

    def take_back(self):
        self.is_lent = False

    def __str__(self) -> str:
        return f"Book(title={self.title}, is_lent={self.is_lent}, times_lent={self.times_lent})"


class Library:
    def __init__(self):
        self.books: list[Book] = []

    def add(self, book: Book):
        self.books.append(book)

    def lend(self, title: str):
        for book in self.books:
            if book.title == title:
                book.lend()
                return
        raise ValueError("We do not have this book")


def main():
    library = Library()
    library.add(Book("Journey to the West"))
    library.add(Book("Strange Tales"))
    library.lend("Strange Tales")
    for book in library.books:
        print(book)


main()
```

```output python
Book(title=Journey to the West, is_lent=False, times_lent=0)
Book(title=Strange Tales, is_lent=True, times_lent=1)
```

:::

Great, our library is open! You have written two structs that work together, just as you would do with two classes in Python. Let's look at the details:

1. `add()` keeps the book, so it has to own it. That is why we write `var book: Book`, and we hand the book over to the list with `book^`.
1. In `lend()`, we write `for ref book in self.books`. With `ref`, we go to the shelf and write into the book itself, so the book in the list changes. If you forget `ref`, `book` is read-only, and you get the same error with "rvalue" as above.
1. `lend()` of the library calls `lend()` of the book, which may raise an error, so it also needs `raises`. Moreover, it changes a book in its own list, which means that it also needs `mut self`.
1. `Book` is `Copyable`, because a `for` loop over a list only compiles if its elements are `Copyable`. This is just a rule of the list. The loop does not copy any book, with or without `ref`. You could put the books into a list without this trait, and `library.books[0].lend()` would also work.

There is one difference from Python that you should remember. If the book is already in a variable, `library.add(book)` does not compile. You can either give the book away with `library.add(book^)`, or keep your own copy with `library.add(book.copy())`. In the second case, there are **two books**. If you call `book.lend()` afterwards, the book in the library does not change. In Python, there is only one book with two names.

You can also sort a list of structs by one of their fields, for example, `sort(library.books, lambda (a, b): a.times_lent > b.times_lent)` puts the most popular book first. We have discussed it in Section [Type inference of lambda expressions](../basic/functions#type-inference-of-lambda-expressions) of Chapter Functions.

## Static methods and constants

Sometimes a method belongs to a struct, but it does not need an instance of the struct. As in Python, you put the decorator `@staticmethod` before it, and you leave `self` out. A struct can also have constants:

```mojo
# src/basic/structs/static_method.mojo
@fieldwise_init
struct Circle(Writable):
    comptime PI = 3.14159

    var radius: Float64

    @staticmethod
    def unit() -> Self:
        return Self(1.0)

    def area(self) -> Float64:
        return Self.PI * self.radius**2


def main():
    var circle = Circle.unit()
    print(circle, circle.area())
    print(Circle.PI)
```

```output mojo
Circle(radius=1.0) 3.14159
3.14159
```

The static method `unit()` returns a circle with the radius `1`. You call it with the name of the struct, `Circle.unit()`. In Python, you may use `@classmethod` and `cls(1.0)` for such a method. Mojo has no `@classmethod`, so we use `@staticmethod` and `Self(1.0)`.

The keyword `comptime` defines a constant. Its value is fixed when the program is compiled, and it belongs to the struct, not to a single circle. Within the struct, write `Self.PI`, because the name `PI` alone does not compile. In Python, you would write `PI = 3.14159` in the body of the class, but nothing stops you from changing it later. We will discuss this keyword in Chapter [Compile-time programming](../advanced/comptime).

## Memory layout of struct

You may wonder how Mojo stores the struct in memory. In short, Mojo stores the fields of a struct in a **contiguous block of memory**, in the order in which they are declared. For a local variable, this block is on the stack. For the elements of a list, the blocks lie next to each other on the heap. Each field starts at an offset that is a multiple of its **alignment**, which is its own size for a simple type such as `UInt8`, `Float16`, or `Int64`, and 8 bytes for a `String` or a `List`. Thus, there may be unused bytes between two fields, and the size of the whole struct is rounded up to a multiple of the largest alignment of its fields. The block of memory is **fixed in size** at run time, although it may further point to other blocks of memory on the heap for some fields that are composite types, e.g., `List`, `String`, etc. (see Section [Memory layout of List type](../basic/composite#memory-layout-of-list-type) and Section [Where a String keeps its bytes](../basic/string#where-a-string-keeps-its-bytes)).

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

::: details Verify the memory layout of a struct (with unsafe operations)

You can easily (but not safely) verify whether the above memory layout is correct by casting the values in the memory block to a sequence of bytes or other types. Users of C language may be familiar with this approach. In Mojo, we could use the `unsafe_bitcast()` method of a `Pointer` to achieve this.

Note how many times the word "unsafe" appears in the code below. `UnsafePointer` was removed in Mojo v1.3.0 in favor of `Pointer`. It is the individual *operations* that are marked unsafe, not the type. Reading through a pointer at an offset you calculated yourself is exactly the kind of thing the compiler cannot check for you, so it makes you spell it out. We will look at this properly in Chapter [Unsafe Mojo](../advanced/unsafe.md).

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


@fieldwise_init
struct Date(Copyable):
    var year: UInt16
    var month: UInt8
    var day: UInt8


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

Here, `size_of[T]()` gives the size of a type in bytes, and `reflect[T].field_offset[name="a"]()` tells us where the field `a` starts. We will meet `reflect` again in Section [Reflection](../advanced/comptime#reflection).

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

The following figure shows the two layouts:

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

## Exercises

You have read a lot about books, points, and circles. Now it is time to write something yourself!

::: tip Exercise: find the error

All methods of the struct `Book` in the following program are correct, but the program does not compile. Which line do you have to change?

```mojo fails
# src/basic/structs/lend_twice_errors.mojo
struct Book(Writable):
    var title: String
    var is_lent: Bool
    var times_lent: Int

    def __init__(out self, title: String):
        self.title = title
        self.is_lent = False
        self.times_lent = 0

    def lend(mut self) raises:
        if self.is_lent:
            raise Error("The book is already lent")
        self.is_lent = True
        self.times_lent += 1

    def take_back(mut self):
        self.is_lent = False


def lend_twice(book: Book) raises:
    book.lend()
    book.take_back()
    book.lend()


def main() raises:
    var book = Book("Strange Tales")
    lend_twice(book)
    print(book)
```

:::

::: details Answer

It is the first line of `lend_twice()`. The argument `book` is read-only, but `lend()` and `take_back()` change the book. Write `mut` before the name of the argument:

```mojo nocheck
def lend_twice(mut book: Book) raises:
    book.lend()
    book.take_back()
    book.lend()
```

Now the program prints `Book(title=Strange Tales, is_lent=True, times_lent=2)`.

:::

::: tip Exercise: two points or one

What does the following Python program print? If you write `var b = a` in Mojo, for the struct `Point` in Section [Copy and compare structs](#copy-and-compare-structs), it does not compile, and the compiler suggests two corrections. What are they, and after which one can you still print `a`?

```python
# src/basic/structs/assign_exercise.py
from dataclasses import dataclass


@dataclass
class Point:
    x: int
    y: int


def main():
    a = Point(1, 2)
    b = a
    b.x = 10
    print(a, b)


main()
```

:::

::: details Answer

The Python program prints `Point(x=10, y=2) Point(x=10, y=2)`, because `a` and `b` are two names of the same object.

In Mojo, you can write `var b = a.copy()` or `var b = a^`. After the first one, you can still print `a`, and it is still `Point(x=1, y=2)`, because `b` is an independent copy. After the second one, the value has moved to `b`, and `a` cannot be used any more.

If you really want two names of the same point, as in Python, write `ref b = a`.

:::

::: tip Exercise: give a book back

The struct `Library` in Section [A list of structs](#a-list-of-structs) can lend a book, but it cannot take it back. This is not a good business model. Add a method `take_back()` that takes the title of a book. If the library does not have this book, it should raise an error.

:::

::: details Answer

```mojo nocheck
    def take_back(mut self, title: String) raises:
        for ref book in self.books:
            if book.title == title:
                book.take_back()
                return
        raise Error("We do not have this book")
```

The method looks almost the same as `lend()`. Did you remember `mut self` and `ref`? If you forget either of them, the program does not compile. To test your method, add `library.take_back("Strange Tales")` after `library.lend("Strange Tales")` in `main()`. The second book is then printed as `Book(title=Strange Tales, is_lent=False, times_lent=1)`.

:::

::: tip Exercise: an account

Write a struct `Account` that keeps a list of transactions. It should have the methods `deposit()`, `withdraw()`, and `balance()`, which returns the sum of all transactions. If there is not enough money in the account, `withdraw()` should raise an error. Think about it first: which of the three methods need `mut self`?

:::

::: details Answer

```mojo
# src/basic/structs/account_exercise.mojo
struct Account:
    var transactions: List[Int]

    def __init__(out self):
        self.transactions = []

    def deposit(mut self, amount: Int):
        self.transactions.append(amount)

    def withdraw(mut self, amount: Int) raises:
        if amount > self.balance():
            raise Error("There is not enough money")
        self.transactions.append(-amount)

    def balance(self) -> Int:
        var total = 0
        for transaction in self.transactions:
            total += transaction
        return total


def main() raises:
    var account = Account()
    account.deposit(100)
    account.withdraw(30)
    print(account.balance(), account.transactions)
    try:
        account.withdraw(200)
    except e:
        print(e)
```

```output mojo
70 [100, -30]
There is not enough money
```

`deposit()` and `withdraw()` add a transaction to the list, so they need `mut self`. `balance()` only reads the list, so `self` is enough. Note that `withdraw()` can call `self.balance()`, just as in Python.

:::

In Chapter [Structs - special methods](../basic/iteration) of the advanced part, we will make `for book in library` work.
