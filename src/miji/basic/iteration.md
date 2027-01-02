---
description: "Use your own structs in for loops and with statements in Mojo, compared with Python: iterables, iterators, StopIteration, context managers, and copy constructors."
---

# Structs - special methods

> The first is water; the second is fire; the third, wood; the fourth, metal; and the fifth, earth.  
> 一曰水，二曰火，三曰木，四曰金，五曰土。  
> -- *Shang-Shu 尚書 (Book of Documents)*, translated by James Legge

In Chapter [Structs](../basic/structs#a-list-of-structs), we opened a library. To print all its books, we wrote `for book in library.books`. It would be nicer to write `for book in library`, as we do with a list. Let's try it:

```mojo nocheck
    for book in library:
        print(book)
```

The program does not compile, and the compiler gives us the following message:

```console
error: 'Library' does not implement the '__iter__' method
```

Since we have learned how to write methods, this is something that we can change. In this chapter, we will first make a struct work in a `for` loop, and then another one in a `with` statement. At the end, we will see what Mojo calls when a struct is copied. The library is waiting for you in the exercises. Methods with double underscores, such as `__iter__()` and `__enter__()`, are also called **special methods** or dunder methods. If you have written them in Python, you already know their names, and you can quickly scan this chapter and pay attention to the yellow boxes.

This chapter will cover the following topics:

- [Your own struct in a `for` loop](#your-own-struct-in-a-for-loop)
- [For loops are special while loops](#for-loops-are-special-while-loops)
- [Iterables and iterators](#iterables-and-iterators)
- [Your own struct in a `with` statement](#your-own-struct-in-a-with-statement)
- [Copy constructor and the `copy()` method](#copy-constructor-and-the-copy-method)
- [Which method is called?](#which-method-is-called)

## Your own struct in a `for` loop

Let's begin with something smaller than a library: a struct that counts down to 1. It has only one field, the next number.

::: code-group

```mojo
# src/basic/iteration/countdown.mojo
@fieldwise_init
struct Countdown(Copyable):
    var n: Int

    def __iter__(self) -> Self:
        return self.copy()

    def __next__(mut self) raises StopIteration -> Int:
        if self.n <= 0:
            raise StopIteration()
        self.n -= 1
        return self.n + 1


def main():
    var countdown = Countdown(3)
    for i in countdown:
        print(i)
    for i in countdown:
        print("again", i)
```

```output mojo
3
2
1
again 3
again 2
again 1
```

```python
# src/basic/iteration/countdown.py
class Countdown:
    def __init__(self, n):
        self.n = n

    def __iter__(self):
        return self

    def __next__(self):
        if self.n <= 0:
            raise StopIteration
        self.n -= 1
        return self.n + 1


def main():
    countdown = Countdown(3)
    for i in countdown:
        print(i)
    for i in countdown:
        print("again", i)


main()
```

```output python
3
2
1
```

:::

Great! You can now write your own struct after `in`, just like a list or a `range()`. The struct needs two methods:

1. `__iter__()` is called once, at the beginning of the loop. It returns the value that will give us the numbers. Here, it is a copy of the countdown.
1. `__next__()` is called in each iteration. It returns the next number. When no number is left, it raises a `StopIteration` error, and the loop ends.

Recall that the result of a function that can raise an error is a [blind box](../basic/errors#result-is-a-blind-box). Each call of `__next__()` gives the loop such a box. It contains either the next number or a `StopIteration`. The `for` loop opens the box for you, so you do not need to write `try`.

You may notice that the second loop of the Python program does not print anything. In Python, an iterator usually returns itself in `__iter__()`. Both loops then use the same object, which is already at 0 after the first loop. In Mojo, we return a copy, so the second loop starts from 3 again.

::: warning `StopIteration` - Mojo vs Python

In Mojo, please always write `raises StopIteration` in the signature of `__next__()`. If you only write `raises`, the program still compiles, but you cannot rely on what it does. In Mojo v1.3.0, our countdown crashes before it prints a single number.

The compiler finds this mistake if you declare the trait `Iterator`. To do so, write `struct Countdown(Copyable, Iterator):` and add the line `comptime Element = Int` to the struct, which says that the loop gives you values of the type `Int`. We will talk about traits in Chapter [Generic and traits](../advanced/generic).

:::

In Python, you would probably not write a class for a countdown, but a generator with `yield`:

::: code-group

```python
# src/basic/iteration/countdown_generator.py
def countdown(n):
    while n > 0:
        yield n
        n -= 1


def main():
    for i in countdown(3):
        print(i)


main()
```

```output python
3
2
1
```

:::

Mojo does not have `yield` yet, so we have to do the work of the generator ourselves. In the generator, Python remembers the local variable `n` between two numbers, while in Mojo, you keep `n` in a field of a struct.

::: tip When do you need your own iterator?

If your struct has a list, it is often enough to loop over the list, e.g., `for book in library.books`. Your own iterator is useful when the values are made one by one, when there are too many of them to keep in a list, or when the users of your struct should not need to know the names of its fields.

:::

## For loops are special while loops

Note that every for loop can be replaced by an equivalent while loop. In other words, you can think of a for loop as a syntax sugar for a while loop.

Why? Let's recall what the syntax `for i in some:` does:

1. It creates an **iterator** from the object `some` by calling `some.__iter__()`.
1. In each iteration, it calls the `__next__()` method of the iterator to get the next item, assigns it to the variable `i`, and runs the body of the loop. If the iterator has no more items, the `__next__()` method raises a `StopIteration` error, and the loop ends.

The iterator updates its internal status in `__next__()`, e.g., a counter of the remaining items (such as `n` in our countdown).

```flow
title: what `for i in countdown` does

`countdown.__iter__()` {#iter}
  once, at the beginning
`iterator.__next__()` {#next}
  in each iteration
the line after the loop {#after} | `print(i)` {#body .yes}
                                 | the body of the loop

iter -> next : the iterator
next -> after : `StopIteration`
next -> body {.yes} : the next number
body -> next {.yes} : again
```

Thus, we can replace the for loop with a while loop that repeatedly calls `__next__()` and breaks when the `StopIteration` error is raised. Let's do it for our countdown. The struct is the same as above:

::: code-group

```mojo nocheck
# src/basic/iteration/countdown_by_hand.mojo
def main():
    var countdown = Countdown(3)
    var iterator = countdown.__iter__()
    var i: Int

    # Replacement for the for loop
    while True:
        try:
            i = iterator.__next__()
        except StopIteration:
            break
        print(i)
    # End of the replacement

    print("The countdown is still at", countdown.n)
```

```output mojo
3
2
1
The countdown is still at 3
```

:::

Here, we open the blind box ourselves: `try` takes the number out, and `except StopIteration` ends the loop. The last line shows that the loop works on the copy. The original countdown has not changed.

This replacement is **general** and can be applied to **any for loop** that iterates over an iterable object, such as a list, a string, or a range.

::: background Why a Mojo loop ends with an error

When Mojo v25.5 (August 2025) added the `Iterator` trait, an iterator needed two methods, `__next__()` and `__has_next__()`, and `__has_next__()` told the loop whether another element was left. The changelog said that this was based on Python's `Iterator`, "diverging slightly due to constraints present in Mojo today".

Mojo v0.26.1 (January 2026) removed `__has_next__()`. Since then, `__next__()` raises a `StopIteration` error when there is nothing left, as in Python. The changelog gives three reasons: this "follows Python precedent better, is more convenient to implement, and can be a minor performance win in some cases."

If you come from Python, you may wonder whether raising an error at the end of every loop is slow. According to the Mojo Manual, it is cheap. The page [Errors and error handling](https://mojolang.org/docs/manual/errors/) says that Mojo represents errors "as alternate return values from functions", and that "Mojo errors don't require expensive call stack unwinding, so their runtime overhead is as low as returning and checking an extra `Bool`."

:::

## Iterables and iterators

In Chapter [Control flows](../basic/control#for-loops), we compared an iterable to a **warehouse** of products, and an iterator to the **conveyor belt** that delivers one product at a time. Our countdown is both of them at once. Usually, however, they are two different structs. Let's build the warehouse and its conveyor belt:

::: code-group

```mojo
# src/basic/iteration/warehouse.mojo
@fieldwise_init
struct Warehouse:
    var products: List[String]

    def __iter__(self) -> ConveyorBelt:
        return ConveyorBelt(self.products.copy(), 0)


@fieldwise_init
struct ConveyorBelt:
    var products: List[String]
    var index: Int

    def __next__(mut self) raises StopIteration -> String:
        if self.index == len(self.products):
            raise StopIteration()
        self.index += 1
        return self.products[self.index - 1]


def main():
    var warehouse = Warehouse(["tea", "coffee", "biscuits"])
    for product in warehouse:
        print(product)
```

```output mojo
tea
coffee
biscuits
```

:::

The `Warehouse` has the method `__iter__()`, which sets up a new conveyor belt. The `ConveyorBelt` has the method `__next__()`, which delivers the next product. It also remembers the position in the field `index`. In the body of the loop, you inspect each product as it arrives.

Each loop gets its own conveyor belt. Thus, you can loop over the same warehouse twice, or even write one loop inside another, and the two belts do not disturb each other.

Now we can give a more formal definition:

- An object is an **iterable** if it has an `__iter__()` method that returns an iterator.
- An object is an **iterator** if it has a `__next__()` method that returns one value at a time, and raises a `StopIteration` error when there are no more values left.

This is all that a `for` loop needs, in Mojo as well as in Python. Many iterators, such as our countdown or the one of `range()`, also have an `__iter__()` method. Therefore, **an iterator is often also an iterable**, and you can write it directly after `in`. The Python documentation asks you to always add this method to an iterator.

::: warning Our conveyor belt copies all products

The copy of a countdown is only one integer. However, `self.products.copy()` copies the whole list each time a loop starts. This is correct, but slow for a big warehouse. Moreover, if you write `for ref product in warehouse`, you change the copies and not the products in the warehouse. To change the products, write `for ref product in warehouse.products`.

In Section [Origins of iterators](../advanced/lifetimes#origins-of-iterators) of Chapter Lifetimes and origins, we will build a conveyor belt that does not copy anything.

:::

A list comprehension is also a loop, so `[i * i for i in countdown]` works. Built-in functions such as `enumerate()` need more than the two methods. The simplest way is to give them the list, e.g., `enumerate(warehouse.products)`.

## Your own struct in a `with` statement

Sometimes you want to know how long a part of your program takes. You can read the clock before and after it, but it is easy to forget the second step. With a `with` statement, Mojo does both steps for you. We only have to tell it what to do at the beginning and at the end of the block:

::: code-group

```mojo nocheck
# src/basic/iteration/timer.mojo
from std.time import perf_counter


struct Timer:
    var start: Float64
    var seconds: Float64

    def __init__(out self):
        self.start = 0.0
        self.seconds = 0.0

    def __enter__(mut self):
        self.start = perf_counter()

    def __exit__(mut self):
        self.seconds = perf_counter() - self.start


def main():
    var timer = Timer()
    with timer:
        var total = 0
        for i in range(1_000_000):
            total += i * i % 7
        print("The result is", total)
    print("It took", timer.seconds, "seconds")
```

```output mojo
The result is 1999998
It took 0.00052299999515526 seconds
```

```python nocheck
# src/basic/iteration/timer.py
from time import perf_counter


class Timer:
    def __init__(self):
        self.start = 0.0
        self.seconds = 0.0

    def __enter__(self):
        self.start = perf_counter()

    def __exit__(self, exc_type, exc, tb):
        self.seconds = perf_counter() - self.start


def main():
    timer = Timer()
    with timer:
        total = 0
        for i in range(1_000_000):
            total += i * i % 7
        print("The result is", total)
    print("It took", timer.seconds, "seconds")


main()
```

```output python
The result is 1999998
It took 0.03540849999990314 seconds
```

:::

Of course, you will see other numbers on your computer. Mojo calls `timer.__enter__()` before the block and `timer.__exit__()` after it. In Python, an object with these two methods is called a **context manager**. Since we gave the timer a name before the `with` statement, we can still use it after the block and ask it for the time.

If `__enter__()` returns a value, you can give this value a name with `as`. For example, you can borrow a book from our library only for the time of the block. Let's take the struct `Book` from Section [A list of structs](../basic/structs#a-list-of-structs) and add two methods:

::: code-group

```mojo nocheck
# src/basic/iteration/lend_a_book.mojo (the new methods of `Book`)
    def __enter__(mut self) raises -> String:
        self.lend()
        return self.title

    def __exit__(mut self):
        self.take_back()
```

:::

In the following program, somebody reads the book, but is interrupted by an error:

::: code-group

```mojo nocheck
# src/basic/iteration/lend_a_book.mojo
def read(mut book: Book) raises:
    with book as title:
        print("Reading", title)
        print(book)
        raise Error("The coffee is cold")


def main():
    var book = Book("Strange Tales")
    try:
        read(book)
    except e:
        print(e)
    print(book)
```

```output mojo
Reading Strange Tales
Book(title=Strange Tales, is_lent=True, times_lent=1)
The coffee is cold
Book(title=Strange Tales, is_lent=False, times_lent=1)
```

:::

The name `title` stands for the value that `__enter__()` returns. Note that the book has been given back, although the block ended with an error:

```flow
title: the book is given back with or without an error

`book.__enter__()` {#enter}
  lends the book
the block {#block}
  reads the book
`book.__exit__()` {#exit}
  takes the book back
the next line {#line .yes} | the caller {#caller .no}
                           | gets the error

enter -> block : `title`
block -> exit
exit -> line {.yes} : no error
exit -> caller {.no} : an error
```

`__exit__()` is also called if you leave the block with `return`, `break`, or `continue`.

::: warning `with` statement - Mojo vs Python

1. In Python, `__exit__()` has three more arguments, which tell you about the error. In Mojo, `__exit__(self)` is enough if you only want to clean up. If you want to see the error, write a second method `def __exit__(self, error: Error) -> Bool:`. It returns `True` to stop the error, and `False` to let it go on. Mojo only calls **one** of the two methods: the second one if there is an error, and the first one if there is none. Thus, if you have something to clean up, do it in both.
1. In Python, `__enter__()` often ends with `return self`, so that you can write `with Timer() as timer:`. For our `Timer`, this does not compile in Mojo, because `self` cannot be copied implicitly. A copy does not help either, because it does not know when the block ends. Give the struct a name first, as we did above: `var timer = Timer()`, and then `with timer:`.
1. In Python, you can use the name after `as` even after the block. In Mojo, you can only use it inside the block.

:::

You have already met `with` in Chapter [Modules and packages](../basic/packages), where `assert_raises()` checks that a block raises an error, and in Chapter [Read and write files](../basic/files), where it closes a file for you. The file goes another way: its `__enter__()` hands over the file itself with `return self^`. It has no `__exit__()`, and the file is closed when it is destroyed at the end of the block.

## Copy constructor and the `copy()` method

A `for` loop and a `with` statement call methods of your struct, and so does a copy. In Chapter [Copy and move](../basic/copy#types-and-their-behaviors), we have seen that, for types like `Int` and `String`, `var b = a` and `var b = a.copy()` always give the same result. You may then think that they are two ways to write the same thing. This is not true. They call two different functions of a type:

- `var b = a` calls the **copy constructor** of the type, which is written as
  `__init__(out self, *, copy: Self)`.
- `var b = a.copy()` calls the **`copy()` method** of the type, which is
  written as `copy(self) -> Self`.

If your type conforms to the trait `Copyable`, e.g., `struct Date(Copyable):`, and you do not write these two functions yourself, Mojo will create them for you. The copy constructor copies the value of each field of the object, one by one. The `copy()` method simply calls the copy constructor. This is why the two ways always give the same result for the built-in types.

In Python, `b = a` calls nothing, because it only gives the object a second name. However, `copy.copy(a)` and `copy.deepcopy(a)` look for the methods `__copy__()` and `__deepcopy__()` of your class.

Whether such a copy is deep depends on the fields. If a field is a `List`, its own copy constructor is called, and it copies the elements to a new place on the heap. If a field is a pointer, only the address is copied, and both objects share the same data.

You can also write these two functions yourself. If you do so, you have to make
sure that they behave in the same way. Mojo does not check this for you. The
following code shows what happens when they do not match.

```mojo
# src/basic/iteration/copy_constructor_and_copy_method.mojo
struct Money(ImplicitlyCopyable, Movable):
    var amount: Int

    def __init__(out self, amount: Int):
        self.amount = amount

    # This is the copy constructor. `var b = a` calls this function.
    def __init__(out self, *, copy: Self):
        print("The copy constructor is called.")
        self.amount = copy.amount

    # This is the `copy()` method. `var c = a.copy()` calls this function.
    # We make it different on purpose: it adds 1 to the amount.
    def copy(self) -> Self:
        print("The copy() method is called.")
        return Self(self.amount + 1)


def main():
    var a = Money(100)
    var b = a
    var c = a.copy()
    print("a =", a.amount)
    print("b =", b.amount)
    print("c =", c.amount)
```

```output mojo
The copy constructor is called.
The copy() method is called.
a = 100
b = 100
c = 101
```

The copy constructor copies the amount as it is, but the `copy()` method adds 1
to the amount. Thus, `b` is 100 while `c` is 101. The compiler does not give
you any warning. Such a bug is difficult to find.

Of course, this "bug" can also be a feature, if you intend to have different
behaviors for them.

Which function Mojo actually calls follows a fallback chain. The table below
summarizes it:

| Syntax             | Mojo first looks for                    | If not defined, fall back to                           | If still not defined                    |
| ------------------ | --------------------------------------- | ------------------------------------------------------ | --------------------------------------- |
| `var b = a`        | `def __init__(out self, *, copy: Self)` | Auto field-by-field copy, if `ImplicitlyCopyable`      | Compilation error                       |
| `var b = a.copy()` | `def copy(self) -> Self`                | `def __init__(out self, *, copy: Self)`, if `Copyable` | Auto field-by-field copy, if `Copyable` |

Note that `var b = a` always requires the type to conform to the
`ImplicitlyCopyable` trait. If a type is only `Copyable`, then `var b = a` does
not compile, even if you write the copy constructor yourself. On the other
hand, `var b = a.copy()` works whenever the `copy()` method exists, no matter
which trait the type conforms to.

::: tip Write the copy constructor only

For your own types, the safest way is to write the copy constructor only, and
let Mojo create the `copy()` method for you. In this way, `var b = a` and
`var b = a.copy()` are always consistent.

:::

::: tip Move constructor

There is also a **move constructor**, `__init__(out self, *, deinit move: Self)`, which is called by `var b = a^`. Note that the argument name must be `move`. If you do not write one, Mojo provides a default one that moves each field.

Since **Mojo v1.0.0**, every struct you write is `Movable` by default, so you rarely have to think about this. If you want a type that must *not* be moved, say so with `not Movable` in its definition, e.g., `struct Lock(not Movable):`. Using `^` on such a value is then an error.

We will come back to the move constructor in Section [Copy constructor vs move constructor](../advanced/ownership#copy-constructor-vs-move-constructor) of Chapter Ownership.

:::

## Which method is called?

The following table summarizes what Mojo calls when you use your own struct in these statements:

| You write                  | Mojo calls                                                                                           |
| -------------------------- | ---------------------------------------------------------------------------------------------------- |
| `for i in x:`              | `x.__iter__()`, once at the beginning of the loop                                                    |
| each iteration of the loop | `__next__()` of the iterator, and `i` is the value that it returns                                   |
| `with x as y:`             | `x.__enter__()`, and `y` is the value that it returns                                                |
| the end of the block       | `x.__exit__()`, if the struct has this method                                                        |
| an error in the block      | `x.__exit__(error)` if the struct has this method, otherwise `x.__exit__()`                          |
| `var b = a`                | the copy constructor `__init__(out self, *, copy: Self)`, if the struct is `ImplicitlyCopyable`      |
| `var b = a.copy()`         | `a.copy()`, which calls the copy constructor if you do not write this method yourself                |

## Exercises

Now it is time to put your own structs into `for` and `with`!

::: tip Exercise: loop over the library

Take the structs `Book` and `Library` from Section [A list of structs](../basic/structs#a-list-of-structs), and make `for book in library` work. You need a second struct for the iterator. Note that a `String` is copied for you, but a `Book` is only copied if you ask for it.

:::

::: details Answer

Add the following method to `Library`:

```mojo nocheck
# src/basic/iteration/library_exercise.mojo (the new method of `Library`)
    def __iter__(self) -> LibraryIterator:
        return LibraryIterator(self.books.copy(), 0)
```

Then, write the iterator:

```mojo nocheck
# src/basic/iteration/library_exercise.mojo (the iterator)
@fieldwise_init
struct LibraryIterator:
    var books: List[Book]
    var index: Int

    def __next__(mut self) raises StopIteration -> Book:
        if self.index == len(self.books):
            raise StopIteration()
        self.index += 1
        return self.books[self.index - 1].copy()
```

If you add the two books and write `for book in library`, you will get:

```output mojo
Book(title=Journey to the West, is_lent=False, times_lent=0)
Book(title=Strange Tales, is_lent=False, times_lent=0)
```

The iterator looks almost the same as the conveyor belt. The only difference is the `copy()` in the last line of `__next__()`. Since the loop gives you copies of the books, it is good for reading. To lend a book, still use the method `lend()` of the library, which loops with `for ref book in self.books`.

:::

::: tip Exercise: open and close a tag

In HTML, a list begins with `<ul>` and ends with `</ul>`, and it is easy to forget the second one. Write a struct `Tag`, so that the following program prints a list with two items. Each tag and each drink is on its own line, so the output begins with `<ul>`, `<li>`, `tea`, `</li>`:

```mojo nocheck
def main():
    with Tag("ul"):
        for drink in ["tea", "coffee"]:
            with Tag("li"):
                print(drink)
```

:::

::: details Answer

```mojo
# src/basic/iteration/tag_exercise.mojo
@fieldwise_init
struct Tag:
    var name: String

    def __enter__(self):
        print("<", self.name, ">", sep="")

    def __exit__(self):
        print("</", self.name, ">", sep="")


def main():
    with Tag("ul"):
        for drink in ["tea", "coffee"]:
            with Tag("li"):
                print(drink)
```

```output mojo
<ul>
<li>
tea
</li>
<li>
coffee
</li>
</ul>
```

The two methods do not change the struct, so `self` is enough. As in Python, `sep=""` removes the spaces between the arguments of `print()`.

:::

## Next step

In Chapter [Parameterization](../advanced/parameterization), we will write functions and structs that take values in square brackets, such as the length in `Array[Int, 3]`.
