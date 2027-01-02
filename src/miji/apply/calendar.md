# Calendar app in Mojo

> He charged Xi and He to follow the vast heavens with reverence, to reckon the sun, the moon, and the stars, and to give the seasons to the people.  
> 乃命羲和，欽若昊天，曆象日月星辰，敬授人時。  
> -- *Shang-Shu 尚書 (Book of Documents)*

In the last exercise of Chapter [Control flows](../basic/control.md#print-calendar-with-user-input), we wrote a program that asks for a year and prints its calendar. Everything happens in one function, `print_calendar()`: it computes the dates, draws the borders, and prints everything line by line. This is fine for an exercise. However, the function can do only one thing: it cannot print a single month, it cannot put two months side by side, and no other program can use its result, because the result goes straight to the screen.

In this chapter, we will turn the exercise into a small command-line app. Instead of typing the year after a prompt, the user gives the year and the options in one command. For example, the following command prints the calendar of February 2024, with weeks starting on Monday:

```bash
./calendar 2024 --feb --monday
```

We will build the executable `calendar` in Section [Build an executable](#build-an-executable). Until then, we run the program with `mojo run`.

We keep the boxes of the exercise, but we split the code into two layers, and we read the command line with [ArgMojo](https://argmojo.mojo-lang.com), a library written in pure Mojo. Along the way, we will use much of what you have learned in the basic part: structs, `Optional`, errors, and modules.

This chapter covers the following topics:

- How to separate the core of an app from its interface.
- How to turn the code of the exercise into two structs, `Month` and `Calendar`.
- How to read command-line arguments with ArgMojo, and how it compares with Python's `argparse`.
- How to declare the same arguments as the fields of a struct.
- How to build an executable, and how to make the app a project of its own.
- Exercises.

## Design of the calendar app

Before we write any code, let's think about the structure of the app. A command-line app like this one usually has two layers:

1. A layer that reads the command-line arguments, i.e., the options given by the user.
1. A layer that contains the main logic, e.g., computing the dates of a month and drawing them in a box.

The second layer is the **core** of the app. The first layer is the **interface**, which handles the input of the user and passes it to the core.

The two layers should be kept apart, so that we can change one of them without touching the other. For example, another program can call the core directly, or we can later write a graphical interface for the same core. The exercise mixes both layers in one function, and it also mixes the drawing with the printing. In our app, the core does not even print: it only returns lines of text, and the caller decides what to do with them.

Reading command-line arguments is a common task, but it is tedious to implement from scratch. We will use ArgMojo for this, so that we can focus on the core.

All the code of this chapter is in the folder `src/apply/calendar/` of the project `my-first-mojo-project`:

```txt
src/apply/calendar/
├── month.mojo             # functions on dates, and the Month type
├── calendar.mojo          # the Calendar type, which draws a year or a month
├── example.mojo           # uses the core without the command line
├── main.mojo              # the command-line interface
└── main_declarative.mojo  # the same interface, with the declarative API
```

The first two files are the core, and they are modules without a `main()` function (see Chapter [Modules and packages](../basic/packages.md)). The other three files are programs that use them. All the commands in this chapter are run from the root folder of `my-first-mojo-project`.

Note that the files import each other by their plain names, e.g., `from month import Month`. This works because Mojo finds a module that sits next to the file you run. The folder is not a package, because it has no `__init__.mojo`.

## Dates and months

### Functions on dates

The exercise computes three facts about dates: whether a year is a leap year, how many days a month has, and on which day of the week a month starts. In our app, each of them becomes a function of its own. They are at the top of `month.mojo`, after a constant for the width of a box:

```mojo
comptime INNER_WIDTH = 37
"""The width of a box, without the two borders."""


def is_leap_year(year: Int) -> Bool:
    """Returns True if the year is a leap year."""
    return year % 4 == 0 and (year % 100 != 0 or year % 400 == 0)


def days_in_month(year: Int, month: Int) -> Int:
    """Returns the number of days in a month (1 = January)."""
    if month == 2 and is_leap_year(year):
        return 29
    var days = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
    return days[month - 1]


def first_weekday(year: Int, month: Int) -> Int:
    """Returns the weekday of the first day of a month (0 = Monday)."""
    var y = year - 1
    var weekday = (y + y // 4 - y // 100 + y // 400) % 7  # January 1st
    for m in range(1, month):
        weekday = (weekday + days_in_month(year, m)) % 7
    return weekday
```

There are two small changes compared with the exercise.

First, a month is counted from 1, as people do. We subtract 1 only when we index the list, e.g., `days[month - 1]`. In the exercise, the loop variable ran from 0 to 11, and it was easy to mix the two ways of counting.

Second, `first_weekday()` returns 0 for Monday, 1 for Tuesday, and so on, which is the same convention as `datetime.date.weekday()` in Python. The formula is the one from the exercise, and it counts the days from Monday, 1 January of the year 1, to the start of the given year. A common year has 365 days, which is 52 weeks and 1 day, so every year moves the weekday by 1, and a leap year moves it by 2. This is why the formula adds `y` and the number of leap years, `y // 4 - y // 100 + y // 400`, instead of `y * 365`. The function then adds the days of the earlier months of the year.

You can check the results with the module `calendar` of Python:

```python
import calendar

print(calendar.monthrange(2024, 2))  # (calendar.THURSDAY, 29)
```

The constant `calendar.THURSDAY` is equal to 3, and February 2024 has 29 days. In the [exercises](#exercises), we will compare the two for every month from 1583 to 2400. We start from 1583 because the Gregorian calendar started in October 1582.

### The Month type

A `Month` holds a year and a month. It computes the number of days and the first weekday once, in its constructor, and keeps them in two fields. Its method `lines()` draws the box as a list of strings, one string for each line. The struct comes after the functions above, in the same file `month.mojo`:

```mojo
struct Month:
    """A month of a year, which can draw itself in a box."""

    var year: Int
    var month: Int  # 1 = January
    var days: Int
    var first_weekday: Int  # 0 = Monday

    def __init__(out self, year: Int, month: Int):
        self.year = year
        self.month = month
        self.days = days_in_month(year, month)
        self.first_weekday = first_weekday(year, month)

    def name(self) -> String:
        """Returns the short name of the month, e.g., "Feb"."""
        var names = [
            "Jan", "Feb", "Mar", "Apr", "May", "Jun",
            "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
        ]
        return names[self.month - 1]

    def lines(self, monday_first: Bool) -> List[String]:
        """Returns the lines of the box, always with six rows of weeks."""
        var lines = List[String]()
        lines.append("┌" + "─" * INNER_WIDTH + "┐")
        lines.append("│" + self.name().ascii_center(INNER_WIDTH) + "│")
        if monday_first:
            lines.append("│  Mon  Tue  Wed  Thu  Fri  Sat  Sun  │")
        else:
            lines.append("│  Sun  Mon  Tue  Wed  Thu  Fri  Sat  │")

        # The column of the first day: 0 is the first column of the week
        var column = self.first_weekday
        if not monday_first:
            column = (column + 1) % 7
        var row = "  " + "     " * column
        for day in range(1, self.days + 1):
            row += String(day).ascii_ljust(5)  # each day takes 5 columns
            column += 1
            if column == 7:  # the end of a week
                lines.append("│" + row + "│")
                row = "  "
                column = 0
        if column != 0:  # the last week is not full
            lines.append("│" + row + "     " * (7 - column) + "│")

        # Fill up to six weeks, so that all boxes have the same height
        while len(lines) < 9:
            lines.append("│" + " " * INNER_WIDTH + "│")
        lines.append("└" + "─" * INNER_WIDTH + "┘")
        return lines^
```

The method `lines()` draws the same rows as the exercise. Each row starts with two spaces, and each day takes five columns: `String(day).ascii_ljust(5)` adds spaces after the number until it is five characters long. However, instead of printing the days one by one with `end=""`, we add them to the string `row`, and we append the row to the list when a week is full. The trick of the exercise, `print("│\n│  ", end="")`, is no longer needed.

Note the following points:

1. The width of the box is a `comptime` constant, `INNER_WIDTH`, so that the other module can use it too. The name of the month is centered in this width with `ascii_center()`.
1. The argument `monday_first` changes only the drawing: the row of weekday names, and the column of the first day. The fields of `Month` do not depend on it.
1. A month spans four, five, or six weeks, but the method always fills the box up to six weeks with empty rows, so that every box has 10 lines. We need this when we put boxes side by side. This is also why each month gets a box of its own, while the exercise draws the whole year in one long box.
1. `lines^` at the end gives the list to the caller without copying it (see Section [Move values](../basic/copy.md#move-values)).

::: warning Bytes and columns

The methods `ascii_center()` and `ascii_ljust()` measure the text in bytes, as the prefix `ascii_` tells you. This works for the names of months and for numbers, because they are ASCII and every character takes one byte. However, it does not work for the lines of a box: the characters `─` and `│` take one column on the screen, but three bytes in UTF-8. For example, the top line of a box is 39 columns wide, but it has 117 bytes.

Thus, the code never measures a line of a box, because we already know its width: `INNER_WIDTH + 2`. See Section [String length](../basic/string.md#string-length) for the different ways to count the length of a string.

:::

## The Calendar type

### Settings of a calendar

A `Calendar` holds the settings that the user can choose: the year, the month, whether a week starts on Monday, and the number of months in a row. It draws the whole calendar by asking `Month` for the boxes and putting them together. The module is as follows:

::: code-group

```mojo
# src/apply/calendar/calendar.mojo
"""The `Calendar` type, which draws a year or a month."""

from month import Month, INNER_WIDTH


struct Calendar:
    """The settings of a calendar, and the code that draws it."""

    var year: Int
    var month: Optional[Int]  # None means the whole year
    var monday_first: Bool
    var layout: Int  # months per row: 1 or 2

    def __init__(
        out self,
        year: Int,
        month: Optional[Int] = None,
        monday_first: Bool = False,
        layout: Int = 1,
    ) raises:
        if year < 1583:
            raise Error("The year must be 1583 or later.")
        if month and not (1 <= month.value() <= 12):
            raise Error("The month must be between 1 and 12.")
        if layout != 1 and layout != 2:
            raise Error("The layout must be 1 or 2.")
        self.year = year
        self.month = month
        self.monday_first = monday_first
        self.layout = layout

    def lines(self) -> List[String]:
        """Returns the lines of the calendar, with a title at the top."""
        # The title is centered over one box, or over a row of boxes
        var width = INNER_WIDTH + 2
        if not self.month:
            width = width * self.layout + 2 * (self.layout - 1)
        var title = "Calendar of " + String(self.year)
        var lines = List[String]()
        lines.append(" " * ((width - title.byte_length()) // 2) + title)

        if self.month:
            var month = Month(self.year, self.month.value())
            lines.extend(month.lines(self.monday_first))
            return lines^

        for first in range(1, 13, self.layout):
            # Draw the months of this row, and join their lines one by one
            var boxes = List[List[String]]()
            for m in range(first, first + self.layout):
                boxes.append(Month(self.year, m).lines(self.monday_first))
            for i in range(len(boxes[0])):
                var line = boxes[0][i]
                for b in range(1, len(boxes)):
                    line += "  " + boxes[b][i]
                lines.append(line)
        return lines^

    def print(self):
        """Prints the calendar."""
        for line in self.lines():
            print(line)
```

:::

The field `month` is an `Optional[Int]` (see Section [Optional values](../basic/matching.md#optional-values)). `None` means the whole year, and `if self.month:` tells whether a month is given. This is clearer than a special number like `-1` or `0`, which a reader of the code must remember. Note that inside the method `print()`, `print(line)` still calls the built-in function, because a method of the struct is always called through `self`.

The constructor checks the settings, and it raises an error if one of them is not valid (see Chapter [Error handling and raises](../basic/errors.md)). Thus, a `Calendar` that exists is always a valid one, and the other methods do not need to check again.

By default, a week starts on Sunday, as on many wall calendars. Note that this is different from the exercise, where a week always starts on Monday. With `monday_first=True`, you get the same order of weekdays as in the exercise.

### Put months side by side

When a month is given, `lines()` returns the title and one box. Otherwise, it draws the year row by row. `range(1, 13, self.layout)` gives the first month of each row: 1, 2, 3, ..., 12 for one month in a row, and 1, 3, 5, ..., 11 for two months in a row. For each row, the method draws the boxes, and then it joins their first lines, their second lines, and so on, with two spaces between the boxes. This works because every box has the same height and the same width.

Why do we allow only one or two months in a row? A box is 39 columns wide, so two boxes and the space between them take exactly 80 columns, the usual width of a terminal. Three boxes would take 121 columns, which is too wide for most terminals.

### Use the core without a command line

Since the core only returns lines, any program can use it. The following program prints February 2024 with weeks starting on Monday, and then it uses the lines of another calendar without printing them. Run it with `pixi run mojo run src/apply/calendar/example.mojo`:

::: code-group

```mojo norun
# src/apply/calendar/example.mojo
"""Uses the core of the calendar app directly, without the command line."""

from calendar import Calendar


def main() raises:
    # February 2024, with weeks starting on Monday
    Calendar(2024, month=2, monday_first=True).print()

    # The core also works with lines, so a program can use them as it likes
    var lines = Calendar(2024, month=2).lines()
    print("The calendar of February 2024 has", len(lines), "lines.")
```

```output mojo
           Calendar of 2024
┌─────────────────────────────────────┐
│                 Feb                 │
│  Mon  Tue  Wed  Thu  Fri  Sat  Sun  │
│                 1    2    3    4    │
│  5    6    7    8    9    10   11   │
│  12   13   14   15   16   17   18   │
│  19   20   21   22   23   24   25   │
│  26   27   28   29                  │
│                                     │
└─────────────────────────────────────┘
The calendar of February 2024 has 11 lines.
```

:::

The program does not know anything about command-line arguments. In the same way, the command-line interface below does not know how to draw a box.

## Command-line interface with ArgMojo

### ArgMojo

[ArgMojo](https://argmojo.mojo-lang.com) is a library for command-line arguments, written in pure Mojo. It plays the same role as the module `argparse` in Python. You describe the arguments and options of your program, and ArgMojo reads the command line, checks the values, and prints the help and the error messages for you.

To use it in a project, add it to the dependencies in `pixi.toml` and run `pixi install`. Version 0.11.0 is the release that works with Mojo v1.3.0. The project `my-first-mojo-project` already has it.

::: code-group

```toml
[dependencies]
argmojo = ">=0.11.0, <0.12.0"
```

:::

If you have used `argparse`, the following table shows how the same arguments are declared in ArgMojo:

| What                      | Python `argparse`                                               | ArgMojo                                                   |
| ------------------------- | --------------------------------------------------------------- | --------------------------------------------------------- |
| Positional argument       | `add_argument("year", type=int)`                                | `Argument("year").positional().required()`                |
| Range of a number         | (check it yourself)                                             | `.range[1583, 9999]()`                                    |
| Flag with a short name    | `add_argument("--monday", "-m", action="store_true")`           | `Argument("monday").long["monday"]().short["m"]().flag()` |
| Choices and a default     | `add_argument("--layout", type=int, choices=[1, 2], default=1)` | `.choice["1"]().choice["2"]().default["1"]()`             |
| At most one of some flags | `add_mutually_exclusive_group()`                                | `command.mutually_exclusive([...])`                       |
| Read a value              | `args.monday`                                                   | `result.get_flag("monday")`                               |

### The interface

The interface of our app is in `main.mojo`. It declares the arguments, reads the command line, and passes the values to `Calendar`:

::: code-group

```mojo norun
# src/apply/calendar/main.mojo
"""The command-line interface of the calendar app."""

from argmojo import Argument, Command
from calendar import Calendar


def month_flag(var argument: Argument) -> Argument:
    """Makes an argument a flag in the group "Month" of the help."""
    return argument^.flag().group["Month"]()


def main() raises:
    var command = Command(
        "calendar",
        "Print the calendar of a year, or of one month of it.",
        version="0.1.0",
    )

    # The year is a positional argument
    command.add_argument(
        Argument("year", help="The year (1583 to 9999)")
        .positional()
        .required()
        .range[1583, 9999]()
    )

    # One flag for each month; at most one of them can be given
    command.add_argument(
        month_flag(Argument("jan", help="Print January only").long["jan"]())
    )
    command.add_argument(
        month_flag(Argument("feb", help="Print February only").long["feb"]())
    )
    command.add_argument(
        month_flag(Argument("mar", help="Print March only").long["mar"]())
    )
    command.add_argument(
        month_flag(Argument("apr", help="Print April only").long["apr"]())
    )
    command.add_argument(
        month_flag(Argument("may", help="Print May only").long["may"]())
    )
    command.add_argument(
        month_flag(Argument("jun", help="Print June only").long["jun"]())
    )
    command.add_argument(
        month_flag(Argument("jul", help="Print July only").long["jul"]())
    )
    command.add_argument(
        month_flag(Argument("aug", help="Print August only").long["aug"]())
    )
    command.add_argument(
        month_flag(Argument("sep", help="Print September only").long["sep"]())
    )
    command.add_argument(
        month_flag(Argument("oct", help="Print October only").long["oct"]())
    )
    command.add_argument(
        month_flag(Argument("nov", help="Print November only").long["nov"]())
    )
    command.add_argument(
        month_flag(Argument("dec", help="Print December only").long["dec"]())
    )
    var months: List[String] = [
        "jan", "feb", "mar", "apr", "may", "jun",
        "jul", "aug", "sep", "oct", "nov", "dec",
    ]
    command.mutually_exclusive(months.copy())

    # The other options
    command.add_argument(
        Argument("monday", help="Start the week on Monday (default: Sunday)")
        .long["monday"]()
        .short["m"]()
        .flag()
    )
    command.add_argument(
        Argument("layout", help="Months per row when printing a year")
        .long["layout"]()
        .choice["1"]()
        .choice["2"]()
        .default["1"]()
    )
    command.help_on_no_arguments()

    var result = command.parse()

    # Turn the month flag into a number, or None for the whole year
    var month: Optional[Int] = None
    for i, name in enumerate(months):
        if result.get_flag(name):
            month = i + 1

    var calendar = Calendar(
        result.get_int("year"),
        month=month,
        monday_first=result.get_flag("monday"),
        layout=result.get_int("layout"),
    )
    calendar.print()
```

:::

In this program:

1. `Command` is the program itself, with its name, a description, and a version. These appear in the help.
1. The year is a **positional argument**: it is given without a name, e.g., `calendar 2024`. `.required()` makes it mandatory, and `.range[1583, 9999]()` rejects other years before our code runs. The square brackets hold what the compiler has to know before the program runs, and the empty parentheses call the method. If this were a Python method, both numbers would stand in the parentheses, i.e., `.range(1583, 9999)`. Note that, unlike `range()` in Python, the year 9999 is included.
1. Each month has a flag, from `--jan` to `--dec`. The name of an option, e.g., `.long["jan"]()`, is in square brackets, so it must be known before the program runs. This is why we cannot create the twelve flags in an ordinary loop over a list of names. However, we can put what they have in common into a function: `month_flag()` takes an argument, makes it a flag, and gives it back. The `^` is needed because `flag()` takes the argument away from us and returns the changed one, as with `f^.close()` in Chapter [Read and write files](../basic/files.md). `.group["Month"]()` puts the twelve flags under a heading of their own in the help.
1. `mutually_exclusive()` says that at most one of the twelve flags can be given. It takes the list of names as an owned argument, so we give it a copy of `months`, because we still need the list later (see Chapter [Copy and move](../basic/copy.md)).
1. `--monday` is a flag with the short name `-m`. `--layout` accepts only the values `1` and `2`, and `get_int()` turns the value into an integer. Note that the choices and the default are written as strings, the way they appear on the command line.
1. `help_on_no_arguments()` prints the help when the program is run without any argument.
1. After `parse()`, the program turns the month flags into an `Optional[Int]`, and creates the `Calendar`. The assignment `month = i + 1` puts the integer into the `Optional` for us.

Note that the values are checked twice, once by ArgMojo in the interface and once by the constructor of `Calendar`. The two checks do different jobs: the check of ArgMojo gives the user a clear message about the option that is wrong, while the check of `Calendar` protects the core from any caller that goes through `Calendar`, including a program like `example.mojo` that does not use the command line at all. `Month` itself trusts its caller: `Month(2024, 13)` stops the program with an index out of range.

### Run the app

Arguments that come after the name of the file are passed to the program. For example, the following command prints February 2024 with weeks starting on Monday:

```bash
pixi run mojo run src/apply/calendar/main.mojo 2024 --feb -m
```

```console
           Calendar of 2024
┌─────────────────────────────────────┐
│                 Feb                 │
│  Mon  Tue  Wed  Thu  Fri  Sat  Sun  │
│                 1    2    3    4    │
│  5    6    7    8    9    10   11   │
│  12   13   14   15   16   17   18   │
│  19   20   21   22   23   24   25   │
│  26   27   28   29                  │
│                                     │
└─────────────────────────────────────┘
```

In the rest of this chapter, I write `calendar` for `pixi run mojo run src/apply/calendar/main.mojo`. The command `calendar 2024 --layout 2` prints the whole year with two months in a row.

::: details Output of `calendar 2024 --layout 2`

```console
                                Calendar of 2024
┌─────────────────────────────────────┐  ┌─────────────────────────────────────┐
│                 Jan                 │  │                 Feb                 │
│  Sun  Mon  Tue  Wed  Thu  Fri  Sat  │  │  Sun  Mon  Tue  Wed  Thu  Fri  Sat  │
│       1    2    3    4    5    6    │  │                      1    2    3    │
│  7    8    9    10   11   12   13   │  │  4    5    6    7    8    9    10   │
│  14   15   16   17   18   19   20   │  │  11   12   13   14   15   16   17   │
│  21   22   23   24   25   26   27   │  │  18   19   20   21   22   23   24   │
│  28   29   30   31                  │  │  25   26   27   28   29             │
│                                     │  │                                     │
└─────────────────────────────────────┘  └─────────────────────────────────────┘
┌─────────────────────────────────────┐  ┌─────────────────────────────────────┐
│                 Mar                 │  │                 Apr                 │
│  Sun  Mon  Tue  Wed  Thu  Fri  Sat  │  │  Sun  Mon  Tue  Wed  Thu  Fri  Sat  │
│                           1    2    │  │       1    2    3    4    5    6    │
│  3    4    5    6    7    8    9    │  │  7    8    9    10   11   12   13   │
│  10   11   12   13   14   15   16   │  │  14   15   16   17   18   19   20   │
│  17   18   19   20   21   22   23   │  │  21   22   23   24   25   26   27   │
│  24   25   26   27   28   29   30   │  │  28   29   30                       │
│  31                                 │  │                                     │
└─────────────────────────────────────┘  └─────────────────────────────────────┘
┌─────────────────────────────────────┐  ┌─────────────────────────────────────┐
│                 May                 │  │                 Jun                 │
│  Sun  Mon  Tue  Wed  Thu  Fri  Sat  │  │  Sun  Mon  Tue  Wed  Thu  Fri  Sat  │
│                 1    2    3    4    │  │                                1    │
│  5    6    7    8    9    10   11   │  │  2    3    4    5    6    7    8    │
│  12   13   14   15   16   17   18   │  │  9    10   11   12   13   14   15   │
│  19   20   21   22   23   24   25   │  │  16   17   18   19   20   21   22   │
│  26   27   28   29   30   31        │  │  23   24   25   26   27   28   29   │
│                                     │  │  30                                 │
└─────────────────────────────────────┘  └─────────────────────────────────────┘
┌─────────────────────────────────────┐  ┌─────────────────────────────────────┐
│                 Jul                 │  │                 Aug                 │
│  Sun  Mon  Tue  Wed  Thu  Fri  Sat  │  │  Sun  Mon  Tue  Wed  Thu  Fri  Sat  │
│       1    2    3    4    5    6    │  │                      1    2    3    │
│  7    8    9    10   11   12   13   │  │  4    5    6    7    8    9    10   │
│  14   15   16   17   18   19   20   │  │  11   12   13   14   15   16   17   │
│  21   22   23   24   25   26   27   │  │  18   19   20   21   22   23   24   │
│  28   29   30   31                  │  │  25   26   27   28   29   30   31   │
│                                     │  │                                     │
└─────────────────────────────────────┘  └─────────────────────────────────────┘
┌─────────────────────────────────────┐  ┌─────────────────────────────────────┐
│                 Sep                 │  │                 Oct                 │
│  Sun  Mon  Tue  Wed  Thu  Fri  Sat  │  │  Sun  Mon  Tue  Wed  Thu  Fri  Sat  │
│  1    2    3    4    5    6    7    │  │            1    2    3    4    5    │
│  8    9    10   11   12   13   14   │  │  6    7    8    9    10   11   12   │
│  15   16   17   18   19   20   21   │  │  13   14   15   16   17   18   19   │
│  22   23   24   25   26   27   28   │  │  20   21   22   23   24   25   26   │
│  29   30                            │  │  27   28   29   30   31             │
│                                     │  │                                     │
└─────────────────────────────────────┘  └─────────────────────────────────────┘
┌─────────────────────────────────────┐  ┌─────────────────────────────────────┐
│                 Nov                 │  │                 Dec                 │
│  Sun  Mon  Tue  Wed  Thu  Fri  Sat  │  │  Sun  Mon  Tue  Wed  Thu  Fri  Sat  │
│                           1    2    │  │  1    2    3    4    5    6    7    │
│  3    4    5    6    7    8    9    │  │  8    9    10   11   12   13   14   │
│  10   11   12   13   14   15   16   │  │  15   16   17   18   19   20   21   │
│  17   18   19   20   21   22   23   │  │  22   23   24   25   26   27   28   │
│  24   25   26   27   28   29   30   │  │  29   30   31                       │
│                                     │  │                                     │
└─────────────────────────────────────┘  └─────────────────────────────────────┘
```

:::

### Help and errors

When you run `calendar` without any argument, ArgMojo prints the help. It is built from the declarations in `main.mojo`. We did not write any of the text below by hand, except the descriptions of the program and its arguments, and the name of the group `Month`. ArgMojo adds the options `-h`, `-V`, and `--completions` by itself:

```console
Print the calendar of a year, or of one month of it.

usage: calendar <year> [OPTIONS]

arguments:
  year  The year (1583 to 9999)

options:
  -m, --monday              Start the week on Monday (default: Sunday)
      --layout {1,2}        Months per row when printing a year
  -h, --help                Show this help message
  -V, --version             Show version
      --completions <SHELL>
                            Generate shell completion (bash, zsh, fish)

Month:
      --jan  Print January only
      --feb  Print February only
      --mar  Print March only
      --apr  Print April only
      --may  Print May only
      --jun  Print June only
      --jul  Print July only
      --aug  Print August only
      --sep  Print September only
      --oct  Print October only
      --nov  Print November only
      --dec  Print December only

tips:
  Use '--' to pass values starting with '-' as positionals:  calendar -- -my-value
```

ArgMojo prints the help and the errors in colors, even when the output goes to a file or a pipe. If you set the environment variable `NO_COLOR` to any value, e.g., `NO_COLOR=1 calendar`, ArgMojo prints it without colors. The outputs in this chapter were made in this way.

When the user gives a wrong argument, ArgMojo prints an error message and stops the program with the exit code 2, the same code as `argparse` in Python. The code of `Calendar` is never reached. The following are some examples:

```console
$ calendar 2024 --jan --feb
error: calendar: Arguments are mutually exclusive: '--jan', '--feb'
$ calendar 1500
error: calendar: Value 1500 for 'year' is out of range [1583, 9999]
$ calendar abc
error: calendar: Expected an integer for 'year', got 'abc'
$ calendar 2024 --layout 3
error: calendar: Invalid value '3' for argument 'layout' (choose from '1', '2')
$ calendar 2024 --mnday
error: calendar: Unknown option '--mnday'

  tip: a similar option exists: '--monday'
```

The last message is worth a look: ArgMojo compares the unknown option with the known ones, and suggests the one that is closest to it.

### Declarative API

You can skip this section on your first reading, because it uses two features of the advanced part: parameters, i.e., the values in square brackets, and reflection, which lets a program read the names and types of the fields of a struct.

So far, we have built the command step by step, with one method call for each setting. This is called the **builder API**. ArgMojo also has a **declarative API**: you describe the arguments as the fields of a struct, and ArgMojo builds the command from the fields. The following program does the same job as `main.mojo`:

::: code-group

```mojo norun
# src/apply/calendar/main_declarative.mojo
"""The command-line interface of the calendar app, with the declarative API."""

from argmojo import Parsable, Flag, Option, Positional
from calendar import Calendar


struct CalendarArgs(Parsable):
    """The arguments of the calendar app, one field for each."""

    var year: Positional[
        Int,
        help="The year (1583 to 9999)",
        required=True,
        has_range=True,
        range_min=1583,
        range_max=9999,
    ]
    var jan: Flag[help="Print January only", group="Month"]
    var feb: Flag[help="Print February only", group="Month"]
    var mar: Flag[help="Print March only", group="Month"]
    var apr: Flag[help="Print April only", group="Month"]
    var may: Flag[help="Print May only", group="Month"]
    var jun: Flag[help="Print June only", group="Month"]
    var jul: Flag[help="Print July only", group="Month"]
    var aug: Flag[help="Print August only", group="Month"]
    var sep: Flag[help="Print September only", group="Month"]
    var oct: Flag[help="Print October only", group="Month"]
    var nov: Flag[help="Print November only", group="Month"]
    var dec: Flag[help="Print December only", group="Month"]
    var monday: Flag[
        short="m", help="Start the week on Monday (default: Sunday)"
    ]
    var layout: Option[
        Int,
        help="Months per row when printing a year",
        choices="1,2",
        default="1",
    ]

    @staticmethod
    def name() -> String:
        return "calendar"

    @staticmethod
    def description() -> String:
        return "Print the calendar of a year, or of one month of it."

    @staticmethod
    def version() -> String:
        return "0.1.0"


def main() raises:
    # Two settings that a struct cannot express go on the command
    var command = CalendarArgs.to_command()
    command.mutually_exclusive([
        "jan", "feb", "mar", "apr", "may", "jun",
        "jul", "aug", "sep", "oct", "nov", "dec",
    ])
    command.help_on_no_arguments()
    var args = CalendarArgs.parse_from_command(command^)

    # Turn the month flags into a number, or None for the whole year
    var month: Optional[Int] = None
    if args.jan:
        month = 1
    if args.feb:
        month = 2
    if args.mar:
        month = 3
    if args.apr:
        month = 4
    if args.may:
        month = 5
    if args.jun:
        month = 6
    if args.jul:
        month = 7
    if args.aug:
        month = 8
    if args.sep:
        month = 9
    if args.oct:
        month = 10
    if args.nov:
        month = 11
    if args.dec:
        month = 12

    var calendar = Calendar(
        args.year.value,
        month=month,
        monday_first=args.monday.value,
        layout=args.layout.value,
    )
    calendar.print()
```

:::

In this program:

1. The struct `CalendarArgs` conforms to the trait `Parsable`. Each field is one argument, and the name of the field becomes the long name of the option, e.g., the field `jan` becomes `--jan`. The trait also gives the struct the methods `to_command()` and `parse_from_command()`, which we use below. ArgMojo reads the names and the types of the fields at compile time, with reflection (see Section [Reflection](../advanced/comptime.md#reflection)).
1. The type of a field says what kind of argument it is: `Positional`, `Flag`, or `Option`. The settings are the parameters of the type, e.g., `short="m"` or `choices="1,2"`. ArgMojo reads them at compile time (see Section [Compile time vs runtime](../advanced/parameterization.md#compile-time-vs-runtime)).
1. The static methods `name()`, `description()`, and `version()` give the name of the program, the first line of the help, and the version. As in Python, `@staticmethod` marks a method without `self`.
1. Two settings are about several arguments at once, or about the command as a whole: the twelve flags that exclude each other, and the help when there is no argument. A field describes only one argument, so the struct cannot express them. Thus, `to_command()` gives us the command that ArgMojo built from the struct, we add the two settings to it, and `parse_from_command()` parses the command line with it. The names that we pass to `mutually_exclusive()` are the names of the fields, written as strings. Note the `^`: the command is moved into the function (see Section [Move values](../basic/copy.md#move-values)).
1. The value of an argument is in the field `value` of the wrapper, e.g., `args.year.value` is an `Int`. A `Flag` can also be used directly as a condition, e.g., `if args.jan:`. Where a `Bool` is needed, e.g., for `monday_first`, we write `args.monday.value`.

The output of this program is exactly the same as that of `main.mojo`, including the help and the error messages. Which one should you use? The main advantage of the declarative API is that the compiler knows the names of the arguments. In the builder API, `result.get_flag("mondy")` compiles, and it silently returns `False`, because no flag has that name. Thus, `--monday` would have no effect, and nothing would tell you why. In the declarative API, `args.mondy` is an error at compile time: `'CalendarArgs' value has no attribute 'mondy'`. The values also come with their types, so you do not need `get_int()`.

On the other hand, the builder API is more flexible. The twelve months in our app show the difference: in `main.mojo`, we read the twelve flags with a loop over a list of names, while in `main_declarative.mojo` they are twelve fields, which we have to name one by one, here in twelve `if` statements. For a small tool with fixed arguments, the declarative API keeps all the declarations in one place, and it is safer. For a tool whose arguments are read in a loop, the builder API is the better choice.

## Build and share the app

### Build an executable

`mojo run` compiles the program before it runs it. It reuses the result if the code has not changed, but it still takes a moment to start. To get a program that starts at once, compile it into an executable with `mojo build` (see Chapter [My first Mojo program](../start/hello.md)):

```bash
pixi run mojo build src/apply/calendar/main.mojo -o calendar
./calendar 2024 --feb --monday
```

The option `-o` gives the name of the executable. Now `./calendar` works like any other command in your terminal.

Note that the executable still uses a runtime library of Mojo, which it finds in the pixi environment of the project, i.e., in the folder `.pixi`. Thus, it keeps working on your computer as long as this folder stays where it is. If you move the project or run `pixi clean`, the executable no longer starts. However, you cannot simply copy the file to a computer without Mojo. The easiest way to share the app is to share the project, so that others can build it themselves.

### Make it a standalone project

Our app lives in a folder of `my-first-mojo-project`, together with the other examples of this Miji. If you want to publish it, you can make it a project of its own, in the same way as in Chapter [Initiate Mojo project](../start/project.md):

```bash
pixi init calendar -c "https://conda.modular.com/max" -c "https://repo.prefix.dev/modular-community" -c "conda-forge"
```

Then, go into the new folder with `cd calendar`. Add Mojo and ArgMojo to the dependencies in `pixi.toml`, add a task that builds the app, and run `pixi install`:

::: code-group

```toml
[tasks]
build = "mojo build src/main.mojo -o calendar"

[dependencies]
mojo = ">=1.3.0, <1.4.0"
argmojo = ">=0.11.0, <0.12.0"
```

:::

Create a folder `src/` with `mkdir src`, and copy `month.mojo`, `calendar.mojo`, and `main.mojo` into it. You do not need to change any import, because the three files stay next to each other. Now `pixi run build` creates `./calendar` in the project folder.

Before you publish the project, add a `README.md` that tells people how to build and use the app, and a `LICENSE` file that says what others may do with your code. The folder then looks like this:

```txt
calendar/
├── src/
│   ├── calendar.mojo
│   ├── main.mojo
│   └── month.mojo
├── LICENSE
├── README.md
└── pixi.toml
```

Anyone who has pixi can now clone the project and run `pixi run build`. Pixi installs the right versions of Mojo and ArgMojo for them.

## Exercises

The app is small, so it is easy to change it. The following three exercises only need the core and the interface that you have just seen.

::: tip Exercise: Friday the 13th

In many Western countries, a Friday that is the 13th day of a month is said to bring bad luck. Write a program that uses `first_weekday()` and prints how many of them there are in each year from 2026 to 2029.

:::

::: details Answer

```mojo norun
# src/apply/calendar/friday_exercise.mojo
from month import first_weekday


def main():
    for year in range(2026, 2030):
        var count = 0
        for month in range(1, 13):
            # The 13th is 12 days after the 1st, and 4 is Friday
            if (first_weekday(year, month) + 12) % 7 == 4:
                count += 1
        print(year, count)
```

```output mojo
2026 3
2027 1
2028 1
2029 2
```

The program imports only `first_weekday()`. It needs neither a box nor the command line, and this is why we put the functions on dates into a module of their own.

:::

::: tip Exercise: three months in a row

Some people have a very wide screen. Allow `--layout 3`, which puts three months side by side. Which of the two layers do you have to change?

:::

::: details Answer

We have to change both layers, because both of them check the value. In `calendar.mojo`, the constructor should accept the number 3:

```mojo norun nocheck
        if not (1 <= layout <= 3):
            raise Error("The layout must be 1, 2, or 3.")
```

In `main.mojo`, the option gets one more choice, `.choice["3"]()`, after `.choice["2"]()`.

The method `lines()` stays as it is, because it works with any number of months that divides 12. With 5 months in a row, the last row would ask for a month number 13, and the program would stop.

:::

::: tip Exercise: compare with Python

Check `first_weekday()` and `days_in_month()` against `calendar.monthrange()` of Python for every month from 1583 to 2400. Do it in Mojo, without writing any file in Python.

Hint: See Chapter [Use Python in Mojo](../basic/py4mojo.md).

:::

::: details Answer

```mojo norun
# src/apply/calendar/compare_exercise.mojo
from std.python import Python

from month import days_in_month, first_weekday


def main() raises:
    var py_calendar = Python.import_module("calendar")
    var errors = 0
    for year in range(1583, 2401):
        for month in range(1, 13):
            var expected = py_calendar.monthrange(year, month)
            var weekday = Int(py=expected[0])
            var days = Int(py=expected[1])
            if (
                first_weekday(year, month) != weekday
                or days_in_month(year, month) != days
            ):
                print("Different:", year, month)
                errors += 1
    print("Differences:", errors)
```

```output mojo
Differences: 0
```

If you have a Python program that you trust, this is a cheap way to test its translation into Mojo.

:::
