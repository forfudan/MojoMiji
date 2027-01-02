---
title: "Use Mojo in Python"
description: "How to write a slow Python function in Mojo and call it from Python, with mojo.importer, PythonModuleBuilder, and a comparison with Numba and RapidFuzz."
---

# Use Mojo in Python

Suppose that you have a Python program that works well, but one function in it is slow. You do not have to rewrite the whole program in Mojo. Instead, you can write only this function in Mojo and call it from Python like any other function. Many Python libraries, e.g., NumPy, are built in this way with C or C++.

However, before you write such a function yourself, look for a library that already does the work. We will come back to this question at the end of the chapter, with measurements.

You need the chapters on [lists](../basic/composite.md), [strings](../basic/string.md), [functions](../basic/functions.md), [copy and move](../basic/copy.md), [errors](../basic/errors.md), and [Use Python in Mojo](../basic/py4mojo.md). You do not need the advanced part.

This chapter will cover the following topics:

- [A slow function in Python](#a-slow-function-in-python)
- [The same function in Mojo](#the-same-function-in-mojo)
- [Make the function available to Python](#make-the-function-available-to-python)
- [Import the module in Python](#import-the-module-in-python)
- [Reserve memory for lists](#reserve-memory-for-lists)
- [Calls and errors](#calls-and-errors)
- [Work on a NumPy array](#work-on-a-numpy-array)
- [Share the module with others](#share-the-module-with-others)
- [When to use Mojo in Python](#when-to-use-mojo-in-python)

## A slow function in Python

If you mistype a name, Python tries to help you:

```console
>>> pritn("Hello")
NameError: name 'pritn' is not defined. Did you mean: 'print'?
```

Python compares your word with the names that it knows, and suggests the closest one if it is close enough. Let's write a small program that does the same. We say that two words are close if we need only a few edits to turn one into the other. An edit inserts, deletes, or replaces one letter, and the smallest number of edits is called the **edit distance**. For example, the edit distance between "mojo" and "moto" is 1, because we only replace the "j" with a "t".

The function below calculates it with a table. Each cell is the edit distance between the beginnings of the two words. The result is in the last cell:

|       |     | m   | o   | t     | o     |
| ----- | --- | --- | --- | ----- | ----- |
|       | 0   | 1   | 2   | 3     | 4     |
| **m** | 1   | 0   | 1   | 2     | 3     |
| **o** | 2   | 1   | 0   | 1     | 2     |
| **j** | 3   | 2   | 1   | **1** | 2     |
| **o** | 4   | 3   | 2   | 2     | **1** |

Let's look at the cell in the row "j" and the column "t", i.e., the distance between "moj" and "mot". There are three ways to reach it: from the cell above (1) by deleting a letter, from the cell on the left (1) by inserting a letter, or from the cell above on the left (0) by replacing "j" with "t". Each way costs one edit more, so we take the smallest one, 0 + 1 = 1. If the two letters are the same, the third way costs nothing.

To fill a row, we only need the row above. Thus, the function keeps two lists, `previous` and `current`:

```python
# src/advanced/mojo4py/slow_words.py
def edit_distance(a, b):
    """Returns the number of edits that turn `a` into `b`."""
    previous = list(range(len(b) + 1))
    for i in range(len(a)):
        current = [i + 1]
        for j in range(len(b)):
            cost = 0 if a[i] == b[j] else 1
            current.append(
                min(previous[j + 1] + 1, current[j] + 1, previous[j] + cost)
            )
        previous = current
    return previous[len(b)]
```

The following figure stops the loop at `i = 2` and `j = 2`, when the function fills the cell in the row "j" and the column "t". The numbers in the square brackets are the positions in the two lists. Both lists have one number more than the word has letters, and this is why the cell above is `previous[j + 1]` and not `previous[j]`. The green arrow gives the smallest number:

```sketch
title: how the cell in the row "j" and the column "t" is calculated
size: 620 376

text 172 28 [0] {.middle .note}
text 242 8 m {.middle .bold}
text 242 28 [1] {.middle .note}
text 312 8 o {.middle .bold}
text 312 28 [2] {.middle .note}
text 382 8 t {.middle .bold}
text 382 28 [3] {.middle .note}
text 452 8 o {.middle .bold}
text 452 28 [4] {.middle .note}
box 150 42 44 30 0 {.gray}
box 220 42 44 30 1 {.gray}
box 290 42 44 30 2 {.gray}
box 360 42 44 30 3 {.gray}
box 430 42 44 30 4 {.gray}
text 134 109 m {.end .bold}
box 150 94 44 30 1 {.gray}
box 220 94 44 30 0 {.gray}
box 290 94 44 30 1 {.gray}
box 360 94 44 30 2 {.gray}
box 430 94 44 30 3 {.gray}
text 134 161 o {.end .bold}
box 150 146 44 30 2
box 220 146 44 30 1
box 290 146 44 30 0 {.hl}
box 360 146 44 30 1 {.hl}
box 430 146 44 30 2
text 134 213 j {.end .bold}
box 150 198 44 30 3
box 220 198 44 30 2
box 290 198 44 30 1 {.hl}
box 360 198 44 30 1 {.yes .thick .bold}
box 430 198 44 30 {.gray .dashed}
text 134 265 o {.end .bold}
box 150 250 44 30 {.gray .dashed}
box 220 250 44 30 {.gray .dashed}
box 290 250 44 30 {.gray .dashed}
box 360 250 44 30 {.gray .dashed}
box 430 250 44 30 {.gray .dashed}
text 6 161 `previous`
text 6 213 `current`
text 486 57 not needed any more {.note}
text 486 109 not needed any more {.note}
text 486 265 later {.note}
arrow 382 176 382 196 {.hl}
text 390 186 1
arrow 334 213 358 213 {.hl}
text 347 226 2 {.middle}
arrow 334 176 360 196 {.yes .thick}
text 338 192 3 {.end}
text 150 320 1: `previous[j + 1] + 1` is 2 (delete "j")
text 150 342 2: `current[j] + 1` is 2 (insert "t")
text 150 364 3: `previous[j] + cost` is 1 (replace "j" with "t")
```

The program first looks for the word that is closest to "pyhton". Then, it measures how long it takes to compare "information" with 20,000 words of random letters:

```python
# src/advanced/mojo4py/did_you_mean.py
import random
import string
import time

from slow_words import edit_distance


def closest(word, words):
    return min(words, key=lambda w: edit_distance(word, w))


def main():
    print("Did you mean:", closest("pyhton", ["python", "mojo", "rust"]))

    # 20,000 words of 4 to 12 random letters, always the same ones
    random.seed(1)
    words = []
    for _ in range(20_000):
        length = random.randint(4, 12)
        words.append("".join(random.choices(string.ascii_lowercase, k=length)))

    start = time.perf_counter()
    closest("information", words)
    end = time.perf_counter()
    print(f"Time: {(end - start) * 1000:.0f} ms")


main()
```

On my machine (Apple M4 Pro, Python 3.13), the output is:

```console
Did you mean: python
Time: 117 ms
```

To find out which function is slow, you can use the module `cProfile` of the standard library. Let's run `pixi run python -m cProfile -s tottime src/advanced/mojo4py/did_you_mean.py`. The first lines of the table are:

```console
   ncalls  tottime  percall  cumtime  percall filename:lineno(function)
    20003    0.273    0.000    0.455    0.000 slow_words.py:2(edit_distance)
1758158/32    0.089    0.000    0.459    0.014 {built-in method builtins.min}
  1778284    0.085    0.000    0.085    0.000 {method 'append' of 'list' objects}
```

The function `edit_distance()` is called 20,003 times and takes most of the time. Note that `cProfile` makes the program slower, so use it only to find the function and not to measure it.

## The same function in Mojo

Let's write `edit_distance()` in Mojo, line by line, in a new file `fast_words.mojo`:

::: code-group

```mojo norun
# src/advanced/mojo4py/fast_words.mojo
def edit_distance(a: String, b: String) -> Int:
    """Returns the number of edits that turn `a` into `b`."""
    var x = List(a.codepoints())
    var y = List(b.codepoints())
    var previous = List(range(len(y) + 1))
    for i in range(len(x)):
        var current: List[Int] = [i + 1]
        for j in range(len(y)):
            var cost = 0 if x[i] == y[j] else 1
            current.append(
                min(previous[j + 1] + 1, current[j] + 1, previous[j] + cost)
            )
        previous = current^
    return previous[len(y)]
```

```python
# src/advanced/mojo4py/slow_words.py
def edit_distance(a, b):
    """Returns the number of edits that turn `a` into `b`."""
    previous = list(range(len(b) + 1))
    for i in range(len(a)):
        current = [i + 1]
        for j in range(len(b)):
            cost = 0 if a[i] == b[j] else 1
            current.append(
                min(previous[j + 1] + 1, current[j] + 1, previous[j] + cost)
            )
        previous = current
    return previous[len(b)]
```

:::

The Mojo version differs in the following points:

- The arguments and the returned value have types, and a new variable needs `var`.
- You cannot write `a[i]` for a `String` in Mojo, as we learned in Chapter [Data type - string](../basic/string.md). Thus, we first put the code points of the two words into lists.
- `[i + 1]` alone would create an `Array`, which has no `append()`. With `List[Int]`, we get a list.
- `previous = current` would need a copy of the list. With `^`, we transfer the list instead.

Do not add a `main()` function to this file. A file with `main()` is a program, and Python cannot import it.

## Make the function available to Python

Python cannot call `edit_distance()` yet, because it does not know what a Mojo `String` or an `Int` is. We need a translator. Python only speaks `PythonObject`, and our function only speaks `String` and `Int`. The translator listens to Python, translates the two words, lets our function do the work, and translates the answer back.

First, add three imports at the top of `fast_words.mojo`:

```mojo norun
# src/advanced/mojo4py/fast_words.mojo
from std.os import abort
from std.python import PythonObject
from std.python.bindings import PythonModuleBuilder
```

The translator is also a function, `py_edit_distance()`. We add it to the end of the file, together with a second function, `PyInit_fast_words()`. The second one looks frightening, but you write it only once. For your next module, copy it and change the names:

```mojo norun
# src/advanced/mojo4py/fast_words.mojo
def py_edit_distance(a: PythonObject, b: PythonObject) raises -> PythonObject:
    return edit_distance(String(py=a), String(py=b))


@export
def PyInit_fast_words() abi(.c) -> PythonObject:  # Name of the file
    try:
        var module = PythonModuleBuilder("fast_words")  # Name of the file
        module.def_function[py_edit_distance]("edit_distance")
        return module.finalize()
    except e:
        abort(t"Cannot create the module fast_words: {e}")
```

In `py_edit_distance()`, `String(py=a)` works like `str(a)` in Python, and gives us a Mojo `String`. The returned `Int` is converted into a `PythonObject` implicitly. Here is what happens when Python calls our function:

```flow
title: Python calls the translator, and the translator calls our function

`edit_distance("mojo", "moto")` {#py}
  in Python
`py_edit_distance()` {#tr}
  the translator, in Mojo
`edit_distance()` {#fn}
  our function, in Mojo

py -> tr : two `PythonObject` values
tr -> fn : two `String` values
fn -> tr {.yes} : an `Int`
tr -> py {.yes} : a `PythonObject`
```

When Python imports the module, it calls `PyInit_fast_words()`. This function creates a module, puts our translator into it, and gives the module to Python. Such a module is called a Python **extension module**. The Mojo function is in the square brackets, because the compiler has to know it at compile time. The name in the parentheses, `"edit_distance"`, is the name that Python will see. If something goes wrong, `abort()` stops the program with a message. `@export` and `abi(.c)` make sure that Python can find and call the function, whose name must end in the name of the file.

Note that `edit_distance()` itself does not use Python at all. Thus, you can still test it and use it in your Mojo programs. We separate the core of a program from its interface in the same way in Chapter [Calendar app in Mojo](../apply/calendar.md).

## Import the module in Python

Copy `did_you_mean.py` to a new file `did_you_mean_mojo.py`. In the new file, we only replace the line `from slow_words import edit_distance` with these two lines:

```python nocheck
import mojo.importer
from fast_words import edit_distance
```

The first line comes with Mojo and allows Python to import files that end in `.mojo`, too. Now run the program with `pixi run python src/advanced/mojo4py/did_you_mean_mojo.py`. You need `pixi run`, because `mojo.importer` is installed in the environment of your Mojo project:

```console
Did you mean: python
Time: 54 ms
```

Congratulations! Python has just called a function that you wrote in Mojo.

You can also try other words. For example, `edit_distance("python", "mojo")` gives 5. So, from Python to Mojo, it is only five edits. This book needs a few more.

The first import takes a moment, because Mojo compiles the file. The result is saved in a folder `__mojocache__`, and the next import is fast. There are two more things to know:

- If you change the Mojo file, start Python again. In a notebook, restart the kernel. `importlib.reload()` still gives you the old version.
- Put the Mojo file into a folder of its own, because `mojo.importer` reads all Mojo files in this folder and in the folders below it at every import. Do not give it the name of a Python file in this folder, because Python would import that file instead, without a message.

If the import does not work, the message may help you:

| Message                                                            | What to do                                                                                                      |
| ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| `No module named 'mojo'`                                           | Run the program with `pixi run python`. In a notebook, choose the Python of your pixi environment as the kernel |
| `Import of Mojo module failed due to compilation error`            | There is a mistake in the Mojo file. Scroll up to find the message of the Mojo compiler                         |
| `no matching method in call to 'def_function'` (from the compiler) | Put the translator `py_edit_distance` into the square brackets, and not `edit_distance`                         |
| `dynamic module does not define module export function`            | Use the name of the file after `PyInit_`                                                                        |

## Reserve memory for lists

The Mojo function takes 54 ms, and the Python function takes 117 ms. It is only about twice as fast. Recall that the Fibonacci program in Chapter [Convert Python code into Mojo](../move/examples.md) became about 48 times as fast, although we only translated it. You may ask: what is different here? The answer is that the Fibonacci program only uses a few integers, but our function uses lists, and lists need memory on the heap.

The problem is the list `current`, which starts with room for only one number. When it is full, `append()` has to ask for a larger block of memory and move the numbers there, as we learned in Section [Memory layout of List type](../basic/composite.md#memory-layout-of-list-type). If you print `current.capacity()` for a second word of 8 letters, you will see that it grows from 1 to 2, 4, 8, and 16. This happens again for every letter of the first word.

We know how many numbers the list will have. So, we can reserve the memory at the beginning:

```mojo nocheck
var current = List[Int](capacity=len(y) + 1)
current.append(i + 1)
```

We can do even better. We create two lists before the loop and use them again and again. After each row, `swap()` exchanges the two lists without copying the numbers. Copy `fast_words.mojo` to a new file `faster_words.mojo`, change `fast_words` to `faster_words` everywhere in it, also in `PyInit_fast_words()`, and replace `edit_distance()` with this version:

```mojo norun
# src/advanced/mojo4py/faster_words.mojo
def edit_distance(a: String, b: String) -> Int:
    """Returns the number of edits that turn `a` into `b`."""
    var x = List(a.codepoints())
    var y = List(b.codepoints())
    var previous = List(range(len(y) + 1))
    var current = List(range(len(y) + 1))
    for i in range(len(x)):
        current[0] = i + 1
        for j in range(len(y)):
            var cost = 0 if x[i] == y[j] else 1
            current[j + 1] = min(
                previous[j + 1] + 1, current[j] + 1, previous[j] + cost
            )
        swap(previous, current)
    return previous[len(y)]
```

If you import `edit_distance` from `faster_words` in `did_you_mean_mojo.py`, the program prints a time of about 13 ms. The following table compares the three versions with the Python function. For example, 2 means twice as fast. "Short words" is the measurement above, and "Long texts" compares two texts of about 1,000 letters:

| Version                                      | Short words | Long texts |
| -------------------------------------------- | ----------- | ---------- |
| Translated line by line (`fast_words.mojo`)  | 2           | 36         |
| One new list for each row, with capacity     | 5           | 57         |
| Two lists and `swap()` (`faster_words.mojo`) | 9           | 63         |

For long texts, even the first version is fast, because a list of 1,000 numbers grows only about ten times. However, the last version still gains less for short words than for long texts. For short words, most of the time now goes into the lists of code points, `x` and `y`, which also have to grow.

When you rewrite a function, keep the old one, so that you can check whether both give the same results:

```python
# src/advanced/mojo4py/check_words.py
import random

import mojo.importer
import faster_words
import slow_words

for _ in range(10_000):
    a = "".join(random.choices("abcé日", k=random.randint(0, 8)))
    b = "".join(random.choices("abcé日", k=random.randint(0, 8)))
    assert faster_words.edit_distance(a, b) == slow_words.edit_distance(a, b)

print("All results are the same.")
```

```txt
All results are the same.
```

## Calls and errors

If you call the Mojo function with wrong values, or if there is a mistake in it, it does not always behave like the Python function:

::: warning Calls and errors - Mojo vs Python

| You do this                                                                  | Python function             | Mojo function                                           |
| ---------------------------------------------------------------------------- | --------------------------- | ------------------------------------------------------- |
| Use an index that is out of range                                            | `IndexError`                | **The whole Python program ends**                       |
| Pass `None` or a number as a word                                            | `TypeError`                 | No error. `None` becomes the text "None"                |
| Calculate a number [too large for `Int`](../basic/types.md#integer-overflow) | The right number            | No error, but a wrong number                            |
| Forget an argument                                                           | `TypeError`                 | `Exception`                                             |
| Write `raise Error("...")`                                                   | (`raise ValueError("...")`) | `Exception` with your message                           |
| Call `edit_distance(a="x", b="y")`                                           | Works                       | `TypeError`, because keyword arguments are not accepted |

:::

The first row is the most dangerous one. As in every Mojo program, a wrong index stops the program, and here this program is Python. Neither `except` nor `finally` will help you, and in a notebook you lose all your variables. Thus, check your indices in Mojo before you use them, and raise an error if they are wrong. You can find an example in Chapter [Matrix library in Mojo](../apply/matrix.md#read-and-write-elements), the function `check_index()`.

The second row comes from our translator, since `String(py=a)` converts everything into text. A missing value in a pandas column often becomes the word "nan" in the same way, so remove these values first, e.g., with `dropna()`.

## Work on a NumPy array

So far, we have passed words to Mojo. Many Python programs work with NumPy arrays instead. Usually, NumPy has a function that does the loop for you. But what if it does not?

Let's see an example. A rain barrel in the garden holds 50 liters. The rain fills it, and we take 4 liters of water every day. On how many days is the barrel empty in the evening? The array `rain` holds the liters that come in on each day:

```python
# src/advanced/mojo4py/slow_barrel.py
def count_empty_days(rain):
    level = 0.0
    empty_days = 0
    for amount in rain:
        level = min(level + amount, 50.0)  # Not more than 50 liters
        level = max(level - 4.0, 0.0)  # Take 4 liters, if there are any
        if level == 0.0:
            empty_days += 1
    return empty_days
```

The water of today depends on the water of yesterday. Moreover, the barrel cannot hold more than 50 liters (the rest flows over), and it cannot hold less than nothing. Thus, functions like `np.cumsum()` do not help here, and we need a loop. However, such a loop is slow in Python. Each number of the array has to be wrapped into a Python object first, and then Python carries out every `+`, `min()`, and `max()` on these objects.

Let's write the same loop in Mojo:

```mojo norun
# src/advanced/mojo4py/fast_barrel.mojo
from std.os import abort
from std.python import PythonObject
from std.python.bindings import PythonModuleBuilder
from std.python.numpy import from_numpy_array


def count_empty_days(rain: Span[Float64, _]) -> Int:
    var level = 0.0
    var empty_days = 0
    for amount in rain:
        level = min(level + amount, 50.0)  # Not more than 50 liters
        level = max(level - 4.0, 0.0)  # Take 4 liters, if there are any
        if level == 0.0:
            empty_days += 1
    return empty_days


def py_count_empty_days(rain: PythonObject) raises -> PythonObject:
    var view = from_numpy_array[DType.float64](rain)
    return count_empty_days(view)


@export
def PyInit_fast_barrel() abi(.c) -> PythonObject:  # Name of the file
    try:
        var module = PythonModuleBuilder("fast_barrel")  # Name of the file
        module.def_function[py_count_empty_days]("count_empty_days")
        return module.finalize()
    except e:
        abort(t"Cannot create the module fast_barrel: {e}")
```

Two things are new:

- The argument `rain` of our function is a [`Span`](../basic/composite.md#index-or-slice-a-list), i.e., a view of numbers that belong to somebody else. The `_` means that we accept any owner, e.g., a Mojo list or a NumPy array. Without it, the program does not compile.
- In the translator, `from_numpy_array()` makes such a view of the array. `DType.float64` is the name of the type `Float64` for the elements of an array, like `np.float64` in NumPy.

We can use the function like the other ones:

```python
# src/advanced/mojo4py/use_barrel.py
import mojo.importer
import numpy as np
from fast_barrel import count_empty_days

rain = np.array([5.0, 0.0, 0.0, 9.0, 0.0, 0.0])
print(count_empty_days(rain))
```

```txt
3
```

It works! The barrel is empty on the second, the third, and the last evening.

Recall that, in `edit_distance()`, the translator had to copy every letter of the two words into a Mojo `String`. This time, it only tells our function where the numbers are and how many there are:

```values
title: the array and the view look at the same numbers

[stack]
rain: PythonObject
  pointer {#r}
view: Span[Float64]
  pointer {#v} | length: 6

[heap]
the NumPy array {#arr}
  shape: (6,) | dtype: float64 | data {#d}
{#n}
  5.0 | 0.0 | 0.0 | 9.0 | 0.0 | 0.0

r -> arr
d -> n
v -> n
```

Let's measure it with ten million days. This is about 27,000 years, so I had to invent the weather. I also tried [Numba](https://numba.pydata.org), which compiles a Python function while the program is running. You only write `@njit` above the function. The time to compile is not included:

```bars
title: the time for ten million days, where a shorter bar is faster
unit: ms

Python loop      | 982
Numba (`@njit`)  | 27
Mojo             | 22
```

The Mojo function is the same loop as in Python, line by line, but it is about 45 times as fast. Note that Numba is almost as fast, with only one more line. If such a loop is all you need, use Numba. The Mojo function is useful if you also want to call it in a Mojo program, or if it needs more than numbers and arrays.

::: warning Which arrays can be used?

`from_numpy_array()` only accepts an array with one dimension, whose numbers are next to each other in memory. The data type also has to be the one in the square brackets, here `float64`. Otherwise, it raises an error:

| Message                                                        | What to do                                                                                              |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `'list' object has no attribute 'ndim'`                        | This is a Python list. Use `np.array(rain)`.                                                            |
| `dtype mismatch: array is 'int64' but 'float64' was requested` | Use `rain.astype(np.float64)`.                                                                          |
| `array must be C-contiguous`                                   | The numbers are not next to each other, e.g., in a column of a table. Use `np.ascontiguousarray(rain)`. |
| `expected a 1-D array, got ndim=2`                             | This is a table. Pass one row or one column of it.                                                      |
| `'C_CONTIGUOUS'`                                               | This is a column of a pandas table. Use `table["rain"].to_numpy()`.                                     |

The first three solutions make a copy.

You do not get a message for a missing value (`nan`), and the two functions do not even agree on it. In Python, `min(nan, 50.0)` is `nan`, so the level stays `nan` and no later day counts as empty. In Mojo, it is `50.0`, so the barrel is suddenly full. Both results are wrong. Thus, replace these values first. For example, `np.nan_to_num(rain)` replaces them with 0, as if it had not rained on these days.

:::

Use the view only during the call, as we do here. Do not keep it for later, and do not resize the array in the meantime. Mojo does not see what Python does to the array, so the view may then look at memory that is already freed.

## Share the module with others

You can also compile the module yourself. First create the folder `dist`, and then run:

```bash
pixi run mojo build src/advanced/mojo4py/fast_words.mojo --emit shared-lib -o dist/fast_words.so
```

A Python program in the same folder, here `dist`, can import the file `fast_words.so` without `mojo.importer`. Do not put it next to `fast_words.mojo`, because Python would then always take the `.so` file, even if it is older than your code.

However, the file still needs the libraries of Mojo from the environment of your project, so it does not work on a computer without Mojo. For now, the easiest way is to share the source code and to let the others install Mojo with pixi. The box "Why does a compiled Mojo file need extra libraries?" in Chapter [My first Mojo program](../start/hello.md) tells you more, also about the license of these libraries.

The module for Python has to be one file. However, this file can import a Mojo package with several files, e.g., with `from my_package import ...`.

## When to use Mojo in Python

Let's compare our function `edit_distance()` with two other solutions. The first one is Numba, which we have just used for the rain barrel. [RapidFuzz](https://github.com/rapidfuzz/RapidFuzz) is a library written in C++ that calculates edit distances. All functions are called from Python for each word. The time to compile is not included either. For Numba, it is about half a second at every start of the program, unless you use `cache=True`. The numbers in the table have the same meaning as before:

| Solution                                         | Short words | Long texts  |
| ------------------------------------------------ | ----------- | ----------- |
| Our Mojo function (`faster_words.mojo`)          | 9           | 63          |
| Numba, only with `@njit`                         | 2           | 6           |
| Numba, when the letters are converted to numbers | 7           | 63          |
| RapidFuzz                                        | 47          | about 2,900 |

RapidFuzz is much faster than our function, because it uses a better algorithm. Moreover, if you only need the closest word, the standard library of Python has `difflib.get_close_matches()`. It measures in another way, so it may find another word, or none at all. With our 20,000 short words, it is about as fast as our Mojo function, and it is already there.

A call from Python also takes some time. Adding two numbers one million times takes 32 ms with a Python function and 45 ms with a Mojo function. Thus, it matters on which side the loop runs. Let's take the [rain barrel](#work-on-a-numpy-array) again. There is a third way to write it: the loop stays in Python and calls a small Mojo function for each day. In the following figure, the dashed line in the middle is the border between Python and Mojo, and the bars show the time for ten million days:

```sketch
title: it is fastest when the whole loop runs in Mojo, and the border is crossed only once
size: 590 388

text 120 8 Python {.middle .note}
text 470 8 Mojo {.middle .note}
line 318 0 318 64 {.dashed}
line 318 88 318 112 {.dashed}
line 318 136 318 222 {.dashed}
line 318 246 318 340 {.dashed}
text 20 34 all in Python {.bold}
box 20 118 400 12 {.hl}
text 430 124 about 1,000 ms
box 20 48 196 56 {.hl}
text 32 76 for each day {.note}
box 116 62 88 28 calculate
text 318 76 never crossed {.middle .note}
text 20 160 one call for each day {.bold}
box 20 244 160 12 {.hl}
text 190 250 about 400 ms
box 20 174 196 56 {.hl}
text 32 202 for each day {.note}
box 116 188 88 28 call
box 420 188 88 28 calculate
arrow 222 180 412 180
arrow 412 187 222 187
arrow 222 194 412 194
arrow 412 201 222 201
arrow 222 208 412 208
arrow 412 215 222 215
text 318 234 ten million times {.middle .note}
text 20 286 one call for the whole array {.bold}
box 20 370 8 12 {.hl}
text 38 376 about 20 ms
box 20 314 88 28 `rain`
box 372 300 196 56 {.hl}
text 384 328 for each day {.note}
box 468 314 88 28 calculate
arrow 114 322 364 322 {.thick}
arrow 364 336 114 336 {.thick}
text 240 352 once {.middle .note}
```

Before you write a function in Mojo, you can ask the following questions:

1. Is there a library that does this? Then use it.
1. Does the function do enough work in each call, more than adding two numbers? If not, move the loop into the function, too, as in the figure above.
1. Does the function mainly work with numbers and arrays? Then try Numba first, because you only add one line. The [rain barrel](#work-on-a-numpy-array) is such a case.
1. Do other people have to install it with `pip`? This is not easy with Mojo yet. You can also write such a module in Rust (with PyO3) or in C++ (with pybind11), which is easier to publish today.

Otherwise, write the function in Mojo as we did in this chapter: translate it line by line, check the results with the Python function, and then look at the lists.

## Exercises

::: tip Exercise: count the differences

Write a function `count_differences(a, b)` in `fast_words.mojo`. It returns the number of positions at which two words of the same length differ, e.g., 1 for "mojo" and "moto". If the words have different lengths, it raises an error. Call it from Python. Then write the same function in Python, and measure both of them with words of 8 letters. Before you measure, guess which one is faster.

:::

::: details Answer

```mojo norun
# src/advanced/mojo4py/exercise/fast_words.mojo
def count_differences(a: String, b: String) raises -> Int:
    """Returns the number of positions at which `a` and `b` differ."""
    var x = List(a.codepoints())
    var y = List(b.codepoints())
    if len(x) != len(y):
        raise Error("The words have different lengths.")
    var count = 0
    for i in range(len(x)):
        if x[i] != y[i]:
            count += 1
    return count


def py_count_differences(
    a: PythonObject, b: PythonObject
) raises -> PythonObject:
    return count_differences(String(py=a), String(py=b))
```

In `PyInit_fast_words()`, add the following line:

```mojo nocheck
module.def_function[py_count_differences]("count_differences")
```

Now you can use the function in Python:

```python
# src/advanced/mojo4py/exercise/use_count_differences.py
import mojo.importer
from fast_words import count_differences

print(count_differences("mojo", "moto"))

try:
    count_differences("mojo", "python")
except Exception as e:
    print("Error:", e)
```

```txt
1
Error: The words have different lengths.
```

To measure both of them, write the same loop in Python and call each function 100,000 times, with `time.perf_counter()` as in `did_you_mean.py`. For words of 8 letters, the Python function is about twice as fast as the Mojo function. The loop is so short that most of the time goes into the two lists of code points. For two texts of 1,000 letters, the Mojo function is faster, but only about 1.5 times.

:::

::: tip Exercise: a smaller barrel

Give `count_empty_days()` in Mojo a second argument `size`, so that we can ask the same question for other barrels. In the translator, `Float64(py=size)` converts the second argument, just as `String(py=a)` did for the words. How many empty days do you get for the array `rain` from above and a small barrel of 5 liters?

Next, take a table with one row for each day and one column for each garden:

```python nocheck
table = np.array([[5.0, 0.0], [0.0, 8.0], [0.0, 0.0], [9.0, 2.0]])
```

Before you run it, guess which of these calls work: `count_empty_days(table[0], 50.0)`, `count_empty_days(table[:, 1], 50.0)`, and `count_empty_days(table, 50.0)`. How do you get the answer for the second garden?

:::

::: details Answer

The function takes `size: Float64` and uses it in the place of `50.0`. The translator has to convert the second argument:

```mojo norun
# src/advanced/mojo4py/exercise/barrel_with_size.mojo
def count_empty_days(rain: Span[Float64, _], size: Float64) -> Int:
    var level = 0.0
    var empty_days = 0
    for amount in rain:
        level = min(level + amount, size)
        level = max(level - 4.0, 0.0)
        if level == 0.0:
            empty_days += 1
    return empty_days


def py_count_empty_days(
    rain: PythonObject, size: PythonObject
) raises -> PythonObject:
    var view = from_numpy_array[DType.float64](rain)
    return count_empty_days(view, Float64(py=size))
```

For the barrel of 5 liters, the result is 4 instead of 3, because most of the rain on the fourth day does not fit into it.

Of the three calls with the table, only the first one works, because the numbers of a row are next to each other. However, a row holds the rain of one day in all gardens, so the result makes no sense. The second call raises `array must be C-contiguous`, and the third one raises `expected a 1-D array, got ndim=2`. For the second garden, call `count_empty_days(np.ascontiguousarray(table[:, 1]), 50.0)`, which gives 3.

:::

## Next step

There is more that you can do, e.g., turn a Mojo struct into a Python class or accept keyword arguments. See [Calling Mojo from Python](https://mojolang.org/docs/manual/python/mojo-from-python/) in the official manual. You can also write into a NumPy array or read an array with more dimensions, with the functions in the [module `numpy`](https://mojolang.org/docs/std/python/numpy/) of the standard library.

This is the last of the small projects. In the [next part](../advanced/advanced.md), we will come to the features of Mojo that are new for most Python users, e.g., parameters, SIMD, and references. It starts with an easy chapter, but the later ones are more difficult, so take your time. You do not need to understand everything on the first reading, and you can always come back.
