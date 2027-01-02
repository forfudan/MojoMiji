---
description: "Enums and unions in Mojo, compared with Python's Enum: how to define and match them, use them as error types, and how they lie in memory."
---

# Enums and unions

> If names are not correct, words do not follow; if words do not follow, nothing can be done.  
> -- *Lun-Yu (The Analects)*

In Chapter [Pattern matching](../basic/matching#enums-and-unions), we met two new kinds of types that Mojo added in v1.3.0. An **enum** is a type whose value is one of a fixed set of named cases, e.g., a weekday is Monday, Tuesday, ..., or Sunday. A **union** is also a type whose value is one of a fixed set of cases, but each case can carry its own data, called the **payload**, e.g., a shape is a circle with a radius, or a rectangle with a width and a height. There, we used them to take drink orders. The following figure compares them with the struct `Task` of that chapter. What a value holds is marked in green:

```match
title: a struct holds all of its fields, while an enum or a union holds one of its cases
guides: no

struct Task      | title {.yes} | urgent {.yes} | done {.yes}
  all the fields
---
enum Weekday     | monday {.any} | tuesday {.any} | ... {.any} | friday {.yes} | saturday {.any} | sunday {.any}
  one of the names
---
union Shape      | point {.any}
  one of the cases,
  with its payload
                 | circle {.yes} | Float64 {.yes}
                 | rect {.any}   | Float64 {.any} | Float64 {.any}
```

In this chapter, we will look at enums and unions as types: how to define them, how to give them methods and traits, and how they are stored in memory.

Python has `enum.Enum` for the first kind of types, so you will find the first part of this chapter familiar. However, Python has nothing built in for the second kind. The usual way is to write one class for each case and to check the class at runtime with `isinstance()` or a class pattern. If you have used Rust, you know both kinds under one keyword, `enum`. Mojo splits them into two declarations: `enum` for cases without data, and `union` for cases with data.

The last part of this chapter, about the memory layout, is new for Pythonistas and Rustaceans alike. It explains why an `Optional[Int]` takes 16 bytes while an `Optional[String]` takes no more space than a `String`.

This chapter covers the following topics:

- How to define an enum, why its cases have no values, and which traits it has
- How to define and change a union
- Why `Optional` behaves like a union
- Exhaustiveness of a `match` statement on enums and unions
- How to use an enum or a union as an error type, and which design to choose
- Memory layout of enums, unions, and `Optional`
- The new keywords `enum` and `union`
- Exercises

## Enums

### Define an enum

Let's define the days of the week as an enum, and give it two methods: `is_weekend()` tells whether the day is a weekend, and `next()` gives the following day. The Mojo code and the Python equivalent are as follows:

::: code-group

```mojo
# src/basic/enums/weekday.mojo
enum Weekday(Writable):
    case monday
    case tuesday
    case wednesday
    case thursday
    case friday
    case saturday
    case sunday

    def is_weekend(self) -> Bool:
        return self == .saturday or self == .sunday

    def next(self) -> Weekday:
        match self:
            case .monday: return .tuesday
            case .tuesday: return .wednesday
            case .wednesday: return .thursday
            case .thursday: return .friday
            case .friday: return .saturday
            case .saturday: return .sunday
            case .sunday: return .monday


def main():
    var today = Weekday.friday
    print(today, today.is_weekend())
    var tomorrow = today.next()
    print(tomorrow, tomorrow.is_weekend())
    var day: Weekday = .sunday
    print(day == Weekday.sunday, day == today)
```

```output mojo
Weekday.friday False
Weekday.saturday True
True False
```

```python
# src/basic/enums/weekday.py
from enum import Enum, auto


class Weekday(Enum):
    MONDAY = auto()
    TUESDAY = auto()
    WEDNESDAY = auto()
    THURSDAY = auto()
    FRIDAY = auto()
    SATURDAY = auto()
    SUNDAY = auto()

    def is_weekend(self) -> bool:
        return self == Weekday.SATURDAY or self == Weekday.SUNDAY

    def next(self) -> "Weekday":
        match self:
            case Weekday.MONDAY: return Weekday.TUESDAY
            case Weekday.TUESDAY: return Weekday.WEDNESDAY
            case Weekday.WEDNESDAY: return Weekday.THURSDAY
            case Weekday.THURSDAY: return Weekday.FRIDAY
            case Weekday.FRIDAY: return Weekday.SATURDAY
            case Weekday.SATURDAY: return Weekday.SUNDAY
            case Weekday.SUNDAY: return Weekday.MONDAY


today = Weekday.FRIDAY
print(today, today.is_weekend())
tomorrow = today.next()
print(tomorrow, tomorrow.is_weekend())
day = Weekday.SUNDAY
print(day == Weekday.SUNDAY, day == today)
print(today.value)
```

```output python
Weekday.FRIDAY False
Weekday.SATURDAY True
True False
5
```

:::

In this example,

1. `enum Weekday(Writable):` declares an enum, and each `case` line declares one case. In Mojo, cases are written in `snake_case`, while Python's convention is `UPPER_CASE`. The trait `Writable` lets us print a `Weekday` as `Weekday.friday`, the same form as in Python.
1. An enum can have methods, just like a struct. In `is_weekend()`, `self` is compared with `.saturday`, a case written with a leading dot. This short form works when Mojo already knows the type, here from the other side of `==`. Otherwise, you have to write the full name, e.g., `Weekday.friday` in `main()`.
1. In `next()`, the `match` statement has one branch for each case, so no `case _` is needed. Each branch is written on one line, which is allowed when its body is short, as in Python.
1. `var day: Weekday = .sunday` uses the short form again, because the type annotation tells Mojo what `.sunday` means.

Note that the patterns are written differently in the two languages. In Python, `case Weekday.MONDAY:` must be written with the class name, because a bare name such as `case MONDAY:` is not a constant but a capture pattern, which matches anything and binds it to a new variable called `MONDAY`. In Mojo, the leading dot makes it clear that `.monday` is a case of the enum.

### Enums have no values

You may notice that the Python code prints `5` in the last line. Every member of a Python `Enum` has a value, here an integer given by `auto()`, and you can get it with `.value`. However, a Mojo enum has nothing like that: its cases are just names. You cannot attach a number to a case either, e.g., `case monday = 1` gives the error `enum case must have the form 'case name'`. If you try to convert a case into an integer, or to compare two cases with `<`, you will get the following errors:

```mojo
# src/basic/enums/enum_has_no_value.mojo
# This code will not compile
enum Weekday(Writable):
    case monday
    case tuesday


def main():
    var day = Weekday.monday
    print(Int(day))
    print(day < Weekday.tuesday)
```

```console
error: no matching function in initialization
    print(Int(day))
          ~~~^~~~~
error: 'Weekday' does not implement the '__lt__' method
    print(day < Weekday.tuesday)
          ~~~ ^
```

Note that "value" in the title of this section means the data behind a case, like `.value` in Python. A case itself is still a value: `Weekday.friday` is a value of the type `Weekday`, just as `True` is a value of the type `Bool`. You can assign it to a variable or pass it to a function, but you cannot use it as a type, e.g., `def f(day: Weekday.friday)` gives the error `expected a type, not a value`.

::: background Enums may get values in the future

The blog post [Mojo language design: the case for enum and union](https://www.modular.com/blog/mojo-language-design-the-case-for-enum-and-union) says that an enum is represented by an integer, because "An integer is *the* efficient way to encode that". It also says what may come next: "As is usual, we want you to be able to choose the value of each case, and the integer type that stores it." This is a goal, not a feature of Mojo v1.3.0.

:::

If you need a number, you can write a method that returns one, like `number()` in the following example. To go the other way, from a number to a case, you can write an initializer that assigns a case to `self`, like `__init__()`. See the following example:

::: code-group

```mojo
# src/basic/enums/weekday_from_number.mojo
enum Weekday(Writable):
    case monday
    case tuesday
    case wednesday
    case thursday
    case friday
    case saturday
    case sunday

    def __init__(out self, number: Int) raises:
        match number:
            case 1: self = .monday
            case 2: self = .tuesday
            case 3: self = .wednesday
            case 4: self = .thursday
            case 5: self = .friday
            case 6: self = .saturday
            case 7: self = .sunday
            case _: raise Error("There is no weekday number ", number)

    def number(self) -> Int:
        match self:
            case .monday: return 1
            case .tuesday: return 2
            case .wednesday: return 3
            case .thursday: return 4
            case .friday: return 5
            case .saturday: return 6
            case .sunday: return 7


def main() raises:
    print(Weekday.friday.number())
    print(Weekday(5))
    match Weekday(6):
        case .saturday | .sunday:
            print("Weekend!")
        case _:
            print("Back to work.")
    try:
        print(Weekday(8))
    except e:
        print(e)
```

```output mojo
5
Weekday.friday
Weekend!
There is no weekday number 8
```

:::

The pattern `.saturday | .sunday` matches either of the two cases. Since the subject `Weekday(6)` has a known type, the short form works here, too.

The numbers 1 to 7 are written out in `number()`, so the mapping is visible in the code. Moreover, the `match` statement covers every case. If you add a case to the enum later and forget to give it a number, Mojo will report that the `match` is not exhaustive, and the code will not compile (see Section [Exhaustiveness](#exhaustiveness)).

### Traits of an enum

Every enum conforms to the following traits automatically, so you do not need to list them as you do for a struct (see Section [Copy and compare structs](../basic/structs#copy-and-compare-structs) of Chapter Structs):

| Trait                     | What it gives you                                      |
| ------------------------- | ------------------------------------------------------ |
| `Copyable`                | `copy()` returns the same case                         |
| `ImplicitlyCopyable`      | Assignment and argument passing copy the value         |
| `Equatable`               | `==` and `!=`, true when both values are the same case |
| `Hashable`                | Equal values have the same hash, so they can be keys   |
| `RegisterPassable`        | Values are passed in registers                         |
| `TrivialRegisterPassable` | Copy, move, and destroy are bitwise                    |

Thus, an enum behaves much like an integer: you can copy it, compare it with `==`, and use it as a key in a dictionary. However, `Writable` is not automatic, so you have to declare it if you want to print the enum, as we did with `Weekday`. Neither is `Comparable`. Although the cases have an order in the declaration, `<` and `>` do not use it. If you want to order the cases, you have to write `__lt__()` and the other comparison methods yourself (see Chapter [Generic and traits](../advanced/generic)).

## Unions

### Define a union

Now let's look at a type whose cases carry different data. A shape can be a point, a circle with a radius, or a rectangle with a width and a height. We want to put shapes of all kinds into one list and compute their areas. The Mojo code and the Python equivalent are as follows:

::: code-group

```mojo
# src/basic/enums/shape.mojo
union Shape(Copyable, Equatable, Writable):
    case point()
    case circle(Float64)
    case rect(Float64, Float64)

    def area(self) -> Float64:
        match self:
            case .point():
                return 0.0
            case .circle(r):
                return 3.14159 * r * r
            case .rect(w, h):
                return w * h


def main():
    var shapes: List[Shape] = [.point(), .circle(1.0), .rect(2.0, 3.0)]
    for shape in shapes:
        print(shape, shape.area())
    print(shapes[2] == Shape.rect(2.0, 3.0))
    print(shapes[2] == Shape.rect(3.0, 2.0))
```

```output mojo
Shape.point() 0.0
Shape.circle(1.0) 3.14159
Shape.rect(2.0, 3.0) 6.0
True
False
```

```python
# src/basic/enums/shape.py
from dataclasses import dataclass


@dataclass
class Point:
    pass


@dataclass
class Circle:
    r: float


@dataclass
class Rect:
    w: float
    h: float


Shape = Point | Circle | Rect


def area(shape: Shape) -> float:
    match shape:
        case Point():
            return 0.0
        case Circle(r):
            return 3.14159 * r * r
        case Rect(w, h):
            return w * h


shapes: list[Shape] = [Point(), Circle(1.0), Rect(2.0, 3.0)]
for shape in shapes:
    print(shape, area(shape))
print(shapes[2] == Rect(2.0, 3.0))
print(shapes[2] == Rect(3.0, 2.0))
```

```output python
Point() 0.0
Circle(r=1.0) 3.14159
Rect(w=2.0, h=3.0) 6.0
True
False
```

:::

In this example,

1. `union Shape(...)` declares a union with three cases. The types in the parentheses after a case are its payload. `circle` carries one `Float64`, `rect` carries two, and `point` carries nothing, which is written with empty parentheses.
1. Each case works like a constructor, e.g., `Shape.rect(2.0, 3.0)` builds a rectangle. In the list literal, the type `List[Shape]` is known, so the short form `.rect(2.0, 3.0)` works.
1. In `area()`, the pattern `.rect(w, h)` matches the case `rect` and binds the two values of the payload to `w` and `h`. A case without a payload still needs its parentheses in the pattern, i.e., `.point()`.
1. `==` compares two shapes, which are equal when they are the same case and their payloads are equal. Thus, a 2-by-3 rectangle is not equal to a 3-by-2 rectangle.

When `area()` gets a circle, the `match` statement finds the case and takes out the radius. As in Chapter [Pattern matching](../basic/matching#list-patterns), a cell with a dashed border is a name, which takes any value:

```match
title: `area()` of the shape `.circle(1.0)`

self              | circle        | 1.0
case .point()     | point {.no}                                    => no: other case
case .circle(r)   | circle        | r = 1.0 {.name}                => yes: match
case .rect(w, h)  | rect          | w {.name}       | h {.name}    => skip: not tried
```

In Python, we need one class for each case, and the type `Point | Circle | Rect` to group them. A Python list can hold anything, so this type is only a hint for the reader and for a type checker. In Mojo, on the other hand, `Shape` is one real type, and the list can only hold shapes.

Since every `Shape` has the same size, whatever its case, the list keeps the three shapes next to each other on the heap, each with its payload and its tag. The following figure shows `shapes`, and Section [Layout of a union](#layout-of-a-union) shows the bytes. A Python list, on the other hand, holds pointers to three separate objects.

```values
title: the three values of `shapes` sit side by side on the heap

[stack]
shapes: List[Shape]
  pointer {#p} | capacity: 3 | length: 3

[heap]
{#e}
  [0]: Shape {cols=3} | [1]: Shape {cols=3} | [2]: Shape {cols=3}
  unused {cols=2} | tag: point | 1.0 | unused | tag: circle | 2.0 | 3.0 | tag: rect

p -> e
```

Note that the values in a payload have no names. The payload of `rect` is like a tuple `(Float64, Float64)`, not like a struct with the fields `w` and `h`. You give them names in the pattern, and the order is what matters. If you want named fields, define a struct and use it as the payload, e.g., `case rect(Rectangle)`.

::: background Why `enum` and `union` are two keywords

In Mojo v1.2.0, both kinds of types were declared with one construct, `__enum`, as Rust and Swift do with their `enum`. Mojo v1.3.0 split it into two keywords. The blog post [Mojo language design: the case for enum and union](https://www.modular.com/blog/mojo-language-design-the-case-for-enum-and-union) by Rolf Morel (December 2026) explains why, in five "contentions". The first one is in its title: "Enumerating names is not unioning over types". An enum lists names, while a union chooses between payloads of different types.

Two of the other contentions explain the parentheses that you saw above. With one construct, a case without a payload was written as a bare name, e.g., `Shape.point`, like a case of an enum. Adding a payload to another case could change the type quietly: "With a payload that can be copied implicitly, every use site keeps compiling, and nothing says that the type has changed." If the new payload cannot be copied implicitly, on the other hand, the type has to drop `ImplicitlyCopyable`, and this "breaks every bare name". In v1.3.0, the keyword decides the syntax for every case: "An `enum` case is a value and takes no parentheses. A `union` case is a constructor and always takes them". In the words of the post, "the use site should show the work". This is why a case without a payload is written `.point()` in a union.

The fourth contention, "Holding nothing is not holding no thing", is phrased like a riddle. The code in the post solves it: for a union case like `eof()`, "there is a payload, and it is the empty tuple", while for an enum case "there is no payload, and nowhere to put one". This is why a union has to declare whether it can be copied implicitly, while an enum always can. The fifth one says that the two kinds will grow in different directions, which is the topic of the box under Section [Enums have no values](#enums-have-no-values).

The post was also discussed on the [Modular forum](https://forum.modular.com/t/mojo-language-design-the-case-for-enum-and-union/3820), where a reader supported the split by "the principle of least surprise: an `enum` should represent an enumeration of named values, whereas a `union` should represent a choice between alternative types."

:::

### Change a union

A union is not frozen, and you can change it in two ways: change the payload of the current case, or replace the whole value with another case. See the following example:

```mojo
# src/basic/enums/shape_change.mojo
union Shape(Copyable, Writable):
    case point()
    case circle(Float64)
    case rect(Float64, Float64)

    def scale(mut self, factor: Float64):
        match self:
            case .point():
                pass
            case .circle(ref r):
                r *= factor
            case .rect(ref w, ref h):
                w *= factor
                h *= factor

    def has_no_corners(self) -> Bool:
        match self:
            case .point() | .circle(_):
                return True
            case _:
                return False


def main():
    var shape = Shape.rect(2.0, 3.0)
    shape.scale(2.0)
    print(shape, shape.has_no_corners())
    shape = .circle(0.5)
    print(shape, shape.has_no_corners())
```

```output mojo
Shape.rect(4.0, 6.0) False
Shape.circle(0.5) True
```

In this example,

1. In `scale()`, the keyword `ref` in `.circle(ref r)` binds `r` to the radius inside the shape, not to a copy, so changing `r` changes the shape. This works because `self` is declared `mut`, the same rule as for struct patterns (see Section [Mutability of bound names](../basic/matching#mutability-of-bound-names)).
1. In `has_no_corners()`, the pattern `.point() | .circle(_)` matches either case. `_` matches the radius without binding it. If you bind names in a `|` pattern, every alternative must bind the same names, e.g., `.circle(x) | .rect(x, _)`.
1. In `main()`, `shape = .circle(0.5)` replaces the rectangle with a circle. The old payload, the two `Float64` values, is destroyed, and the new payload is stored in its place. The variable keeps its type, `Shape`.

### Traits of a union

An enum gets many traits for free, but a union does not. Without a list of traits, a union is only `Movable` and `Deinitable`, i.e., it can be moved and destroyed, but it cannot be copied, compared, or printed. Let's see what happens if we forget the traits:

```mojo
# src/basic/enums/union_without_traits.mojo
# This code will not compile
union Token:
    case number(Int)
    case word(String)


def main():
    var a = Token.number(1)
    var b = a
    print(b)
```

```console
error: value of type 'Token' cannot be implicitly copied, it does not conform to 'ImplicitlyCopyable'
    var b = a
            ^
note: consider transferring the value with '^'
error: invalid call to 'print': an element of 'values' with type 'Token' does not conform to trait 'Writable'; either prove the conformance with 'conforms_to', or add conformance
    print(b)
    ~~~~~ ^
```

The fix is to list the traits, e.g., `union Token(Copyable, Writable):`. Then, you can use `b = a.copy()` for a copy, or `b = a^` to move it (see Chapter [Copy and move](../basic/copy)).

Note that you do not have to write `copy()`, `__eq__()`, or `write_to()` yourself. Mojo writes them for you, as long as every type in every payload conforms to the same trait. For example, `Shape` can be `Equatable` because `Float64` is `Equatable`. If a payload contains a type without `==`, Mojo cannot write `==` for the union. The declaration still compiles, but the first `==` on the union fails with the rather cryptic error `function instantiation failed`. In that case, you have to write `__eq__()` yourself.

### `Optional` behaves like a union

You have already used such a type many times: `Optional[T]`. It has two cases. `.some(value)` carries a value of type `T`, and `.none` carries nothing. That is why we can match it with `case .some(x):` and `case .none:` (see Section [Match an Optional](../basic/matching#match-an-optional)).

However, `Optional` is not declared with the keyword `union`. It is a struct in the standard library that behaves like a union. This is why `.none` is written without parentheses, while a case of a real union without a payload needs them, e.g., `.point()`. Moreover, the names `.some` and `.none` work only in patterns. You cannot create an `Optional` with them. For example, `Optional[Int].some(5)` gives the error `'Optional[Int]' value has no attribute 'some'`. Instead, you write `Optional(5)` or `None`, as before. We will see another difference in the memory layout below.

The square brackets mean that `Optional` works with many types of payload. You can write such a union yourself, too. See Section [Generic unions](../advanced/generic#generic-unions) in the advanced part.

## Exhaustiveness

When you match an enum or a union, Mojo knows all the cases. If a `match` statement misses one of them and has no `case _`, Mojo warns you and tells you which case is missing. If the function must return a value, you also get an error, because the function may reach its end without returning anything:

```mojo
# src/basic/enums/non_exhaustive_enum.mojo
# This code will not compile
enum Level(Writable):
    case low
    case medium
    case high


def describe(level: Level) -> String:
    match level:
        case .low:
            return "Take it easy."
        case .medium:
            return "Pay attention."


def main():
    print(describe(Level.high))
```

```console
warning: 'match' is not exhaustive; missing case for 'high'
    match level:
    ^
error: return expected at end of function with results
def describe(level: Level) -> String:
    ^
```

If we put the cases of the `match` statement under the values of the enum, we can see that no case covers `high`:

```match
title: this `match` is not exhaustive, because no case covers `high`

Level          | low        | medium        | high
case .low      | low {.yes}
case .medium   |            | medium {.yes}
(no case)      |            |               | high {.no}   => no: missing
```

This check is the main reason to use an enum instead of integers or strings. Imagine that we add a fourth level, `critical`, half a year later. Every `match` statement that does not handle the new case will give a warning, and we can fix them one by one. Python, on the other hand, does not check this when it runs your code. A type checker warns you by default only in some situations, e.g., if the function is declared to return a `str` and a missing case would return nothing. To check every `match`, you have to turn on an option, e.g., `exhaustive-match` in mypy or `reportMatchNotExhaustive` in Pyright.

Thus, think twice before you write `case _` in a `match` on an enum or a union. It is convenient, but it also catches the cases that you add later, and Mojo will no longer remind you of them. If you list all the cases instead, Mojo will warn you whenever a new case is not handled.

## Enums and unions as error types

In Chapter [Error handling and raises](../basic/errors.md), our errors were of the built-in type `Error`, which is just a message. In this section, we write error types of our own. We start with a simple struct, and then use enums and unions for functions that can fail in several ways.

### A struct as the error type

To raise an error of your own type, you write the type after the keyword `raises` in the signature. Any struct can serve as an error type, and it is good practice to make it `Writable` so that the error can be printed. For example, the following `divide()` function raises a `DivisionByZero` error, which remembers the number that we tried to divide:

::: code-group

```mojo
# src/basic/enums/multiple_except_clauses.mojo
struct DivisionByZero(Writable):
    var dividend: Int

    def __init__(out self, dividend: Int):
        self.dividend = dividend


def divide(x: Int, y: Int) raises DivisionByZero -> Int:
    if y == 0:
        raise DivisionByZero(x)
    return x // y


def main():
    for text in ["5", "0", "five"]:
        try:
            var y = Int(text)
            print("10 //", y, "=", divide(10, y))
        except DivisionByZero as e:
            print("Cannot divide", e.dividend, "by zero")
        except as e:
            print("Cannot convert", repr(text), "to an integer:", e)
```

```output mojo
10 // 5 = 2
Cannot divide 10 by zero
Cannot convert 'five' to an integer: String is not convertible to integer with base 10: 'five'
```

```python
# src/basic/enums/multiple_except_clauses.py
class DivisionByZero(Exception):
    def __init__(self, dividend: int):
        super().__init__(f"DivisionByZero(dividend={dividend})")
        self.dividend = dividend


def divide(x: int, y: int) -> int:
    if y == 0:
        raise DivisionByZero(x)
    return x // y


def main():
    for text in ["5", "0", "five"]:
        try:
            y = int(text)
            print("10 //", y, "=", divide(10, y))
        except DivisionByZero as e:
            print("Cannot divide", e.dividend, "by zero")
        except Exception as e:
            print("Cannot convert", repr(text), "to an integer:", e)


main()
```

```output python
10 // 5 = 2
Cannot divide 10 by zero
Cannot convert 'five' to an integer: invalid literal for int() with base 10: 'five'
```

:::

Let's go through the code:

1. The signature of `divide()` says `raises DivisionByZero`. This means that the function can raise an error of the type `DivisionByZero`, and nothing else. If you try to `raise Error("...")` inside it, you get the error `cannot implicitly convert 'Error' value to 'DivisionByZero'`.
1. Inside the clause `except DivisionByZero as e:`, `e` has the type `DivisionByZero`, so we can read its field `e.dividend`.
1. The function `Int()` raises the built-in `Error`, which is caught by the last clause. If you handle both types of errors with a single `except as e:`, `e` is also a built-in `Error`. You still see the message, but the fields are lost, and `e.dividend` does not compile.

### One error type with a kind

In Chapter [Error handling and raises](../basic/errors.md), we also saw that a Mojo function declares at most one error type in its signature, and that Mojo has no family of error classes such as Python's `ValueError` and its subclasses. Now that we know enums and unions, we can solve a common problem: a function that can fail in several ways, and a caller that wants to tell them apart.

Let's write a function `parse_age()` that reads an age from a string, and raises an error if this is not possible. It can fail in three ways: the text is empty, it is not a number, or the number is not a reasonable age. In Python, you would define a small family of exception classes, `EmptyAge`, `NotANumber`, and `OutOfRange`, all subclasses of `AgeError`. The caller would then catch each of them with its own `except` clause. In Mojo, `parse_age()` can declare only one error type, and structs cannot inherit from each other, so this does not work.

The usual solution in Mojo is one error type with a field that says which **kind** of error it is. The kind is an enum. The Mojo code and the Python equivalent are as follows:

::: code-group

```mojo
# src/basic/enums/raise_age_error.mojo
enum AgeErrorKind:
    case empty
    case not_a_number
    case out_of_range


struct AgeError(Writable):
    var kind: AgeErrorKind
    var message: String

    def __init__(out self, kind: AgeErrorKind, message: String):
        self.kind = kind
        self.message = message

    def write_to(self, mut writer: Some[Writer]):
        writer.write(self.message)


def parse_age(text: String) raises AgeError -> Int:
    if text.byte_length() == 0:
        raise AgeError(.empty, "the text is empty")
    var age: Int
    try:
        age = Int(text)
    except:
        raise AgeError(.not_a_number, "not a number: " + text)
    if age < 0 or age > 150:
        raise AgeError(.out_of_range, "out of range: " + text)
    return age


def main():
    for text in ["42", "", "forty", "200"]:
        try:
            print("Age:", parse_age(text))
        except AgeError as e:
            match e.kind:
                case .empty:
                    print("Please enter your age.")
                case .not_a_number | .out_of_range:
                    print("Invalid age:", e)
```

```output mojo
Age: 42
Please enter your age.
Invalid age: not a number: forty
Invalid age: out of range: 200
```

```python
# src/basic/enums/raise_age_error.py
class AgeError(ValueError):
    pass


class EmptyAge(AgeError):
    pass


class NotANumber(AgeError):
    pass


class OutOfRange(AgeError):
    pass


def parse_age(text: str) -> int:
    if len(text) == 0:
        raise EmptyAge("the text is empty")
    try:
        age = int(text)
    except ValueError:
        raise NotANumber(f"not a number: {text}")
    if age < 0 or age > 150:
        raise OutOfRange(f"out of range: {text}")
    return age


def main():
    for text in ["42", "", "forty", "200"]:
        try:
            print("Age:", parse_age(text))
        except EmptyAge:
            print("Please enter your age.")
        except (NotANumber, OutOfRange) as e:
            print("Invalid age:", e)


main()
```

```output python
Age: 42
Please enter your age.
Invalid age: not a number: forty
Invalid age: out of range: 200
```

:::

Let's go through the Mojo code:

1. The enum `AgeErrorKind` lists the three kinds of errors.
1. The struct `AgeError` is the only error type of `parse_age()`. It has two fields: the kind, and a message for humans. Its method `write_to()` writes only the message, so that `print(e)` shows readable text. We need this method anyway: `AgeErrorKind` is not `Writable` (see Section [Traits of an enum](#traits-of-an-enum)), so without our own `write_to()`, `print(e)` would not compile.
1. In `raise AgeError(.empty, "the text is empty")`, the first argument must be an `AgeErrorKind`, so we can write the short form `.empty` instead of `AgeErrorKind.empty`.
1. `Int(text)` raises the built-in `Error` if the text is not a number. We catch it with `except:`, which catches any error without giving it a name, and raise an `AgeError` of the kind `.not_a_number` instead. Without the inner `try`, the code would not compile: `parse_age()` may only raise an `AgeError`, so Mojo reports `cannot implicitly convert 'Error' value to 'AgeError'`.
1. In `main()`, the clause `except AgeError as e:` catches the error. We `match` on `e.kind` to handle each kind, and `|` lets two kinds share one branch.

Note that you cannot write `except AgeError.empty:` to catch only one kind. An `except` clause picks an error by its type, and all the kinds have the same type. Instead, you catch the type and match on the kind. If the `match` leaves out a kind, for example `.out_of_range`, Mojo warns you: `'match' is not exhaustive; missing case for 'out_of_range'`. However, this is only a warning: the program still runs, and an error of the missing kind is then ignored without a word. Thus, either handle every kind, or end with `case _:` and write `raise` in it to pass on the errors that you cannot handle.

In the Python code, the kind of an error is its class, and each `except` clause picks the classes that it handles. Since `AgeError` is a subclass of `ValueError`, a caller can also catch all three kinds at once with `except AgeError:` or even `except ValueError:`. In Mojo, you get the same by catching `AgeError` and not looking at the kind. Note also that the standard library of Mojo uses the same design as our code: an `IOError` has a method `kind()`, which returns a kind such as `IOErrorKind.not_found`.

### Add context and keep the type

In Section [Raise an error in the `except` block](../basic/errors.md#raise-an-error-in-the-except-block) of Chapter [Error handling and raises](../basic/errors.md), we added context to an error by building a new `Error` from `String(e)`. This keeps only the text of the error. With our own error type, we can do better: build a new `AgeError` with the same kind and a longer message. Let's read a list of ages:

```mojo
# src/basic/enums/raise_age_error_with_context.mojo
enum AgeErrorKind:
    case empty
    case not_a_number
    case out_of_range


struct AgeError(Writable):
    var kind: AgeErrorKind
    var message: String

    def __init__(out self, kind: AgeErrorKind, message: String):
        self.kind = kind
        self.message = message

    def write_to(self, mut writer: Some[Writer]):
        writer.write(self.message)


def parse_age(text: String) raises AgeError -> Int:
    if text.byte_length() == 0:
        raise AgeError(.empty, "the text is empty")
    var age: Int
    try:
        age = Int(text)
    except:
        raise AgeError(.not_a_number, "not a number: " + text)
    if age < 0 or age > 150:
        raise AgeError(.out_of_range, "out of range: " + text)
    return age


def parse_ages(texts: List[String]) raises AgeError -> List[Int]:
    var ages = List[Int]()
    for i in range(len(texts)):
        try:
            ages.append(parse_age(texts[i]))
        except AgeError as e:
            raise AgeError(e.kind, "item " + String(i) + ": " + e.message)
    return ages^


def main():
    try:
        print(parse_ages(["42", "7", "forty"]))
    except AgeError as e:
        match e.kind:
            case .not_a_number:
                print("Invalid age:", e)
            case _:
                print("Something else went wrong:", e)
```

Running the code gives you:

```output mojo
Invalid age: item 2: not a number: forty
```

The function `parse_ages()` catches the error of `parse_age()`. It raises a new `AgeError` with the same kind `e.kind`, and with a message that says which item was wrong. Since `parse_ages()` declares `raises AgeError`, `main()` can still match on the kind of the error.

Note that the signature matters here. If you declare `parse_ages()` with plain `raises`, the code inside it still compiles. However, the `AgeError` is converted to the built-in `Error` when it leaves the function, and only its message survives. Then `e.kind` in `main()` gives you the error `'Error' value has no attribute 'kind'`.

### A union as the error type

An enum gives every kind the same fields. If the kinds need different data, a union fits better. Each case of the union carries its own payload: here, `.not_a_number` keeps the text, `.out_of_range` keeps the number, and `.empty` keeps nothing.

```mojo
# src/basic/enums/union_as_error_type.mojo
union AgeError(Writable):
    case empty()
    case not_a_number(String)
    case out_of_range(Int)


def parse_age(text: String) raises AgeError -> Int:
    if text.byte_length() == 0:
        raise AgeError.empty()
    var age: Int
    try:
        age = Int(text)
    except:
        raise AgeError.not_a_number(text)
    if age < 0 or age > 150:
        raise AgeError.out_of_range(age)
    return age


def main():
    for text in ["42", "", "forty", "200"]:
        try:
            print("Age:", parse_age(text))
        except AgeError as e:
            match e:
                case .empty():
                    print("Please enter your age.")
                case .not_a_number(t):
                    print("Not a number:", t)
                case .out_of_range(n):
                    print("Out of range:", n)
```

Running the code gives you:

```output mojo
Age: 42
Please enter your age.
Not a number: forty
Out of range: 200
```

There is no `message` field here, so `main()` reads the data from the payload of each case. If you print the error without writing your own `write_to()`, you get the name of the case and its payload, such as `AgeError.not_a_number(forty)`.

::: info Three ways to design error types

We have now seen three ways to design error types. Each of them fits a different situation:

| Design                       | Example                                                  | Good for                                                                                           | Weak point                                                                                                                                            |
| ---------------------------- | -------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| One struct for each kind     | `DivisionByZero`                                         | Functions that fail in only one way. The signature says exactly what can go wrong.                 | A function cannot raise two of them. If it calls functions with different error types and declares plain `raises`, their fields are lost.             |
| One struct with a kind field | `AgeError` with `AgeErrorKind`, `IOError`                | Functions that fail in several ways, or many functions that share one error type, as in a library. | The signature does not say which kinds can happen. All kinds carry the same fields.                                                                   |
| A union                      | `AgeError` with `.empty()`, `.not_a_number(String)`, ... | Kinds of errors that carry different data.                                                         | The signature does not say which kinds can happen. There is no field shared by all kinds, so adding context to the message means handling every case. |

If you write a library, note one more thing. When you add a kind to your error type in a later version, every `match` of your users that lists all the kinds gets a warning, and the new kind is ignored there. This is why a library often asks its users to end such a `match` with `case _:`.

:::

## Memory layout of enums and unions

You may wonder how Mojo stores a value that can be one of several cases. Let's measure the sizes in bytes with the function `size_of()`, together with some types that we already know for comparison. The Python code does the same with `sys.getsizeof()`:

::: code-group

```mojo
# src/basic/enums/enum_sizes.mojo
from std.sys import size_of


enum Weekday:
    case monday
    case tuesday
    case wednesday
    case thursday
    case friday
    case saturday
    case sunday


union Shape(Copyable):
    case point()
    case circle(Float64)
    case rect(Float64, Float64)


union Token(Copyable):
    case eof()
    case number(Int)
    case word(String)


def main():
    print("Weekday:                ", size_of[Weekday]())
    print("Shape:                  ", size_of[Shape]())
    print("Token:                  ", size_of[Token]())
    print("Int:                    ", size_of[Int]())
    print("Optional[Int]:          ", size_of[Optional[Int]]())
    print("Optional[Optional[Int]]:", size_of[Optional[Optional[Int]]]())
    print("Optional[Weekday]:      ", size_of[Optional[Weekday]]())
    print("String:                 ", size_of[String]())
    print("Optional[String]:       ", size_of[Optional[String]]())
    print("List[Int]:              ", size_of[List[Int]]())
    print("Optional[List[Int]]:    ", size_of[Optional[List[Int]]]())
```

```output mojo
Weekday:                 1
Shape:                   24
Token:                   32
Int:                     8
Optional[Int]:           16
Optional[Optional[Int]]: 24
Optional[Weekday]:       2
String:                  24
Optional[String]:        24
List[Int]:               24
Optional[List[Int]]:     24
```

```python
# src/basic/enums/enum_sizes.py
import sys
from enum import Enum, auto


class Weekday(Enum):
    MONDAY = auto()
    TUESDAY = auto()


print("Weekday.MONDAY:", sys.getsizeof(Weekday.MONDAY))
print("int 7:         ", sys.getsizeof(7))
print("None:          ", sys.getsizeof(None))
```

```output python
Weekday.MONDAY: 48
int 7:          28
None:           16
```

:::

The numbers may look a bit random at first. Let's go through them one by one.

::: info The layout may change

The release notes of Mojo v1.3.0 say that the layout of enums and unions is not stable yet. The numbers and the figures in this section are for Mojo v1.3.0 on a 64-bit machine. Your code should not depend on them, but they help you understand the cost of enums and unions.

:::

### Layout of an enum

An enum stores only one thing: the number of the current case, called the **tag** (or discriminant). The cases are numbered from 0 in the order of declaration, so `monday` is 0 and `friday` is 4. These numbers are internal, and as we have seen, you cannot get them with `Int()`.

```memory
title: An enum is a one-byte tag

[stack] `var today = Weekday.friday`
Field  | tag
Type   | UInt8
Value  | 4 {.hl}
Offset | 0
```

The tag is a `UInt8` if the enum has at most 256 cases, a `UInt16` if it has at most 65536 cases, and a `UInt32` beyond that. Thus, `Weekday` takes one byte, the same as a `Bool`.

In Python, on the other hand, every value is an object on the heap, and a variable holds an 8-byte reference to it (see Chapter [Variables](../basic/variables)). `Weekday.MONDAY` is an object of 48 bytes, plus a dictionary for its attributes. There is only one such object for each member, and all variables that hold `Weekday.MONDAY` point to it. This means that the memory does not grow with the number of variables, but every use of the value goes through a pointer.

### Layout of a union

A union stores the payload first, and the tag after it. The payload area is as large as the largest payload, because the same bytes must be able to hold any of the cases. For `Shape`, the largest payload is that of `rect`, two `Float64` values, i.e., 16 bytes. A circle only uses the first 8 bytes of them, and a point uses none. The tag is at byte 16.

```memory
title: The three cases of `Shape` in memory (24 bytes)

[block]
Offset              | 0 to 7  | 8 to 15  | 16      | 17 to 23
Part                | payload {cols=2}   | tag     | padding
`.point()`          | unused {cols=2}    | 0 {.hl} | unused
`.circle(1.0)`      | 1.0     | unused   | 1 {.hl} | unused
`.rect(2.0, 3.0)`   | 2.0     | 3.0      | 2 {.hl} | unused
```

You may ask: the payload takes 16 bytes and the tag one byte, so why is the size 24, not 17? The reason is **alignment**. A `Float64` should start at an address that is a multiple of 8. If we put several shapes next to each other, e.g., in a `List[Shape]`, the second shape would start at byte 17, and its radius would not be aligned. Thus, Mojo adds 7 bytes of padding at the end, so that the size is a multiple of 8. This is the same rule as for the fields of a struct (see Section [Memory layout of struct](../basic/structs#memory-layout-of-struct)).

`Token` follows the same rule. Its largest payload is a `String` of 24 bytes, the tag goes to byte 24, and the padding brings the size to 32. Note that the size of a union depends on its largest case. In other words, if one case carries a big payload, every value of the union pays for it, even a `Token.eof()`. If the memory matters to you, you can put the big payload on the heap behind a pointer, e.g., `word(OwnedPointer[String])`. Then the union stores only an 8-byte pointer for it, and `Token` shrinks from 32 to 16 bytes. Note that a `List` does not help here: like a `String`, it already takes 24 bytes for its pointer, length, and capacity.

### Layout of `Optional`

An `Optional[Int]` works like a union with two cases. It stores the integer in the first 8 bytes and a `Bool` tag at byte 8, which is 1 for `.some` and 0 for `.none`. With the padding, it takes 16 bytes, twice the size of an `Int`.

If you wrap it once more, `Optional[Optional[Int]]` gets a second tag after the first one, which, with its padding, adds another 8 bytes:

```memory
title: `Optional[Int]` and `Optional[Optional[Int]]` in memory

[block] `Optional[Int]` (16 bytes)
Offset           | 0 to 7  | 8       | 9 to 15
Part             | value   | tag     | padding
`.some(7)`       | 7       | 1 {.hl} | unused
`.none`          | unused  | 0 {.hl} | unused

[block] `Optional[Optional[Int]]` (24 bytes)
Offset             | 0 to 7  | 8       | 9 to 15 | 16      | 17 to 23
Part               | inner value | inner tag | padding | outer tag | padding
`.some(.some(7))`  | 7       | 1 {.hl} | unused  | 1 {.hl} | unused
`.some(.none)`     | unused  | 0 {.hl} | unused  | 1 {.hl} | unused
`.none`            | unused {cols=3}             | 0 {.hl} | unused
```

Now let's look at `Optional[String]` and `Optional[List[Int]]`. They take 24 bytes, the same as `String` and `List[Int]`, so there is no room for a tag. How does Mojo know whether the value is there?

The trick is called a **niche**. Some types have bit patterns that a real value can never have. For example, a `String` keeps some flags in the top bits of its capacity, and some combinations of these flags never occur in a real string. For such types, `Optional` stores `.none` as one of the impossible bit patterns, and needs no separate tag. An `Int`, on the other hand, can be any 64-bit number, so there is no impossible pattern, and `Optional[Int]` needs a tag. In Mojo v1.3.0, the standard library uses niches for types such as `String`, `List`, and `Pointer`, but not for enums or for `Optional` itself. That is why `Optional[Weekday]` takes 2 bytes, although a `Weekday` uses only 7 of the 256 values of its byte.

::: tip Optional in memory - Mojo vs Rust

Rust also uses niches, and more widely than Mojo. In Rust, `Option<Option<i64>>` takes 16 bytes, not 24, because the inner tag has 254 unused values and the outer `Option` can use one of them. Similarly, `Option<Weekday>` takes one byte. Mojo may catch up in the future, which is one more reason not to depend on the sizes above.

:::

::: background Who decides the layout?

The layout of a union was argued over at length in a [forum thread on the proposals for pattern matching and enums](https://forum.modular.com/t/pattern-matching-enum-proposals/3473) in October and November 2026, before Mojo v1.3.0 was released. The posts are discussions, not decisions, but they show the trade-off behind this section.

- Nick Smith argued that a union does not always need a tag. If a payload has impossible bit patterns, the tag can hide in them. In his examples, a union with a pointer that is never null shrinks from 32 bytes to 24, and one with integers that are never zero shrinks from 16 bytes to 12 ([post 64](https://forum.modular.com/t/pattern-matching-enum-proposals/3473/64)).
- Lukas measured the other side: in his benchmark, "storing the tag is about 20-40% faster in a hot loop" ([post 65](https://forum.modular.com/t/pattern-matching-enum-proposals/3473/65)). Nick answered that the slow part was the way `match` asks a union for its case, and that a new protocol for it made his version without a tag up to twice as fast ([post 71](https://forum.modular.com/t/pattern-matching-enum-proposals/3473/71)).
- Owen Hilyard proposed a compromise: "pattern matching is not allowed to make assumptions about the internal layout of the type nor that a tag as a distinct field necessarily exists" ([post 72](https://forum.modular.com/t/pattern-matching-enum-proposals/3473/72)). In other words, a type may choose its own layout, and `match` must still work.
- Chris Lattner looked ahead: "Swift has a plethora of bitstealing optimizations for ADTs; I'd expect Mojo to replicate and build on the same" ([post 78](https://forum.modular.com/t/pattern-matching-enum-proposals/3473/78)).

Lukas also stated the principle behind all this: "ABI and Layout optimizations in Mojo are intentionally pushed out of the compiler and up to the libraries" ([post 65](https://forum.modular.com/t/pattern-matching-enum-proposals/3473/65)). The niche of `Optional[String]` is a small example of it. `Optional` is a struct in the standard library, not a `union`, so the library decides how it stores `.none`.

:::

## Keywords `enum` and `union`

Since v1.3.0, `enum` and `union` are keywords. If your code uses them as names, e.g., a variable called `union` for the union of two sets, it no longer compiles:

```mojo
# src/basic/enums/keyword_as_name.mojo
# This code will not compile
from std.collections import Set


def main():
    var a: Set[Int] = {1, 2}
    var b: Set[Int] = {2, 3}
    var union = a.union(b)
    print(len(union))
```

```console
error: unexpected token in expression
    var union = a.union(b)
        ^
```

The error message is not very helpful. If you see it in old code, look for a variable, an argument, a field, or a function called `enum` or `union`, and rename it. Alternatively, you can write the name in backticks, e.g., ``var `union` = a.union(b)``. Note that a method can still have one of these names, which is why `a.union(b)` itself is fine.

::: warning Enums and unions - Mojo vs Python

- A Python `Enum` member has a value, e.g., `Weekday.FRIDAY.value` is `5`. A Mojo enum case has [no value](#enums-have-no-values).
- In a Python `case`, an enum member is written with the class name, `case Weekday.FRIDAY:`. In Mojo, it is written with a leading dot, `case .friday:`, and the type comes from the subject.
- Python has no built-in union with payloads. You use one class for each case, and `isinstance()` or class patterns to tell them apart. In Mojo, a [union](#define-a-union) is one type.
- Python does not check whether a `match` covers all cases. Mojo [does](#exhaustiveness), for enums and unions.

:::

## Exercises

If you forget a case in these exercises, the compiler will tell you, at least most of the time.

::: tip Exercise: the direction of a snake

In the well-known game, a snake moves up, down, left, or right. The player can change its direction, but the snake cannot turn back into its own body: if it moves up, the key "down" is ignored.

Define an enum `Direction` with a method `opposite()`, which returns the opposite direction. Then write a function `turn(current: Direction, wanted: Direction) -> Direction`, which returns the new direction of the snake.

:::

::: details Answer

```mojo
# src/basic/enums/direction_exercise.mojo
enum Direction(Writable):
    case up
    case down
    case left
    case right

    def opposite(self) -> Direction:
        match self:
            case .up: return .down
            case .down: return .up
            case .left: return .right
            case .right: return .left


def turn(current: Direction, wanted: Direction) -> Direction:
    if wanted == current.opposite():
        return current
    return wanted


def main():
    print(turn(.up, .left))
    print(turn(.up, .down))
```

```output mojo
Direction.left
Direction.up
```

Did you write `current.copy()` or add `Equatable` to the enum? Both are correct, but you do not need them: every enum can be compared and is copied implicitly (see Section [Traits of an enum](#traits-of-an-enum)).

:::

::: tip Exercise: one more shape

The union `Shape` now has all three methods of this chapter. Somebody has added a triangle with a base and a height, but has not changed the methods:

```mojo fails
# src/basic/enums/triangle_exercise_start.mojo
union Shape(Copyable, Writable):
    case point()
    case circle(Float64)
    case rect(Float64, Float64)
    case triangle(Float64, Float64)  # base and height

    def area(self) -> Float64:
        match self:
            case .point():
                return 0.0
            case .circle(r):
                return 3.14159 * r * r
            case .rect(w, h):
                return w * h

    def scale(mut self, factor: Float64):
        match self:
            case .point():
                pass
            case .circle(ref r):
                r *= factor
            case .rect(ref w, ref h):
                w *= factor
                h *= factor

    def has_no_corners(self) -> Bool:
        match self:
            case .point() | .circle(_):
                return True
            case _:
                return False


def main():
    var shape = Shape.triangle(4.0, 3.0)
    shape.scale(2.0)
    print(shape, shape.area(), shape.has_no_corners())
```

1. Before you run the program: what does the compiler say about each of the three methods?
1. Complete `area()`, which is `base * height / 2` for a triangle, and run the program. Are the base and the height twice as long after `scale(2.0)`?
1. Complete `scale()`. Why do you not have to change `has_no_corners()`?

:::

::: details Answer

This is what the compiler says about each method:

| Method             | The compiler gives                                                         | Why                                             |
| ------------------ | -------------------------------------------------------------------------- | ----------------------------------------------- |
| `area()`           | an error, `return expected at end of function with results`, and a warning | it has nothing to return for a triangle         |
| `scale()`          | only a warning, `missing case for 'triangle'`                              | it returns nothing, so doing nothing is allowed |
| `has_no_corners()` | nothing                                                                    | `case _` also catches the triangle              |

After you complete `area()`, the program runs and prints `Shape.triangle(4.0, 3.0) 6.0 False`. The triangle has not grown at all, because `scale()` has no case for it and does nothing. This is what the warning was about. The two new cases are:

```mojo norun nocheck
            # in `area()`
            case .triangle(base, height):
                return base * height / 2

            # in `scale()`
            case .triangle(ref base, ref height):
                base *= factor
                height *= factor
```

Now the program prints `Shape.triangle(8.0, 6.0) 24.0 False`. Both lengths are doubled, so the area is four times as large. The complete program is in the file `src/basic/enums/triangle_exercise.mojo`.

`has_no_corners()` returns `False` for a triangle, which is correct, but we were lucky. If the new case were an ellipse, `case _` would also return `False`, which is wrong, and the compiler would not warn you.

:::
