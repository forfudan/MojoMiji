---
description: "Functions that take functions in Mojo, compared with Python callbacks: function types, thin functions and closures, and functions that raise errors."
---

# Functions as arguments

In Chapter [Functions](../basic/functions#type-inference-of-lambda-expressions), we passed lambdas to the function `sort()`. In this chapter, we will write such functions ourselves, i.e., functions that take other functions as arguments. In Python, you may know them as functions with a **callback**.

In Python, there is nothing special about it. A function is an object, so you can pass it like a number or a list, and nobody asks you what kind of function it is. In Mojo, the compiler wants to know more: what does the function take, what does it return, does it capture any variables, and can it raise an error? All of this is part of the type of a function. In the end, we will have a small table that tells you which type accepts which functions.

This chapter will cover the following topics:

- [The type of a function](#the-type-of-a-function)
- [Functions that capture variables](#functions-that-capture-variables)
- [Functions that raise errors](#functions-that-raise-errors)
- [Which type should I use?](#which-type-should-i-use)

## The type of a function

Let's start with a function that calls another function twice:

::: code-group

```mojo
# src/advanced/function_arguments/apply_twice.mojo
def apply_twice(f: def(Int) thin -> Int, x: Int) -> Int:
    return f(f(x))


def double(x: Int) -> Int:
    return x * 2


def main():
    print(apply_twice(double, 3))
    print(apply_twice(lambda x: x + 1, 40))
```

```output mojo
12
42
```

```python
# src/advanced/function_arguments/apply_twice.py
def apply_twice(f, x: int) -> int:
    return f(f(x))


def double(x: int) -> int:
    return x * 2


def main():
    print(apply_twice(double, 3))
    print(apply_twice(lambda x: x + 1, 40))


main()
```

```output python
12
42
```

:::

The function `apply_twice()` takes two arguments: a function and an integer. The code `def(Int) thin -> Int` is the type of the first argument. It looks like the first line of a function definition without the names: the function takes an `Int` and returns an `Int`. In Python, you would write `Callable[[int], int]` for this, but the type is only a hint there.

The word `thin` means that the function does not carry any captured variables with it. This is true for `double()` and for our lambda. Since the signature already says what `f` takes and returns, we can leave out the types in the lambda.

## Functions that capture variables

Many useful functions are not thin. Let's say we want to count how many numbers in a list are bigger than a limit, and the limit is stored in a variable of `main()`. Next week, we may want to count the even numbers, or the negative ones. Thus, we write a function `count_if()`, which takes a list and another function that says yes or no to each number.

With the type `def(Int) thin -> Bool`, this does not work, because a function that uses the variable `limit` is not thin. For a nested function with `{imm limit}`, the compiler says that it `cannot be converted from 'def(x: Int) -> Bool' to 'def(Int) thin -> Bool'`. For the lambda `lambda x: x > limit`, you get the message `Could not infer capture convention of the captured value limit`, which you know from Chapter [Functions - `imm`, `mut`, and `var`](../basic/modifiers#nested-functions-and-closures). The solution is the form `Some[...]`, which we learned in Chapter [Generic and traits](../advanced/generic#traits). You can use it with the type of a function, too, if you leave out the word `thin`:

::: code-group

```mojo
# src/advanced/function_arguments/count_if.mojo
def count_if(numbers: List[Int], f: Some[def(Int) -> Bool]) -> Int:
    var count = 0
    for x in numbers:
        if f(x):
            count += 1
    return count


def main():
    var numbers: List[Int] = [3, 14, 15, 9]
    var limit = 10

    def is_big(x: Int) {imm limit} -> Bool:
        return x > limit

    print(count_if(numbers, is_big))
    print(count_if(numbers, lambda x: x > limit))
```

```output mojo
2
2
```

```python
# src/advanced/function_arguments/count_if.py
def count_if(numbers: list[int], f) -> int:
    count = 0
    for x in numbers:
        if f(x):
            count += 1
    return count


def main():
    numbers = [3, 14, 15, 9]
    limit = 10

    def is_big(x: int) -> bool:
        return x > limit

    print(count_if(numbers, is_big))
    print(count_if(numbers, lambda x: x > limit))


main()
```

```output python
2
2
```

:::

You can read `Some[def(Int) -> Bool]` as "some function that takes an `Int` and returns a `Bool`". It accepts functions with and without captured variables.

Recall from Section [Nested functions and closures](../basic/modifiers#nested-functions-and-closures) that a nested function has to say in curly brackets how it captures a variable, while a lambda can leave this out if it only reads the variable.

::: warning Passing a lambda variable without a result type

In Mojo v1.3.0, a lambda that is stored in a variable and has an inferred result type cannot yet be passed to an argument of a function type such as `def(Int) thin -> Int`. For example, with `var triple = lambda (x: Int): x * 3`, the call `apply_twice(triple, 3)` gives the error `TODO: function type conversions between closures not supported yet`. To work around it, write the result type, as in `lambda (x: Int) -> Int: x * 3`, or put the lambda directly in the call. If the type of the argument is written with `Some[...]`, the result type does not help a lambda like `triple`, which captures nothing. Put it directly in the call.

:::

## Functions that raise errors

There is one more thing that a function can do: it can raise an error. In Mojo, this is a part of the signature, so it is also a part of the type. Let's pass a function with `raises` to an argument without it:

```mojo fails
# src/advanced/function_arguments/raising_function_errors.mojo
# This code will not compile
def apply(f: def(Int) thin -> Int, x: Int) -> Int:
    return f(x)


def half(x: Int) raises -> Int:
    if x % 2 != 0:
        raise Error("not an even number")
    return x // 2


def main() raises:
    print(apply(half, 8))
```

```console
error: invalid call to 'apply': value passed to 'f' cannot be converted from 'def half(x: Int) raises thin -> Int' to 'def(Int) thin -> Int', function must not be 'raises'
```

This is reasonable. The function `apply()` promises that it never raises an error, but it cannot keep this promise if `f` raises one. In Python, you would only find out when the program runs.

To accept such a function, write `raises` in the type of `f`. Since `apply()` passes the error on, it needs the word, too:

::: code-group

```mojo
# src/advanced/function_arguments/raising_function.mojo
def apply(f: Some[def(Int) raises -> Int], x: Int) raises -> Int:
    return f(x)


def half(x: Int) raises -> Int:
    if x % 2 != 0:
        raise Error("not an even number")
    return x // 2


def double(x: Int) -> Int:
    return x * 2


def main() raises:
    print(apply(half, 8))
    print(apply(double, 8))
    try:
        print(apply(half, 7))
    except as e:
        print("Something went wrong:", e)
```

```output mojo
4
16
Something went wrong: not an even number
```

```python
# src/advanced/function_arguments/raising_function.py
def apply(f, x: int) -> int:
    return f(x)


def half(x: int) -> int:
    if x % 2 != 0:
        raise ValueError("not an even number")
    return x // 2


def double(x: int) -> int:
    return x * 2


def main():
    print(apply(half, 8))
    print(apply(double, 8))
    try:
        print(apply(half, 7))
    except ValueError as e:
        print("Something went wrong:", e)


main()
```

```output python
4
16
Something went wrong: not an even number
```

:::

Note that `double()` still works. A function that never raises an error is also welcome where an error would be allowed.

### Functions with an error type of their own

In Section [A struct as the error type](../basic/enums#a-struct-as-the-error-type) of Chapter Enums and unions, we wrote functions that raise an error type of their own. If `half()` is declared with `raises OddNumber`, we cannot pass it to the function `apply()` above, because `raises` alone means `raises Error`, and the two types of errors are different.

If you write `apply()` yourself, you can make the error type a parameter. The function then raises whatever `f` raises:

```mojo
# src/advanced/function_arguments/error_type_parameter.mojo
struct OddNumber(Writable):
    var value: Int

    def __init__(out self, value: Int):
        self.value = value


def apply[
    E: AnyType, //
](f: Some[def(Int) raises E -> Int], x: Int) raises E -> Int:
    return f(x)


def half(x: Int) raises OddNumber -> Int:
    if x % 2 != 0:
        raise OddNumber(x)
    return x // 2


def double(x: Int) -> Int:
    return x * 2


def main():
    print(apply(double, 8))
    try:
        print(apply(half, 7))
    except OddNumber as e:
        print(e.value, "is an odd number")
```

```output mojo
16
7 is an odd number
```

Here, `E` is the type of the error. The two slashes `//` after it mean that Mojo always infers this parameter from the function that you pass, so you never write it yourself. In the clause `except OddNumber as e:`, the error still has its field `value`. The call `apply(double, 8)` does not even need a `try` block, because the compiler knows that `double()` raises nothing.

If somebody else wrote `apply()` with a plain `raises`, you cannot change its signature. However, you can wrap your function in a lambda that has the right one:

```mojo
# src/advanced/function_arguments/wrap_in_lambda.mojo
struct OddNumber(Writable):
    var value: Int

    def __init__(out self, value: Int):
        self.value = value


def apply(f: Some[def(Int) raises -> Int], x: Int) raises -> Int:
    return f(x)


def half(x: Int) raises OddNumber -> Int:
    if x % 2 != 0:
        raise OddNumber(x)
    return x // 2


def main() raises:
    print(apply(lambda (x: Int) raises -> Int: half(x), 8))
```

```output mojo
4
```

The lambda raises the built-in `Error`, so an `OddNumber` is converted into one on the way. As we have seen, you still get the message, but the field is lost.

## Which type should I use?

The following table shows which functions you can pass to an argument of each type:

| Type of the argument `f`                                  | raises nothing | captures variables | `raises` | `raises OddNumber` |
| --------------------------------------------------------- | -------------- | ------------------ | -------- | ------------------ |
| `def(Int) thin -> Int`                                    | ✅             | ❌                 | ❌       | ❌                 |
| `Some[def(Int) -> Int]`                                   | ✅             | ✅                 | ❌       | ❌                 |
| `Some[def(Int) raises -> Int]`                            | ✅             | ✅                 | ✅       | ❌                 |
| `Some[def(Int) raises E -> Int]` with a parameter `E`     | ✅             | ✅                 | ✅       | ✅                 |

For most functions, `Some[def(Int) -> Int]` is a good choice. If the function that you call may fail, e.g., because it reads a file, add `raises`. The last form is the most flexible one, but it is also the longest, so I would only use it if the callers need the fields of their errors.

## Exercises

::: tip Exercise: which calls compile?

The function `repeat()` calls another function several times. Which of the three calls in `main()` compile? Try to answer before you run the program.

```mojo fails
def repeat(f: Some[def(Int) -> Int], x: Int, times: Int) -> Int:
    var result = x
    for _ in range(times):
        result = f(result)
    return result


def half(x: Int) raises -> Int:
    if x % 2 != 0:
        raise Error("not an even number")
    return x // 2


def main() raises:
    var step = 5
    print(repeat(lambda x: x * 2, 1, 10))
    print(repeat(lambda x: x + step, 0, 3))
    print(repeat(half, 40, 3))
```

:::

::: details Answer

The first two calls compile. The first lambda captures nothing, and the second one captures `step`, which is fine for `Some[...]`. The third call does not compile, because `half()` may raise an error. To allow it, write `raises` twice: in the type of `f`, and in the signature of `repeat()`:

```mojo
# src/advanced/function_arguments/repeat_exercise.mojo
def repeat(f: Some[def(Int) raises -> Int], x: Int, times: Int) raises -> Int:
    var result = x
    for _ in range(times):
        result = f(result)
    return result


def half(x: Int) raises -> Int:
    if x % 2 != 0:
        raise Error("not an even number")
    return x // 2


def main() raises:
    var step = 5
    print(repeat(lambda x: x * 2, 1, 10))
    print(repeat(lambda x: x + step, 0, 3))
    print(repeat(half, 40, 3))
```

```output mojo
1024
15
5
```

:::

::: tip Exercise: change all the numbers

Write the body of the function `apply_to_all()`, which replaces each number `x` in the list by `f(x)`. Then use it with a lambda to take the discount off every price.

```mojo norun nocheck
def apply_to_all(mut numbers: List[Int], f: Some[def(Int) -> Int]):
    ...


def main():
    var prices: List[Int] = [10, 20, 30]
    var discount = 3
    ...
    print(prices)
```

:::

::: details Answer

```mojo
# src/advanced/function_arguments/apply_to_all_exercise.mojo
def apply_to_all(mut numbers: List[Int], f: Some[def(Int) -> Int]):
    for ref x in numbers:
        x = f(x)


def main():
    var prices: List[Int] = [10, 20, 30]
    var discount = 3
    apply_to_all(prices, lambda x: x - discount)
    print(prices)
```

```output mojo
[7, 17, 27]
```

Did you remember `ref` in the loop (see Section [Iterate over a list](../basic/composite#iterate-over-a-list) of Chapter Data types - composite)? Without it, `x` is read-only. You can also write `for i in range(len(numbers)):` and `numbers[i] = f(numbers[i])`.

:::
