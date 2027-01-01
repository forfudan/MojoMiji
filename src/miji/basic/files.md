---
description: "How to read and write text files in Mojo, compared with Python: open a file, modes, read line by line, paths, missing files, and a small CSV example."
title: "Read and write files in Mojo"
---

# Read and write files

> A good memory is no match for a worn-out brush.  
> 好記性不如爛筆頭。  
> -- Chinese proverb

In the last chapter, we wrote the expenses of January directly into the program. For February, we would have to change the program. It would be better to keep the expenses in a text file, and let the program read it. In the other direction, all the results of a program are gone when it ends, unless it writes them down somewhere.

If you have worked with files in Python, most of this chapter will look familiar, since Mojo also has `open()` and [`with`](../basic/iteration#your-own-struct-in-a-with-statement). However, please pay attention to the yellow box, because some small differences do not give you any error.

This chapter covers the following topics:

- Write and read a text file
- What the modes `"r"`, `"w"`, and `"a"` do
- Read a file line by line
- Where Mojo looks for your file
- Handle a missing file
- Read a table from a CSV file, and write the results to another file

The programs in this chapter have no Run button, because they need files on your own computer. You can find them in the folder `src/basic/files` of the example project [`my-first-mojo-project`](https://github.com/forfudan/my-first-mojo-project).

## Write and read a text file

Let's first write a shopping list into a file, and then read it again:

::: code-group

```mojo norun
# src/basic/files/write_and_read.mojo
def main() raises:
    with open("src/basic/files/shopping.txt", "w") as file:
        file.write("coffee\n")
        file.write("more coffee\n")

    with open("src/basic/files/shopping.txt", "r") as file:
        print(file.read())
```

```output mojo
coffee
more coffee
```

```python
# src/basic/files/write_and_read.py
def main():
    with open("src/basic/files/shopping.txt", "w") as file:
        file.write("coffee\n")
        file.write("more coffee\n")

    with open("src/basic/files/shopping.txt", "r") as file:
        print(file.read())


main()
```

```output python
coffee
more coffee
```

:::

The two programs are nearly the same. Please run them from the root folder of the project, because this is where the path `src/basic/files/shopping.txt` starts (see Section [Paths of files](#paths-of-files)). After that, you can open `shopping.txt` in your editor and see the two lines.

Let's look at the Mojo code:

1. `open()` takes the path of the file and the **mode**. The mode is `"w"` for writing and `"r"` for reading. In Python, you can leave out `"r"`. In Mojo, however, you always have to write the mode, otherwise you get the error `missing required argument: 'mode'`.
1. A lot can go wrong with a file. For example, it may not exist, or you may not be allowed to read it. Thus, `open()` may raise an error, which means that `main()` needs `raises`.
1. The `with` statement closes the file at the end of the block, also when an error is raised. You can also open a file without `with`, e.g., `var f = open(path, "r")`, but then you should close it yourself with `f^.close()`. The `^` is needed because `close()` takes the file away from you, so that you cannot use it afterwards. Without it, the program does not compile.
1. `write()` does not add a newline, so we write `\n` ourselves. In Mojo, it can take several values, also numbers, e.g., `file.write("coffee ", 2, "\n")`. If you prefer, `print("coffee", 2, file=file)` also works, as in Python.

## Modes of files

The following table shows the three modes that you will need:

| Mode  | You can | If the file exists                | If the file does not exist |
| ----- | ------- | --------------------------------- | -------------------------- |
| `"r"` | read    | The file is not changed           | You get an error           |
| `"w"` | write   | The old text is **deleted** first | A new file is created      |
| `"a"` | write   | The new text is added at the end  | A new file is created      |

There is also the mode `"rw"`, which allows both. It does not delete the old text, but writes over it from the beginning. You will rarely need it. Other modes that you may know from Python, e.g., `"r+"`, `"rb"`, or `"x"`, do not exist in Mojo and give you an error when the program runs.

The mode is easy to get wrong. What happens if you open the shopping list with `"r"` and then write to it? In Python, you get an error. Let's try it in Mojo:

```mojo norun
# src/basic/files/lost_text.mojo
def main() raises:
    with open("src/basic/files/shopping.txt", "r") as file:
        file.write("tea\n")  # Nothing is written, and there is no error
        print("Added tea")

    with open("src/basic/files/shopping.txt", "r") as file:
        print(file.read())
```

```output mojo
Added tea
coffee
more coffee
```

The program says that it has added tea, but there is no tea in the file, and there was no error either. This is quite unpleasant. If your text does not arrive, please check the mode first.

The reason is that `write()` does not raise errors in Mojo. Mojo does notice the mistake, but it only tells you if you switch on the assertions (see Section [The `assert` statement](../basic/errors#the-assert-statement)). If you run the program with `pixi run mojo run -D ASSERT=all src/basic/files/lost_text.mojo`, it stops with the message `expected amount of bytes not written`.

::: warning Files - Mojo vs Python

The following differences are easy to miss:

| You do this                           | Python                          | Mojo                                        |
| ------------------------------------- | ------------------------------- | ------------------------------------------- |
| write to a file opened with `"r"`     | Error                           | **No error, and the text is lost**          |
| write to a folder that does not exist | `FileNotFoundError`             | **No error, and the folder is created**     |
| call `write()` many times             | Python collects the small texts | Each call goes to the system, so it is slow |

Because of the second row, a typing mistake in a path may go unnoticed. You will find a new folder with a funny name later.

Because of the last row, build one `String` first if you have many lines, and write it once. A `String` also has the method `write()`, so you can call `text.write("coffee ", 2, "\n")` in the loop, and `file.write(text)` at the end. For 200000 short lines, this is dozens of times faster.

:::

## Read a file line by line

In Python, you can use a file directly in a `for` loop. In Mojo, you first read the whole text and then split it into lines:

::: code-group

```mojo norun
# src/basic/files/read_lines.mojo
def main() raises:
    var text: String
    with open("src/basic/files/shopping.txt", "r") as file:
        text = file.read()

    for number, line in enumerate(text.splitlines(), start=1):
        print(number, line)
```

```output mojo
1 coffee
2 more coffee
```

```python
# src/basic/files/read_lines.py
def main():
    with open("src/basic/files/shopping.txt", "r") as file:
        for number, line in enumerate(file, start=1):
            print(number, line.rstrip("\n"))


main()
```

```output python
1 coffee
2 more coffee
```

:::

The method `splitlines()` removes the newlines, so we do not need `rstrip()` as in Python. The function `enumerate()` with `start=1` gives us the number of each line.

You may wonder why we declare `var text: String` before the `with` block. A variable that you create inside the block can only be used in this block (see Section [Scope of variables](../basic/variables#scope-of-variables)). In Python, you could still use it afterwards.

Note that `read()` loads the whole file into the memory. This is fine for most files, but it may be too much for a file of several gigabytes.

If a file is not text, e.g., a picture, `read()` raises an error such as `invalid UTF-8 at byte index 0`. In this case, open it with `"r"` as before, but use `read_bytes()`, which gives you a `List[UInt8]`.

## Paths of files

"But the file is there! I can see it!" Sooner or later, everybody says this to a computer. In most cases, the program looks for the file in another folder.

A path such as `src/basic/files/shopping.txt` does not start from the folder of your program. It starts from the folder in which you **run** the program. This is the same as in Python. Thus, if you go into the folder `src` and run the program there, Mojo looks for `src/src/basic/files/shopping.txt`.

The type `Path` in the module `std.pathlib` helps you to check this:

```mojo norun
# src/basic/files/paths.mojo
from std.pathlib import Path


def main() raises:
    var file = Path("src/basic/files") / "shopping.txt"
    print(file)
    if file.exists():
        print(file.read_text())
```

```output mojo
src/basic/files/shopping.txt
coffee
more coffee
```

With `/`, you can put a folder and a file name together. `exists()` tells you whether the file is there, and `read_text()` opens the file, reads it, and closes it again. If you are not sure where your program runs, import `cwd` from the same module and print `cwd()`, the current folder.

## Handle a missing file

If a file is missing, you may not want the program to stop. Recall that the result of a function that raises is a [blind box](../basic/errors#result-is-a-blind-box): it contains either the value or an error. Here, the box contains either the file or the reason why you cannot have it. We open it with `try` and `except`:

```mojo norun
# src/basic/files/missing_file.mojo
def main():
    try:
        with open("src/basic/files/diary.txt", "r") as file:
            print(file.read())
    except as e:
        print("Cannot read the diary:", e)
```

```output mojo
Cannot read the diary: open src/basic/files/diary.txt: No such file or directory (os error 2)
```

Since `main()` handles the error, it does not need `raises`. If you want to treat a missing file differently from other errors, see Section [Handle different types of errors](../basic/errors#handle-different-types-of-errors) of Chapter Error handling and raises.

## Read a table from a file

Now we come back to our expenses. We write them into a text file with one line for each purchase, and commas between the values. Such a file is called a **CSV file** (comma-separated values), and every spreadsheet program can open it:

```text
day,category,amount
2027-01-02,coffee,4
2027-01-03,books,35
2027-01-05,coffee,5
```

Please save these lines as `expenses.csv` in the folder `src/basic/packages`.

The following program uses the package `expenses` from Chapter [Modules and packages](../basic/packages), so we save the program in the same folder, next to the package. It reads the file, adds up the amounts, and writes the totals into a new file:

```mojo norun
# src/basic/packages/report_from_file.mojo
from expenses import Expense, total_by_category


def read_expenses(path: String) raises -> List[Expense]:
    """Read one expense from each line after the header."""
    var text: String
    with open(path, "r") as file:
        text = file.read()

    var expenses: List[Expense] = []
    for number, line in enumerate(text.splitlines(), start=1):
        if number == 1:
            continue
        try:
            var cells = line.split(",")
            if len(cells) != 3:
                raise Error("expected 3 values")
            expenses.append(
                Expense(String(cells[0]), String(cells[1]), Int(cells[2]))
            )
        except as e:
            raise Error(t"{path}, line {number}: {e}")
    return expenses^


def main() raises:
    var expenses = read_expenses("src/basic/packages/expenses.csv")

    with open("src/basic/packages/totals.csv", "w") as file:
        file.write("category,total\n")
        for item in total_by_category(expenses).items():
            file.write(item.key, ",", item.value, "\n")

    with open("src/basic/packages/totals.csv", "r") as file:
        print(file.read())
```

```output mojo
category,total
coffee,9
books,35
```

Let's look at the function `read_expenses()`:

1. The first line contains only the names of the columns, so we skip it with `continue`.
1. `split(",")` cuts a line into pieces. The pieces are only views into the text (see Section [String, StringSpan, and StaticString](../basic/string#string-stringspan-and-staticstring)), so `String(cells[0])` copies the piece into a new `String`, which our `Expense` can own.
1. Everything in a file is text. Therefore, we need `Int(cells[2])` to turn `"35"` into a number. If your amounts have cents, the easiest way is to write all of them in cents, e.g., `3550` for 35.50 euros. You can also use `Float64`, but then you have to change the types in the package, too, and the totals may show small rounding errors, e.g., `1.1 + 2.2` gives `3.3000000000000003`, as in Python.
1. People make mistakes when they type. If there is an error in a line, we catch it and raise it again with the name of the file and the number of the line. This is what we learned in Section [Add context when it helps](../basic/errors#add-context-when-it-helps).

Let's test the last point. If we change the third line to `2027-01-03,books,35.50`, the program stops with the following message:

```console
Unhandled exception caught during execution: src/basic/packages/expenses.csv, line 3: String is not convertible to integer with base 10: '35.50'
```

With this message, you can go directly to line 3 and correct it. Without the number, you would have to search the whole file.

Well done! Your expenses are now in a file. For February, you only need to change the file, and the program stays the same.

::: tip Commas inside a value

Our function is very simple. If a value contains a comma itself, as in `"coffee, tea"`, `split(",")` cuts it into two pieces. Mojo does not have a module for CSV or JSON files in its standard library yet, but you can use the one of Python. For example, the file `src/basic/files/quotes.csv` has the following lines:

```text
day,category,amount
2027-01-02,"coffee, tea",4
2027-01-03,books,35
```

The quotation marks keep the comma and the two words together:

```mojo norun
# src/basic/files/python_csv.mojo
from std.python import Python


def main() raises:
    var csv = Python.import_module("csv")
    var builtins = Python.import_module("builtins")

    var file = builtins.open("src/basic/files/quotes.csv")
    for row in csv.DictReader(file):
        var category = String(row["category"])
        var amount = Int(py=row["amount"])
        print(category, amount)
    file.close()
```

```output mojo
coffee, tea 4
books 35
```

We will learn how this works in the next chapter, [Use Python in Mojo](../basic/py4mojo).

:::

## Exercises

Let's practice a little. All you need is a text editor and a shopping list.

::: tip Exercise: add to the list

Write a function `add_item()` that takes the path of a file and an item, and adds the item as a new line at the end of the file. Write `coffee` into a new file, and then use the function to add `milk` and `sugar`. What happens if you use the mode `"w"` in the function?

:::

::: details Answer

```mojo norun
# src/basic/files/append_exercise.mojo
def add_item(path: String, item: String) raises:
    with open(path, "a") as file:
        file.write(item, "\n")


def main() raises:
    var path = "src/basic/files/list.txt"
    with open(path, "w") as file:
        file.write("coffee\n")

    add_item(path, "milk")
    add_item(path, "sugar")

    with open(path, "r") as file:
        print(file.read())
```

```output mojo
coffee
milk
sugar
```

With the mode `"w"`, each call deletes the old text first, so only `sugar` is left. Nobody wants to drink that.

:::

::: tip Exercise: move the function into the package

The function `read_expenses()` would also be useful for other programs. Move it into the package, into a new file `file.mojo`. Then write two tests: one for a file with a correct line, and one for a file with a wrong amount. The tests can write the small files themselves.

:::

::: details Answer

In the example project, the answer is in the folder `src/basic/files/exercise`, with its own copy of the package. You can change your package in `src/basic/packages` directly. The new file starts as follows:

```mojo nocheck
# src/basic/files/exercise/expenses/file.mojo
"""Read expenses from a file."""

from .expense import Expense


def read_expenses(path: String) raises -> List[Expense]:
    """Read one expense from each line after the header."""
```

The function itself does not change. Only the import is new, because the file is now inside the package.

The file `__init__.mojo` needs one more line:

```mojo
# src/basic/files/exercise/expenses/__init__.mojo
"""Keep a list of expenses and add them up."""

from .expense import CURRENCY, Expense
from .file import read_expenses
from .report import total, total_by_category
```

Then we can test it:

```mojo norun
# src/basic/files/exercise/test_file.mojo
from std.testing import TestSuite, assert_equal, assert_raises

from expenses import read_expenses, total

comptime PATH = "src/basic/files/exercise/small.csv"


def write_file(line: String) raises:
    with open(PATH, "w") as file:
        file.write("day,category,amount\n", line, "\n")


def test_one_expense() raises:
    write_file("2027-01-02,coffee,4")
    assert_equal(total(read_expenses(PATH)), 4)


def test_wrong_amount() raises:
    write_file("2027-01-02,coffee,four")
    with assert_raises(contains="line 2"):
        _ = read_expenses(PATH)


def main() raises:
    TestSuite.discover_tests[__functions_in_module()]().run()
```

The second test checks that the message contains `line 2`. Otherwise, it would also pass if the file did not exist, since this is an error, too.

:::
