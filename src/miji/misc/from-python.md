---
description: "A lookup table for Python users: what you write in Python, what you write in Mojo, and the section of the Miji that explains it."
title: "From Python to Mojo: a lookup table"
---

# From Python to Mojo

Sometimes you know how to write something in Python, but you forget how to write it in Mojo. This is normal, and you do not need to remember everything. You can look it up on this page. Each row shows the code in Python, the code in Mojo, and the section that explains it.

Code that is the same in both languages is not listed, e.g., `lst.append(x)`, `x in lst`, `enumerate()`, and `range()`. If you want to know why the two languages differ, see Chapter [Things that are different](../move/different).

In the tables, `s` is a `String`, `lst` is a `List[Int]`, and `d` is a `Dict[String, Int]`. Some of the code can raise an error, e.g., `Int("42")`, `d["tea"]`, `open()`, and `Python.import_module()`. The function around it then needs the keyword `raises`, e.g., `def main() raises:`. See Section [`raises` in function signature](../basic/errors#raises-in-function-signature).

## Programs and modules

| Python                         | Mojo                                     | Read more                                                                             |
| ------------------------------ | ---------------------------------------- | ------------------------------------------------------------------------------------- |
| `python hello.py`              | `pixi run mojo hello.mojo`               | [My first Mojo program](../start/hello)                                               |
| `if __name__ == "__main__":`   | `def main():`                            | [`main()` function](../basic/functions#main-function-and-repl)                        |
| `import math`                  | `import std.math as math`                | [The `std.` prefix](../basic/packages#std-prefix)                                     |
| `import numpy as np`           | `var np = Python.import_module("numpy")` | [Use Python third-party libraries](../basic/py4mojo#use-python-third-party-libraries) |
| `SIZE = 10` outside a function | `comptime SIZE = 10`                     | [`comptime` values](../advanced/comptime#comptime-values)                             |
| `with open("a.txt") as f:`     | `with open("a.txt", "r") as f:`          | [Write and read a text file](../basic/files#write-and-read-a-text-file)               |
| `for line in f:`               | `for line in f.read().splitlines():`     | [Read a file line by line](../basic/files#read-a-file-line-by-line)                   |

## Variables and numbers

| Python                   | Mojo                                                        | Read more                                               |
| ------------------------ | ----------------------------------------------------------- | ------------------------------------------------------- |
| `x = 5`, `x: int = 5`    | `var x = 5`, `var x: Int = 5`                               | [The `var` keyword](../basic/variables#the-var-keyword) |
| `a / b` for two integers | `Float64(a) / Float64(b)`, because `a / b` gives an integer | [Operators](../basic/operators#operators)               |
| `2 ** 100`               | `BInt(2) ** 100` with the library decimo                    | [Arbitrary-precision numbers](../extend/decimo)         |
| `int("42")`, `str(42)`   | `Int("42")`, `String(42)`                                   | [Integer conversion](../basic/types#integer-conversion) |

## Strings

| Python                                   | Mojo                                                                           | Read more                                                                        |
| ---------------------------------------- | ------------------------------------------------------------------------------ | -------------------------------------------------------------------------------- |
| `len(s)`                                 | `s.count_codepoints()`                                                         | [String length](../basic/string#string-length)                                   |
| `s[0]`, `s[1:3]`                         | `s[codepoint=0]`, `s[codepoint=1:3]`, or `String(s[codepoint=1:3])` to keep it | [String indexing and slicing](../basic/string#string-indexing-and-slicing)       |
| `f"Hello, {name}!"`                      | `t"Hello, {name}!"`, or `String(t"Hello, {name}!")` to keep it                 | [Template strings](../basic/string#template-strings-t-strings)                   |
| `f"{x:.2f}"`                             | `t"{round(x, 2)}"`, but `2.5` is not filled up to `2.50`                       | [String printing and formatting](../basic/string#string-printing-and-formatting) |
| `i = s.find("z")`, and `-1` if not found | `if case .some(i) = s.find("z"):`                                              | [`find()` returns an Optional](../basic/matching#find-returns-an-optional)       |

## Lists, dictionaries, and sets

| Python                              | Mojo                                                                                    | Read more                                                                                       |
| ----------------------------------- | --------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `lst = []`                          | `var lst: List[Int] = []`                                                               | [Construct a list](../basic/composite#construct-a-list)                                         |
| `lst = [1, 2, 3]`                   | `var lst: List[Int] = [1, 2, 3]`; without the type, it is an `Array`                    | [Construct a list](../basic/composite#construct-a-list)                                         |
| `b = copy.deepcopy(a)`              | `var b = a.copy()`                                                                      | [Explicitly copy values](../basic/copy#explicitly-copy-values)                                  |
| `b = a` for the same list           | `ref b = a`                                                                             | [Variables in Mojo](../basic/copy#variables-in-mojo)                                            |
| `lst[-1]`                           | `lst[len(lst) - 1]`                                                                     | [Index or slice a list](../basic/composite#index-or-slice-a-list)                               |
| `lst[:-1]`                          | `lst[:len(lst) - 1]`, if `lst` is not empty                                             | [Index or slice a list](../basic/composite#index-or-slice-a-list)                               |
| `lst[1:]` as a new list             | `List(lst[1:])`                                                                         | [Index or slice a list](../basic/composite#index-or-slice-a-list)                               |
| `lst + other`                       | `lst + other.copy()`                                                                    | [Extend or concat a list](../basic/composite#extend-or-concat-a-list)                           |
| `rows.append(row)` for a list `row` | `rows.append(row.copy())`, or `rows.append(row^)` if you no longer need `row`           | [Explicitly copy values](../basic/copy#explicitly-copy-values)                                  |
| `lst.sort()`                        | `sort(lst)`                                                                             | [Type inference of lambda expressions](../basic/functions#type-inference-of-lambda-expressions) |
| `b = sorted(lst)`                   | `var b = lst.copy()`, then `sort(b)`                                                    | [Type inference of lambda expressions](../basic/functions#type-inference-of-lambda-expressions) |
| `lst.sort(reverse=True)`            | `sort(lst, lambda (a, b): a > b)`                                                       | [Type inference of lambda expressions](../basic/functions#type-inference-of-lambda-expressions) |
| `sum(lst)`, `max(lst)`              | a `for` loop                                                                            | [Iterate over a list](../basic/composite#iterate-over-a-list)                                   |
| `items = [1, "a"]`                  | `var items: List[IntOrText] = [.number(1), .text("a")]`, where `IntOrText` is a `union` | [Define a union](../basic/enums#define-a-union)                                                 |
| `d = {}`                            | `var d: Dict[String, Int] = {}`                                                         | [Construct a dictionary](../basic/collections#construct-a-dictionary)                           |
| `for key, value in d.items():`      | `for entry in d.items():`, then `entry.key` and `entry.value`                           | [Iterate over a dictionary](../basic/collections#iterate-over-a-dictionary)                     |
| `d["tea"]`                          | `d["tea"]` in a function with `raises`, or `d.get("tea", 0)`                            | [A missing key](../basic/collections#a-missing-key)                                             |
| `seen = set()`                      | `var seen = Set[Int]()`, after `from std.collections import Set`                        | [Sets](../basic/collections#sets)                                                               |

## Functions and errors

| Python                                      | Mojo                                                  | Read more                                                                           |
| ------------------------------------------- | ----------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `def power(x, n=2):`                        | `def power(x: Int, n: Int = 2) -> Int:`               | [Default values](../basic/functions#default-values)                                 |
| `def add_one(lst):` changes `lst`           | `def add_one(mut lst: List[Int]):`                    | [Keyword `mut`](../basic/modifiers#keyword-mut)                                     |
| `def total(*numbers):`                      | `def total(*numbers: Int) -> Int:`                    | [Variadic arguments](../basic/functions#variadic-arguments)                         |
| `return a, b`                               | `return a, b` in a function with `-> Tuple[Int, Int]` | [Return several values](../basic/collections#return-several-values-from-a-function) |
| `lambda x: x * 2`                           | `lambda (x: Int): x * 2`                              | [Lambda expressions](../basic/functions#lambda-expressions)                         |
| `def apply(f, x):`, where `f` is a function | `def apply(f: Some[def(Int) -> Int], x: Int) -> Int:` | [Functions as arguments](../advanced/function-arguments)                            |
| `yield`                                     | a struct with `__next__()`                            | [Iterables and iterators](../basic/iteration#iterables-and-iterators)               |
| `raise ValueError("...")`                   | `raise Error("...")` in a function with `raises`      | [Raise an error](../basic/errors#raise-an-error)                                    |
| `except Exception as e:`                    | `except e:`                                           | [Handle errors](../basic/errors#handle-errors)                                      |
| `assert x > 0`                              | `if x <= 0: raise Error("...")`                       | [The `assert` statement](../basic/errors#the-assert-statement)                      |
| `return None` if nothing is found           | `return None` with `-> Optional[Int]`                 | [Optional values](../basic/matching#optional-values)                                |

## Classes

| Python                       | Mojo                                                                                         | Read more                                                                                       |
| ---------------------------- | -------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `class Point:`               | `struct Point:` with a `var` for each field                                                  | [Define a struct](../basic/structs#define-a-struct)                                             |
| `@dataclass`                 | `@fieldwise_init`, and `struct Point(Copyable, Equatable, Writable):` for `==` and `print()` | [Decorator `@fieldwise_init`](../basic/structs#decorator-fieldwise-init)                        |
| `def __init__(self, x):`     | `def __init__(out self, x: Int):`                                                            | [Basic methods](../basic/structs#basic-methods)                                                 |
| a method that changes `self` | `def move(mut self, dx: Int):`                                                               | [Methods that change the struct](../basic/structs#methods-that-change-the-struct)               |
| `def __str__(self):`         | `def write_to(self, mut writer: Some[Writer]):` in a `struct Point(Writable):`               | [Dunder methods](../advanced/generic#dunder-methods-and-built-in-functions)                     |
| `def __len__(self):`         | `def __len__(self) -> Int:` in a `struct Box(Sized):`                                        | [Dunder methods](../advanced/generic#dunder-methods-and-built-in-functions)                     |
| `def __eq__(self, other):`   | `struct Point(Equatable):`, which compares all fields                                        | [Copy and compare structs](../basic/structs#copy-and-compare-structs)                           |
| `def __add__(self, other):`  | `def __add__(self, other: Self) -> Self:`, and so on for other operators                     | [Operator overloading](../advanced/generic#dunder-methods-and-operator-overloading)             |
| `def __getitem__(self, i):`  | `def __getitem__(self, i: Int) -> Int:`                                                      | [Operator overloading](../advanced/generic#dunder-methods-and-operator-overloading)             |
| `def __iter__(self):`        | `def __iter__(self)` that returns an iterator                                                | [Your own struct in a `for` loop](../basic/iteration#your-own-struct-in-a-for-loop)             |
| `def __enter__(self):`       | `def __enter__(self)` and `def __exit__(self)`                                               | [Your own struct in a `with` statement](../basic/iteration#your-own-struct-in-a-with-statement) |
| `class Color(Enum):`         | `enum Color:`                                                                                | [Define an enum](../basic/enums#define-an-enum)                                                 |
| `class Cat(Animal):`         | `struct Cat(Animal):`, where `Animal` is a trait                                             | [Traits](../advanced/generic#traits)                                                            |
| `class Stack[T]:`            | `struct Stack[T: Movable & Deinitable]:`                                                     | [Define a generic struct](../advanced/generic#define-a-generic-struct)                          |
