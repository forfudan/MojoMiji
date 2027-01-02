---
description: "Pattern matching with match and case in Mojo, compared with Python: list and struct patterns, Optional values, if case, guard, and exhaustive matches."
---

# Pattern matching

> Things are grouped by kind, and creatures are divided by herd.  
> -- *Yi-Jing (I Ching)*

In previous Chapter [Control flows](../basic/control#match-case-statement), we have seen the `match` statement as a cleaner way to write a long `if`-`elif` chain. The patterns there were simple: string literals such as `"hi"`, the wildcard `_`, and tuples of numbers such as `(0, y)`. However, this is only a small part of what `match` can do. Now that we know lists, dictionaries, structs, and error handling, it is time to look at the more powerful patterns.

The key idea of pattern matching is that **a pattern looks like the code that builds a value, but it takes the value apart**. For example, you build a list with `["add", "3", "4"]`, and you take it apart with the pattern `["add", a, b]`. When the value has the same shape as the pattern, two things happen at the same time: the case is selected, and the parts of the value are bound to the names in the pattern. We have already seen this idea in the tuple unpacking `var (x, y) = (10, 2)`. In this chapter, we will apply it to lists, optional values, structs, enums, and unions.

If you have used `match` in Python (available since Python 3.10), you will find most of this chapter familiar. The differences between Mojo and Python are marked in yellow or red boxes. If you have never used `match` in Python, do not worry. Nothing is assumed except the short section in Chapter Control flows.

This chapter will cover the following topics:

- [Pattern matching](#pattern-matching)
  - [List patterns](#list-patterns)
    - [Starred names](#starred-names)
    - [Unpacking a list](#unpacking-a-list)
  - [Optional values](#optional-values)
    - [Match an Optional](#match-an-optional)
    - [`if case` statement](#if-case-statement)
    - [`find()` returns an Optional](#find-returns-an-optional)
    - [`guard` statement](#guard-statement)
  - [Struct patterns](#struct-patterns)
    - [Mutability of bound names](#mutability-of-bound-names)
    - [`while case` statement](#while-case-statement)
  - [Enums and unions](#enums-and-unions)
  - [Exhaustive match](#exhaustive-match)
  - [Differences from Python](#differences-from-python)
  - [Exercises](#exercises)

## List patterns

In Chapter Control flows, we wrote a function `respond()` that gives a reply to a command such as `"hi"` or `"bye"`. It only understands single words. A real command, however, often comes with arguments, e.g., `greet Yuhao` or `add 3 4`. We can use the `split()` method to cut the command into a list of words, and then use **list patterns** to check the words. A list pattern checks two things at once: the number of items in the list, and the values of some of the items.

Let's upgrade the function `respond()` with list patterns:

::: code-group

```mojo
# src/basic/matching/respond_with_lists.mojo
def respond(command: String) raises -> String:
    match command.split():
        case []:
            return "Say something, master."
        case ["hi" | "hello" as greeting]:
            return String("Hello, master! (You said '", greeting, "'.)")
        case ["greet", name]:
            return String("Nice to meet you, ", name, "!")
        case ["add", a, b]:
            return String(a, " + ", b, " = ", Int(a) + Int(b))
        case _:
            return "I don't understand your command."


def main() raises:
    print(respond(""))
    print(respond("hello"))
    print(respond("greet Yuhao"))
    print(respond("add 3 4"))
    print(respond("add 1 2 3"))
```

```output mojo
Say something, master.
Hello, master! (You said 'hello'.)
Nice to meet you, Yuhao!
3 + 4 = 7
I don't understand your command.
```

```python
# src/basic/matching/respond_with_lists.py
def respond(command: str) -> str:
    match command.split():
        case []:
            return "Say something, master."
        case ["hi" | "hello" as greeting]:
            return f"Hello, master! (You said '{greeting}'.)"
        case ["greet", name]:
            return f"Nice to meet you, {name}!"
        case ["add", a, b]:
            return f"{a} + {b} = {int(a) + int(b)}"
        case _:
            return "I don't understand your command."


def main():
    print(respond(""))
    print(respond("hello"))
    print(respond("greet Yuhao"))
    print(respond("add 3 4"))
    print(respond("add 1 2 3"))


main()
```

```output python
Say something, master.
Hello, master! (You said 'hello'.)
Nice to meet you, Yuhao!
3 + 4 = 7
I don't understand your command.
```

:::

The Mojo code and the Python code are almost the same. Mojo tries the patterns one by one, from top to bottom, and takes the first one that fits. The following figure shows what happens to the command `add 3 4`. As in Chapter [Control flows](../basic/control#match-case-statement), a cell with a solid border must be equal to the word above it, while a cell with a dashed border takes any word:

```match
title: `respond("add 3 4")` tries the patterns from top to bottom

command.split()          | "add"                  | "3"              | "4"
case []                  |                                                                 => no: needs no words
case ["hi" \| "hello" as greeting] | "hi" or "hello" {.no}                                          => no: needs one word
case ["greet", name]     | "greet" {.no}          | name {.name}                          => no: needs two words
case ["add", a, b]       | "add"                  | a = "3" {.name}  | b = "4" {.name}    => yes: match
case _                   | anything {cols=3 .name}                                        => skip: not tried
```

Let's go through the patterns:

1. `[]` matches an empty list, i.e., the user typed nothing.
1. `["hi" | "hello" as greeting]` matches one word, which is either `"hi"` or `"hello"`. The keyword `as` gives the whole `"hi" | "hello"` part a name, so `greeting` holds the word that the user actually typed.
1. `["greet", name]` matches two words, where the first word is `"greet"`. The second word is bound to the name `name`.
1. `["add", a, b]` matches three words, where the first word is `"add"`. The function `Int()` converts a word into an integer. Since it raises an error if the word is not a number, `respond()` is marked with `raises` (see Chapter [Error handling and raises](../basic/errors)).
1. `_` matches anything else. For example, `add 1 2 3` has four words, so it does not match `["add", a, b]`, and it ends up here.

::: warning `case _` is needed for list patterns

You may think that `case []` and a pattern for "one or more items" together cover all possible lists, so the last `case _` is not needed. Unfortunately, Mojo does not think so. List patterns are never considered complete. If a function returns a value, you have to end the `match` statement with `case _`. Otherwise, the compiler warns `'match' is not exhaustive; add a '_' case` and then stops with the error `return expected at end of function with results`. We will come back to this in Section [Exhaustive match](#exhaustive-match).

:::

### Starred names

The function above does not understand `add 1 2 3`. It would be nice if it could add any number of numbers. For this purpose, we can use a **starred name**, such as `*numbers`, which collects all the remaining items of the list. There can be zero, one, or more of them. See the following example:

::: code-group

```mojo
# src/basic/matching/respond_with_rest.mojo
def respond(command: String) raises -> String:
    match command.split():
        case ["add", *numbers]:
            var total = 0
            for number in numbers:
                total += Int(number)
            return String("The sum is ", total, ".")
        case _:
            return "I don't understand your command."


def main() raises:
    print(respond("add 1 2 3 4"))
    print(respond("add 42"))
    print(respond("add"))
```

```output mojo
The sum is 10.
The sum is 42.
The sum is 0.
```

```python
# src/basic/matching/respond_with_rest.py
def respond(command: str) -> str:
    match command.split():
        case ["add", *numbers]:
            total = 0
            for number in numbers:
                total += int(number)
            return f"The sum is {total}."
        case _:
            return "I don't understand your command."


def main():
    print(respond("add 1 2 3 4"))
    print(respond("add 42"))
    print(respond("add"))


main()
```

```output python
The sum is 10.
The sum is 42.
The sum is 0.
```

:::

The pattern `["add", *numbers]` matches any list whose first word is `"add"`. Here is the command `add 1 2 3 4`, compared with the pattern `["add", a, b]` of the previous section and with this one:

```match
title: `*numbers` takes all the words that are left

command.split()          | "add"        | "1"          | "2"        | "3" | "4"
case ["add", a, b]       | "add" {.yes} | a {.name}    | b {.name}               => no: needs three words
case ["add", *numbers]   | "add"        | *numbers {cols=4 .name}                => yes: match
```

`numbers` holds the four words after `"add"`. For the command `add`, it holds nothing, and thus the sum is 0. A pattern can contain at most one starred name, but it can be at any position. For example, `[first, *middle, last]` is also a valid pattern.

---

There is one difference between Mojo and Python here. In Python, the starred name is a **new list**. In Mojo, however, it is a `Span`, i.e., a **view** of the original list, just like what you get from slicing a list (see Section [Index or slice a list](../basic/composite#index-or-slice-a-list)). No element is copied, so it is cheap. On the other hand, if you modify the elements through the view, the original list is also modified:

```mojo
# src/basic/matching/rest_is_a_view.mojo
def main():
    var numbers: List[Int] = [1, 2, 3]
    match numbers:
        case [_, *rest]:
            rest[0] = 100
        case _:
            pass
    print(numbers)
```

```output mojo
[1, 100, 3]
```

If you want an independent list, you can convert the view into a new list with `List(rest)`.

### Unpacking a list

A list pattern can also be used outside a `match` statement, in the same way as [tuple unpacking](../basic/collections#unpack-a-tuple). Python users know this as "extended unpacking". For example,

::: code-group

```mojo
# src/basic/matching/list_unpacking.mojo
def main() raises:
    var scores: List[Int] = [7, 9, 8, 10, 6]
    var [first, *middle, last] = scores
    print("first:", first)
    print("middle:", middle)
    print("last:", last)
```

```output mojo
first: 7
middle: [9, 8, 10]
last: 6
```

```python
# src/basic/matching/list_unpacking.py
def main():
    scores = [7, 9, 8, 10, 6]
    [first, *middle, last] = scores
    print("first:", first)
    print("middle:", middle)
    print("last:", last)


main()
```

```output python
first: 7
middle: [9, 8, 10]
last: 6
```

:::

You may notice that `main()` is marked with `raises` in the Mojo code. Why?

Recall that in Chapter Control flows, a tuple of a wrong length is a compile error, because the length of a tuple is part of its type. The length of a list, however, is only known when the program runs. Therefore, if the list does not fit the pattern, for example, `var [first, second] = scores` with five scores, Mojo can only find it out at runtime, and it raises an error:

```console
Unhandled exception caught during execution: list pattern does not match value length
```

Note that this only happens in the unpacking statement. In a `match` statement, a list of a wrong length is not an error. The case simply does not match, and Mojo goes on to the next case. The following table summarizes the two situations. Python behaves in the same way.

| A list of a wrong length in | Mojo                         | Python                       |
| --------------------------- | ---------------------------- | ---------------------------- |
| `var [a, b] = values`       | Raises an error              | Raises a `ValueError`        |
| `case [a, b]:`              | No match, try the next case  | No match, try the next case  |

## Optional values

Let's teach our assistant to remember people's ages. We can store the ages in a [dictionary](../basic/collections#dictionaries) of the type `Dict[String, Int]`. But what should `ages.get("Rust")` return if the assistant has never heard of Rust?

In Python, `dict.get()` returns either the value or `None`. This is very convenient. However, it is also a source of bugs. If you forget to check for `None`, your program may run well for months, and then one day stop with an error like `TypeError: '<' not supported between instances of 'NoneType' and 'int'`.

In Mojo, a variable of the type `Int` is always an integer. It can never be `None`. For the situations where "nothing" is a valid answer, Mojo provides a dedicated type, `Optional`. An `Optional[Int]` is either an integer or nothing. You can think of it as the [blind box](../basic/errors#result-is-a-blind-box) in Chapter Error handling and raises, with one difference: that box contains either a value or an error, while this box contains either a value or nothing. The method `Dict.get()` returns such a box, as we saw in Chapter [Data types - dict, set, tuple](../basic/collections#a-missing-key).

The following example shows how to create and use `Optional` values:

::: code-group

```mojo
# src/basic/matching/optional_basics.mojo
def main():
    var a: Optional[Int] = 5
    var b: Optional[Int] = None
    print(a, b)

    if a:
        print("a holds", a.value())
    if not b:
        print("b is empty")

    print(b.or_else(0))
```

```output mojo
5 None
a holds 5
b is empty
0
```

```python
# src/basic/matching/optional_basics.py
def main():
    a: int | None = 5
    b: int | None = None
    print(a, b)

    if a is not None:
        print("a holds", a)
    if b is None:
        print("b is empty")

    print(b if b is not None else 0)


main()
```

```output python
5 None
a holds 5
b is empty
0
```

:::

In this example,

1. `var a: Optional[Int] = 5` creates a box with the value `5`, and `var b: Optional[Int] = None` creates an empty box. When printed, an empty box is shown as `None`, just like in Python.
1. `if a:` checks whether the box contains a value.
1. `a.value()` takes the value out of the box.
1. `b.or_else(0)` takes the value out of the box, or returns `0` if the box is empty.

::: tip `if a:` - Mojo vs Python

In Mojo, `if a:` on an `Optional` only checks whether the box contains a value. A box containing `0` is not empty, so `if a:` is `True`. In Python, however, `if a:` is `False` for both `None` and `0`. This is a common source of bugs, and that is why the Python code above uses `is not None` explicitly.

:::

What if you call `.value()` on an empty box? The program will abort with the following message:

```console
ABORT: ...: `Optional.value()` called on empty `Optional`. Consider using `if optional:` ...
```

At least the message tells you how to fix the problem. But it would be even better if the compiler made sure that you never forget to check the box. This is where pattern matching comes in.

### Match an Optional

An `Optional` value has two possible shapes: `.some(value)`, a box that contains a value, and `.none`, an empty box. We can use them as patterns in a `match` statement. Let's write a function `how_old()` for our assistant:

::: code-group

```mojo
# src/basic/matching/optional_ages.mojo
def how_old(name: String, ages: Dict[String, Int]) -> String:
    match ages.get(name):
        case .some(age) if age < 18:
            return String(name, " is ", age, ". Too young for coffee.")
        case .some(age):
            return String(name, " is ", age, ".")
        case .none:
            return String("I don't know ", name, " yet.")


def main():
    var ages: Dict[String, Int] = {"Python": 35, "Mojo": 3}
    print(how_old("Python", ages))
    print(how_old("Mojo", ages))
    print(how_old("Rust", ages))
```

```output mojo
Python is 35.
Mojo is 3. Too young for coffee.
I don't know Rust yet.
```

```python
# src/basic/matching/optional_ages.py
def how_old(name: str, ages: dict[str, int]) -> str:
    match ages.get(name):
        case None:
            return f"I don't know {name} yet."
        case age if age < 18:
            return f"{name} is {age}. Too young for coffee."
        case age:
            return f"{name} is {age}."


def main():
    ages = {"Python": 35, "Mojo": 3}
    print(how_old("Python", ages))
    print(how_old("Mojo", ages))
    print(how_old("Rust", ages))


main()
```

```output python
Python is 35.
Mojo is 3. Too young for coffee.
I don't know Rust yet.
```

:::

The patterns work as follows:

- `.some(age)` matches a box that contains a value, and binds the value to the name `age`. That is to say, the pattern opens the box for you. You do not need to call `.value()`, and you cannot forget to check whether the box is empty.
- `.some(age) if age < 18` is a [conditional case](../basic/control#match-case-statement). If the condition is false, Mojo goes on to the next case.
- `.none` matches an empty box.

Let's see how Mojo finds the case for `"Python"`. The first pattern fits, but its condition is false:

```match
title: `how_old("Python", ages)` opens the box and finds 35

ages.get(name)                | some       | 35
case .some(age) if age < 18   | some {.yes} | age = 35 {.name .yes}   => no: 35 is not below 18
case .some(age)               | some       | age = 35 {.name}         => yes: match
case .none                    | none                                  => skip: not tried
```

The leading dot in `.some` and `.none` is a short form of `Optional[Int].some` and `Optional[Int].none`. Since Mojo already knows that `ages.get(name)` is of the type `Optional[Int]`, you do not have to write the type again.

Since `.some` and `.none` together cover all possible values of an `Optional`, the function `how_old()` does not need a `case _` at the end.

::: details Conditional case or `if` inside a case?

You may wonder why we need a conditional case at all. We could also put an `if` statement inside the case `.some(age)`:

```mojo
# src/basic/matching/optional_ages_if_inside.mojo
def how_old(name: String, ages: Dict[String, Int]) -> String:
    match ages.get(name):
        case .some(age):
            if age < 18:
                return String(name, " is ", age, ". Too young for coffee.")
            else:
                return String(name, " is ", age, ".")
        case .none:
            return String("I don't know ", name, " yet.")


def main():
    var ages: Dict[String, Int] = {"Python": 35, "Mojo": 3}
    print(how_old("Python", ages))
    print(how_old("Mojo", ages))
    print(how_old("Rust", ages))
```

```output mojo
Python is 35.
Mojo is 3. Too young for coffee.
I don't know Rust yet.
```

This version gives the same result. The two ways differ in what happens when the condition is false. In a conditional case, Mojo treats the case as not matched and goes on to try the next case. With an `if` statement inside a case, Mojo has already chosen this case, so the `else` branch has to handle the rest by itself.

This difference matters when patterns and conditions take turns. For example, let's sort a point on a plane into one of five groups. The function `classify()` uses conditional cases, while `classify_with_if()` does the same job with one case and an `if`-`elif` chain:

```mojo
# src/basic/matching/classify_point.mojo
def classify(point: Tuple[Int, Int]) -> String:
    match point:
        case (0, 0):
            return "at the origin"
        case (x, y) if x == y:
            return "on the diagonal"
        case (0, _) | (_, 0):
            return "on an axis"
        case (x, y) if x + y == 0:
            return "on the anti-diagonal"
        case _:
            return "somewhere else"


def classify_with_if(point: Tuple[Int, Int]) -> String:
    match point:
        case (x, y):
            if x == 0 and y == 0:
                return "at the origin"
            elif x == y:
                return "on the diagonal"
            elif x == 0 or y == 0:
                return "on an axis"
            elif x + y == 0:
                return "on the anti-diagonal"
            else:
                return "somewhere else"


def main():
    for point in [(0, 0), (2, 2), (0, 5), (3, -3), (1, 2)]:
        print(point, classify(point), "|", classify_with_if(point))
```

```output mojo
(0, 0) at the origin | at the origin
(2, 2) on the diagonal | on the diagonal
(0, 5) on an axis | on an axis
(3, -3) on the anti-diagonal | on the anti-diagonal
(1, 2) somewhere else | somewhere else
```

In `classify()`, the cases are checked from top to bottom, and each of them shows what the point looks like: `(0, 0)`, `(0, _) | (_, 0)`, or a pattern with a condition. In `classify_with_if()`, once Mojo enters the case `(x, y)`, it cannot come back to try another pattern, so the patterns `(0, 0)` and `(0, _) | (_, 0)` have to be translated into conditions. Moreover, the `match` statement has only one case left, so it is no better than a plain `if` statement.

Note also that a conditional case does not count when Mojo checks whether a `match` statement is exhaustive, because the compiler cannot know when the condition is true. For example, if we remove the plain case `.some(age)`, the one without a condition, from `how_old()` and return a default message after the `match` statement, the code still runs, but Mojo no longer considers `.some` handled:

```mojo
# src/basic/matching/conditional_case_not_exhaustive.mojo
def how_old(name: String, ages: Dict[String, Int]) -> String:
    match ages.get(name):
        case .some(age) if age < 18:
            return String(name, " is ", age, ". Too young for coffee.")
        case .none:
            return String("I don't know ", name, " yet.")
    return String(name, " is an adult.")


def main():
    var ages: Dict[String, Int] = {"Python": 35, "Mojo": 3}
    print(how_old("Python", ages))
    print(how_old("Mojo", ages))
```

```output mojo
Python is an adult.
Mojo is 3. Too young for coffee.
```

Python, who is 35, does not satisfy the condition `age < 18`, so no case matches, and Mojo goes on to the line after the `match` statement. When you compile the code, you will also get the following warning:

```console
warning: 'match' is not exhaustive; missing case for 'some'
    match ages.get(name):
    ^
```

Thus, as a rule of thumb, use conditional cases when patterns and conditions take turns, as in `classify()`. When several cases share one pattern and differ only in a long chain of conditions, an `if` statement inside one case is easier to read. For a short `match` statement like the one in `how_old()`, both ways are fine.

:::

---

Now let's compare the Mojo code with the Python code. In Python, the case `None` is put first, and this is not by accident. The pattern `age` in Python matches anything, including `None`. Thus, if you leave out `case None:`, the comparison `age < 18` fails with a `TypeError` for a name that is not in the dictionary, such as `"Rust"`. If you put the plain `case age:` before `case None:`, Python stops with a syntax error, because `case None:` can never be reached. In Mojo, the pattern `.some(age)` never matches an empty box, so the order of `.some` and `.none` does not matter.

::: warning `case None` does not work in Mojo

If you write `case None:` as in Python, Mojo will give the error `expression is not a valid match pattern; use '==' to compare against its value`. You should write `case .none:` instead.

:::

### `if case` statement

Sometimes, you only care about one pattern. Writing a full `match` statement with a `case _: pass` at the end is a bit verbose. In this case, you can use the `if case` statement:

::: code-group

```mojo
# src/basic/matching/if_case_ages.mojo
def main():
    var ages: Dict[String, Int] = {"Python": 35, "Mojo": 3}

    if case .some(age) = ages.get("Mojo"):
        print("Mojo is", age)
    else:
        print("I don't know Mojo yet.")
```

```output mojo
Mojo is 3
```

```python
# src/basic/matching/if_case_ages.py
def main():
    ages = {"Python": 35, "Mojo": 3}

    if (age := ages.get("Mojo")) is not None:
        print("Mojo is", age)
    else:
        print("I don't know Mojo yet.")


main()
```

```output python
Mojo is 3
```

:::

You can read `if case .some(age) = ages.get("Mojo"):` as "if the value has the shape `.some(age)`, then do the following". If it has, `age` is bound to the value inside the box, and you can use it in the block. You can also continue with `elif case`, `elif`, and `else`, just like a normal `if` statement.

Python does not have an `if case` statement. The closest thing is to combine the walrus operator `:=` with `is not None`, as shown in the Python code above.

### `find()` returns an Optional

`Dict.get()` is not the only method that returns a box. Another common one is the `find()` method of a string, which looks for a substring and gives its position. In Python, `str.find()` returns `-1` if the substring is not found. Since v1.3.0, Mojo's `find()` (and `rfind()`) returns an `Optional[Int]` instead: a box with the position if the substring is found, and an empty box otherwise. The `if case` statement is a natural way to use it:

::: code-group

```mojo
# src/basic/matching/find_optional.mojo
def main():
    var text = "Mojo is fast"

    if case .some(i) = text.find("fast"):
        print("'fast' starts at", i)

    if case .none = text.find("slow"):
        print("'slow' is not found")

    var pos = text.find("Mojo")
    print(pos, Bool(pos))
```

```output mojo
'fast' starts at 8
'slow' is not found
0 True
```

```python
# src/basic/matching/find_optional.py
def main():
    text = "Mojo is fast"

    if (i := text.find("fast")) != -1:
        print("'fast' starts at", i)

    if text.find("slow") == -1:
        print("'slow' is not found")

    pos = text.find("Mojo")
    print(pos, bool(pos))


main()
```

```output python
'fast' starts at 8
'slow' is not found
0 False
```

:::

In this example, `if case .some(i) = text.find("fast"):` runs its block only when "fast" is found, and binds the position to `i`. On the other hand, `if case .none = text.find("slow"):` runs its block only when "slow" is not found.

The last line shows a difference between the two languages. "Mojo" is found at the very beginning of the text, so the position is `0`. In Python, `bool(0)` is `False`, which is why Python programmers learn to compare the result with `-1`. In Mojo, however, the result is a box that contains `0`, and a box that is not empty is always true, as we have seen in the tip `if a:` - Mojo vs Python above.

::: warning `find()` and `-1` - Mojo vs Python

Do not compare the result of `find()` with `-1` in Mojo. The code `text.find("slow") == -1` still compiles without any warning, but it does not do what it does in Python. Mojo quietly turns `-1` into a box that contains `-1`, and `find()` never returns such a box, because a position cannot be negative. Thus, `== -1` is always false and `!= -1` is always true, whether the substring is found or not. Use `if case .some(i) = ...` or `if case .none = ...` instead. See also Section [String indexing and slicing](../basic/string#string-indexing-and-slicing) of Chapter Data type - string.

:::

### `guard` statement

The `if case` statement works well for one box. With two boxes, however, the code starts to drift to the right. Let's ask our assistant how much older one person is than another:

```mojo
# src/basic/matching/if_case_age_gap.mojo
def age_gap(a: String, b: String, ages: Dict[String, Int]) -> String:
    if case .some(age_a) = ages.get(a):
        if case .some(age_b) = ages.get(b):
            return String(a, " is ", age_a - age_b, " years older than ", b, ".")
        else:
            return String("I don't know ", b, " yet.")
    else:
        return String("I don't know ", a, " yet.")


def main():
    var ages: Dict[String, Int] = {"Python": 35, "Mojo": 3}
    print(age_gap("Python", "Mojo", ages))
    print(age_gap("Python", "Rust", ages))
```

The line that does the real work, i.e., the one that computes `age_a - age_b`, is buried two levels deep, and each `else` is far away from the `if case` that it belongs to. With three or four boxes, the code becomes a staircase.

Since v1.3.0, Mojo provides the **`guard` statement** for this situation. It checks a condition or a pattern. If the check fails, it runs its `else` block, which must leave the current block, e.g., with `return`, `break`, `continue`, or `raise`. If the check succeeds, the `else` block is skipped, and the names bound by the pattern stay available for the rest of the block. Let's rewrite the function with the `guard` statement and compare it with Python:

::: code-group

```mojo
# src/basic/matching/guard_age_gap.mojo
def age_gap(a: String, b: String, ages: Dict[String, Int]) -> String:
    guard a != b else:
        return "That is the same person."
    guard case .some(age_a) = ages.get(a) else:
        return String("I don't know ", a, " yet.")
    guard case .some(age_b) = ages.get(b) else:
        return String("I don't know ", b, " yet.")
    return String(a, " is ", age_a - age_b, " years older than ", b, ".")


def main():
    var ages: Dict[String, Int] = {"Python": 35, "Mojo": 3}
    print(age_gap("Python", "Mojo", ages))
    print(age_gap("Mojo", "Mojo", ages))
    print(age_gap("Python", "Rust", ages))
```

```output mojo
Python is 32 years older than Mojo.
That is the same person.
I don't know Rust yet.
```

```python
# src/basic/matching/guard_age_gap.py
def age_gap(a: str, b: str, ages: dict[str, int]) -> str:
    if a == b:
        return "That is the same person."
    if (age_a := ages.get(a)) is None:
        return f"I don't know {a} yet."
    if (age_b := ages.get(b)) is None:
        return f"I don't know {b} yet."
    return f"{a} is {age_a - age_b} years older than {b}."


def main():
    ages = {"Python": 35, "Mojo": 3}
    print(age_gap("Python", "Mojo", ages))
    print(age_gap("Mojo", "Mojo", ages))
    print(age_gap("Python", "Rust", ages))


main()
```

```output python
Python is 32 years older than Mojo.
That is the same person.
I don't know Rust yet.
```

:::

In this example,

1. `guard a != b else:` is the Boolean form.
1. `guard case .some(age_a) = ages.get(a) else:` is the pattern form. You can read it as "the value must have the shape `.some(age_a)`, or else return".
1. The last line uses both `age_a` and `age_b`, without any extra indentation.

The normal path goes straight down, and each check that fails leaves to the side:

```flow
title: the three `guard` statements in `age_gap()`

`a != b` {#same}                      | return {#r1 .no}
                                      | "That is the same person."
`.some(age_a) = ages.get(a)` {#first} | return {#r2 .no}
                                      | "I don't know ... yet."
`.some(age_b) = ages.get(b)` {#second} | return {#r3 .no}
                                      | "I don't know ... yet."
return {#last .yes} |
  both `age_a` and `age_b` can be used

same -> r1 {.no} : false
first -> r2 {.no} : .none
second -> r3 {.no} : .none
same -> first {.yes} : true
first -> second {.yes} : `age_a` is bound
second -> last {.yes} : `age_b` is bound
```

Note the difference from the `if case` statement. The names bound by `if case` can only be used inside its block, while the names bound by `guard case` can be used after it, until the end of the block that contains it. In other words, the `guard` statement turns "if it matches, do this" into "it must match, otherwise leave".

::: details Example: names bound by `if case` and by `guard case`

Let's write a short version of `how_old()` that looks into one box. With `if case`, it is tempting to check the box, leave when it is empty, and use the name afterwards:

```mojo
# src/basic/matching/if_case_scope.mojo
# This code will not compile
def how_old(name: String, ages: Dict[String, Int]) -> String:
    if case .some(age) = ages.get(name):
        pass
    else:
        return String("I don't know ", name, " yet.")
    return String(name, " is ", age, ".")


def main():
    var ages: Dict[String, Int] = {"Python": 35, "Mojo": 3}
    print(how_old("Mojo", ages))
    print(how_old("Rust", ages))
```

```console
error: use of unknown declaration 'age'; did you mean 'ages'?
    return String(name, " is ", age, ".")
                                ^~~
```

Even though the `else` block leaves, the name `age` belongs to the block of `if case`, and it is gone after that block. With the `guard` statement, the same idea works:

```mojo
# src/basic/matching/guard_case_scope.mojo
def how_old(name: String, ages: Dict[String, Int]) -> String:
    guard case .some(age) = ages.get(name) else:
        return String("I don't know ", name, " yet.")
    return String(name, " is ", age, ".")


def main():
    var ages: Dict[String, Int] = {"Python": 35, "Mojo": 3}
    print(how_old("Mojo", ages))
    print(how_old("Rust", ages))
```

```output mojo
Mojo is 3.
I don't know Rust yet.
```

:::

What about the Boolean form? `guard a != b else: return ...` does the same as `if a == b: return ...`, an ordinary `if` statement with the condition reversed. The difference is that the `guard` statement makes a promise: the compiler checks that its `else` block leaves, so every line after `guard a != b` can rely on `a != b` being true. The block of an `if` statement may or may not leave, and you have to read it to find out. Thus, the Boolean form is a matter of taste, while the pattern form gives you something that `if case` cannot: names that stay bound after the check.

Python does not have a `guard` statement. The usual way in Python is to return early with `if ... is None:`, as shown in the Python code above. Since the walrus operator `:=` binds `age_a` in the whole function, it is still available after the `if`. The `guard` statement in Mojo does the same thing, but the compiler also checks that the `else` block really leaves.

---

You may wonder what happens if the `else` block does not leave. In that case, the code after the `guard` statement could run without the names being bound, so Mojo refuses to compile it:

```mojo
# src/basic/matching/guard_falls_through.mojo
# This code will not compile
def how_old(name: String, ages: Dict[String, Int]) -> String:
    guard case .some(age) = ages.get(name) else:
        print("I don't know", name, "yet.")
    return String(name, " is ", age, ".")


def main():
    var ages: Dict[String, Int] = {"Python": 35, "Mojo": 3}
    print(how_old("Rust", ages))
```

```console
error: guard 'else' block must not fall through
    guard case .some(age) = ages.get(name) else:
    ^
```

To fix it, end the `else` block with a statement that leaves the function, e.g., `return String("I don't know ", name, " yet.")`.

When the `else` block has only one statement, you can write the whole `guard` statement on one line, e.g., `guard i % 2 == 1 else: continue`, as we have seen in Section [`continue` keyword](../basic/control#continue-keyword) of Chapter Control flows. There is also a `comptime guard`, which checks a condition at compile time, in the same way as `comptime if` (see Section [`comptime if`](../advanced/comptime#comptime-if) of Chapter Compile-time programming).

::: info The `guard` statement vs a conditional case

Do not confuse the `guard` statement with a conditional case, i.e., a case with an `if` condition after its pattern, such as `case .some(age) if age < 18:` in Section [Match an Optional](#match-an-optional). If the condition of a conditional case is false, Mojo tries the next case. If the check of a `guard` statement fails, Mojo runs its `else` block, which must leave. In other words, a conditional case decides whether that case is selected, while the `guard` statement decides whether the rest of the block runs. Python and Rust call the condition of a conditional case a "guard", so keep this difference in mind when you read their documentation.

Note also that the `guard` statement takes either a condition or a pattern, but not both (a form with semicolons exists, but it is deprecated; see the box "Why `guard case`, and not `unless`" below). For example, `guard case .some(age) = ages.get(name) if age > 0 else:` gives the error `unexpected token in expression`. To check both, use two `guard` statements, one after the other.

:::

::: info The `guard` statement in other languages

If you know Rust, `guard case` is close to Rust's `let ... else`, e.g., `let Some(age) = ages.get(name) else { return ... };`. If you know Swift, it has a statement with the same name and the same rule: the `else` block of Swift's `guard` must leave the scope.

:::

::: background Why `guard case`, and not `unless`

The `guard` statement comes from the design document [Mojo Pattern Matching](https://github.com/modular/modular/blob/main/Mojo/proposals/pattern-matching.md) (August 2026). It takes Python's `match` as "a baseline for the core syntax and semantics" and adds ideas from Rust and Swift. The document also lists the spellings it turned down for the `guard` statement:

- `unless`, "as is seen in other languages". It was turned down because `guard` "isn't a general purpose 'inverted if' statement": its `else` block must leave. "This is the root of the name `guard`: it guards the logic below it with the condition."
- `var .some(value) = ... else:`, like Rust's `let ... else`. This avoids a new keyword, but "it breaks with consistency across Python, where all statements (if, while, with, etc) start with a strong keyword", and it makes a pattern that can fail look like an ordinary assignment.
- `guard .some(value) = ...` without `case`. The compiler could parse this, but `case` is kept for "consistency with `if` and `match` statements".

The document also explains why you cannot put an `if` condition after the pattern, as in `guard case .some(age) = ages.get(name) if age > 0 else:`. For `if case`, it turned this down because "repeating `if` within a single condition is visually awkward", and proposed clauses separated by semicolons for both `if` and `guard` instead, e.g., `guard case .some(age) = ages.get(name); age > 0 else:`. This form came to the nightly builds in November 2026, but it was deprecated two weeks later. The [commit](https://github.com/modular/modular/commit/a0cd4ad50a6e91403925dbd6913cd6bb25d2f85c) says that "the mojo design team wants to take time to review this and not rush it for the December release", and that "these may come back". Mojo v1.3.0 still accepts the form, but it warns that "semicolon-separated clauses in 'if' and 'guard' statements are deprecated". Until the design is settled, use two `guard` statements, one after the other.

:::

## Struct patterns

Our assistant now needs to manage a to-do list. Each item of the list is a task, which has a title, and two flags indicating whether it is urgent and whether it is done. We define a struct `Task` for it. In Python, a dataclass is the natural choice:

::: code-group

```mojo
struct Task(Copyable, Writable):
    var title: String
    var urgent: Bool
    var done: Bool

    def __init__(out self, title: String, urgent: Bool = False, done: Bool = False):
        self.title = title
        self.urgent = urgent
        self.done = done
```

```python
from dataclasses import dataclass


@dataclass
class Task:
    title: str
    urgent: bool = False
    done: bool = False
```

:::

`Task` is `Copyable`, so that we can loop over a list of tasks, and `Writable`, so that we can print it (see Section [A list of structs](../basic/structs#a-list-of-structs) of Chapter Structs). Since it does not define a `write_to()` method, it is printed in the default way, e.g., `Task(title=buy milk, urgent=False, done=False)`. We write the `__init__()` method ourselves, because two fields have default values.

A **struct pattern** looks like a call to the constructor with keyword arguments, e.g., `Task(done=True)`. It matches a struct if every field that you name in the pattern matches the pattern after the `=` sign. The fields that you do not name can be anything. Let's see an example:

::: code-group

```mojo
# src/basic/matching/task_patterns.mojo
def describe(task: Task) -> String:
    match task:
        case Task(done=True):
            return String("Done: ", task.title)
        case Task(title="feed the cat"):
            return "Feed the cat. Now."
        case Task(title=title, urgent=True):
            return String("Urgent: ", title)
        case Task(title=title):
            return String("Later: ", title)


def main():
    var todo: List[Task] = [
        Task("buy milk"),
        Task("feed the cat"),
        Task("write a chapter", urgent=True),
        Task("pay rent", urgent=True, done=True),
    ]
    for task in todo:
        print(describe(task))
```

```output mojo
Later: buy milk
Feed the cat. Now.
Urgent: write a chapter
Done: pay rent
```

```python
# src/basic/matching/task_patterns.py
def describe(task: Task) -> str:
    match task:
        case Task(done=True):
            return f"Done: {task.title}"
        case Task(title="feed the cat"):
            return "Feed the cat. Now."
        case Task(title=title, urgent=True):
            return f"Urgent: {title}"
        case Task(title=title):
            return f"Later: {title}"


def main():
    todo = [
        Task("buy milk"),
        Task("feed the cat"),
        Task("write a chapter", urgent=True),
        Task("pay rent", urgent=True, done=True),
    ]
    for task in todo:
        print(describe(task))


main()
```

```output python
Later: buy milk
Feed the cat. Now.
Urgent: write a chapter
Done: pay rent
```

:::

Let's see how the third task goes through the patterns. Mojo only looks at the fields that are written in the pattern. The other fields are marked with a gray `any`:

```match
title: `describe()` with the task "write a chapter"

name                                  | title                 | urgent      | done
task                                  | "write a chapter"     | True        | False
case Task(done=True)                  | any {.any}            | any {.any}  | True {.no}   => no: not done
case Task(title="feed the cat")       | "feed the cat" {.no}  | any {.any}  | any {.any}   => no: other title
case Task(title=title, urgent=True)   | title {.name}         | True        | any {.any}   => yes: match
case Task(title=title)                | title {.name}         | any {.any}  | any {.any}   => skip: not tried
```

In the function `describe()`,

1. `Task(done=True)` matches any task that is done.
1. `Task(title="feed the cat")` matches a task with this particular title.
1. `Task(title=title, urgent=True)` checks one field and binds another. You can read `title=title` from left to right: the field `title` is bound to a new name, which also happens to be `title`. You can also write `Task(title=t, urgent=True)` and then use `t` in the block.
1. `Task(title=title)` binds the title of any other task. Since it does not check any value, it matches all tasks, and thus `describe()` does not need a `case _` at the end.

::: warning Struct patterns - Mojo vs Python

In Python, a dataclass automatically supports positional patterns, so `case Task("buy milk"):` works. Mojo does not support positional patterns. If you write `case Task("buy milk"):`, you will get the error `struct patterns do not support positional or unpacked arguments`. You always have to name the fields.

Moreover, a class pattern in Python first checks whether the value is an instance of the class, i.e., `isinstance(task, Task)`. Mojo does not need such a check, because the type of the value is already known at compile time.

:::

### Mutability of bound names

By default, the names bound in a pattern are read-only. If you try to modify one of them, the compiler will stop you:

```mojo fails
# src/basic/matching/names_read_only.mojo
# This code will not compile
match todo[0]:
    case Task(done=done):
        done = True  # error: expression must be mutable in assignment
```

This should remind you of the arguments of a function, which are also read-only by default (see Section [Keyword `imm`](../basic/modifiers#keyword-imm)). Similar to the arguments, you can put a keyword before a name in a pattern to change its mutability. The following table compares them:

| In a pattern | Similar to the argument          | Meaning                                                                                   |
| ------------ | -------------------------------- | ----------------------------------------------------------------------------------------- |
| `done`       | `imm` (default)                  | A read-only reference to that part of the value                                           |
| `var done`   | `var`                            | A copy of that part. Changes only affect the copy.                                        |
| `ref done`   | `mut` (if the value is mutable)  | A reference. If the value is mutable, changes are written back to the original.           |

Let's see how `var` and `ref` work:

```mojo
# src/basic/matching/names_var_and_ref.mojo
def main():
    var todo: List[Task] = [Task("buy milk"), Task("feed the cat")]

    match todo[0]:
        case Task(title=var title):
            title += " and eggs"
            print("Copy:", title)
    print("List:", todo[0].title)

    match todo[1]:
        case Task(done=ref done):
            done = True
    print(todo[1])
```

```output mojo
Copy: buy milk and eggs
List: buy milk
Task(title=feed the cat, urgent=False, done=True)
```

In the first `match` statement, `var title` is a copy of the title. We change the copy, but the title of the task in the list is still "buy milk". In the second `match` statement, `ref done` is a mutable reference to the field `done` of the second task, so setting it to `True` modifies the task in the list.

Python does not have this feature. In Python, `done = True` in a case block simply binds the local name `done` to `True`. The task itself is not touched. To modify the task, you have to write `task.done = True`.

Note that the starred name in Section [Starred names](#starred-names) is a bit special. The name `rest` itself is read-only, i.e., you cannot make it refer to another list. But it is a view, and modifying the elements through a view modifies the original list.

::: info Why can `ref` modify the value here?

In Chapter [Functions - `imm`, `mut`, and `var`](../basic/modifiers#two-notes-on-references), we saw in a box that a `ref` argument on its own is read-only, just like `imm`. This is because a function does not know where its argument comes from. A pattern, however, does know: the value is right there after the keyword `match`. In the example above, Mojo sees that `todo[1]` belongs to a mutable variable, so the `ref` name is also mutable. If you match a value that is not mutable, e.g., an `imm` argument, the `ref` name is read-only, too.

:::

### `while case` statement

The `if case` statement has a sibling, the `while case` statement. It repeats the block as long as the value matches the pattern. Our assistant can use it to work through the to-do list, from the last task to the first:

::: code-group

```mojo
# src/basic/matching/while_case_todo.mojo
def main():
    var todo: List[Task] = [
        Task("buy milk"),
        Task("feed the cat"),
        Task("write a chapter"),
    ]

    while case [*_, last] = todo:
        print("Doing:", last.title)
        _ = todo.pop()
    print("Nothing left to do.")
```

```output mojo
Doing: write a chapter
Doing: feed the cat
Doing: buy milk
Nothing left to do.
```

```python
# src/basic/matching/while_case_todo.py
def main():
    todo = [
        Task("buy milk"),
        Task("feed the cat"),
        Task("write a chapter"),
    ]

    while todo:
        last = todo[-1]
        print("Doing:", last.title)
        todo.pop()
    print("Nothing left to do.")


main()
```

```output python
Doing: write a chapter
Doing: feed the cat
Doing: buy milk
Nothing left to do.
```

:::

The pattern `[*_, last]` matches any list with at least one item, and binds the last item to `last`. When the list becomes empty, the pattern no longer matches, and the loop ends. The line `_ = todo.pop()` removes the last task from the list and discards it. Of course, `while len(todo) > 0:` would also work. The `while case` statement just gives you `last` for free.

---

Note that the order of the two lines in the loop matters. The name `last` is a reference to an item in the list. If you call `todo.pop()` before you use `last`, the item that `last` refers to is already removed. Mojo detects this and refuses to compile the code:

```console
error: use of invalidated interior reference 'todo["element"]'
        print("Doing:", last.title)
                        ^
note: origin was invalidated here
        _ = todo.pop()
                    ^
```

In plain words, the error says that `last` refers to something inside `todo`, and `pop()` has removed it. In Python, the order does not matter, because `last` keeps the popped task alive. In Mojo, the compiler catches the mistake before it becomes a bug.

## Enums and unions

So far, we have matched values of built-in types, such as lists and `Optional`, and values of our own structs. Since v1.3.0, Mojo lets us define two new kinds of types that are made for pattern matching. An **enum** is a type whose value is one of a fixed set of named cases, e.g., the size of a drink is either small or large. A **union** is similar, but each case can carry its own data, called the **payload**, e.g., a drink can be a coffee of a certain size, a tea with a number of sugar cubes, or just water. Our assistant now takes drink orders:

```mojo
# src/basic/matching/drink_orders.mojo
enum Size:
    case small
    case large


union Drink:
    case coffee(Size)
    case tea(Int)
    case water()


def describe(drink: Drink) -> String:
    match drink:
        case .coffee(.small):
            return "a small coffee"
        case .coffee(_):
            return "a large coffee"
        case .tea(sugar):
            return String("a tea with ", sugar, " sugar cubes")
        case .water():
            return "a glass of water"


def main():
    print(describe(Drink.coffee(.small)))
    print(describe(.coffee(.large)))
    print(describe(.tea(2)))
    print(describe(.water()))
```

```output mojo
a small coffee
a large coffee
a tea with 2 sugar cubes
a glass of water
```

In this example, `.coffee(.small)` is a nested pattern: it matches the union case `coffee`, and then the enum case `small` inside its payload. The pattern `.tea(sugar)` binds the payload of `tea` to the name `sugar`, in the same way as `.some(age)` does for an `Optional` (see Section [Match an Optional](#match-an-optional)). Note that Mojo v1.3.0 does not look into nested patterns when it checks whether a `match` statement is exhaustive. If we wrote `.coffee(.large)` instead of `.coffee(_)`, Mojo would report the case `coffee` as missing, although both sizes are handled, and the code would not compile.

How to define enums and unions, how they compare with Python's `enum.Enum` and dataclasses, and how they are laid out in memory are discussed in Chapter [Enums and unions](../basic/enums).

## Exhaustive match

Let's start with a small puzzle in Python. What does the following code print?

```python
def size(items: list[int]) -> str:
    match items:
        case []:
            return "empty"
        case [_]:
            return "one item"
        case [_, _]:
            return "two items"


print(size([1, 2, 3]))
```

The answer is: it prints `None`. Since no case matches the list `[1, 2, 3]`, the function reaches its end and returns `None`, even though the return type is declared as `str`. Python does not complain. Only a type checker, such as mypy, would warn you, and only if you run it.

The same function in Mojo does not compile. Mojo warns `'match' is not exhaustive; add a '_' case`, and then gives the error `return expected at end of function with results`. Recall from Section [Non-exhaustive conditionals](../basic/control#non-exhaustive-conditionals) that a function with a return type must return a value on every path. For a `match` statement, this means that the cases must cover every possible value, i.e., the match must be **exhaustive**. The following table shows what Mojo considers exhaustive:

| The cases include                                               | Exhaustive?                   |
| --------------------------------------------------------------- | ----------------------------- |
| `case _:`, or a plain name such as `case x:`                    | Yes, they match anything      |
| `.some(x)` and `.none`                                          | Yes, for an `Optional` value  |
| Every case of an enum or a union, e.g., `.small` and `.large`   | Yes                           |
| A struct pattern with only names inside, e.g., `Task(title=t)`  | Yes                           |
| List patterns only                                              | No, never                     |

The last row is what we have seen in Section [List patterns](#list-patterns). Even `case []` and `case [_, *_]` together, which cover all possible lists, are not considered exhaustive. Therefore, if you are not sure, end the `match` statement with `case _`. Note that Mojo gives the warning about a non-exhaustive `match` even when the function returns nothing, so `case _: pass` is a quick way to tell Mojo that the other values are ignored on purpose.

## Differences from Python

Most of the differences have been discussed in the previous sections. The following box summarizes them, together with two that we have not mentioned yet.

::: warning Pattern matching - Mojo vs Python

- **Mapping patterns are not supported.** In Python, `case {"type": "click", "x": x}:` is common in code that handles JSON data. Mojo does not support it and gives the error `expression is not a valid match pattern; use '==' to compare against its value`. Instead, you can use `Dict.get()` and match the returned `Optional`, e.g., `case .some(x):`.
- **Type patterns are not needed.** Python's `case int(n):` checks the type of the value at runtime. In Mojo, the type of the value is known at compile time, so there is nothing to check.
- Struct patterns must [name the fields](#struct-patterns).
- The starred name is [a view](#starred-names), not a new list.
- An empty `Optional` is matched with [`case .none:`](#match-an-optional), not `case None:`.
- Mojo has [enums and unions](#enums-and-unions) as types made for pattern matching, while Python uses `enum.Enum` or classes matched with class patterns.
- Mojo has the [`guard` statement](#guard-statement), while Python uses an early `return`.
- Plain names and the length of tuples are discussed in Chapter [Control flows](../basic/control#match-case-statement).

:::

## Exercises

For the first exercise, you need a pencil. For the second one, you need the `match` statement.

::: tip Exercise: fill in the grid

Here is a command for copying files, and five cases:

```mojo
# src/basic/matching/fill_in_exercise.mojo
def main():
    var command = "copy a.txt b.txt backup"
    match command.split():
        case ["copy", source, target]:
            print("1:", source, target)
        case ["move", *files]:
            print("2:", files)
        case ["copy", *files, folder]:
            print("3:", files, folder)
        case ["copy", first, *rest]:
            print("4:", first, rest)
        case _:
            print("5")
```

Draw a grid as in Section [List patterns](#list-patterns), with the four words of the command in the first row and one row for each case. Which case is used, and what is the value of each name in it?

:::

::: details Answer

```match
title: `copy a.txt b.txt backup` takes the third case

command.split()               | "copy"       | "a.txt"                             | "b.txt" | "backup"
case ["copy", source, target] | "copy"       | source {.name}                      | target {.name} | => no: needs three words
case ["move", *files]         | "move" {.no} | files {cols=3 .name}                                 => no: other word
case ["copy", *files, folder] | "copy"       | files {cols=2 .name}                | folder = "backup" {.name} => yes: match
case ["copy", first, *rest]   | "copy"       | first {.name}                       | rest {cols=2 .name}     => skip: not tried
case _                        | anything {cols=4 .name}                                                => skip: not tried
```

```console
3: [a.txt, b.txt] backup
```

The third case is used. `files` is a view of the two words in the middle, and `folder` is `"backup"`. The fourth case would fit, too, but Mojo does not get there, because it takes the first case that fits.

:::

::: tip Exercise: a small calculator

Write a function `calculate(text: String) raises -> Float64` that understands texts like `"3 + 4"`, with one space on each side of `+`, `-`, `*`, or `/`. For a text that it does not understand, e.g., `"3 +"`, it raises an error. What does it return for `"8 / 0"`?

:::

::: details Answer

```mojo
# src/basic/matching/calculator_exercise.mojo
def calculate(text: String) raises -> Float64:
    match text.split():
        case [a, "+", b]:
            return Float64(a) + Float64(b)
        case [a, "-", b]:
            return Float64(a) - Float64(b)
        case [a, "*", b]:
            return Float64(a) * Float64(b)
        case [a, "/", b]:
            return Float64(a) / Float64(b)
        case _:
            raise Error("I do not understand: " + text)


def main():
    for text in ["3 + 4", "10 - 2.5", "6 * 7", "8 / 0", "3 +"]:
        try:
            print(text, "=", calculate(text))
        except e:
            print(e)
```

```output mojo
3 + 4 = 7.0
10 - 2.5 = 7.5
6 * 7 = 42.0
8 / 0 = inf
I do not understand: 3 +
```

Mojo returns `inf` (infinity) for `8 / 0`, while Python raises a `ZeroDivisionError`. If you do not like this, check the number before you divide, i.e., `if Float64(b) == 0:`, and raise an error. Note that a case `[_, "/", "0"]` is not enough, because it compares the texts, so `8 / 0.0` would still return `inf`.

:::
