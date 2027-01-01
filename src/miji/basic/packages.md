---
description: "How to import modules in Mojo and write your own modules and packages, compared with Python: import rules, namespaces, and precompiled packages."
---

# Modules, packages, and imports

> Keep things in order!  
> -- Yuhao Zhu, *Gate of Heaven*

The package system in Mojo is very similar to Python's, with modules and
packages. When we want to use a module or package, we can import it into the
current file using the `import` statement. This chapter will introduce the
concepts of modules and packages in Mojo, how to create them, and how to use
them in your code.

For Pythonistas, you can quickly scan this chapter and skip some sections
because the concepts in this chapter are very similar to Python's modules and
packages.

[[toc]]

## Modular programming

When you are working on a larger project, you may write hundreds or even
thousands of functions, structs, and traits. Putting all of them in a single
file would make it hard to read and maintain. Putting one function per file
would create too many files, making it hard to navigate the project.

A solution is to put several related functions, structs, and traits in a single
file. When you want to use them, you can import this file into another program.
This way, you can make your code more organized, easier to read, easier to
maintain, and easier to collaborate with others.

This philosophy is known as **modular programming**. As Python-style programming
language, Mojo supports modular programming through two main concepts:
**modules** and **packages**. To use the packages, modules, and functions
defined in them, you can use the `import` statement.

Mojo also provides some built-in functions and types, which are organized into
modules, for you to use in your code. These built-in modules provide a wide
range of functionality and are essential for writing Mojo program, such as
`int`, `string`, `list`, *etc.*. Some types and functions are
**automatically imported** into your Mojo program, such as `print`, `Int`,
`Float64`, `String`, *etc.*. Some types and functions are
**not automatically imported** and need to be explicitly imported using the
`import` statement, such as `math`, `memory`, *etc.*.

::: tip Modules and packages

In short:

- Module is just a Mojo file.
- Package is just a folder containing at least one Mojo file named
  `__init__.mojo`.
- You can import a module or package using the `import` statement.

Interestingly, the company that created Mojo is called **Modular**.

:::

## Import statement

### import

The `import` statement is used to import modules, packages, and functions from
them into the current file. For example, if we want to use the `math` module,
which provides many basic mathematical functions, we can write:

```mojo
import std.math
```

After doing this, the functions, types, and constants defined in the module can
be accessed using the `std.math.` prefix **in the current file**. For example,
to use the `sqrt` function from the `math` module, we can write:

```mojo
import std.math

def main():
    var x: Float64 = 16.0
    var result = std.math.sqrt(x)
    print("The square root of", x, "is", result)
```

Note the `std.` in front. Every module of the Mojo standard library lives inside
a package called `std`, and since **Mojo v1.0.0** you must spell that out. We
come back to this in Section
[Rules of the import system](#rules-of-the-import-system).

### import from

You can also import specific functions or types from a module using the `from`
keyword. For example, if we only want to use the `sqrt` function from the `math`
module, we can write:

```mojo
from std.math import sqrt

def main():
    var x: Float64 = 16.0
    var result = sqrt(x)
    print("The square root of", x, "is", result)
```

Comparing the two examples, the first one imports the entire `math` module, so
you have to use the `math.` prefix to access the `sqrt` function. The second one
imports only the `sqrt` function, so you can use it directly without the prefix,
just like that you defined it in the current file.

### import as

You can also import a module and give it a different name using the `as`
keyword. For example, if we want to import the `math` module and give it a more
unique name, we can write:

```mojo
import std.math as math_of_stdlib

def main():
    var x: Float64 = 16.0
    var result = math_of_stdlib.sqrt(x)
    print("The square root of", x, "is", result)
```

Since the `math` module is renamed as `math_of_stdlib`, we
**have to use the new name** to access the `sqrt` function. If you use
`std.math.sqrt(x)`, Mojo compiler will not recognize it and will raise an error.

### from import as

You can even combine the `from` and `as` keywords to import a specific function
or type from a module and give it a different name. For example, if we want to
import the `sqrt` function from the `math` module and give it a more unique
name, we can write:

```mojo
from std.math import sqrt as builtin_square_root

def main():
    var x: Float64 = 16.0
    var result = builtin_square_root(x)
    print("The square root of", x, "is", result)
```

### import all

Finally, you can use the `from ... import *` statement to import all functions
and types from a module into the current file. For example, if we want to import
all functions and types from the built-in `math` module, we can write:

```mojo
from std.math import *


def main():
    var x: Float64 = 16.0
    print("The square root of", x, "is", sqrt(x))
    print("The sin of", x, "is", sin(x))
    print("The cos of", x, "is", cos(x))
    print("The cosh of", x, "is", cosh(x))
```

In the code, the functions `sqrt`, `sin`, `cos`, and `cosh` are all imported
from the `math` module, so we can use them directly without the `math.` prefix.

However, please note that using `import *` is generally discouraged in Python
and Mojo. This is because has several drawbacks:

1. It can lead to **name conflicts** if two modules have functions or types with
   the same name.
1. It makes it harder for readers to understand where a function or type comes
   from, especially in larger files.
1. It makes LSPs (Language Server Protocols) less effective, as they cannot
   track where a function or type is defined.

## Rules of the import system

Mojo v1.0.0 rewrote how the compiler resolves an import, and v1.1.0 made it stricter. The result is a system that says out loud what it used to guess. There are five rules worth knowing, and only the first one will affect you every day.

### 1. Standard library imports need the `std.` prefix

Every module of the Mojo standard library lives in a package called `std`, and
you must say so:

```mojo
from std.math import sqrt      # Correct
from math import sqrt          # error: unable to locate module 'math'
```

The old, unprefixed form worked for years, was deprecated, and became an error
in v1.0.0b2. The reason is worth understanding, because it is a small kindness
to you rather than to the compiler: as long as `math`, `memory`, and `time`
meant the standard library, nobody else could use those names. Now that they are
all under `std`, you are free to write your own module called `math.mojo`, and
it will not fight with anything.

::: background Python made the opposite choice

Python has met the same problem, and solved it the other way round. In Python 2, `import string` inside a package could mean the package's own `string.py` or the standard library's `string`. [PEP 328](https://peps.python.org/pep-0328/) complained that "more and more existing package internal modules suddenly shadow standard library modules by accident", and made a bare name always mean a top-level module. Since then, a module of your own package needs a leading dot, e.g., `from . import string`, or the full package name. This does not mean that the standard library always wins in Python. A top-level module can still be your own file: a `random.py` next to your script hides the standard library's `random`, because Python looks in the folder of the script first.

Mojo used to follow Python here. The design proposal [Explicit Standard Library Imports](https://github.com/modular/modular/blob/main/Mojo/proposals/explicit-std-imports.md), written in December 2025 and published in March 2026, calls this asymmetry "backwards": "the 'closer' local module requires **more** syntax than the 'distant' standard library." It admits that modern Python does the same, but notes that Python's choice "was controversial in the Python community", and that languages designed after Python, such as Rust and Zig, chose differently. Its recommendation was to require the `std.` prefix. It also points to future modules, "perhaps common in name", "added to `std` over time".

The change was announced on the Modular forum in [Heads up -- explicit std imports](https://forum.modular.com/t/heads-up-explicit-std-imports/2804) (March 2026). At first the old form only gave a warning, and it became an error in v1.0.0b2. Not everybody on the forum liked it. One forum member, "speaking as a Python developer", wrote that "`import std.memory` is C++ style, not Python." Another replied that the point is to make the standard library less "special": if `std` owned the bare names, every new module that Modular adds to it could break somebody's code.

:::

::: warning If you are following an older tutorial

Almost every piece of Mojo code written before 2026 uses the short form. When
you meet `from python import Python`, `import math`, or
`from collections import Dict`, put `std.` in front and it will work.

:::

### 2. A package only shows the submodules it re-exports

If you `import` a package, you can reach a module inside it **only if** the
package's `__init__.mojo` re-exports that module. We will see this in practice
in Section [Write your own packages](#write-your-own-packages).

### 3. Relative imports must use `from`

Inside a package, a module refers to its siblings with a leading dot, and the
`from` keyword is now required:

```mojo
from . import point       # Correct
import .point             # No longer works
```

If you write the old form, the compiler tells you what to write instead:

```console
error: relative imports must use 'from'; did you mean 'from . import point'?
```

Related: a module inside a package must import its siblings explicitly. Using a sibling module by its bare name, e.g., `m1.a()` without `from . import m1`, gave a warning in v1.0.0. Since v1.1.0, it is an error:

```console
error: use of unknown declaration 'm1'
```

### 4. `import a.b` also binds `a`

Writing `import std.math` puts both `std` and `std.math` into scope. Previously
only the full path was available, which meant `import std` followed by
`import std.math` was an error. Both now work, and dotted imports inside a
function body work too.

### 5. Two imports cannot share a name

Since v1.1.0, you cannot import two functions with the same name from different modules into one file. Mojo does not merge them into one overloaded function, but stops with an error:

```mojo
from pkg.m1 import a
from pkg.m3 import a      # error: import of 'a' is ambiguous
```

Import the modules instead, and call `m1.a()` and `m3.a()`, or rename one of them with `as`.

## Namespace

You may have heard about the term **namespace** before. This term, in
programming languages, refers to a container (space) that holds a set of
identifiers (names), so that:

1. The objects can be organized in a more structured way. For example, all
   mathematical functions can be put in a `math` namespace, all system-related
   functions can be put in a `system` namespace, *etc.*.
1. The objects of the same name will be placed in different namespaces
   (containers), so that they will not conflict with each other. For example,
   you can have a `abs` function in the `math` namespace and a `abs` function in
   the `complex_number` space. Then you can use `math.abs` to call the
   mathematical absolute value function, and `complex_number.abs` to call the
   absolute value function for complex numbers. There will be no conflicts or
   overrides.

This brings us to a practical question: when we want to use a specific function
from a module, should we import the entire module or just the specific function?

The answer is that it depends on the situation. If you only need one or two
functions from a module, it might be better to use `from ... import ...` to make
your code cleaner. If you need many functions from a module, it might be better
to use `import ...` to avoid importing too many functions and causing potential
conflicts with other functions in your code.

Nevertheless, the syntax `from ... import *` is generally discouraged. The
reason has been explained above. When we see that someone uses
`from ... import *` a lot, we may remind them that:

"Don't contaminate the namespace!"

## Write your own modules

You can, of course, write your own modules in Mojo. A module in Mojo is a just
single `.mojo` file containing a set of constants and type aliases (defined with `comptime`), functions,
structs, and traits.

The **file name** is the module name and serves as the unique identifier for the
module. According to the Mojo's naming convention, the module name must be in
**snake_case**, namely all letters are lowercase, and words are separated by
underscores (`_`). For example, `point.mojo`, `math_library.mojo`,
`complex_number_2d_array.mojo`, *etc.*, are all valid module names. Sometimes,
the module name may be highly related to the main struct defined in the module.
For example, in the Mojo standard library, the module for the `Int` type is
named `int.mojo`, and the module for the `String` type is named `string.mojo`.

### A simple example

Let's start with a simple example. Suppose we want to define a `Point` struct
that represents a point in 2D space, along with some functions and methods to
manipulate it. We write our code in a file named `point.mojo` in the
`src/basic/packages/point_type` directory. This file (module) includes the
following components:

1. **Docstring**: A brief description of the module and its purpose.
1. **Imports**: Any necessary imports from other modules or packages.
1. **Aliases**: Aliases for commonly used types or values.
1. **Functions**: Functions that may be related to the point type.
1. **Traits**: Traits that define common behavior for types that can be used
   with the `Point` struct.
1. **Structs**: The main `Point` struct that implements a point type and
   conforms to the customized trait.

::: tip `comptime` keyword

The `comptime` keyword is used to define **type aliases** or **value aliases**
at compile time in Mojo. It allows you to create a new name for an existing type
or value, making your code more readable and understandable.

The syntax for defining alias is `comptime Name = Type` or
`comptime name = value`. These aliases are replaced with the actual type or
value at compile time, so they will be constant at the runtime.

Usually, we define aliases for **commonly used types or values**. For example,
the following built-in types of Mojo are actually type aliases:

- `Float64` is a type alias for `SIMD[DType.float64, 1]`, which represents a
  64-bit floating-point SIMD with size 1.
- `Byte` and `UInt8` are both type aliases for `SIMD[DType.uint8, 1]`, which
  represents an 8-bit unsigned integer SIMD with size 1.

You can also define value aliases, which are constants that can be used
throughout your code. For example, you can define an alias for the mathematical
constant pi (π) as `comptime PI = 3.14159`. During compilation, this alias `PI`
will be replaced with the value `3.14159`.

:::

::: background Why `alias` became `comptime`

Before Mojo v0.25.7, the keyword for these declarations was `alias`. In November 2025, the Mojo team announced the rename on the forum, in [Mojo change: renaming `alias` to `comptime`](https://forum.modular.com/t/mojo-change-renaming-alias-to-comptime/2430). The post says that `alias` "doesn't accurately describe what this feature does. It's not just creating aliases—it's performing compile-time computation and meta-programming." The word fits a type, e.g., `alias MyType = SomeType[T]`, but it "actively confuses" for a constant such as `alias SOLAR_MASS = 4 * PI * PI`. The post also points out that Mojo used `alias` for compile-time values but `@parameter` for the compile-time `if` and `for`, although they are related. The new word was borrowed from Zig, which "has used comptime successfully for years".

The thread is long, and not everyone agreed. Forum members suggested `param`, `static`, and `@ct` instead, and one forum member wrote that `alias` has "the perfect amount of terminological strangeness", adding, "Sadly, that ship has sailed." Mojo v0.25.7 (November 2025) accepted both words, v0.26.1 began to warn on `alias`, and v1.1.0 removed it. As you will see in Chapter [Compile-time programming](../advanced/comptime.md#older-spellings), `@parameter if` and `@parameter for` were removed in the same release.

:::

Old code that uses `alias` now fails with a confusing error, because the compiler no longer knows the word at all:

```console
error: expressions must not appear at file scope; move this into a function body
alias PI = 3.14159
^
```

The code for the `point.mojo` module is as follows:

```mojo
# src/basic/packages/point_type/point.mojo
"""
A example module containing a `Point` struct and related structs and functions.
"""

# ===----------------------------------------------------------------------=== #
# Imports
# ===----------------------------------------------------------------------=== #
from std.memory import Pointer
import std.math

# ===----------------------------------------------------------------------=== #
# Type or value aliases known at compiled time
# ===----------------------------------------------------------------------=== #
comptime EightByteFloat = SIMD[DType.float64, 1]
"""Alias for a 8-byte float (double precision)."""
comptime PI = 3.14159
"""Alias for the mathematical constant pi (π)."""

# ===----------------------------------------------------------------------=== #
# Functions
# ===----------------------------------------------------------------------=== #


def print_address(a: Point):
    var ptr = Pointer(to=a)
    print("Memory address of the point:", String(ptr))


def distance[T: Distanceable](item: T) -> EightByteFloat:
    """Calculates the distance."""
    return item.__distance__()


# ===----------------------------------------------------------------------=== #
# Traits
# ===----------------------------------------------------------------------=== #
trait Distanceable:
    def __distance__(self) -> Float64:
        ...


# ===----------------------------------------------------------------------=== #
# Structs
# ===----------------------------------------------------------------------=== #
struct Point(Distanceable):
    """A point in 2D space."""

    var x: EightByteFloat
    var y: EightByteFloat

    def __init__(out self, x: EightByteFloat, y: EightByteFloat):
        self.x = x
        self.y = y

    def __distance__(self) -> EightByteFloat:
        """Calculates the distance from the origin (0, 0)."""
        return std.math.sqrt(self.x * self.x + self.y * self.y)

    def area(self) -> EightByteFloat:
        """Calculates the area of a circle with this point as the radius."""
        return PI * distance(self) * distance(self)
```

### Use the module

We can then import this module and use it in another file. For example, we
create a file named `test_point_module.mojo` in the same directory as
`point.mojo`. The directory structure will look like this:

```console
src/basic/packages
          └─── point_type
               ├── point.mojo
               └── test_point_module.mojo
```

We write the following code to use the functions and structs defined in the
`point` module:

```mojo norun nocheck
# src/basic/packages/point_type/test_point_module.mojo
import point


def main() raises:
    var x: Float64 = 3.0
    var y: Float64 = 4.0

    # Create a point using the imported point module
    var p = point.Point(x, y)

    point.print_address(p)
    print("Distance between the point and the origin:", point.distance(p))
    print(
        "Area of the circle with radius equal to the distance from the origin:",
        p.area(),
    )
```

When you run the `test_point_module.mojo` file, it will output:

```console
Memory address of the point: 0x16ef443f8
Distance between the point and the origin: 5.0
Area of the circle with radius equal to the distance from the origin: 78.53975
```

This shows that we have successfully imported the `point` module and used the
`Point` struct and its methods. Because we imported the entire `point` module,
we have to use the `point.` prefix to access the `Point` struct and the
`print_address()` function.

::: warning Global variables - Mojo vs Python

In Python, you can define variables at the top level of a module and import them in another file. Mojo does not allow this. If you write `var x: Int = 10` at the top level of a module, you will get the following error:

```console
error: global variables are not supported; move this into a function body or use 'comptime' to declare a constant
```

As the message suggests, if a value never changes, you can declare it with `comptime` as a constant (see Chapter [Compile-time programming](../advanced/comptime.md)):

```mojo
# Constants (global scope)
comptime X: Int = 10
comptime Y: Float64 = 1.41421
comptime Z = "Hello, Mojo!"
```

Then you can import the module and access these constants in another file:

```mojo norun nocheck
import point
from point import Z

def main():
    print("X =", point.X)
    print("Y =", point.Y)
    print("Z =", Z)
```

If a value needs to change, create it inside a function, e.g., `main()`, and pass it to other functions as an argument.

:::

## Write your own packages

Now we move to writing our own packages. Recall that a package in Mojo is just
directory (folder) containing multiple modules and a `__init__.mojo` file.

Let's convert our the directory `point_type` into a package. To do this, we need
to create a file named `__init__.mojo` in the `point_type` directory. This file
will serve as the entry point for the package.

Since **Mojo v1.0.0**, this file has a job to do: it decides which modules of
the package the outside world can see. A module that is not re-exported here
stays private. So we write one line in it, to let `point` out:

::: code-group

```mojo
"""A example package containing the `point` module."""

from . import point
```

:::

::: details Leaving `__init__.mojo` empty

Before v1.0.0, an empty `__init__.mojo` was enough, and every module in the
directory was reachable from outside. If you leave it empty today, the package
still exists, but `point_type.point` is invisible and the example below fails to
compile with:

```console
error: package 'point_type' has no declaration 'point'
```

An absolute import of the submodule, `import point_type.point`, still works and
bypasses `__init__.mojo` altogether.

:::

Note that the file `test_point_module.mojo` stops working once the `point_type` directory has a `__init__.mojo` file, although we have not changed a single line of it. So we will not use it any more and test the package from outside instead. The following box explains why.

::: warning `main()` function in a package

You can still run a file with a `main()` function when this file **is in a package** (i.e., a directory containing a `__init__.mojo` file). However, it can no longer import the other modules of the package by their bare names. The line `import point` in `test_point_module.mojo` now fails with `error: unable to locate module 'point'`, and the relative import `from . import point` fails with `error: cannot import relative to a top-level package`. You have to write the name of the package, e.g., `from point_type import point`.

:::

After that, the directory `point_type` will become a valid Mojo package. You can
import this package in another file just like you would import a module. For
example, we can create a file named `test_point_type_package.mojo` in the
`src/basic/packages` directory, which is at the same level as the `point_type`
directory (package).

The directory structure will look like this:

```console
src/basic/packages
          ├── point_type
          │   ├── __init__.mojo
          │   └── point.mojo
          └── test_point_type_package.mojo
```

We write the following code in `test_point_type_package.mojo` to import the
`point_type` package and use the `Point` struct and its methods:

```mojo norun
# src/basic/packages/test_point_type_package.mojo
import point_type
from point_type import point
from point_type.point import Point


def main() raises:
    var x: Float64 = 3.0
    var y: Float64 = 4.0

    # Create a point using the imported point module
    var p = point.Point(x, y)
    var q = Point(12, 13)
    var r = point_type.point.Point(1, 2)

    point.print_address(p)
    point.print_address(q)
    point.print_address(r)

    print("Distance between the point and the origin:", point.distance(p))
    print("Distance between the point and the origin:", point.distance(q))
    print("Distance between the point and the origin:", point.distance(r))

    print(
        "Area of the circle with radius equal to the distance from the origin:",
        p.area(),
    )
    print(
        "Area of the circle with radius equal to the distance from the origin:",
        q.area(),
    )
    print(
        "Area of the circle with radius equal to the distance from the origin:",
        r.area(),
    )
```

You can see that we can import the `point_type` package as a whole, and then use
`point_type.point.Point()` to call the `Point` constructor. This last form is
the one that needs the `from . import point` line in `__init__.mojo`. We can
also import the `point` module from the `point_type` package and use
`point.Point()` to call the `Point` constructor. Additionally, we can import the
`Point` struct directly from the `point_type.point` module and use it directly.

When you run the `test_point_type_package.mojo` file, it will output the memory
addresses of the points and their distances from the origin, as well as the
areas of circles with radii equal to those distances:

```console
Memory address of the point: 0x16afe84a8
Memory address of the point: 0x16afe84b8
Memory address of the point: 0x16afe84c8
Distance between the point and the origin: 5.0
Distance between the point and the origin: 17.69180601295413
Distance between the point and the origin: 2.23606797749979
Area of the circle with radius equal to the distance from the origin: 78.53975
Area of the circle with radius equal to the distance from the origin: 983.3176699999999
Area of the circle with radius equal to the distance from the origin: 15.707950000000002
```

## Precompile your packages

A package is a directory of Mojo files. To share it with someone, the
straightforward thing is to share that directory, and that is what most Mojo
libraries do.

Mojo also lets you **precompile** a package into a single file with the `.mojoc`
extension. It is not a compiled binary; it is a bundle of the functions,
structs, and traits of your package, with the directory structure preserved.
Importing from a `.mojoc` file works exactly like importing from the directory,
and it builds faster, because the compiler does not have to read your source
again.

To precompile the `point_type` package, run the following command in the root
directory of `my_first_mojo_project`:

```bash
pixi run mojo precompile src/basic/packages/point_type -o point_type.mojoc
```

::: warning Do not use `.mojoc` for distribution

It is tempting to think of the `.mojoc` file as the thing you upload for other
people to download. It is not. A precompiled package is
**tied to the exact compiler version that produced it**: loading it with a
different version of Mojo is an error. Use it to speed up your own builds, and
share the source directory with others.

To publish a package properly, put it on a channel that pixi can install from,
as we do with `decimo` and `argmojo` in Chapter
[Extend Mojo](../extend/extend.md).

:::

::: details `mojo package` and `.mojopkg`

The command used to be `mojo package`, and the file extension used to be
`.mojopkg`. Since **Mojo v1.0.0** the command is `mojo precompile` and the
extension is `.mojoc`. The old command still runs, with a warning:

```console
warning: 'package' is deprecated; use 'precompile' instead
```

Both commands now insist on the new extension. `-o point.mojopkg` gives `error: output path must have a '.mojoc' extension`. Support for `.mojopkg` files was removed in v1.1.0, so the compiler no longer finds them.

:::

<!-- ## Imports within your own package

When you write your own package, you can import other modules or packages within the package. A question arises: when there are multiple layers of directories, i.e., there are my sub-packages, how do you import modules from them?

The answer is that we can use either relative imports or absolute imports.

### Relative imports

### Absolute imports -->
