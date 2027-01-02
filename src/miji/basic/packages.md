---
description: "How to import modules in Mojo and write your own modules and packages, compared with Python: import forms, namespaces, tests, and precompiled packages."
---

# Modules and packages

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

This chapter covers the following topics:

- Why we split a program into modules and packages
- The five forms of the `import` statement
- The prefix `std.` of the standard library
- Namespaces
- Write your own modules and packages
- Rules of the import system
- Test your packages
- Precompile your packages
- Exercises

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
[Standard library imports need the `std.` prefix](#std-prefix).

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

## Standard library imports need the `std.` prefix {#std-prefix}

Every module of the Mojo standard library lives in a package called `std`, and
you must say so:

```mojo
from std.math import sqrt      # Correct
from math import sqrt          # error: unable to locate module 'math'
```

The old form without the prefix was deprecated, and it became an error in v1.0.0b2. This is because, as long as `math`, `memory`, and `time` meant the standard library, you could not safely use these names for your own modules. Now you can write your own module `math.mojo`, and there is no conflict.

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

You can, of course, write your own modules in Mojo. A module in Mojo is just a
single `.mojo` file containing a set of constants and type aliases (defined with `comptime`), functions,
structs, and traits.

The **file name** is the module name and serves as the unique identifier for the
module. According to Mojo's naming convention, the module name must be in
**snake_case**, namely all letters are lowercase, and words are separated by
underscores (`_`). For example, `point.mojo`, `math_library.mojo`,
`complex_number_2d_array.mojo`, *etc.*, are all valid module names. Sometimes,
the module name may be highly related to the main struct defined in the module.
For example, in the Mojo standard library, the module for the `Int` type is
named `int.mojo`, and the module for the `String` type is named `string.mojo`.

### A simple example

Suppose you want to keep a list of your expenses and add them up at the end of the month. We write the code in a file named `expenses.mojo`. A module like this may include the following components:

1. **Docstring**: A brief description of the module and its purpose.
1. **Imports**: Any necessary imports from other modules or packages.
1. **Constants and aliases**: Values and short names for types, defined with `comptime`.
1. **Functions**: Functions that work with the types of the module.
1. **Traits**: Common behavior of several types. We will learn about them in Chapter [Generic and traits](../advanced/generic).
1. **Structs**: The types that the module offers.

Our small module does not need imports or traits yet, and the order is up to you. The code is as follows:

```mojo
# src/basic/packages/one_file/expenses.mojo
"""Keep a list of expenses and add them up."""

comptime CURRENCY = "EUR"
"""The currency of all amounts."""


@fieldwise_init
struct Expense(Copyable):
    """One purchase."""

    var day: String
    var category: String
    var amount: Int


def total(expenses: List[Expense]) -> Int:
    """Return the sum of all amounts."""
    var result = 0
    for e in expenses:
        result += e.amount
    return result


def total_by_category(expenses: List[Expense]) -> Dict[String, Int]:
    """Return the sum of the amounts of each category."""
    var result: Dict[String, Int] = {}
    for e in expenses:
        result[e.category] = result.get(e.category, 0) + e.amount
    return result^
```

The struct `Expense` holds one purchase, and the two functions add up a list of them. The line `comptime CURRENCY = "EUR"` defines a constant.

::: tip `comptime` keyword

In Chapter [Structs](../basic/structs#static-methods-and-constants), we used `comptime` for a constant that belongs to a struct. At the top level of a file, it defines a constant for the whole module, and other files can import it. For example, you can define the mathematical constant pi (π) as `comptime PI = 3.14159`. During compilation, the name `PI` is replaced with the value `3.14159`, so it is constant when the program runs.

The keyword can also give a new name to a type, e.g., `comptime Names = List[String]`. Such a name is called a **type alias**. Some types that you already know are type aliases, e.g., `Float64`, which stands for `SIMD[DType.float64, 1]`. We will come back to this in Chapter [Compile-time programming](../advanced/comptime).

In older code, you may see the keyword `alias` instead. It was removed in Mojo v1.1.0 (see Section [Older spellings](../advanced/comptime#older-spellings)).

:::

### Use the module

We can then import this module and use it in another file. For example, we create a file named `january.mojo` in the same directory as `expenses.mojo`:

```console
src/basic/packages/one_file
├── expenses.mojo
└── january.mojo
```

In this file, we import the names that we need, and write down what we bought in January:

```mojo norun
# src/basic/packages/one_file/january.mojo
from expenses import CURRENCY, Expense, total, total_by_category


def main():
    var january: List[Expense] = [
        Expense("2027-01-02", "coffee", 4),
        Expense("2027-01-03", "books", 35),
        Expense("2027-01-05", "coffee", 5),
    ]

    for item in total_by_category(january).items():
        print(item.key, item.value)
    print("total", total(january), CURRENCY)
```

```output mojo
coffee 9
books 35
total 44 EUR
```

Great, we have written and used our first module! Mojo finds it because it is in the same folder as the program that we run. This is the same as in Python.

If you import the entire module with `import expenses`, you have to use the prefix `expenses.`, e.g., `expenses.total(january)`.

::: warning Global variables - Mojo vs Python

In Python, you can define variables at the top level of a module and import them in another file. Mojo does not allow this. If you write `var x: Int = 10` at the top level of a module, you will get the following error:

```console
error: global variables are not supported; move this into a function body or use 'comptime' to declare a constant
```

As the message suggests, if a value never changes, you can declare it with `comptime` as a constant, as we did with `CURRENCY`. Other files can then import it.

If a value needs to change, create it inside a function, e.g., `main()`, and pass it to other functions as an argument.

:::

## Write your own packages

Our module is still small. However, if you add more and more functions, you will want to split the file at some point. Recall that a package in Mojo is just a directory (folder) containing multiple modules and an `__init__.mojo` file. So let's make a folder `expenses` with three files in it:

```console
src/basic/packages
├── expenses
│   ├── __init__.mojo
│   ├── expense.mojo
│   └── report.mojo
└── january.mojo
```

The constant and the struct go into `expense.mojo`:

```mojo
# src/basic/packages/expenses/expense.mojo
"""The type `Expense`."""

comptime CURRENCY = "EUR"
"""The currency of all amounts."""


@fieldwise_init
struct Expense(Copyable):
    """One purchase."""

    var day: String
    var category: String
    var amount: Int
```

The two functions go into `report.mojo`. They need the type `Expense`, so this file has to import it:

```mojo
# src/basic/packages/expenses/report.mojo
"""Functions that add up expenses."""

from .expense import Expense


def total(expenses: List[Expense]) -> Int:
    """Return the sum of all amounts."""
    var result = 0
    for e in expenses:
        result += e.amount
    return result


def total_by_category(expenses: List[Expense]) -> Dict[String, Int]:
    """Return the sum of the amounts of each category."""
    var result: Dict[String, Int] = {}
    for e in expenses:
        result[e.category] = result.get(e.category, 0) + e.amount
    return result^
```

The dot in front of `expense` means "the package that this file is in". So the line takes `Expense` from the file `expense.mojo` in the same folder. This is called a **relative import**, and it is the same as in Python.

The last file is `__init__.mojo`. It decides which names the package offers when you import it:

```mojo
# src/basic/packages/expenses/__init__.mojo
"""Keep a list of expenses and add them up."""

from .expense import CURRENCY, Expense
from .report import total, total_by_category
```

Now look at the program `january.mojo`. We copy it next to the folder `expenses` and run it without changing anything:

```mojo norun
# src/basic/packages/january.mojo
from expenses import CURRENCY, Expense, total, total_by_category


def main():
    var january: List[Expense] = [
        Expense("2027-01-02", "coffee", 4),
        Expense("2027-01-03", "books", 35),
        Expense("2027-01-05", "coffee", 5),
    ]

    for item in total_by_category(january).items():
        print(item.key, item.value)
    print("total", total(january), CURRENCY)
```

```output mojo
coffee 9
books 35
total 44 EUR
```

It still works, because `__init__.mojo` offers the same names as the old file `expenses.mojo`:

```flow
title: how the names get from the files of the package to the program

`expense.mojo` {#expense}
  `CURRENCY`, `Expense`
`report.mojo` {#report}
  `total`, `total_by_category`
`__init__.mojo` {#init}
  offers all four names
`january.mojo` {#january}
  only sees `__init__.mojo`

expense -> report : `Expense`
expense -> init : `CURRENCY`, `Expense`
report -> init : `total`, `total_by_category`
init -> january : all four names
```

The program does not need to know in which file of the package a function lives. Thus, you can start with a single file and turn it into a package later.

---

You can also reach the files inside the package. The following program does it in three ways:

```mojo norun
# src/basic/packages/three_ways.mojo
import expenses
from expenses import report
from expenses.expense import Expense


def main():
    var january: List[Expense] = [
        Expense("2027-01-02", "coffee", 4),
        Expense("2027-01-03", "books", 35),
    ]
    print(expenses.total(january))
    print(report.total(january))
```

```output mojo
39
39
```

We import the `expenses` package as a whole, and then use `expenses.total()`. We also import the module `report` from the package and use `report.total()`. Finally, we import the struct `Expense` directly from the module `expenses.expense`.

However, `import expenses` alone does not give you the module `report`. If you write `expenses.report.total(january)`, you get the error `package 'expenses' has no declaration 'report'`. You need to write `import expenses.report`, which also gives you `expenses` itself, or add the line `from . import report` to `__init__.mojo`.

Note that `__init__.mojo` does not hide anything. Every file of a package can be imported by its full name, even if `__init__.mojo` does not mention it. If a file is only for the package itself, you can put an underscore in front of its name, e.g., `_helper.mojo`. As in Python, other people can still import it, but they will know that they should not.

::: details Leaving `__init__.mojo` empty

If you leave `__init__.mojo` empty, the package offers no names of its own. The line `from expenses import total` then gives you an error:

```console
error: package 'expenses' does not contain 'total'
```

An import with the full name, e.g., `from expenses.report import total`, still works. Before Mojo v1.0.0, every module in the folder was visible after `import expenses`, so you may see packages with an empty `__init__.mojo` in older code.

:::

::: warning `main()` function in a package

You can run a file with a `main()` function when this file **is in a package**. However, it cannot use relative imports. For example, if you add a `main()` function to `report.mojo` and run it, the line `from .expense import Expense` fails with `error: cannot import relative to a top-level package`. You have to write the name of the package, e.g., `from expenses.expense import Expense`.

It is simpler to keep your programs outside the package, as we did with `january.mojo`.

:::

::: warning Packages - Mojo vs Python

If you have written packages in Python, you will find two small differences. In both cases, `__init__` has a line such as `from .report import total`:

| You want to                                   | Python                                                       | Mojo                                      |
| --------------------------------------------- | ------------------------------------------------------------ | ----------------------------------------- |
| use `expenses.report` after `import expenses` | Works, since the line in `__init__.py` also loads the module | Error, you need `import expenses.report`  |
| run a file that has relative imports          | Only with `python -m expenses.report`                        | Not possible, use the name of the package |

:::

## Rules of the import system

Mojo v1.0.0 changed how the compiler finds an import, and v1.1.0 made the rules stricter. You will not need the following two rules every day, but they help you to understand some error messages.

### Relative imports must use `from`

As in Python, you cannot write `import .report`. Mojo tells you what to write instead:

```console
error: relative imports must use 'from'; did you mean 'from . import report'?
```

A module must also import its siblings explicitly. If `report.mojo` uses `expense.Expense` without the line `from . import expense`, you get `error: use of unknown declaration 'expense'`.

### Two imports cannot share a name

Since v1.1.0, you cannot import two functions with the same name from different modules into one file. In Python, the second import silently replaces the first one. Mojo neither does this nor merges them into one overloaded function. For example, suppose that the modules `m1` and `m2` of a package `pkg` both have a function `a()`. Then you get an error:

```mojo
from pkg.m1 import a
from pkg.m2 import a      # error: import of 'a' is ambiguous
```

Import the modules instead, and call `m1.a()` and `m2.a()`, or rename one of them with `as`.

## Test your packages

Let's say you made a small mistake in `total_by_category()`. Instead of adding the amount to the old sum, you wrote only the amount:

```mojo norun nocheck
    for e in expenses:
        result[e.category] = e.amount
```

The program still compiles and runs. However, it now says that you spent 5 euros on coffee in January, not 9. If you do not check the numbers by hand, you may never notice it. Therefore, it is a good idea to write **tests**, i.e., small functions that call your code and compare the results with what you expect.

In Python, you would probably use `pytest` or `unittest` for this. In Mojo, the tools are in the module `std.testing`, and a test file is an ordinary program. We write it next to the folder `expenses`:

```mojo norun
# src/basic/packages/test_expenses.mojo
from std.testing import TestSuite, assert_equal

from expenses import Expense, total, total_by_category


def test_total() raises:
    var expenses: List[Expense] = [
        Expense("2027-01-02", "coffee", 4),
        Expense("2027-01-03", "books", 35),
    ]
    assert_equal(total(expenses), 39)


def test_total_of_nothing() raises:
    assert_equal(total([]), 0)


def test_same_category_twice() raises:
    var expenses: List[Expense] = [
        Expense("2027-01-02", "coffee", 4),
        Expense("2027-01-05", "coffee", 5),
    ]
    assert_equal(total_by_category(expenses)["coffee"], 9)


def main() raises:
    TestSuite.discover_tests[__functions_in_module()]().run()
```

We run it with `pixi run mojo run src/basic/packages/test_expenses.mojo`, and get the following report:

```console
Running 3 tests for src/basic/packages/test_expenses.mojo
    pass [ 0.002 ] test_total
    pass [ 0.001 ] test_total_of_nothing
    pass [ 0.005 ] test_same_category_twice
--------
Summary [ 0.007 ] 3 tests run: 3 passed , 0 failed , 0 skipped
```

All three tests pass. Congratulations! From now on, the computer checks your sums, and you can go and have a coffee (4 euros).

Let's look at the details:

1. The name of a test starts with `test_`. A test takes no arguments and returns nothing, and you always have to write `raises`, even if nothing in it can raise.
1. `assert_equal(a, b)` raises an error if the two values are different. Please do not use the `assert` statement here, because it does nothing by default (see Section [The `assert` statement](../basic/errors#the-assert-statement)).
1. The line in `main()` collects the tests and runs them. `__functions_in_module()` gives all functions of this file, `discover_tests` picks those whose names start with `test_`, and `run()` runs them and prints the report. The values in square brackets are parameters, which we will learn in Chapter [Parameterization](../advanced/parameterization). Until then, you can copy this line into every test file.

Note that `assert_equal` needs values that can be compared and printed, i.e., the struct must be `Equatable` and `Writable` (see Section [Copy and compare structs](../basic/structs#copy-and-compare-structs)). Our `Expense` is neither, so you would compare one of its fields, or add the two traits.

### When a test fails

What do the tests say about the mistake above? If we put it into `report.mojo` and run the tests again, we get:

```console
Unhandled exception caught during execution:
Running 3 tests for src/basic/packages/test_expenses.mojo
    pass [ 0.002 ] test_total
    pass [ 0.001 ] test_total_of_nothing
    fail [ 0.018 ] test_same_category_twice
      At src/basic/packages/test_expenses.mojo:24:17: AssertionError: `left == right` comparison failed:
         left: 5
        right: 9
--------
Summary [ 0.020 ] 3 tests run: 2 passed , 1 failed , 0 skipped
```

The report tells you the line of the test, the value that we got (`left`), and the value that we expected (`right`). Do not worry about the words "Unhandled exception" at the top. If a test has failed, `run()` raises an error at the end, and this is why `main()` also needs `raises`.

If you only want to run one test while you look for the mistake, write its name after the option `--only`:

```bash
pixi run mojo run src/basic/packages/test_expenses.mojo --only test_same_category_twice
```

### Test that an error is raised

Sometimes an error is the correct result. For example, `Int("four")` should raise an error, because Mojo does not read English. You can test this with `assert_raises`, which you also import from `std.testing`:

```mojo norun nocheck
def test_not_a_number() raises:
    with assert_raises(contains="four"):
        _ = Int("four")
```

The test passes if the code in the `with` block raises an error whose message contains the text `four`. You can leave out `contains`, but then any error makes the test pass, also one that you did not expect.

### Put the tests into their own folder

In a bigger project, the tests usually have their own folder:

```console
my_project
├── src
│   └── expenses
└── tests
    └── test_expenses.mojo
```

Now the package is no longer next to the test file, and you get the error `unable to locate module 'expenses'`. The option `-I` tells Mojo where else to look. After it, you write the folder that **contains** the package, not the package itself:

```bash
pixi run mojo run -I src tests/test_expenses.mojo
```

The option `-I` must come before the name of the file. Everything after the name of the file, such as `--only`, goes to your program. You will see another way in Chapter [Matrix library in Mojo](../apply/matrix).

::: warning Tests - Mojo vs Python

- There is no command such as `pytest` that finds and runs all test files. You run each file with `mojo run`.
- You write `assert_equal(a, b)`, not `assert a == b`.
- If a test raises an error, it is reported as failed, and the other tests still run. However, if a test crashes, e.g., because an index is out of range, the whole program stops and you get no report at all. In this case, `--only` helps you to find the test. In Python, `pytest` would report an `IndexError` and go on.

:::

## Precompile your packages

A package is a directory of Mojo files. To share it with someone, the
straightforward thing is to share that directory, and that is what most Mojo
libraries do.

Mojo also lets you **precompile** a package into a single file with the `.mojoc`
extension. This file contains the functions, structs, and traits of your package, and it keeps the directory structure. You cannot run it as a program. Importing from a `.mojoc` file works exactly like importing from the directory,
and it builds faster, because the compiler does not have to read your source
again.

To precompile the `expenses` package, run the following command in the root
directory of `my-first-mojo-project`:

```bash
pixi run mojo precompile src/basic/packages/expenses -o expenses.mojoc
```

::: warning Do not use `.mojoc` for distribution

Do not upload the `.mojoc` file for other people to download. It only works with the same version of the compiler that produced it, and any other version of Mojo gives an error. Use it to make your own builds faster, and share the source directory with others.

To publish a package properly, put it on a channel that pixi can install from, as `decimo` and `argmojo` do.

:::

::: details `mojo package` and `.mojopkg`

The command used to be `mojo package`, and the file extension used to be
`.mojopkg`. Since **Mojo v1.0.0** the command is `mojo precompile` and the
extension is `.mojoc`. The old command still runs, with a warning:

```console
warning: 'package' is deprecated; use 'precompile' instead
```

Both commands now insist on the new extension. `-o expenses.mojopkg` gives `error: output path must have a '.mojoc' extension`. Support for `.mojopkg` files was removed in v1.1.0, so the compiler no longer finds them.

:::

## Exercises

Now it is your turn. The files of the package are in the folder `src/basic/packages/expenses` of the example project, and you can change them as you like.

::: tip Exercise: a new function

You add a function `average()` to `report.mojo`. A program with the line `from expenses import average` does not compile. Which error do you expect, and what did you forget?

:::

::: details Answer

The error is `package 'expenses' does not contain 'average'`. The file `__init__.mojo` has to offer the new name:

```mojo nocheck
from .report import average, total, total_by_category
```

:::

::: tip Exercise: which test finds it?

Somebody changed the loop in `total()` as follows:

```mojo norun nocheck
    var result = 0
    for i in range(1, len(expenses)):
        result += expenses[i].amount
```

What is the mistake? Which of our three tests find it, and why do the others not notice anything?

:::

::: details Answer

The loop starts from `1`, so the first expense is never added. Only `test_total` finds it:

```console
         left: 35
        right: 39
```

An empty list has no first expense that could be forgotten, so `test_total_of_nothing` still passes. `test_same_category_twice` calls another function. This is why one test is usually not enough.

:::

::: tip Exercise: the largest expense

Write a function `largest()` that returns the expense with the biggest amount. If the list is empty, it raises an error. Write two tests for it, one for a normal list and one for an empty list.

A small hint: an `Expense` is not copied silently, so you have to return a copy with `.copy()`.

:::

::: details Answer

To keep the answer short, the function and its tests are in the same file. In your project, you would put `largest()` into `report.mojo` and its name into `__init__.mojo`.

```mojo norun
# src/basic/packages/largest_exercise.mojo
from std.testing import TestSuite, assert_equal, assert_raises

from expenses import Expense


def largest(expenses: List[Expense]) raises -> Expense:
    """Return the expense with the biggest amount."""
    if len(expenses) == 0:
        raise Error("there are no expenses")
    var index = 0
    for i in range(len(expenses)):
        if expenses[i].amount > expenses[index].amount:
            index = i
    return expenses[index].copy()


def test_largest() raises:
    var expenses: List[Expense] = [
        Expense("2027-01-02", "coffee", 4),
        Expense("2027-01-03", "books", 35),
        Expense("2027-01-05", "coffee", 5),
    ]
    assert_equal(largest(expenses).category, "books")


def test_largest_of_nothing() raises:
    with assert_raises(contains="no expenses"):
        _ = largest([])


def main() raises:
    TestSuite.discover_tests[__functions_in_module()]().run()
```

:::
