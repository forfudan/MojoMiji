---
description: "Error handling in Mojo, compared with Python exceptions: raise, try and except, the raises keyword in a function signature, and different types of errors."
---

# Error handling and raises

> No gold is perfectly pure, and no white jade is without a flaw.  
> 黃金無足色，白璧有微瑕。  
> -- DAI Fugu 戴復古 (Song Dynasty)

<!--
To do

- A note that `raises` is the shortcut for `raises Error` in the function signature.
- A note that `raise` is the shortcut for `raise Error(T: Writable)` in the function body.
- A note that except system is a generalized if-else statement, so that you can not only raise (by default) a Error type when the condition is met, but also return other data types. Maybe this can be left to a dedicated chapter in "advanced" part.
 -->

It is not uncommon to encounter errors in programming. Errors are not
necessarily bad, but failing to handle them properly can lead to unexpected
behaviors and bugs in your code. That is why most programming languages provide
mechanisms to handle errors gracefully.

Mojo, as a Python-like language, inherits the error handling mechanism from
Python but makes it stricter. This chapter will introduce you to the error
handling mechanism in Mojo, including:

- How to understand "errors" in Mojo
- A conceptual model that regards function results as blind boxes
- How to use the `raises` keyword in function signatures
- How to raise an error using the `raise` keyword
- How to handle errors using the `try` and `except` keywords
- How to handle different types of errors with several `except` clauses
- When to add context to an error before you pass it on
- Why the `assert` statement does not replace an error
- Exercises

## Errors are just messages

Errors in Mojo are merely messages that the programmer want to convey to the
users when a certain condition is met. They are not necessarily "wrong" or
"bad", but rather a way to indicate that some operations are not allowed or
undefined. The programmer will not make a decision for the users, but rather let
them know that they need to handle the situation themselves. In this sense,
errors are recoverable.

Since errors are not necessarily "wrong", some programmers may use the term
"exceptions" instead of "errors". This word is semantically more neutral and
does not imply any judgment about the situation. It simply indicates that
something unexpected happened, and the users need to handle it. In this Miji, I
use the term "errors", but these two terms can be used interchangeably.

One of the most common examples of errors is the "division-by-zero error".
Dividing a number by zero is mathematically **undefined**, but not necessarily
"wrong". Depending on the use cases, you may want to use a certain number to
replace the result, you may want to return a "infinity" value, or you may want
to just abort the program. In this sense, the programmer should not make a
decision for the users, but pass a message to the users that "this operation is
undefined mathematically, please handle it and pick a solution that fits your
use case".

This is the core philosophy of error handling in Mojo: not about "catching"
errors and "fixing" them, but rather about letting the users know that something
is not right and they need to handle it themselves. If they do not handle it,
the program will abort with the message that the programmer has provided.

**The error messages in Mojo are represented by the built-in `Error` type**, which is actually composed of a pointer to a **string** and the length of it. If you are interested, you can check the source code of the `Error` struct in the [Mojo standard library](https://github.com/modular/modular/blob/main/Mojo/stdlib/std/builtin/error.mojo). This is the default type of errors, but a function can also raise errors of other types, as we will see in Section [Handle different types of errors](#handle-different-types-of-errors).

## Result is a Blind Box

We all know that any function in Mojo has a return type. Even though it does not
seem to return anything, it still returns a `None` type.

However, things become different when it comes to errors. When a function may
generate an error, calling the function would result in two scenarios:

1. **Scenario 1**: The error is not triggered, and the function returns a value
   of the expected type which is consistent with the function signature.
1. **Scenario 2** The error is triggered. The function does not return the
   expected type, but rather passes the error message back to the caller.

For example, the following function `divide()` takes two integers and returns
their division result as an integer. Note that when the second argument is zero,
the function passes an error message to the user, indicating that division by
zero is not allowed.

```mojo
# src/basic/errors/unhandled_error.mojo
def divide(x: Int, y: Int) raises -> Int:
    if y == 0:
        raise Error("Cannot divide by zero")
    else:
        return x // y


def main() raises:
    var div1 = divide(10, 2)
    print("10 // 2 =", div1)
    var div2 = divide(10, 0)
    print("10 // 0 =", div2)
```

Running the above code will produce the following output:

```console
10 // 2 = 5
stack trace was not collected. Enable stack trace collection with environment variable `MODULAR_DEBUG=stack-trace-on-error`
Unhandled exception caught during execution: Cannot divide by zero
error: execution exited with a non-zero result: 1
```

Do not worry about the keyword `raises` in the code for now. We will come back to it in the next section.

::: tip Where the error message goes

Since v1.1.0, the message of an uncaught error goes to standard error (stderr), not standard output (stdout). If you redirect the output to a file with `> out.txt`, the file only holds the normal output, here `10 // 2 = 5`. The error message still appears in the terminal.

:::

The outcome of the above code shows the two scenarios:

1. **Scenario 1**: The first call to `divide()` works as expected and returns
   the result `5` as an `Int`, which is consistent with the function signature.
1. **Scenario 2** The second call to `divide()` triggers an error because the
   second argument is zero. The function does not return an `Int` type, but
   rather raises an `Error` with the message "Cannot divide by zero".

---

Therefore, we need to **re-think** about the conceptual model of the functions
that may raise errors. These function does not simply return the expected type,
but rather returns **either the expected type or an `Error` type**. It is a
**blind box** that may contain either a value or an error. You have to open the
box to find out what is inside, just like what is shown in the following
illustration:

![result_as_blind_box.jpg](/graphs/result_as_blind_box.jpg)

Thinking in this way, we can write the function signature of `divide()` as
follows:

```mojo
# This is a pseudo-code, not valid Mojo code
def divide(x: Int, y: Int) -> ResultBox[Int, Error]:
    if y == 0:
        return Error("Cannot divide by zero")
    else:
        return x // y
```

That is to say, the function `divide()` returns a container type `ResultBox`
that can be either an `Int` or an `Error`, but not simultaneously. We will not
know which one it is until you run the code (so the box is opened). And we have
to handle both cases properly beforehand to avoid any surprises.

To return a container type like `ResultBox` allows the users to quickly
understand that a function may raise an error. It also drives the users to
handle the error more actively. Some programming languages, such as **Rust**,
use a similar approach to handle errors. **Python**, on the other hand, does not
make this information explicit. You would never know whether a function will
raise an error or not until you run the code or read the documentation.

## `raises` in function signature

Mojo, as a Python-like language, inherits most of the syntax style from Python. It does not wrap the errors in a container as a returned type. However, it still tries to make the errors more explicit by using the `raises` keyword in the function signature. This keyword explicitly indicates that the function may raise an error, so the users should be aware of it and handle it properly.

The `raises` keyword is placed before the return type. If a function does not
return anything (`None`), the `raises` is located at the end of the signature. A
general function signature with the `raises` keyword looks like this:

```mojo
def foo(arg: Type) raises -> ReturnType:
    ...

def foo(arg: Type) raises:
    ...
```

As we have seen in Chapter [Functions](../basic/functions), in Mojo, a function that may raise must say so with `raises`. That is why, in the example above, we put `raises` in the signature of both `divide()` and `main()`. If we remove it from `divide()`, the compiler stops with the following error:

```console
error: 'raise' requires a surrounding 'try' block or the enclosing function to declare 'raises'
        raise Error("Cannot divide by zero")
        ^~~~~~~~~~
```

If we keep it in `divide()` but remove it from `main()`, we get `error: cannot call function that may raise in a context that cannot raise`, because `main()` calls `divide()` without handling the error.

The function signature tells the users that the function `divide` may either
return an `Int` type or return (raise) an `Error` type.

## Raise an error

Because an error is just a potential outcome of a function, you need a keyword
to pass it back to the caller but also differentiate it from the normal return
value. In Mojo, you can use the `raise` keyword to indicate that the returned
value is an error. Then caller must handle it properly, otherwise the program
will abort with the error message.

| Keyword  | Type     | Behavior                                                                                         |
| -------- | -------- | ------------------------------------------------------------------------------------------------ |
| `raise`  | `Error`  | Pass an error from a function to the caller. The caller has to handle it to avoid program abort. |
| `return` | Any type | Used to pass a value from a function to the caller. No need to handle it.                        |

Similar to the `return` keyword, when the program reaches the line with the
`raise` keyword, the function will immediately stop executing and return to the
caller. However, there is one exception:

If the `raise` keyword is used in the `except` block, the error is
**temporarily held**. The program will first run the `finally` block and then
re-raise the error to the caller.

---

Since `Error` is a also a valid Mojo type, you can also return an `Error` type
using the `return` keyword. However, when you do so, Mojo will not treat it as
an error, but rather as a normal return value. If you do not handle it, the
program will **not abort**. See the following example:

```mojo
def return_error() -> Error:
    return Error("This is an error message")


def main():
    try:
        print(return_error())
        print("No exception raised")
    except e:
        print("Caught an error:", e)
```

```output mojo
This is an error message
No exception raised
```

In this example, the `try` block does not catch any exception because the
`return_error` function does not **raise** an error, but rather **returns** an
`Error` type as a normal return value. The program continues to run and prints
"No exception raised".

Note that the Mojo compiler will also find out that no error is raised by the
`return_error` function, and it will print some warning messages that the
`except` block is unreachable:

```console
warning: 'except' logic is unreachable, try doesn't raise an exception
        print("Caught an error:", e)
              ^
warning: variable 'e' was never used, remove it?
    except e:
           ^
```

---

You may then ask, is it possible to use the `raise` keyword with a normal return
type (not `Error`), e.g., `raise SomeType`?

The answer is: it is **possible**.

Recall that the `raise` keyword is used to pass an error message back to the
caller. A message is naturally a text (string). Thus, when you run
`raise SomeType`, Mojo will try to convert `<some_type>` to an `Error` type. If
it is possible, then it will raise an error with the converted value. Let's see
an example:

```mojo
# src/basic/errors/raise_a_string.mojo
def raise_type() raises:
    var x = String("I am a string type")
    raise x  # Raise an error with a string type


def main() raises:
    raise_type()
```

This will output:

```console
stack trace was not collected. Enable stack trace collection with environment variable `MODULAR_DEBUG=stack-trace-on-error`
Unhandled exception caught during execution: I am a string type
error: execution exited with a non-zero result: 1
```

This means that the `raise` keyword successfully converts the `String` type to
an `Error` type and passes it back to the caller. The program aborts with the
error message "I am a string type".

## Handle errors

When a function may raise an error, the caller must handle it properly.
Otherwise, the program will abort with the error message. In Mojo, you can use
the `try`-`except`-`else`-`finally` statements to handle errors. The syntax is
similar to Python, which goes as follows:

- The `try` block contains the code that may raise an error, either by calling a function that may raise an error or by using the `raise` keyword directly. Once an error is encountered, the rest of the block is skipped, including other possible errors.
- The `except` block contains the code that handles the error. You can give a variable name after the `except` keyword to store the `Error` instance, which can be used to access the error message. You can either return a normal value, or you can propagate the error to the caller by using the `raise` keyword again, or you can raise a new error with a different message.
- The `else` block is optional and contains the code that is executed when **no error is raised** in the `try` block.
- The `finally` block is also optional. It is often used for cleanup operations, such as closing files or releasing resources.

The basic syntax is as follows:

```mojo norun nocheck
try:
    <statements>
except variable_name:
    <statements>
else:  # Optional
    <statements>
finally:  # Optional
    <statements>
```

The blocks run in this order:

```flow
title: the order of the blocks with and without an error

`try` {#try}
  run the statements one by one
`except` {#except .no}        | `else` {#else .yes}
  the rest of `try` is skipped, | all of `try` has run
  handle the error       | without an error
`finally` {#finally}
  always runs

try -> except {.no} : an error
try -> else {.yes} : no error
except -> finally {.no}
else -> finally {.yes}
```

The `finally` block also runs if you leave the other blocks early, e.g., with a `return` or with a new `raise` in the `except` block.

Let's see a concrete example of how to use the `try`-`except`-`else`-`finally`
statements to handle the division-by-zero error in the `divide()` function we
defined earlier. If the second argument is zero, we will use `0` as the result.
The code looks like this:

::: code-group

```mojo
# src/basic/errors/handle_errors.mojo
def divide(x: Int, y: Int) raises -> Int:
    if y == 0:
        raise Error("Cannot divide by zero")
    else:
        return x // y


def main() raises:
    var a = 10
    var b = 0
    var result: Int
    try:
        print("`try` branch - Before calling the `divide()` function")
        result = divide(a, b)
        print("`try` branch - If this line is reached, no error occurred")
    except error_message:
        print(
            "`except` branch - Error occurred with the message:", error_message
        )
        print("`except` branch - Let's set the result to be 0")
        result = 0
    else:
        print("`else` branch - No errors occurred, result is:", result)
    finally:
        print("`finally` branch - No matter what, this block will execute")

    print(a, "//", b, "=", result)
```

```output mojo
`try` branch - Before calling the `divide()` function
`except` branch - Error occurred with the message: Cannot divide by zero
`except` branch - Let's set the result to be 0
`finally` branch - No matter what, this block will execute
10 // 0 = 0
```

```python
# src/basic/errors/handle_errors.py
def divide(x: int, y: int) -> int:
    if y == 0:
        raise Exception("Cannot divide by zero")
    else:
        return x // y


def main():
    a = 10
    b = 0
    result: int
    try:
        print("`try` branch - Before calling the `divide()` function")
        result = divide(a, b)
        print("`try` branch - If this line is reached, no error occurred")
    except Exception as error_message:
        print("`except` branch - Error occurred with the message:", error_message)
        print("`except` branch - Let's set the result to be 0")
        result = 0
    else:
        print("`else` branch - No errors occurred, result is:", result)
    finally:
        print("`finally` branch - No matter what, this block will execute")

    print(a, "//", b, "=", result)


main()
```

```output python
`try` branch - Before calling the `divide()` function
`except` branch - Error occurred with the message: Cannot divide by zero
`except` branch - Let's set the result to be 0
`finally` branch - No matter what, this block will execute
10 // 0 = 0
```

:::

The program runs successfully without aborting, and the error is handled
properly. Let's analyze the code step by step:

1. The `try` block is executed first. It calls the `divide()` function with `a`
   and `b` as arguments. Since `b` is zero, the function does not return a
   value, but rather raises an error with the message "Cannot divide by zero".
   The program immediately jumps to the `except` block, skipping any code that
   follows in the `try` block. Thus, the print function is not executed.
1. The `except` block is executed next. The `Error` instance raised in the `try`
   block is caught and stored in the variable `error_message`. The program
   prints this error message and sets the `result` variable to `0`, which is of
   the expected type `Int`.
1. The `else` block is skipped because an error is raised in the `try` block.
1. The `finally` block is executed regardless of whether an error is raised or
   not. It prints a message indicating that this block will always execute.
1. After the `try`-`except`-`else`-`finally` statements, the program prints the
   final result of the division operation, which is `0`.

---

Let's see what happens when the second argument of the `divide()` function is
not zero. The code looks like this:

::: code-group

```mojo
# src/basic/errors/handle_errors_another_example.mojo
def divide(x: Int, y: Int) raises -> Int:
    if y == 0:
        raise Error("Cannot divide by zero")
    else:
        return x // y


def main() raises:
    var a = 10
    var b = 2
    var result: Int
    try:
        print("`try` branch - Before calling the `divide()` function")
        result = divide(a, b)
        print("`try` branch - If this line is reached, no error occurred")
    except error_message:
        print(
            "`except` branch - Error occurred with the message:", error_message
        )
        print("`except` branch - Let's set the result to be 0")
        result = 0
    else:
        print("`else` branch - No errors occurred, result is:", result)
    finally:
        print("`finally` branch - No matter what, this block will execute")

    print(a, "//", b, "=", result)
```

```output mojo
`try` branch - Before calling the `divide()` function
`try` branch - If this line is reached, no error occurred
`else` branch - No errors occurred, result is: 5
`finally` branch - No matter what, this block will execute
10 // 2 = 5
```

:::

The program runs successfully without aborting, and the result is calculated
correctly. Let's analyze the code step by step:

1. The `try` block is executed first. It calls the `divide()` function with `a`
   and `b` as arguments. Since `b` is not zero, the function returns a value of
   `5`, which is of the expected type `Int`. The program continues to execute
   all the code in the `try` block, including the print function.
1. The `except` block is skipped because no error is raised in the `try` block
   (the blind box is opened and contains a value of the expected type).
1. The `else` block is executed next. It prints the result of the division
   operation, which is `5`.
1. The `finally` block is executed regardless of whether an error is raised or
   not. It prints a message indicating that this block will always execute.
1. After the `try`-`except`-`else`-`finally` statements, the program prints the
   final result of the division operation, which is `5`.

---

You can see from the example that the `try`-`except`-`else`-`finally` statements
provide a powerful way to handle errors in Mojo. Let's use the metaphor of the
blind box again. The `try` block is where you open the box and take a look
inside. If you find an okay **value** of the expected type, you continue with
the remaining `try` block, the `else` block, and the `finally` block. If you
find an **error**, you jump to the `except` block to handle it, and then
continue with the `finally` block.

## Handle different types of errors

In Python, you can write the type of the error after the keyword `except`, such as `except ValueError as e:` or `except ZeroDivisionError as e:`. With several `except` blocks, you can handle different types of errors in different ways. Since **Mojo v1.3.0**, you can do the same in Mojo.

So far, all our errors are of the built-in `Error` type, which is just a message. However, a function can also raise an error of a type that you define yourself. To do so, you write the type after the keyword `raises` in the signature. Any struct can serve as an error type, and it is good practice to make it `Writable` so that the error can be printed. For example, the following `divide()` function raises a `DivisionByZero` error, which remembers the number that we tried to divide:

::: code-group

```mojo
# src/basic/errors/multiple_except_clauses.mojo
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
# src/basic/errors/multiple_except_clauses.py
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
1. The `try` block can raise two types of errors: `Int(text)` raises the built-in `Error` if the text is not an integer, and `divide()` raises a `DivisionByZero` if the divisor is zero.
1. Inside the clause `except DivisionByZero as e:`, `e` has the type `DivisionByZero`, so we can read its field `e.dividend`.
1. The last clause `except as e:` has no type, so it catches any error.

Mojo runs the first clause that matches the error and skips the others. The following figure shows the three texts and the clause that handles each of them:

```match
title: the type of the error decides which clause runs

name                        | "5"          | "0"                   | "five"
the error                   | none {.any}  | DivisionByZero        | Error
except DivisionByZero as e  |              | DivisionByZero {.yes} | DivisionByZero {.no}
except as e                 |              | not tried {.any}      | any error {.name .yes}
```

Note that, since Mojo v1.3.0, a clause without a type is written `except as e:`. The older form `except e:`, which we used in the previous sections, still works and means the same thing.

---

What if the `except` clauses do not cover all the types of errors? In Python, an error that no clause handles is passed on to the caller when the program runs. In Mojo, however, the program does not compile: when a `try` statement has typed `except` clauses, they must handle every type of error that the `try` block can raise. Let's read the divisor from a file:

```mojo
# src/basic/errors/unhandled_error_types.mojo
struct DivisionByZero(Writable):
    var dividend: Int

    def __init__(out self, dividend: Int):
        self.dividend = dividend


def divide(x: Int, y: Int) raises DivisionByZero -> Int:
    if y == 0:
        raise DivisionByZero(x)
    return x // y


def main():
    try:
        var f = open("divisor.txt", "r")
        var y = Int(f.read())
        f^.close()
        print("10 //", y, "=", divide(10, y))
    except DivisionByZero as e:
        print("Cannot divide", e.dividend, "by zero")
```

The function `open()` raises an `IOError` if the file cannot be opened, and `Int()` raises an `Error`. Neither of them is handled, so the compiler stops with the following message:

```console
error: unhandled error types in try body: 'IOError', 'Error'
    try:
    ^
```

This happens even if `main()` is declared with `raises`: the errors are not passed to the caller automatically. To fix it, we add a clause for `IOError` and a clause without a type for the rest. The type `IOError` is not built in, so we have to import it from the module `std.io` first:

```mojo
# src/basic/errors/handle_io_error.mojo
from std.io import IOError


struct DivisionByZero(Writable):
    var dividend: Int

    def __init__(out self, dividend: Int):
        self.dividend = dividend


def divide(x: Int, y: Int) raises DivisionByZero -> Int:
    if y == 0:
        raise DivisionByZero(x)
    return x // y


def main():
    try:
        var f = open("divisor.txt", "r")
        var y = Int(f.read())
        f^.close()
        print("10 //", y, "=", divide(10, y))
    except DivisionByZero as e:
        print("Cannot divide", e.dividend, "by zero")
    except IOError as e:
        print("Cannot read the file:", e)
    except as e:
        print("Cannot convert the text to an integer:", e)
```

There is no file `divisor.txt` in our folder (we will learn more about files in Chapter [Read and write files](../basic/files)), so running the code gives you:

```output mojo
Cannot read the file: open divisor.txt: No such file or directory (os error 2)
```

::: warning Order of `except` clauses

Since Mojo runs the first clause that matches, you should put the clauses with specific types first and the clause without a type last. If an earlier clause already catches every error that a later clause could catch, the later clause can never run. For example:

```mojo
# src/basic/errors/unreachable_except_clause.mojo
struct DivisionByZero(Writable):
    var dividend: Int

    def __init__(out self, dividend: Int):
        self.dividend = dividend


def divide(x: Int, y: Int) raises DivisionByZero -> Int:
    if y == 0:
        raise DivisionByZero(x)
    return x // y


def main():
    try:
        print(divide(10, 0))
    except as e:
        print("Something went wrong:", e)
    except DivisionByZero:
        print("Cannot divide by zero")
```

The code compiles, but the compiler warns you:

```console
warning: unreachable 'except' clause
    except DivisionByZero:
    ^
```

When you run it, you get `Something went wrong: DivisionByZero(dividend=10)`. Note also that `except DivisionByZero:` has no variable: you can leave out `as e` if you do not need the error.

:::

::: info One clause for several types of errors

If a clause without a type catches errors of several types, what is the type of `e`? Mojo looks for a common type that all of them can be converted to. If there is none, it uses the built-in `Error`, as long as all the types are `Writable`. The error is then converted to a message, and its fields are lost:

```mojo fails
# src/basic/errors/mixed_error_types.mojo
struct DivisionByZero(Writable):
    var dividend: Int

    def __init__(out self, dividend: Int):
        self.dividend = dividend


def divide(x: Int, y: Int) raises DivisionByZero -> Int:
    if y == 0:
        raise DivisionByZero(x)
    return x // y


def main():
    for text in ["0", "five"]:
        try:
            var y = Int(text)
            print("10 //", y, "=", divide(10, y))
        except as e:
            print("Something went wrong:", e)
            print("Dividend:", e.dividend)
```

Here, `e` is an `Error`, so the compiler reports `error: 'Error' value has no attribute 'dividend'`. If you need the fields of your error type, give the type its own clause.

:::

::: warning Types of errors - Mojo vs Python

Python has a whole family of built-in exception classes, such as `ValueError`, `OverflowError`, and `ZeroDivisionError`. They are all subclasses of `Exception`, so `except Exception as e:` catches all of them.

Mojo has no such family: the standard library has the built-in `Error` and a few other error types, such as `IOError`, but there is no `ValueError` or `ZeroDivisionError`. Writing `except ValueError as e:` gives you `use of unknown declaration 'ValueError'`. If you want an error type of your own, you define a struct, as we did with `DivisionByZero`.

Moreover, a Python function can raise any exception, while a Mojo function declares at most one error type in its signature. The keyword `raises` alone means that the function raises the built-in `Error`.

What if a function can fail in several ways, and the caller wants to tell them apart? In Mojo, you put all the kinds in one error type, for example with an enum. We will see how in Section [Enums and unions as error types](../basic/enums.md#enums-and-unions-as-error-types) of Chapter [Enums and unions](../basic/enums.md), after we have learned enums.

Be careful with the short form without `as`. `except ValueError:` compiles, but it does not do what a Python user expects. If the name after `except` is not the name of a struct, Mojo takes it as the name of the error variable, just like `except e:`. Thus, the clause catches every error:

```mojo
# src/basic/errors/except_name_trap.mojo
def main():
    try:
        var n = Int("forty")
        print(n)
    except ValueError:
        print("Caught:", ValueError)
```

```output mojo
Caught: String is not convertible to integer with base 10: 'forty'
```

In Python, the same clause would catch only a `ValueError`. In Mojo, the error is the one raised by `Int()`, and `ValueError` is just a variable that holds it. The same happens with some built-in names that are not structs, such as `except Int:` or `except Float64:`. Thus, when you mean a type, write `as e` after it (or `as _` if you do not need the error).

:::

## Raise an error in the `except` block

In the previous examples, we handled the error in the `except` block by setting
the result to `0`. But you do not have to do that. You can also choose to:

1. **Propagate the error** to the caller by using the `raise` keyword again. In this way, you put the error back into the blind box and handle (or not handle) it in future. Writing `raise` alone in the `except` block passes on the same error, with its type unchanged. This is useful when you want to do something first, such as printing a log line. If you do nothing with the error, you do not need to catch it at all.
1. **Raise a new error** with a different message. In this way, you can provide
   more context to the error and make it easier for the users to understand what
   went wrong.

Let's see how to propagate the error while adding more context to the error
message with an example. We will define a new function
`area_when_radius_is_ratio()` that calculates the area of a circle when the
radius is given as a ratio of two numbers, *i.e.*,

$$
area = \pi \cdot \left( \frac{a}{b} \right)^2
$$

The code looks like this:

```mojo
# src/basic/errors/propagate_errors.mojo
def divide(x: Float64, y: Float64) raises -> Float64:
    if y == 0:
        raise Error("Error in `divide()`: Cannot divide by zero")
    else:
        return x / y


def area_when_radius_is_ratio(a: Float64, b: Float64) raises -> Float64:
    var pi: Float64 = 3.14159
    var radius: Float64

    try:
        radius = divide(a, b)
    except as e:
        var new_error = Error(
            "\nError in `area_when_radius_is_ratio()`: The radius is not a"
            " valid ratio\nTraced back: "
            + String(e)
        )
        raise new_error

    return radius**2 * pi


def main() raises:
    print(
        "This program calculates the area of a circle when the radius equals"
        " a / b"
    )
    var a = Float64(input("Enter the value for a: "))
    var b = Float64(input("Enter the value for b: "))
    print("The area =", area_when_radius_is_ratio(a, b))
```

Running the above code with `a = 10` and `b = 0` will produce the following
output:

```console
This program calculates the area of a circle when the radius equals a / b
Enter the value for a: 10
Enter the value for b: 0
stack trace was not collected. Enable stack trace collection with environment variable `MODULAR_DEBUG=stack-trace-on-error`
Unhandled exception caught during execution: 
Error in `area_when_radius_is_ratio()`: The radius is not a valid ratio
Traced back: Error in `divide()`: Cannot divide by zero
error: execution exited with a non-zero result: 1
```

Let's first analyze the logic of the code step by step:

1. The `main()` function calls the `area_when_radius_is_ratio()` function with
   `a` and `b` as arguments to calculate the area of a circle with a radius
   equal to $a / b$.
1. This function calls the `divide()` function to get the radius. Since
   `divide()` may raise an error, we wrap the call in a `try` block. The result
   of the division is stored in the `radius` variable.
1. If the second argument `b` is zero, the `divide()` function raises an error
   of the `Error` type. This error instance is caught by the `except` block.
   - We store the error instance in the local variable `e`.
   - We create a new error instance with the name `new_error`, which contains
     the original error message and some additional context about where the
     error occurred.
   - We raise the new error to the caller using the `raise` keyword.
1. At the end of the `area_when_radius_is_ratio()` function, we return the area
   of the circle using the formula $\pi r^2$, where $r$ is the radius.
1. There will be two possible outcomes of the `area_when_radius_is_ratio()`
   function:
   - If the second argument `b` is not zero, the function will return a
     `Float64` value.
   - If the second argument `b` is zero, the function will raise a `Error`
     instance.
1. The `main()` function does not handle the error raised by the
   `area_when_radius_is_ratio()` function, so the program will abort in case of
   an error.

Let's follow the error when `b` is zero. The function `divide()` raises an error instead of an okay value of the expected type. `area_when_radius_is_ratio()` could set a default value, but it raises a new error with more context instead:

```flow
title: the error goes from `divide()` up to `main()`, and gets more context on the way

`divide(a, b)` {#divide}
  `y` is zero, so it raises an error
`area_when_radius_is_ratio(a, b)` {#area}
  catches the error as `e` and raises `new_error`
`main()` {#main}
  has no `try` block, so the program aborts

divide -> area {.no} : "Cannot divide by zero"
area -> main {.no} : "The radius is not a valid ratio", and the message of `e`
```

## Add context when it helps

Let's look at the error message of the example in Section [Raise an error in the `except` block](#raise-an-error-in-the-except-block) again:

```console
Unhandled exception caught during execution: 
Error in `area_when_radius_is_ratio()`: The radius is not a valid ratio
Traced back: Error in `divide()`: Cannot divide by zero
```

The message says what went wrong and why: `area_when_radius_is_ratio()` failed because the radius was not a valid ratio, and that was because `divide()` was asked to divide by zero. If `area_when_radius_is_ratio()` did not catch the error, you would only get the message of `divide()`:

```console
Unhandled exception caught during execution: Error in `divide()`: Cannot divide by zero
```

This message says that `divide()` failed, but not why it was called. It does not tell you that the radius $a / b$ was invalid. In a larger program, with many layers of function calls, you may have to dig through the code to find out what the program was trying to do.

Mojo, like Python, does not force you to catch every error. If a function declared with `raises` calls another function outside a `try` block, an error simply goes on to the caller. However, this does not mean that you should wrap the error at every layer. A wrapper that only says "something went wrong in `f()`" makes the code longer and the message harder to read. A good rule of thumb is: add context when you know something that the reader of the message needs, such as which item, which file, or which argument was wrong. Otherwise, let the error pass. When you add context to an error of your own type, keep the type, so that the caller can still tell the kinds of errors apart. We will see an example in Section [Enums and unions as error types](../basic/enums.md#enums-and-unions-as-error-types).

## The `assert` statement

Mojo has an `assert` statement that looks the same as in Python, e.g., `assert index < size, "index is out of range"`. However, if the condition is false, Python normally raises an error, while Mojo **does nothing**, because the check is switched off by default. To switch it on, add `-D ASSERT=all` when you run your program, e.g., `pixi run mojo run -D ASSERT=all file.mojo`. A failed `assert` then stops the program, and you cannot catch it with `except`. Thus, use `assert` only to find mistakes during development. If a wrong value must always be caught, raise an error instead.

::: details The message of an `assert` is always built

Mojo evaluates every argument of a function first, and only then enters the function. Python
does the same, so this is usually not surprising. There is one place where it
does surprise Python users: assertions.

In Python, `assert` is a **statement**. The message after the comma is built
only when the condition fails, and the flag `-O` removes the whole line from
your program:

```python nocheck
# The f-string is built only when `index >= size`
assert index < size, f"index {index} is out of range"
```

In Mojo, the condition and the message are both evaluated every time, even if the condition is true and even if the check is switched off. This is the case for the `assert` statement and for `debug_assert()`, a function that does the same check. For `debug_assert()`, the reason is easy to see: the message is an argument, and arguments are evaluated before the function is called. The `format()` call below therefore runs in every iteration, builds a `String` on the heap, and throws it away:

```mojo
for _ in range(iterations):
    debug_assert(False, "value is {}".format(n))  # A String is built every time
    n = step(n)
```

On Mojo v1.0.0, this loop is around 48 times slower than the same loop with a plain message, even with `-D ASSERT=none`, which switches all checks off. Thus, in code that runs often, keep the message of `assert` and `debug_assert()` a plain string literal, or use a t-string, e.g., `t"index {index} is out of range"`. A t-string does not build a `String`, although the values in the curly brackets are still evaluated every time. See [Issue #6439](https://github.com/modular/modular/issues/6439) for more details.

:::

## Exercises

In this section, things go wrong on purpose.

::: tip Exercise: which blocks run?

Read the following program. What does it print for the ages 30, -1, and 200? Try to fill in the table before you run the code.

```mojo
# src/basic/errors/which_blocks_exercise.mojo
def check(age: Int) raises:
    try:
        print("try")
        if age < 0:
            raise Error("negative age")
    except e:
        print("except:", e)
    else:
        print("else")
        if age > 150:
            raise Error("too old")
    finally:
        print("finally")
    print("end")


def main():
    for age in [30, -1, 200]:
        print("---", age)
        try:
            check(age)
        except e:
            print("main:", e)
```

| `age` | `try` | `except` | `else` | `finally` | `print("end")` |
| ----- | ----- | -------- | ------ | --------- | -------------- |
| 30    |       |          |        |           |                |
| -1    |       |          |        |           |                |
| 200   |       |          |        |           |                |

:::

::: details Answer

```match
title: the blocks that run for each age
guides: no

block     | `try`               | `except`     | `else`             | `finally`   | `print("end")`
age = 30  | runs {.yes}         | {.any}       | runs {.yes}        | runs {.yes} | runs {.yes}
age = -1  | raises {.no}        | runs {.yes}  | {.any}             | runs {.yes} | runs {.yes}
age = 200 | runs {.yes}         | {.any}       | raises {.no}       | runs {.yes} | {.any}
```

```console
--- 30
try
else
finally
end
--- -1
try
except: negative age
finally
end
--- 200
try
else
finally
main: too old
```

The difficult one is 200. The `except` block only handles errors from the `try` block. An error from the `else` block is not handled there, so it goes on to the caller, and `print("end")` is skipped. However, the `finally` block still runs before the error leaves the function. Python does the same.

:::

::: tip Exercise: parse a percentage

Write a function `parse_percent(text: String) raises -> Int` that returns 85 for the text `"85%"`. It raises an error if the percent sign is missing, if there is no number before it, or if the number is not between 0 and 100. The message of the error should help the person who typed the text.

Then go through the list `["85%", "85", "abc%", "120%", "7%"]`. Print the number or the message for each text, and, at the end, how many texts were bad. A bad text must not stop the program.

You need `endswith()` and slicing by bytes from Chapter [String](../basic/string#string-indexing-and-slicing).

:::

::: details Answer

```mojo
# src/basic/errors/parse_percent_exercise.mojo
def parse_percent(text: String) raises -> Int:
    if not text.endswith("%"):
        raise Error("'" + text + "' does not end with %")
    var number = Int(text[byte=0 : text.byte_length() - 1])
    if number < 0 or number > 100:
        raise Error("'" + text + "' is not between 0% and 100%")
    return number


def main():
    var bad = 0
    for text in ["85%", "85", "abc%", "120%", "7%"]:
        try:
            print(parse_percent(text))
        except e:
            print("Error:", e)
            bad += 1
    print("Bad texts:", bad)
```

```output mojo
85
Error: '85' does not end with %
Error: String is not convertible to integer with base 10: 'abc'
Error: '120%' is not between 0% and 100%
7
Bad texts: 3
```

Each call of `parse_percent()` gives us a blind box with a number or an error, and the loop opens the five boxes one by one. We do not have to check `"abc%"` ourselves. `Int()` raises an error with a good message, and `parse_percent()` passes it on, because it is marked with `raises`.

Did you put the `try` block inside the loop? If the loop is inside the `try` block, the program goes to `except` at the first bad text and never sees the rest of the list.

:::
