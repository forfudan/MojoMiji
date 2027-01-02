---
description: "Write a Chinese calendar in Mojo: pack a year into one integer with bit operations, check a table at compile time, convert dates, and print Chinese dates with a trait."
---

# Chinese calendar in Mojo

> Ah! you, Xis and Hes, a round year consists of three hundred, sixty, and six days. Do you, by means of the intercalary month, fix the four seasons, and complete (the period of) the year.  
> 咨！汝羲暨和。朞三百有六旬有六日，以閏月定四時，成歲。  
> -- *Shang-Shu 尚書 (Book of Documents)*, translated by James Legge^[The speaker is Yao, a legendary king. Xi and He are the two families of his astronomers.]

In 2024, the Chinese New Year was on 10 February. In 2025, it was on 29 January, in 2026 on 17 February, and in 2027 it is on 6 February. Why does it move, and how can a program know the date?

In Chapter [Calendar app in Mojo](../apply/calendar.md), we wrote an app that prints the calendar of a month or a year. I will call it the first calendar. In this chapter, we will teach it the Chinese calendar, <ruby>農<rt>nóng</rt>曆<rt>lì</rt></ruby>, which means "farming calendar". At the end, the app prints the Chinese date below each day. For example, this is February 2027:

```console
           Calendar of 2027
┌─────────────────────────────────────┐
│                 Feb                 │
│  Sun  Mon  Tue  Wed  Thu  Fri  Sat  │
│       1    2    3    4    5    6    │
│       廿五 廿六 廿七 廿八 廿九 正月 │
│  7    8    9    10   11   12   13   │
│  初二 初三 初四 初五 初六 初七 初八 │
│  14   15   16   17   18   19   20   │
│  初九 初十 十一 十二 十三 十四 十五 │
│  21   22   23   24   25   26   27   │
│  十六 十七 十八 十九 二十 廿一 廿二 │
│  28                                 │
│  廿三                               │
│                                     │
│                                     │
└─────────────────────────────────────┘
```

You do not need to read Chinese for this chapter. The small row below the 6th says <ruby>正<rt>zhēng</rt>月<rt>yuè</rt></ruby>, which means "first month". This is the New Year. The next days are day 2, day 3, and so on, and the five days before it are days 25 to 29 of the last month of the old year. We will look at the characters in Section [Chinese characters](#chinese-characters). The app can also print the Chinese dates in digits, and we will write this version first.

We will use several things from the advanced part: a table that is made at compile time, a check that is done by the compiler, and a trait with a generic struct. If you have not read Chapters [Parameterization](../advanced/parameterization.md), [Compile-time programming](../advanced/comptime.md), and [Generic and traits](../advanced/generic.md) yet, please read them first. You do not need the chapters on ownership, references, and lifetimes.

This chapter covers the following topics:

- How the Chinese calendar works.
- How to pack several small numbers into one integer, with bit operations.
- How to store a table in the program, and how the compiler checks it.
- How to convert a date.
- How to add labels to the calendar with a trait.
- How to declare the command-line arguments as the fields of a struct.
- Exercises.

All the code of this chapter is in the folder `src/extend/chinese_calendar/` of the project [`my-first-mojo-project`](https://github.com/forfudan/my-first-mojo-project):

```txt
src/extend/chinese_calendar/
├── month.mojo         # from the first calendar, now with labels
├── calendar.mojo      # from the first calendar, now with labels
├── years.mojo         # the table of the years
├── chinese.mojo       # the ChineseDate type and the conversion
├── labels.mojo        # the labels below the days
├── main.mojo          # the command-line interface
├── pack.mojo          # an example of bit operations
├── new_years.mojo     # prints the dates of the New Year
├── test_chinese.mojo  # the tests
└── make_table.py      # computes the table, in Python
```

The first two files are copies, so the folder of the first calendar does not change. All the commands in this chapter are run from the root folder of the project.

## The rules of the Chinese calendar

In English, the Chinese calendar is often called the "lunar calendar". However, this is not quite correct, because only the months follow the moon. The years follow the sun, as in the Gregorian calendar.

A month begins on the day of the new moon. From one new moon to the next, it takes about 29.5 days, so a month has either 29 or 30 days. Twelve of these months have about 354 days, which is 11 days less than a year of the Gregorian calendar. If nothing were done, the New Year would come 11 days earlier each year, and after some years it would be in autumn. Therefore, about every three years, the calendar gets a thirteenth month, the **leap month**. This is the "intercalary month" in the quotation above.

The following figure shows the date of the New Year in eleven years. After a year with 12 months, the next New Year comes about 11 days earlier. After a year with a leap month, it comes about 19 days later:

```sketch
title: the New Year comes earlier and earlier, until a leap month pushes it back
size: 660 368

text 80 10 21 Jan {.middle .note}
line 80 24 80 338 {.gray}
text 245 10 1 Feb {.middle .note}
line 245 24 245 338 {.gray}
text 395 10 11 Feb {.middle .note}
line 395 24 395 338 {.gray}
text 545 10 21 Feb {.middle .note}
line 545 24 545 320 {.gray}
text 6 44 2024 {.bold}
line 371 45 209 71
text 6 72 2025 {.bold}
arrow 209 73 476 99 {.thick}
text 6 100 2026 {.bold}
line 476 102 329 126
text 6 128 2027 {.bold}
line 311 130 164 154
text 6 156 2028 {.bold}
arrow 164 157 416 183 {.thick}
text 6 184 2029 {.bold}
line 416 186 284 210
text 6 212 2030 {.bold}
line 266 214 119 238
text 6 240 2031 {.bold}
arrow 119 241 386 267 {.thick}
text 6 268 2032 {.bold}
line 386 270 239 294
text 6 296 2033 {.bold}
arrow 239 297 506 323 {.thick}
text 6 324 2034 {.bold}
ring 380 44
text 392 44 10 Feb
diamond 200 72
text 188 72 29 Jan {.end}
text 575 72 13 months
ring 485 100
text 497 100 17 Feb
ring 320 128
text 308 118 6 Feb {.end}
diamond 155 156
text 143 156 26 Jan {.end}
text 575 156 13 months
ring 425 184
text 437 184 13 Feb
ring 275 212
text 263 202 3 Feb {.end}
diamond 110 240
text 98 240 23 Jan {.end}
text 575 240 13 months
ring 395 268
text 407 268 11 Feb
diamond 230 296
text 218 296 31 Jan {.end}
text 575 296 13 months
ring 515 324
text 527 324 19 Feb
ring 76 358
text 90 358 12 months {.note}
diamond 200 358
text 214 358 13 months, with a leap month {.note}
```

The leap month does not have a number of its own. It repeats the number of the month before it. For example, the year 2025 has a leap month after month 6, so there are two months with the number 6. The following figure shows all months of this year and how many days they have:

```memory
title: the Chinese year 2025 begins on 29 January and has 384 days

[block]
Month | 1  | 2  | 3  | 4  | 5  | 6  | leap 6 {.hl} | 7  | 8  | 9  | 10 | 11 | 12
Days  | 30 | 29 | 30 | 29 | 29 | 30 | 29 {.hl}     | 30 | 29 | 30 | 30 | 30 | 29
```

Whether a month has 29 or 30 days, and which years have a leap month, depends on the real moon and the real sun. There is no simple formula like the one for leap years in the Gregorian calendar. Thus, our program does not compute the calendar, but looks it up in a table. For each year, we only need three facts:

1. When is the New Year? It is always between 21 January and 21 February.
1. Which month is the leap month, if there is one?
1. Which months have 30 days?

## Pack a year into an integer

How would you store these three facts in Python? You would probably write a small class or a tuple, with a list of the lengths. We could do the same in Mojo. However, the three facts are so small that they fit into one integer. Then the table needs only one number for each year, and all 150 years of our table fit on about 20 lines.

### Several numbers in one integer

You have certainly seen this idea before. The number `20250725` contains a year, a month, and a day. To take them apart, we use `//` and `%`:

```mojo
def main():
    var date = 20250725
    print(date // 10000)  # remove the last four digits
    print(date // 100 % 100)  # remove two digits, then keep two
    print(date % 100)  # keep the last two digits
```

```output mojo
2025
7
25
```

This works because we have given each number a fixed place in the decimal digits. We can do the same with the binary digits, i.e., the **bits**. Recall that a [variable](../basic/variables.md) is a vault. This time, we divide the inside of one vault into three compartments. The lengths of the months need 13 bits, one for each month: `1` means 30 days and `0` means 29 days. The leap month is a number from 0 to 12, so 4 bits are enough, and 0 means that there is none. The New Year is at most 31 days after 21 January, which takes 5 bits. Together, these are 22 bits.

The following figure shows the year 2025. The New Year, 29 January, is 8 days after 21 January, and 8 is `01000` in binary. The leap month is 6, which is `0110`:

```memory
title: the year 2025 in the 22 bits of one integer

[block]
Part   | New Year {.hl} | leap month | months {.hl}
Value  | 8 {.hl}        | 6          | 1, 3, 6, 7, 9, 10, 11 have 30 days {.hl}
Bits   | 01000 {.hl}    | 0110       | 0111010100101 {.hl}
```

The bits of the months are read from right to left, so month 1 is the last bit. Note that the leap month also takes a place in this order. In the following figure, the last row is the number of places to the right of the bit, which we will call `index`:

```memory
title: each month of 2025 has one bit, and month 1 is on the right

[block]
Month   | 12 | 11 | 10 | 9 | 8 | 7 | leap 6 {.hl} | 6 | 5 | 4 | 3 | 2 | 1
Days    | 29 | 30 | 30 | 30 | 29 | 30 | 29 {.hl} | 30 | 29 | 29 | 30 | 29 | 30
Bit     | 0 | 1 | 1 | 1 | 0 | 1 | 0 {.hl} | 1 | 0 | 0 | 1 | 0 | 1
`index` | 12 | 11 | 10 | 9 | 8 | 7 | 6 {.hl} | 5 | 4 | 3 | 2 | 1 | 0
```

If we write the three groups of bits one after another, we get `0100001100111010100101`. In Mojo, as in Python, a number that begins with `0b` is written in binary digits, and a number that begins with `0x` is written in **hexadecimal** digits, where the digits after 9 are A to F. One hexadecimal digit stands for exactly four bits, so we can cut the bits into groups of four, from the right:

| Binary      | 01  | 0000 | 1100 | 1110 | 1010 | 0101 |
| ----------- | --- | ---- | ---- | ---- | ---- | ---- |
| Hexadecimal | 1   | 0    | C    | E    | A    | 5    |

Thus, the year 2025 is the number `0x10CEA5`. It is much shorter than the binary form. In decimal digits, it is `1101477`, and you cannot see the three parts any more.

### Bit operations

To put the three numbers into their places and to take them out again, Mojo has the same **bit operations** (or bitwise operations) as Python. If you have never used them, don't worry. Each of them does something that you already know from ordinary arithmetic:

| Operation      | What it does                          | The same with arithmetic                     |
| -------------- | ------------------------------------- | -------------------------------------------- |
| `a << 17`      | Moves the bits 17 places to the left  | `a * 2**17`                                  |
| `a >> 17`      | Moves the bits 17 places to the right | `a // 2**17`                                 |
| `a & 0b1111`   | Keeps the last four bits              | `a % 2**4`                                   |
| `a \| b`       | Puts the bits of both together        | `a + b`, if they do not use the same places  |

`&` compares two numbers bit by bit, and the result has a `1` only where both of them have a `1`. So the number on the right says what we want to keep: `0b1111` keeps the last four bits, and `1` keeps only the last bit.

You can see that `>>` and `&` do with the bits what `//` and `%` did with the digits of `20250725`. The following program packs the year 2025 and then unpacks it again:

```mojo
# src/extend/chinese_calendar/pack.mojo
"""Packs the year 2025 into one integer, and unpacks it again."""


def main():
    var lengths = [30, 29, 30, 29, 29, 30, 29, 30, 29, 30, 30, 30, 29]
    var new_year = 8  # 29 January is 8 days after 21 January
    var leap_month = 6

    # Pack
    var code = new_year << 17
    code = code | (leap_month << 13)
    for index in range(len(lengths)):
        if lengths[index] == 30:
            code = code | (1 << index)
    print(code, hex(code), bin(code))

    # Unpack
    print(code >> 17)
    print((code >> 13) & 0b1111)
    for index in range(13):
        print(29 + ((code >> index) & 1), end=" ")
    print()
```

```output mojo
1101477 0x10cea5 0b100001100111010100101
8
6
30 29 30 29 29 30 29 30 29 30 30 30 29
```

The program first packs the three facts:

1. `new_year << 17` moves the 8 to the left, so that 17 places become free for the leap month and the lengths (4 + 13 bits).
1. `leap_month << 13` moves the 6 to the left by 13 places. Then, `|` puts it next to the New Year.
1. For each month with 30 days, `1 << index` is a number with a single `1`, at the place of this month. The index of month 1 is 0.

Then, it unpacks them. `code >> 17` removes everything except the New Year. `code >> 13` removes only the lengths, so the New Year is still there on the left, and `& 0b1111` keeps the four bits of the leap month, which are green in the following figure:

```match
title: `>>` moves the leap month to the right end, and `&` keeps only its bits

name | New Year | leap month | months {cols=3}
`code`                   | 01000 | 0110 {.yes} | 0111010100101 {cols=3}
`code >> 13`             |       |             |  | 01000 | 0110 {.yes}
`0b1111`                 |       |             |  |       | 1111 {.name}
`(code >> 13) & 0b1111`  |       |             |  |       | 0110 {.yes} => yes: 6
```

In the same way, `(code >> index) & 1` gives the bit of one month, and we add it to 29.

### The ChineseYear type

If we wrote these operations everywhere in our program, nobody could read it. Let's put them into a struct with one field, so that the rest of the program does not have to know where each bit is. It is in the file `years.mojo`:

```mojo norun nocheck
# src/extend/chinese_calendar/years.mojo
@fieldwise_init
struct ChineseYear(Copyable):
    """A year of the Chinese calendar, packed into one integer."""

    var code: Int

    def new_year(self) -> Int:
        """Returns the number of days from 21 January to the New Year."""
        return self.code >> 17

    def leap_month(self) -> Int:
        """Returns the number of the leap month, or 0 if there is none."""
        return (self.code >> 13) & 0b1111

    def months(self) -> Int:
        """Returns the number of months, 12 or 13."""
        return 13 if self.leap_month() != 0 else 12

    def month_length(self, index: Int) -> Int:
        """Returns the length of a month, 29 or 30 (index 0 is month 1)."""
        return 29 + ((self.code >> index) & 1)

    def days(self) -> Int:
        """Returns the number of days of the whole year."""
        return 29 * self.months() + pop_count(self.code & 0b1_1111_1111_1111)
```

The field `code` is still an `Int`, e.g., `1101477`, and you cannot see the leap month in this number. With the struct, we write `year.leap_month()` and get 6, and we do not have to think about the bits any more.

In the last method, `& 0b1_1111_1111_1111` keeps the 13 bits of the lengths, and `pop_count()` counts how many of them are `1`. It is in the module `std.bit`, and for a number that is not negative, it does the same as `int.bit_count()` in Python. As in Python, you can write underscores between the digits of a number, so that it is easier to read.

::: tip Exercise: the year 2026

The number of the year 2026 is `0x360725`. When is the New Year, is there a leap month, and which months have 30 days? You can use the methods of `ChineseYear`, or change the second half of `pack.mojo`.

:::

::: details Answer

The New Year is 27 days after 21 January, i.e., on 17 February. There is no leap month, and the months 1, 3, 6, 9, 10, and 11 have 30 days.

:::

## Store the table at compile time

### A table of 150 years

Now we need the numbers of all years. In Python, you would write `YEARS = [...]` at the top of the file. Mojo does not accept this:

```mojo fails
var YEARS: List[Int] = [0x10CEA5, 0x360725]


def main():
    print(YEARS[0])
```

```console
error: global variables are not supported; move this into a function body or use 'comptime' to declare a constant
```

The message tells us what to do. Our table never changes, so it can be a `comptime` value. The table has the years from 1907 to 2056, and here are the first and the last lines of it:

```mojo norun nocheck
# src/extend/chinese_calendar/years.mojo (the first and the last lines of the table)
comptime FIRST_YEAR = 1907
comptime LAST_YEAR = 2056

# One number for each year. It is computed by make_table.py.
comptime YEARS: Array[UInt32, LAST_YEAR - FIRST_YEAR + 1] = [
    0x2E056A, 0x180B59, 0x025752, 0x280752, 0x12DB25, 0x380B25, 0x200A4B, 0x0AB4AB,
    0x3002AD, 0x1A056B, 0x044B69, 0x2A0DA9, 0x16FD92, 0x3C0E92, 0x240D25, 0x0EBA4D,
    ...
    0x2A0EC9, 0x171E92, 0x3A0E92, 0x240D26, 0x0ECA56, 0x320A57,
]
```

The type is `Array[UInt32, 150]`. A `UInt32` has 32 bits, which is enough for our 22 bits, and the whole table takes 600 bytes. Note that the length is a part of the type, so the program does not compile if you forget a year.

### Read the table

The next step is a function that reads one year from the table. The simple way would be `YEARS[i]`, but it does not compile:

```console
error: cannot materialize comptime value of type 'Array[UInt32, Int(150)]' to runtime because it is not 'ImplicitlyCopyable'
note: use 'materialize' to materialize into a mutable stack object
note: or use 'global_constant' to materialize into global constant memory
```

Recall from Chapter [Compile-time programming](../advanced/comptime.md#two-programs) that a Mojo file is two programs. The table belongs to Program A, which is run by the compiler, but we want to read it in Program B, which runs later. An `Array` is not copied implicitly from one to the other. The message names two ways to do it:

1. `materialize[YEARS]()` makes a copy of the table each time we call it. We would copy 150 numbers to read one of them.
1. `global_constant[YEARS]()` puts the table into Program B once, and gives us a reference to it. We can read it, but we cannot change it. It works for an `Array` of numbers, but not for a `List`, which keeps its elements on the heap.

We only want to read one number, so we take the second one:

```mojo norun nocheck
# src/extend/chinese_calendar/years.mojo
def chinese_year(year: Int) raises -> ChineseYear:
    """Reads a year from the table."""
    comptime assert years_fit(YEARS), "two years do not fit together"
    if not (FIRST_YEAR <= year <= LAST_YEAR):
        raise Error("There is no data for the Chinese year ", year, ".")
    ref years = global_constant[YEARS]()
    return ChineseYear(Int(years[year - FIRST_YEAR]))
```

`global_constant` has to be imported with `from std.builtin.globals import global_constant`, while `materialize` is always there. Note that we write `ref years` and not `var years`. With `ref`, `years` is only an alias (body double) of the table, while `var` would ask for a copy. We also convert the number to an `Int`, since this is the type that we calculate with.

The function also checks the year, because the table has an end. The line with `comptime assert` is the topic of the next section.

We can already answer the question at the beginning of this chapter. The following program prints when the New Year is:

```mojo norun nocheck
# src/extend/chinese_calendar/new_years.mojo
"""Prints when the Chinese New Year is."""

from years import chinese_year


def main() raises:
    for year in range(2025, 2031):
        var day = 21 + chinese_year(year).new_year()
        if day <= 31:
            print(year, "January", day)
        else:
            print(year, "February", day - 31)
```

```console
2025 January 29
2026 February 17
2027 February 6
2028 January 26
2029 February 13
2030 February 3
```

Run it with `pixi run mojo run src/extend/chinese_calendar/new_years.mojo`, and compare the dates with the calendar on your phone.

### Let the compiler check the table

In a table of 150 numbers, one wrong digit is easy to overlook. However, we can check the numbers against each other, because each Chinese year ends where the next one begins. If we know the New Year and the number of days of this year, we also know the next New Year, and it must be the same as in the table:

```mojo norun nocheck
# src/extend/chinese_calendar/years.mojo
def years_fit(years: Array[UInt32, LAST_YEAR - FIRST_YEAR + 1]) -> Bool:
    """Returns True if each year ends where the next one begins."""
    for i in range(len(years) - 1):
        var this = ChineseYear(Int(years[i]))
        var next = ChineseYear(Int(years[i + 1]))
        var days = 365 + Int(is_leap_year(FIRST_YEAR + i))
        if this.new_year() + this.days() != days + next.new_year():
            return False
    return True
```

Both New Years are counted from 21 January of their own year. This is why we add 365 or 366 days, from one 21 January to the next. `is_leap_year()` comes from the first calendar.

`years_fit()` is an ordinary function. However, the function `chinese_year()` above calls it in a `comptime assert`, so it is a part of Program A, and the compiler runs it while it builds the program. Let's see what happens when there is a mistake. Change the last digit of the year 2025, from `0x10CEA5` to `0x10CEA4`, so that month 1 has 29 days instead of 30. Then, run the program again:

```console
error: function instantiation failed
...
note: constraint failed: two years do not fit together
    comptime assert years_fit(YEARS), "two years do not fit together"
```

The program does not compile any more. In Python, you could write an `assert` after the list, but it would only run when somebody imports the file, and then again each time. Here, the check is done once, and the finished program does not contain it.

However, the check only counts days, so it does not find every mistake. With `0x10AEA5`, the leap month is 5 instead of 6, the year has the same number of days, and the program compiles. The same happens if you exchange two months of the same year. The months of the last year, 2056, are not checked at all, because no year follows. So we still need tests, and we will write them in Section [Test the conversion](#test-the-conversion).

::: background Four minutes to midnight

Where do the numbers come from? They were computed by the Python script `make_table.py`, which is in the folder of this chapter. It uses the positions of the sun and the moon from the Jet Propulsion Laboratory of NASA. A month begins on the day of the new moon in China. To find the leap month, the path of the sun is divided into twelve equal parts, and the sun usually enters a new part in each month. The months are counted from one winter solstice to the next, and the month with the solstice is always month 11. If there are thirteen months from one month 11 to the next, the first month in which the sun does not enter a new part is the leap month.

The results were compared with the [calendar of the Hong Kong Observatory](https://www.hko.gov.hk/en/gts/time/conversion.htm). From 1907 to 2056, all 1855 months are the same. This is also the reason why our table begins and ends there: in 1906 and in 2057, one month is different. In 1906, the calendar was made by the astronomers of the Qing court, whose calculation was not as precise as that of today. In 2057, a new moon comes 44 seconds after midnight, and nobody can say today on which side of midnight it will really be.

The year 2027 is also a close one. The new moon is on 6 February at 23:56 in China, four minutes before midnight. So the New Year is on 6 February. If a program computes the new moon only a few minutes too late, it gets 7 February. This happens in practice: the library ICU, which many programs use for dates, says 7 February in its version 79. The big family dinner is on the evening before the New Year, so if you celebrate with this calendar, you will be one day late for it.

:::

## Convert dates

### The ChineseDate type

A date in the Chinese calendar has a year, a month, and a day, and we also have to know whether the month is the leap month. The file `chinese.mojo` begins with this type:

```mojo norun nocheck
# src/extend/chinese_calendar/chinese.mojo
@fieldwise_init
struct ChineseDate(Copyable, Equatable, Writable):
    """A day in the Chinese calendar."""

    var year: Int
    var month: Int  # 1 to 12
    var is_leap: Bool  # True for a day in the leap month
    var day: Int
```

Before we convert a date, we need a small tool. It is easy to say how many days are between two days of the same month, but it is not so easy if they are in different months. Therefore, we give each day a number, counted from 1 January of the year 1:

```mojo norun nocheck
# src/extend/chinese_calendar/chinese.mojo
def ordinal(year: Int, month: Int, day: Int) -> Int:
    """Numbers the days, like `date.toordinal()` in Python."""
    var y = year - 1
    var days = 365 * y + y // 4 - y // 100 + y // 400
    for m in range(1, month):
        days += days_in_month(year, m)
    return days + day
```

You know the formula of the years from `first_weekday()` in the first calendar. There, we only needed the weekday, so we did not multiply by 365. `days_in_month()` also comes from the first calendar.

You can check `ordinal()` with the method `toordinal()` of Python, which counts the days in the same way:

```python
import datetime

print(datetime.date(2027, 2, 6).toordinal())  # 740018
```

`ordinal(2027, 2, 6)` gives `740018`, too.

### From Gregorian to Chinese

Let's first convert a date by hand, and take 25 July 2025. The New Year of 2025 is on 29 January, and there are 177 days from this day to 25 July. Now we take away the months that are over, one after another. The lengths are in the [figure](#the-rules-of-the-chinese-calendar) above:

| Month  | Length | Days left                 |
| ------ | ------ | ------------------------- |
|        |        | 177                       |
| 1      | 30     | 147                       |
| 2      | 29     | 118                       |
| 3      | 30     | 88                        |
| 4      | 29     | 59                        |
| 5      | 29     | 30                        |
| 6      | 30     | 0                         |
| leap 6 | 29     | fewer than 29, so we stop |

There are 0 days left, so 25 July is the first day of leap month 6. The function `to_chinese()` does the same:

```mojo norun nocheck
# src/extend/chinese_calendar/chinese.mojo
def to_chinese(year: Int, month: Int, day: Int) raises -> ChineseDate:
    """Converts a date of the Gregorian calendar."""
    if not (1 <= month <= 12):
        raise Error("The month must be between 1 and 12.")
    if not (1 <= day <= days_in_month(year, month)):
        raise Error("This month does not have a day ", day, ".")

    # Days since the New Year. Before it, we are still in the old year.
    var number = year
    var info = chinese_year(number)
    var new_year = ordinal(number, 1, 21) + info.new_year()
    var days = ordinal(year, month, day) - new_year
    if days < 0:
        number -= 1
        info = chinese_year(number)
        days += info.days()

    # Take away the months that are over
    var index = 0
    while days >= info.month_length(index):
        days -= info.month_length(index)
        index += 1

    # After the leap month, the numbers are one behind the index
    var leap = info.leap_month()
    if leap == 0 or index < leap:
        return ChineseDate(number, index + 1, False, days + 1)
    return ChineseDate(number, index, index == leap, days + 1)
```

There are two places where you have to be careful:

1. In January and at the beginning of February, the Chinese New Year has not come yet. `days` is negative, and the day belongs to the Chinese year before. For example, 5 February 2027 is one day before the New Year, so `days` is `-1`. The year 2026 has 354 days, and `-1 + 354` is 353, i.e., the last day of 2026.
1. The index of a month is not always its number. In 2025, the index 5 is month 6, the index 6 is leap month 6, and the index 7 is month 7 (see the figure in Section [Several numbers in one integer](#several-numbers-in-one-integer)). So up to the leap month, the number is `index + 1`, and from there on, it is `index`.

Note that the table begins with the New Year of 1907, on 13 February. Thus, January 1907 cannot be converted, and the first complete year is 1908.

### Test the conversion

We have already seen that the compiler does not find every mistake in the table. The tests are in `test_chinese.mojo`, and we write them with `TestSuite`, as in Chapter [Modules and packages](../basic/packages.md#test-your-packages). You can run them with `pixi run mojo run src/extend/chinese_calendar/test_chinese.mojo`. The file has four tests, and we will look at two of them here. The first test compares some dates that we know from another source:

```mojo norun nocheck
# src/extend/chinese_calendar/test_chinese.mojo
def test_known_days() raises:
    assert_equal(to_chinese(1949, 10, 1), ChineseDate(1949, 8, False, 10))
    assert_equal(to_chinese(2020, 5, 23), ChineseDate(2020, 4, True, 1))
    assert_equal(to_chinese(2025, 7, 25), ChineseDate(2025, 6, True, 1))
    assert_equal(to_chinese(2027, 2, 5), ChineseDate(2026, 12, False, 29))
    assert_equal(to_chinese(2027, 2, 6), ChineseDate(2027, 1, False, 1))
    assert_equal(to_chinese(2033, 12, 22), ChineseDate(2033, 11, True, 1))
```

If you change the leap month of 2025 to 5, the program compiles, but this test fails:

```console
AssertionError: `left == right` comparison failed:
   left: ChineseDate(year=2025, month=6, is_leap=False, day=1)
  right: ChineseDate(year=2025, month=6, is_leap=True, day=1)
```

The second test goes through all days from 1908 to 2056. Each day must be the day after the last one, or day 1 of a new month:

```mojo norun nocheck
# src/extend/chinese_calendar/test_chinese.mojo
def test_no_day_is_missing() raises:
    var last = to_chinese(1907, 12, 31)
    for year in range(1908, 2057):
        for month in range(1, 13):
            for day in range(1, days_in_month(year, month) + 1):
                var date = to_chinese(year, month, day)
                if date.day == 1:  # a new month begins
                    assert_true(last.day == 29 or last.day == 30)
                else:
                    last.day += 1
                    assert_equal(date, last)
                last = date^
```

This test finds mistakes that the known dates do not show. For example, write `days += 354` instead of `days += info.days()` in `to_chinese()`. All our known dates are still correct, but this test fails, because not every year has 354 days.

However, the test does not look at the number of a new month. If you write `index <= leap` instead of `index < leap`, it still passes, but the test with the known dates fails. It also cannot find a wrong month in the table, because it has nothing to compare the table with. If you exchange months 1 and 2 of the year 2025, all the tests still pass, because none of our known dates is in these two months. For a table like this one, you have to compare every month with another source, as described in the box [above](#let-the-compiler-check-the-table).

## Labels below the days

### A trait for the labels

Now we want to print the Chinese date below each day. If you have used the module `calendar` of Python, you may know that you can write your own calendar with a subclass. For example, the following class prints a star for each Sunday:

```python
import calendar


class Stars(calendar.TextCalendar):
    def formatday(self, day, weekday, width):
        if day != 0 and weekday == calendar.SUNDAY:
            return "*".rjust(width)
        return super().formatday(day, weekday, width)


print(Stars().formatmonth(2027, 2))
```

`TextCalendar` calls `formatday()` for each day, and we have replaced this method. However, Mojo does not have inheritance. Instead, we say with a **trait** what we need from a label, and the calendar takes a type with this trait as a parameter. The trait is in the file `labels.mojo`:

```mojo norun nocheck
# src/extend/chinese_calendar/labels.mojo
trait DayLabel:
    """A label for each day. It is always 4 columns wide."""

    comptime HAS_ROW: Bool

    @staticmethod
    def label(year: Int, month: Int, day: Int) raises -> String:
        ...
```

Two things may be new to you:

1. `comptime HAS_ROW: Bool` is a `comptime` member without a value. Each struct with this trait has to give it a value, in the same way as it has to define the method. It says whether the calendar needs a second row for each week.
1. `label()` is a [static method](../basic/structs.md#static-methods-and-constants), so it has no `self`. A label does not store anything, so we never have to create one. We only need the type.

The label must always be 4 columns wide, because each day of our calendar has 5 columns, and we want a space between two days.

Let's begin with a type for a calendar without labels. It tells the calendar that there is no second row:

```mojo norun nocheck
# src/extend/chinese_calendar/labels.mojo
struct NoLabel(DayLabel):
    """No labels: the calendar has no rows for them."""

    comptime HAS_ROW = False

    @staticmethod
    def label(year: Int, month: Int, day: Int) raises -> String:
        return ""
```

Next, we print the Chinese date in digits. On the first day of a month, we print `1/1`, `2/1`, and so on, so that we can see where a new month begins. The first day of a leap month gets a plus sign, e.g., `+6`:

```mojo norun nocheck
# src/extend/chinese_calendar/labels.mojo
struct NumberLabel(DayLabel):
    """The Chinese date in digits."""

    comptime HAS_ROW = True

    @staticmethod
    def label(year: Int, month: Int, day: Int) raises -> String:
        var date = to_chinese(year, month, day)
        var text = String(date.day)
        if date.day == 1:
            if date.is_leap:
                text = String(t"+{date.month}")
            else:
                text = String(t"{date.month}/1")
        return text.ascii_ljust(4)
```

### Change the calendar

The types `Month` and `Calendar` only need a few changes. The method `lines()` of `Month` gets the parameter `L`, and it collects a second row next to the first one:

```mojo norun nocheck
    def lines[L: DayLabel](self, monday_first: Bool) raises -> List[String]:
        ...
        var row = "  " + "     " * column
        var label_row = row
        for day in range(1, self.days + 1):
            row += String(day).ascii_ljust(5)  # each day takes 5 columns
            comptime if L.HAS_ROW:
                label_row += L.label(self.year, self.month, day) + " "
            column += 1
            if column == 7:  # the end of a week
                lines.append("│" + row + "│")
                row = "  "
                comptime if L.HAS_ROW:
                    lines.append("│" + label_row + "│")
                    label_row = "  "
                column = 0
        if column != 0:  # the last week is not full
            lines.append("│" + row + "     " * (7 - column) + "│")
            comptime if L.HAS_ROW:
                lines.append("│" + label_row + "     " * (7 - column) + "│")
```

The `comptime if` is important here. If `L` is `NoLabel`, the compiler removes these lines, and `label()` is never called. For the same reason, the height of the box, which was 9 lines before the last border, is now `9 + 6 * Int(L.HAS_ROW)`.

Note that `month.mojo` now imports `labels.mojo`, which imports `chinese.mojo`, which imports `month.mojo` again. In Python, such a circle of `from ... import ...` lines usually ends with an `ImportError`, but Mojo accepts it.

`Calendar` gets the same parameter, and it only passes it on to `Month`:

```mojo norun nocheck
struct Calendar[L: DayLabel = NoLabel]:
    ...
            lines.extend(month.lines[Self.L](self.monday_first))
```

`= NoLabel` is the default of the parameter, like the default of an argument. `Calendar(2027)` is still the calendar that we know, and `Calendar[NumberLabel](2027)` is the one with the Chinese dates.

There is one more small change. A label can raise an error, because our table has an end. So `lines()` and `print()` need `raises` now, and an error about a missing year comes when we print the calendar, not when we create it.

Let's see whether it works. This is July 2025, with `Calendar[NumberLabel](2025, month=7, monday_first=True).print()`:

```console
           Calendar of 2025
┌─────────────────────────────────────┐
│                 Jul                 │
│  Mon  Tue  Wed  Thu  Fri  Sat  Sun  │
│       1    2    3    4    5    6    │
│       7    8    9    10   11   12   │
│  7    8    9    10   11   12   13   │
│  13   14   15   16   17   18   19   │
│  14   15   16   17   18   19   20   │
│  20   21   22   23   24   25   26   │
│  21   22   23   24   25   26   27   │
│  27   28   29   30   +6   2    3    │
│  28   29   30   31                  │
│  4    5    6    7                   │
│                                     │
│                                     │
└─────────────────────────────────────┘
```

Below the 25th, there is `+6`, the first day of leap month 6. This is the result that we have calculated by hand.

### Chinese characters

For the last step, we only have to write one more label. `Month` and `Calendar` do not change at all. The numbers from 1 to 9 are, in this order, <ruby>一<rt>yī</rt></ruby> <ruby>二<rt>èr</rt></ruby> <ruby>三<rt>sān</rt></ruby> <ruby>四<rt>sì</rt></ruby> <ruby>五<rt>wǔ</rt></ruby> <ruby>六<rt>liù</rt></ruby> <ruby>七<rt>qī</rt></ruby> <ruby>八<rt>bā</rt></ruby> <ruby>九<rt>jiǔ</rt></ruby>. The following table explains the other characters that we need:

| You see                                     | It means              | Where                                            |
| ------------------------------------------- | --------------------- | ------------------------------------------------ |
| <ruby>初<rt>chū</rt></ruby>                 | "first", days 1 to 10 | 初二 is day 2, and 初十 is day 10                |
| <ruby>十<rt>shí</rt></ruby>                 | ten, days 11 to 19    | 十五 is day 15                                   |
| <ruby>廿<rt>niàn</rt></ruby>                | twenty, days 21 to 29 | 廿三 is day 23; days 20 and 30 are 二十 and 三十 |
| <ruby>月<rt>yuè</rt></ruby>                 | month (and also moon) | 二月 is month 2                                  |
| <ruby>正<rt>zhēng</rt>月<rt>yuè</rt></ruby> | month 1               | On the New Year                                  |
| <ruby>冬<rt>dōng</rt>月<rt>yuè</rt></ruby>  | month 11, "winter"    | The traditional name of 十一月 (ten, one, month) |
| <ruby>臘<rt>là</rt>月<rt>yuè</rt></ruby>    | month 12              | The traditional name of 十二月 (ten, two, month) |
| <ruby>閏<rt>rùn</rt></ruby>                 | leap                  | 閏六 is leap month 6                             |

As before, we print the name of the month on its first day. A Chinese character takes two columns on the screen, so two characters take exactly 4 columns. This is why we use the traditional names for months 11 and 12: 十一月 would need 6 columns, and the border of the box would move. For the same reason, a leap month is printed without 月.

```mojo norun nocheck
# src/extend/chinese_calendar/labels.mojo
struct ChineseLabel(DayLabel):
    """The Chinese date in Chinese characters."""

    comptime HAS_ROW = True

    @staticmethod
    def label(year: Int, month: Int, day: Int) raises -> String:
        var date = to_chinese(year, month, day)
        if date.day == 1:
            var months = [
                "正", "二", "三", "四", "五", "六",
                "七", "八", "九", "十", "冬", "臘",
            ]
            var name = months[date.month - 1]
            return "閏" + name if date.is_leap else name + "月"
        if date.day == 20:
            return "二十"
        if date.day == 30:
            return "三十"
        var tens = ["初", "十", "廿"]
        var ones = ["一", "二", "三", "四", "五", "六", "七", "八", "九", "十"]
        return tens[(date.day - 1) // 10] + ones[(date.day - 1) % 10]
```

If we subtract 1 from the day, `//` and `%` give us the indices of the two characters. For example, for day 23, `22 // 10` is 2, and `tens[2]` is 廿 (twenty). `22 % 10` is also 2, and `ones[2]` is 三 (three), because the list begins with 一 (one) at index 0. Only days 20 and 30 do not follow this rule.

Note that we do not use `ascii_ljust()` here. It counts bytes, and a Chinese character has three of them in UTF-8 (see Chapter [Data type - string](../basic/string.md)).

Now, `Calendar[ChineseLabel](2027, month=2).print()` prints the calendar that you have seen at the beginning of this chapter. Congratulations! Your program knows the Chinese calendar for 150 years, and it needs only one integer for each year.

## Declarative API

The app still needs its command line. In the first calendar, we built the command step by step, with one method call for each setting. This is called the **builder API**. ArgMojo also has a **declarative API**: you describe the arguments as the fields of a struct, and ArgMojo builds the command from the fields. It uses parameters and reflection, which you know now from the advanced part. This is the whole `main.mojo`:

```mojo norun nocheck
# src/extend/chinese_calendar/main.mojo
"""The command-line interface of the calendar app with Chinese dates."""

from argmojo import Flag, Option, Parsable, Positional

from calendar import Calendar
from labels import ChineseLabel, DayLabel, NoLabel, NumberLabel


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
    var month: Option[
        Int,
        help="Print one month only (0 for the whole year)",
        default="0",
        has_range=True,
        range_min=0,
        range_max=12,
    ]
    var label: Option[
        String,
        help="The Chinese date below each day",
        choices="none,number,chinese",
        default="none",
    ]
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
        return "Print a calendar, with the Chinese dates if you like."

    @staticmethod
    def version() -> String:
        return "0.2.0"


def draw[L: DayLabel](args: CalendarArgs) raises:
    """Prints the calendar with one kind of label."""
    var month: Optional[Int] = None
    if args.month.value != 0:
        month = args.month.value
    var calendar = Calendar[L](
        args.year.value,
        month=month,
        monday_first=args.monday.value,
        layout=args.layout.value,
    )
    calendar.print()


def main() raises:
    var command = CalendarArgs.to_command()
    command.help_on_no_arguments()
    var args = CalendarArgs.parse_from_command(command^)

    if args.label.value == "chinese":
        draw[ChineseLabel](args)
    elif args.label.value == "number":
        draw[NumberLabel](args)
    else:
        draw[NoLabel](args)
```

In this program:

1. The struct `CalendarArgs` conforms to the trait `Parsable`. Each field is one argument, and the name of the field becomes the long name of the option, e.g., the field `month` becomes `--month`. ArgMojo reads the names and the types of the fields at compile time, with [reflection](../advanced/comptime.md#reflection). The trait also gives the struct the methods `to_command()` and `parse_from_command()`.
1. The type of a field says what kind of argument it is: `Positional`, `Flag`, or `Option`. The settings are the parameters of the type, e.g., `short="m"` or `choices="1,2"`.
1. The static methods `name()`, `description()`, and `version()` give the name of the program, the first line of the help, and the version.
1. `help_on_no_arguments()` is a setting of the whole command, and not of one argument, so it cannot be a field. Thus, `to_command()` first gives us the command that ArgMojo built from the struct, we add the setting to it, and `parse_from_command()` reads the command line.
1. The value of an argument is in the field `value`, e.g., `args.year.value` is an `Int`.

### Run the app

The following command prints the whole year 2027, with two months side by side:

```bash
pixi run mojo run src/extend/chinese_calendar/main.mojo 2027 --label chinese --layout 2
```

If you prefer digits, write `--label number` instead of `--label chinese`. Without `--label`, the app prints every year from 1583 to 9999, as before. With the Chinese dates, it can print the complete years from 1908 to 2056. Try it with the year in which you were born. For other years, the program stops with our error, e.g., `There is no data for the Chinese year 2060.`

### From an option to a type

The end of `main()` looks a little clumsy. Why do we call `draw()` three times? In Python, a class is a value like any other, so you would write one line to choose the label. In Mojo, it does not work:

```mojo norun nocheck
    Calendar[ChineseLabel if chinese else NoLabel](2027, month=2).print()
```

```console
error: cannot use a dynamic value in boolean condition
```

The value in the square brackets must be known at compile time, but we only know at runtime what the user has typed. So the compiler makes three versions of `draw()`, one for each label, and the `if` chooses one of them when the program runs.

### Which API should you use?

The main advantage of the declarative API is that the compiler knows the names of the arguments. In the builder API, `result.get_flag("mondy")` compiles, and it silently returns `False`, because no flag has that name. Thus, `--monday` would have no effect, and nothing would tell you why. In the declarative API, `args.mondy` is an error at compile time: `'CalendarArgs' value has no attribute 'mondy'`. The values also have the correct types, so you do not need `get_int()`.

On the other hand, the builder API is more flexible. In the first calendar, we read twelve flags, e.g., `--feb`, with a loop over a list of names. We could not do this with fields, so here we write `--month 2`. For a small tool with fixed arguments, the declarative API is the better choice, because all the declarations are in one place. For a tool whose arguments are handled in a loop, take the builder API.

## Exercises

The following exercises use what we have written, and you do not need to change `years.mojo`, `month.mojo`, or `calendar.mojo` for them.

::: tip Exercise: the animal of the year

Each Chinese year has an animal. There are twelve of them, and they always come in the same order: rat, ox, tiger, rabbit, dragon, snake, horse, goat, monkey, rooster, dog, pig. The year 2020 was a year of the rat. Write a function that takes a Gregorian date and returns the animal. Try it with 5 February 2027 and with 6 February 2027.

:::

::: details Answer

```mojo norun nocheck
# src/extend/chinese_calendar/animal_exercise.mojo
from chinese import to_chinese


def animal(year: Int, month: Int, day: Int) raises -> String:
    var animals = [
        "Rat 鼠", "Ox 牛", "Tiger 虎", "Rabbit 兔", "Dragon 龍", "Snake 蛇",
        "Horse 馬", "Goat 羊", "Monkey 猴", "Rooster 雞", "Dog 狗", "Pig 豬",
    ]
    return animals[(to_chinese(year, month, day).year - 4) % 12]


def main() raises:
    print(animal(2027, 2, 5))
    print(animal(2027, 2, 6))
```

```console
Horse 馬
Goat 羊
```

The animal changes at the Chinese New Year, and not on 1 January. So we have to take the year of the Chinese date. 2020 is a year of the rat, so `2020 - 4` can be divided by 12, and the rat is the first animal in our list.

:::

::: tip Exercise: the festivals

Write a label that prints the names of four festivals below the days, and nothing below the other days:

| Name | Festival             | Date in the Chinese calendar |
| ---- | -------------------- | ---------------------------- |
| 春節 | Chinese New Year     | Month 1, day 1               |
| 端午 | Dragon Boat Festival | Month 5, day 5               |
| 中秋 | Mid-Autumn Festival  | Month 8, day 15              |
| 除夕 | New Year's Eve       | The last day of the year     |

There are no festivals in a leap month. Print February 2027 with it.

Hint: a label is always 4 columns wide, also when there is nothing to print. The last month of a year does not always have 30 days. You can copy the names from the table, and each of them is already 4 columns wide. If you prefer English, use four letters, e.g., `NewY`, `Boat`, `Moon`, and `Eve ` with a space at the end.

:::

::: details Answer

```mojo norun nocheck
# src/extend/chinese_calendar/festival_exercise.mojo
from calendar import Calendar
from chinese import to_chinese
from labels import DayLabel
from years import chinese_year


struct FestivalLabel(DayLabel):
    """The names of four Chinese festivals."""

    comptime HAS_ROW = True

    @staticmethod
    def label(year: Int, month: Int, day: Int) raises -> String:
        var date = to_chinese(year, month, day)
        if date.is_leap:
            return "    "
        if date.month == 1 and date.day == 1:
            return "春節"
        if date.month == 5 and date.day == 5:
            return "端午"
        if date.month == 8 and date.day == 15:
            return "中秋"
        if date.month == 12:
            var info = chinese_year(date.year)
            if date.day == info.month_length(info.months() - 1):
                return "除夕"
        return "    "


def main() raises:
    Calendar[FestivalLabel](2027, month=2).print()
```

```console
           Calendar of 2027
┌─────────────────────────────────────┐
│                 Feb                 │
│  Sun  Mon  Tue  Wed  Thu  Fri  Sat  │
│       1    2    3    4    5    6    │
│                           除夕 春節 │
│  7    8    9    10   11   12   13   │
│                                     │
│  14   15   16   17   18   19   20   │
│                                     │
│  21   22   23   24   25   26   27   │
│                                     │
│  28                                 │
│                                     │
│                                     │
│                                     │
└─────────────────────────────────────┘
```

Note that we did not change `Calendar`. It accepts every type with the trait `DayLabel`, also one from another file.

:::

::: tip Exercise: a birthday in the Chinese calendar

Somebody was born on 1 July 2000 and celebrates the birthday by the Chinese calendar. On which days is the birthday in the Chinese years from 2027 to 2032?

If the month has no day 30 in some year, take day 29. If a year has a leap month with the same number, do not take the leap month.

Hint: you can try all days with `to_chinese()`. A Chinese year begins in one Gregorian year and ends in the next.

:::

::: details Answer

```mojo norun nocheck
# src/extend/chinese_calendar/birthday_exercise.mojo
from chinese import ChineseDate, to_chinese
from month import days_in_month


def birthday(born: ChineseDate, chinese_year: Int) raises -> String:
    """Finds the birthday in a Chinese year, as a Gregorian date."""
    var result = String()
    for year in range(chinese_year, chinese_year + 2):
        for month in range(1, 13):
            for day in range(1, days_in_month(year, month) + 1):
                var date = to_chinese(year, month, day)
                if (
                    date.year == chinese_year
                    and date.month == born.month
                    and not date.is_leap
                    and date.day <= born.day
                ):
                    result = String(t"{year}-{month}-{day}")
    return result


def main() raises:
    var born = to_chinese(2000, 7, 1)
    print(born)
    for year in range(2027, 2033):
        print(birthday(born, year))
```

```console
ChineseDate(year=2000, month=5, is_leap=False, day=30)
2027-7-3
2028-6-22
2029-7-10
2030-6-30
2031-7-18
2032-7-6
```

The person was born on day 30 of month 5. The function goes through the days of two Gregorian years and remembers the last one that fits. If the month has 30 days, this is day 30, and otherwise it is day 29, as in 2027. In 2028, month 5 is followed by a leap month 5. Without `not date.is_leap`, the function would return 21 July instead of 22 June.

:::
