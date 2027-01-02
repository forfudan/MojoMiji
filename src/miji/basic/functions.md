---
description: "Functions in Mojo, compared with Python: def, positional, keyword, and variadic arguments, the keywords imm, mut, and var, overloading, and lambda expressions."
---

# Functions

> laziness brings creativity.  
> -- Yuhao Zhu, *Gate of Heaven*

Now we are familiar with variables in Mojo. This chapter continue with
functions.

This chapter covers the following topics:

- Why we need functions
- Declaration and usage of functions
- Functions defined with `def`, and raising functions
- The `main()` function and the REPL
- Positional and keyword arguments, default values, and variadic arguments
- Mutability of arguments, with the keywords `imm`, `mut`, and `var`
- Function overloading
- Lambda expressions and their type inference
- Nested functions and closures, with captured variables
- Exercises

## Code re-use

Maybe in other parallelled worlds, programming and programming languages will
look very different. But I believe that, no matter how the science and
technologies evolves in these worlds, people (or other intelligent beings) will
still come up with the concept of functions at the very early stage of their
programming journey. It is because functions allow us to encapsulate pieces of
code that we can reuse multiple times, saving us from writing the same code over
and over again. Functions also help us to organize our code in a more modular
way, making it easier to maintain and share.

To quickly demonstrate the power of functions, consider the following example:

::: code-group

```mojo
# src/basic/functions/areas_of_circles.mojo
def main():
    var pi = 3.1415
    var radius_1: Float64 = 1.0
    var area_1 = pi * radius_1 * radius_1
    print("Area of Circle 1 with radius", radius_1, "is", area_1)

    var radius_2: Float64 = 2.0
    var area_2 = pi * radius_2 * radius_2
    print("Area of Circle 2 with radius", radius_2, "is", area_2)

    var radius_3: Float64 = 3.0
    var area_3 = pi * radius_3 * radius_3
    print("Area of Circle 3 with radius", radius_3, "is", area_3)
```

:::

In the example code, we sequentially calculate the area of three circles with
different radii. The code is working, but not elegant. We have to repeat the
same code three times, which is not only verbose but also difficult to maintain:
In case we want to change the formula for calculating the area of a circle, we
have to change it in three places.

The way to improve the code is to use functions. Functions in programming
languages are similar to mathematical functions, which take some inputs and
return some outputs. The very case above, if represented as a mathematical
function `f(x)`, would look like this:

$y = f(x) = \pi \cdot x^2$

It takes in the variable `x` representing radius, conducts some calculation, and
returns the variable `y` representing area. When you want to calculate the area
of circles with different radii, you can simply call the function `f()` with the
radius as the input, e.g., `f(1.0)`, `f(2.0)`, and `f(3.0)`.

In Mojo, we can similarly write a function and re-use it as follows:

::: code-group

```mojo
# src/basic/functions/areas_of_circles_with_functions.mojo
def area_of_circle(radius: Float64) -> Float64:
    var pi = 3.1415
    return pi * radius * radius


def main():
    print("Area of Circle 1 with radius 1.0 is", area_of_circle(1.0))
    print("Area of Circle 2 with radius 2.0 is", area_of_circle(2.0))
    print("Area of Circle 3 with radius 3.0 is", area_of_circle(3.0))
```

:::

This code is much more concise and elegant. In case you want to modify the
formula for calculating the area of a circle, you only need to change it in one
place, i.e., the function `area_of_circle()`.

## Declaration and usage

In Mojo, functions are composed of two parts: a declaration line and a body.

- The declaration line starts with the keyword `def`. Then there goes function
  name, which must be a valid identifier. This is followed by inputs to the
  function, which called "parameters" or "arguments", wrapped within brackets or
  parentheses. Finally, there is an optional `raises` keyword and an arrow
  pointing to the return type of the function.
- The body of the function is indented by four spaces. It contains the code that
  will be executed when the function is called.
- At the end of the function body, you can use the `return` keyword to return a
  value from the function. The type of the returned value must match the return
  type indicated in the declaration line. If the function does not return a
  value, you can omit the `return` statement. In this case, the function will
  return `None` by default.

To illustrate, the following is the general syntax of a function declaration in
Mojo.

```mojo
def function_name[parameter1: Type1, parameter2: Type2, ...](argument1, argument2, ...) raises -> ReturnType:
    ...
    return
```

Note that there is something wrapped within square brackets `[]`. This is related to parameterization. Python 3.12 added a similar syntax, `def f[T](x: T)`, but only for type checkers, while the Mojo compiler itself uses what is in the brackets. We will cover it in Chapter [Parameterization](../advanced/parameterization.md) as an advanced topic. For now, you only need to know how to read it: the square brackets hold what the compiler has to know before the program runs, e.g., a type as in `List[Int]`, and the parentheses hold the values that are given when the program runs. (The square brackets after a value, e.g., `numbers[0]`, are still an index, as in Python.) Thus, you can call `f[3](x)` if somebody else has written such a function, even if you cannot write one yourself yet. The following is a simplified version of the function declaration syntax:

```mojo
def function_name(argument1, argument2, ...) raises -> ReturnType:
    ...
    return
```

:::::: info Python's functions

In Python, functions are defined using the `def` keyword. For example, the
following functions returns the sum of two numbers (with or without type hints.)

::: code-group

```python
def mysum(a, b):
    return a + b

def mysum(a: int, b: int) -> int:
    return a + b
```

:::

::::::

Using functions is easy. Just like in Python, you can call a function by its
name followed by parentheses containing the arguments. For example, to call the
abstract `function_name()` defined above, you can write:

::: code-group

```mojo norun nocheck
def main():
    var result = function_name(variable1, variable2)
```

```python norun nocheck
def main():
    result = function_name(variable1, variable2)
```

:::

## Defining a function with `def`

The `def` keyword is borrowed from Python. It lets you define functions in a way
that is very similar to Python. For example, we can translate the Python
function `mysum` above into Mojo code as follows:

```mojo
# src/basic/functions/mysum.mojo
def mysum(a: Int, b: Int) -> Int:
    return a + b


def main():
    var a: Int = 1
    var b: Int = 2
    var c = mysum(a, b)
```

You will see that Mojo code is almost identical with Python's code
**with type hint**. We have already seen this in the previous Chapter
[Convert Python code into Mojo](../move/examples.md).

But remember, in Mojo, you **have to** always indicate the types of the
arguments and the return type. Failing to do so will cause a compilation error. If you forget the type of an argument, the message is `argument type must be specified`. If you forget the return type, Mojo thinks that the function returns `None`, and you get a message like `cannot implicitly convert 'Int' value to 'None' in return value`.

A function can also return several values, e.g., the smallest and the biggest number of a list. See Section [Return several values from a function](../basic/collections#return-several-values-from-a-function) of Chapter Data types - dictionary, set, and tuple.

In the previous example, when you call the function `mysum()`, the compiler
checks whether the types of the values passed into the function match with the
types that are indicated in the function. This check can also be done in an
early stage by the Mojo extension (LSP) in VS Code, which helps you detect bugs
in your code as soon as you write it.

Indicating the type of the returned value of function in can also help Mojo
compiler to infer the type of the variable that stores the return value. In the
last line of the previous example, we write `var c = mysum(a, b)` but not
`var c: Int = mysum(a, b)`. This is because the return type of the function
`mysum` is already indicated as `Int`, so `c` can only be an `Int`. You do not
need to explicitly declare the type of the variable `c` again (though it may
still be helpful for readers to quickly known the type of `c`).

## Raising functions

A function that may raise an error must say so, by putting the keyword `raises`
between the argument list and the arrow:

```mojo nocheck
def divide(a: Int, b: Int) raises -> Int:
    if b == 0:
        raise Error("Cannot divide by zero.")
    return a // b
```

This is not optional. If the body of your function can raise, and you forget the
keyword, the compiler stops you:

```console
error: 'raise' requires a surrounding 'try' block or the enclosing function to declare 'raises'
```

The rule spreads upwards: a function that **calls** a raising function is itself a raising function, so it needs `raises` too. Otherwise, you get `error: cannot call function that may raise in a context that cannot raise`. That is why you will see `def main() raises:` so often in this Miji. We will look at errors themselves in Chapter [Error handling and raises](../basic/errors.md).

::: tip Which functions raise?

Some operations raise, as in Python. For example, converting a string to a number or importing a Python module may raise. However, dividing an integer by zero does **not** raise in Mojo: the result is an unreliable number, and on some computers the program may crash. Thus, check the divisor yourself. Dividing a `Float64` by zero does not raise either: it gives `inf`, `-inf`, or `nan`.

To find out whether a function raises, write the code without `raises` first, and let the compiler tell you.

:::

::: background Why Mojo has only `def`

Mojo used to have a second keyword for defining functions: `fn`. It is not present in Python. If you read Mojo code written before mid-2026, or older versions of this Miji, you will meet it everywhere:

```mojo
fn mysum(a: Int, b: Int) -> Int:
    return a + b
```

At first, the two keywords behaved differently. A `def` function was the loose, Pythonic one: its arguments could go without types, it was assumed to raise, so `raises` was never written, and assigning to an argument silently made a mutable copy of it. A `fn` function was the strict one: it had to declare `raises`, and its arguments were read-only.

These differences went away one at a time. Mojo v25.3 required types on `def` arguments, and Mojo v25.4 stopped making `def` arguments mutable. The design note [Mutable `def` arguments - removed](https://github.com/modular/modular/blob/main/Mojo/proposals/mutable-def-arguments.md) explains that the hidden copy behind them was a "known-broken model" that caused compiler bugs. After that, the only difference left was the implicit `raises`.

In February 2026, the proposal [Remove fn from Mojo, def no longer implies raises](https://github.com/modular/modular/blob/main/Mojo/proposals/fn-to-def-migration.md) asked to drop `fn` and to make `def` non-raising by default. It says that the two keywords caused "confusion and friction", because "a common question is: 'When do I use `def`, and when do I use `fn`?'" It also says that error handling "is part of a function's contract", so a function that can raise should say so.

The proposal was discussed on the [Modular forum](https://forum.modular.com/t/proposal-removing-fn-from-mojo-def-no-longer-implies-raises/2778). Two kinds of objections came up. One user asked to make `def` non-raising now but to keep `fn` until after v1.0, because it was too early to close "the door on having `def` be different than `fn`". Chris Lattner answered that the split "was well intentioned back when we had a bunch of behavioral differences, today it doesn't make sense IMO", and that if the distinction is needed later, "we can always invent a new function keyword" ([post 5](https://forum.modular.com/t/proposal-removing-fn-from-mojo-def-no-longer-implies-raises/2778/5)). Other users agreed to have one keyword, but would rather have kept `fn` than `def`, e.g., because `fn` "makes it clear at a glance that *this is not Python code*" ([post 12](https://forum.modular.com/t/proposal-removing-fn-from-mojo-def-no-longer-implies-raises/2778/12)).

So: **write `def`, and read every `fn` you meet in old code as a `def`.** Some finer points, in case you are debugging old code:

- In Mojo v25.3 and earlier, a `fn` argument was immutable and assigning to it was a compile error, while assigning to a `def` argument created a mutable copy at a new address, leaving the caller's variable untouched.
- From v25.4, `def` arguments are read-only too. The only remaining difference was the `raises` keyword.
- From v0.26.2, `def` no longer raises implicitly, so `raises` is explicit for both, and `fn` is deprecated.
- From v1.0.0b1, the compiler warns about `fn`.
- From v1.0.0b2, `fn` is an error: `error: 'fn' has been removed; use 'def' instead`.

:::

## `main()` function and REPL

You have already learned about this in your
[first Mojo program](../start/hello). Let's recap it here.

In order to executing the code in a Mojo file, you have to define a function
named `main()`. This is similar to many other programming languages, such as C,
Java, and Rust. The `main()` function serves as the entry point of the program,
where the execution starts.

There is only one exception: If you are in the Read-Eval-Print Loop (REPL) mode,
such as in terminal or Jupyter Notebook, you do not need to define a `main()`
function. You can write code directly in the cell and it will be executed
immediately.

To demonstrate this, you open your terminal (`Command + J` in VS Code) and type
`pixi run mojo`, then you will enter the REPL mode. You can write code directly
in the terminal, such as:

::: code-group

```sh [mojo]
  1> var day = 1 
  2. var month = 1 
  3. var year = 2025 
  4. print("Today is", day, "-" , month, "-", year) 
```

:::

Click enter, and you will see the output immediately:

```console
Today is 1 - 1 - 2025
(Int) day = 1
(Int) month = 1
(Int) year = 2025
```

The first line is the output of the `print()` function. From the second line,
you can see that the Mojo REPL will automatically print the type and value of
the variable you defined.

:::::: info The main() function in Python

In Python, the `main()` function is not needed. The interpreter will
automatically run all the code in the file you run or import.

Notably, the Python interpreter will set the special variable `__name__` of the
file that you are directly executing to `"__main__"`. Recall that we can use the
expression `if __name__ == "__main__"` to prevent the code from a module from
being executed when it is imported by another Python file.

Nevertheless, some Python users still define a `main()` function in their code,
and then call it at the end of the file. They may find Mojo's `main()` function
more comfortable. Here is a Python example with `main()` function:

::: code-group

```python
def main():
    print("Hello, world!")

main()  # Run the main function
```

:::

::::::

## Arguments

Arguments are the values (sometimes also the type and the address) that are
passed into a function when the function is being called. Depending on use
cases, an arguments can be regarded as an alias to a variable, or a copy of the
variable.

::: info Arguments vs Parameters

In Python, some people use the terms "arguments" and "parameters"
interchangeably. Some people may distinguish them by saying that "parameters"
are the variables that are defined in the function (from the perspective of the
inner scope, the callee), while "arguments" are the values that are passed into
a function (from the perspective of the outer scope, the caller).

In Mojo, we reserve the term "parameter" for other purposes (we will cover this
in Chapter [Parameterization](../advanced/parameterization.md) later) and use the
term "argument" to refer to both the values that are passed into a function and
the variables that are defined in the function itself.

Thus, as a new Magician, you should stop using the term "parameter" to refer to
something that you do in Python. Just call the things within parentheses
"arguments" no matter they are in a function declaration or a function call.
This will help you to avoid confusion in the future.

:::

### Conceptual model

Recall the conceptual model of variables I discussed in the chapter
[Variables](../basic/variables). You can also think of arguments in the same
way. An argument is a quaternary of a name, a type, an address, and a value:

- **Name**: The name of the argument is defined in the function declaration. You
  can use this name to refer to the argument within the function body. You
  cannot re-define the name of the argument within the function body, as it will
  cause a compilation error. The name of the argument is not necessarily the
  same as the name of the variable you pass into the function.
- **Type**: The type of the argument is also defined in the function
  declaration. It indicates what kind of value the argument can accept. The type
  of the argument must match the type of the value you pass into the function
  and will be checked by the Mojo compiler.
- **Address**: Depending on the use cases, the address of the argument can
  either be the same as the address of the variable you pass into the function,
  or a new address that is allocated for the argument. This is determined by
  several modifier keyword before the argument^[Mojo compiler will also
  determine whether a copy is needed even though we ask for a copy. It is a kind
  of optimization.], which we will discuss later.
- **Value**: The value of the argument is equal to the value of the variable
  that you pass into the function. Depending on the use cases, a copying action
  of the value may happen or not. This is also determined by the modifier of the
  argument, which we will discuss later.

### Positional arguments

For some arguments, you can pass in the values without writing the name of the
arguments. The values will be matched to the arguments by their position. This
is called "positional arguments".

In the following example, the value `1` and `3.1415` are passed into the
function `my_subtract()`. Mojo will match the first value `1` to the first argument
`a`, and the second value `3.1415` to the second argument `b`. If you switch the
order of the values, the result will be different.

::: code-group

```mojo
def my_subtract(a: Float64, b: Float64) -> Float64:
    return a - b

def main():
    var a = my_subtract(1, 3.1415)
    var b = my_subtract(3.1415, 1)
    print(a == b)  # False
```

:::

### Keyword arguments

For other arguments, you pass in the values by also writing the name of the
arguments. This is called "keyword arguments". The values will be matched to the
arguments by their names, not by their positions. This allows you to pass in the
values in any order, as long as you specify the names of the arguments.

In the following example, the argument `b` can comes before the argument `a` if
you explicitly indicate their names.

::: code-group

```mojo
def my_subtract(a: Float64, b: Float64) -> Float64:
    return a - b

def main():
    var a = my_subtract(a=1, b=3.1415)
    var b = my_subtract(b=3.1415, a=1)
    print(a == b)  # True
```

:::

From the previous two examples, you can see that Mojo allows you to positional
arguments and keyword arguments are not mutually exclusive. You can use both in
the same function call. For example, you can pass in the first argument by its
position and the second argument by its name. However, you cannot pass in the
first argument by its name and the second argument by its position. See the
following example:

::: code-group

```mojo
def my_subtract(a: Float64, b: Float64) -> Float64:
    return a - b

def main():
    var a = my_subtract(1, b=3.1415)  # This is allowed
    var b = my_subtract(3.1415, a=1)  # This will cause an error
```

:::

This will cause the following compilation error:

```console
error: invalid call to 'my_subtract': missing required argument: 'b'
    var b = my_subtract(3.1415, a=1)  # This will cause an error
            ~~~~~~~~~~~^
```

If you write a single `*` between the arguments, as in `def greet(name: String, *, times: Int)`, all arguments after it must be given by their names. This works just as in Python.

### Default values

You can give an argument a default value with `=`, just as in Python. If you do not pass in a value for this argument, the function uses the default value:

::: code-group

```mojo
# src/basic/functions/default_values.mojo
def greet(name: String, greeting: String = "Hello", times: Int = 1):
    for _ in range(times):
        print(greeting, name)


def main():
    greet("Ada")
    greet("Ada", "Good morning")
    greet("Ada", times=2)
```

```output mojo
Hello Ada
Good morning Ada
Hello Ada
Hello Ada
```

:::

In the last call, the value of `greeting` is left out, and the value of `times` is given by its name.

Arguments without a default value have to come first. If you write `def greet(greeting: String = "Hello", name: String):`, you get an error, just as in Python:

```console
error: required positional argument follows optional positional argument; change the ordering
def greet(greeting: String = "Hello", name: String):
                                      ^     ~~~~~~
```

Note that the default value is not computed again for every call. Python computes it once, when it reaches the line with `def`, while the Mojo compiler computes it before the program runs. Thus, in Mojo, it has to be something that the compiler can compute, for example, a number, a string, or a list of them. However, the current time is not known to the compiler, so `time: Float64 = perf_counter()` does not compile.

Because Python computes the default value only once, a list as a default value is a well-known source of bugs in Python: all calls share the same list. The good news is that this cannot happen in Mojo. We will see why in Section [A list as a default value](#a-list-as-a-default-value), after we have discussed the mutability of arguments.

### Variadic arguments

You use the `*` symbol before the argument name to indicate that the function
can accept a variable number of arguments. This is called "variadic arguments".
It allows you to pass in an arbitrary number of values of the homogenous type
into the function, which will be stored in a array-like structure, e.g,
`VariadicList`.

In the following example, by putting an `*` before `flts`, you can pass in any
number of `Float64` numbers into the function and get their summation. The
values you passed into the function will be stored in a `VariadicList` object.

::: code-group

```mojo
def sum_floats(*numbers: Float64) -> Float64:
    var s: Float64 = 0
    for i in numbers:  # Iterate over the variadic list
        s += i         # Note that the iterator returns a value but not a pointer
    return s

def main():
    var a = sum_floats(0.1, 0.2, 0.3)
    print(a)
```

```output mojo
0.6000000000000001
```

:::

Note that you cannot unpack a list into such an argument. In Python, you can write `sum_floats(*my_list)`, but this does not compile in Mojo. If you already have a list, write a function that takes a list.

## Mutability of arguments

If an argument is mutable, it means that the function can modify the value of
the argument, i.e., the value (belonging to a variable outside the function)
that passed into the function. In Python, this mutability is determined by the
type of the value. In Mojo, however, you have more control over the mutability
of the arguments. Although there is a default behavior, you can always
explicitly define the mutability of the arguments in the function declaration.

The mutability of the arguments is defined by several keywords, namely, `imm`,
`mut`, and `var`. I will also call them "mutability modifiers" in this Miji.
Let's discuss them here one by one. Later, after we have introduced the concept
of ownership, **we will revisit these keywords** and discuss more about the
references system of Mojo in Chapter [References and pointers](../advanced/references.md).

Let's start with something that you do every day in Python: a function that changes a list. The following function adds one to each number:

::: code-group

```mojo
# src/basic/functions/add_one.mojo
def add_one(mut numbers: List[Int]):
    for i in range(len(numbers)):
        numbers[i] += 1


def main():
    var a: List[Int] = [1, 2, 3]
    add_one(a)
    print(a)
```

```output mojo
[2, 3, 4]
```

```python
# src/basic/functions/add_one.py
def add_one(numbers: list[int]):
    for i in range(len(numbers)):
        numbers[i] += 1


def main():
    a = [1, 2, 3]
    add_one(a)
    print(a)


main()
```

```output python
[2, 3, 4]
```

:::

Great, this works as you would expect. The only new thing is the word `mut` before the argument `numbers`. It allows the function to change the variable of the caller. If you leave it out, `numbers` is read-only, and you get this error:

```console
error: expression must be mutable for in-place operator destination
        numbers[i] += 1
        ~~~~~~~^~~
```

If the function calls a method that changes the list, e.g., `numbers.append(4)`, the same mistake gives you another message: `invalid use of mutating method on rvalue of type 'List[Int]'`. You have met the word "R-value" in Chapter [Literals and type inference](../basic/literal), where it was a value without an address. Here, the compiler uses it more loosely: it just means that you may read `numbers`, but not change it.

The following table shows your three choices:

| You write         | May the function change the argument? | Does the caller see the change? | Use it if the function ...                    |
| ----------------- | ------------------------------------- | ------------------------------- | --------------------------------------------- |
| nothing, or `imm` | No                                    | There is no change              | only reads the value                          |
| `mut`             | Yes                                   | Yes                             | changes the variable of the caller            |
| `var`             | Yes                                   | No                              | needs a value of its own to change or to keep |

You may think that every list argument in Python behaves as if it had `mut`. This is true as long as the function only changes the list in place. Let's see what happens if the function assigns a whole new list to the argument:

::: code-group

```mojo
# src/basic/functions/reset.mojo
def reset(mut numbers: List[Int]):
    numbers = [0]


def main():
    var a: List[Int] = [1, 2, 3]
    reset(a)
    print(a)
```

```output mojo
[0]
```

```python
# src/basic/functions/reset.py
def reset(numbers: list[int]):
    numbers = [0]


def main():
    a = [1, 2, 3]
    reset(a)
    print(a)


main()
```

```output python
[1, 2, 3]
```

:::

The results are different! In Python, the argument is another sticker on the same list. Thus, `numbers = [0]` only moves this sticker to a new list, and the list of the caller stays as it was. In Mojo, a `mut` argument is an **alias** (body double) of the variable of the caller. Thus, `numbers = [0]` puts a new value into the vault of the caller. The following two figures show the moment after this line:

```values
title: Python: `numbers` is moved to a new list

[names]
a {#a}
numbers {#n}

[heap]
{#old}
  1 | 2 | 3
{#new}
  0 {.hl}

a -> old
n -> new
```

```values
title: Mojo: `numbers` is another name of `a`, and there is only one list

[stack]
`a`, called `numbers` in `reset()`: List[Int] {#a}
  pointer {#p} | length: 1

[heap]
{#new}
  0 {.hl}

p -> new
```

### Keyword `imm`

If an argument is declared with the keyword `imm` ("immutable"), then a
read-only reference of the value is passed into the function. If we apply our
[conceptual model of variables](../basic/variables.md#conceptual-model-of-mojo-variables),
the following things will happen:

1. The argument will get the same address as the variable you passed into the
   function, so it can access the value at that address. A very small value, e.g., an `Int`, may be handed over as a copy instead, because this is just as cheap. You will not notice any difference, since you cannot change it anyway.
1. The value at the address is marked as "immutable", meaning that you cannot
   change it within the function. The value of the variable outside the function
   will thus be protected from being modified.

If we apply the
[four-status model of ownership](../advanced/ownership.md#four-statuses-of-ownership)
introduced in Chapter [Ownership](../advanced/ownership.md) later, this means
that a **immutable referenced status** is created.

---

The `imm` convention is memory efficient because a big value, e.g., a long list, is never copied in the
function call. `imm` is also safe because no changes are allowed to be made on
the original address in the memory, so the variable outside the function will
not be unintentionally modified. Therefore, `imm` is the **default behavior** of
arguments in Mojo functions.

To emphasize, if you do not put any keywords before the argument, Mojo will
automatically assume that the argument is modified by the `imm` keyword. This
will generate a read-only reference of the value passed into the function.

Thus, the following two functions are thus equivalent.

::: code-group

```mojo
def foo(imm some: Int) -> None:
    print(some)

def foo(some: Int) -> None:  # default is `imm`
    print(some)
```

:::

---

Here is an example that reads the elements of a list and returns the longest one. Note that
the keyword `imm` can be omitted, as it is the default behavior of arguments.

```mojo
# src/basic/functions/longest_word.mojo
def longest(imm words: List[String]) -> String:
    var result = ""
    for word in words:
        if word.byte_length() > result.byte_length():
            result = word
    return result


def main():
    var words: List[String] = ["Mojo", "Miji", "is", "interesting"]
    print(longest(words))
    print(words)
```

```output mojo
interesting
[Mojo, Miji, is, interesting]
```

Attempting to change the value of an `imm` argument will cause an error at
compile time. See the following example:

::: code-group

```mojo
# src/basic/functions/read_keyword_change.mojo
# This code will not compile
def changeit(imm some: List[Int]) -> List[Int]:
    some[0] = 100


def main():
    var a: List[Int] = [1, 2, 3, 4, 5]
    changeit(a)
```

:::

This will cause the following compilation error:

```console
error: expression must be mutable in assignment
    some[0] = 100
    ~~~~^~~
```

::: tip `^` has no effect on an `imm` argument

The transfer operator `^` (see Chapter [Copy and move](../basic/copy)) only helps when the argument takes ownership, i.e., when it is a `var` argument. If the argument only borrows the value (`imm`), there is nothing to transfer, and Mojo warns you about this:

```mojo
def show(lst: List[Int]):
    print(lst)


def main():
    var a: List[Int] = [1, 2, 3]
    show(a^)
```

```console
warning: this value is borrowed here, so the transfer has no effect and can be removed
    show(a^)
          ^
```

:::

::: details The names this keyword has had

This keyword has been renamed twice. It was `borrowed` before Mojo v24.6, then
`read`, and since **Mojo v1.0.0** it is `imm`. There were other proposals along
the way, such as `immut`.

Mojo v1.0.0 made `imm` the preferred spelling, and v1.1.0 removed `read`. Old code that uses it fails with:

```console
error: 'read' was removed; use 'imm'
```

For the history of these keywords and the reasons behind each rename, see the collapsed box "How `borrowed` and `inout` became `imm` and `mut`" in Section [Conventions of references](../advanced/references.md#conventions-of-references) of Chapter [References and pointers](../advanced/references.md).

:::

### Keyword `mut`

::: info `inout` vs `mut`

Do you know that the keyword `mut` was named as `inout` before Mojo version
24.6? The `inout` keyword has been gradually deprecated and faded out in the
Mojo programming language.

:::

The keyword `mut` allows you to pass a mutable reference of the value into the
function. In other words, the following things will happen:

1. The argument will get the same address as the variable you passed into the
   function, so it can access the value at that address.
1. The argument is marked as "mutable", meaning that you can change the value at
   the **address** of the argument within the function. Since the address of the
   argument is the same as that of the variable you passed into the function,
   this means that the value of the variable outside the function will also be
   modified.

If we apply the
[four-status model of ownership](../advanced/ownership.md#four-statuses-of-ownership)
introduced in Chapter [Ownership](../advanced/ownership.md) later, this means
that a **mutable referenced status** is created.

Let's take a small number as an example. If we call the following function with `var x: Int8 = 5`, then `a` is an alias of `x` at the same address:

```mojo norun nocheck
def changeit(mut a: Int8):
    a = 10
```

When the function starts, before the line `a = 10` runs, the memory looks as follows:

```memory
[stack] `a` is passed with `mut`: it is `x` under another name
name    | | | `a`
Value   | | | 00000101 {.hl} | | | |
Address | 16b6a8fae | 16b6a8faf | 16b6a8fb0 | 16b6a8fb1 | 16b6a8fb2 | 16b6a8fb3
name    | | | `x`
```

There is only one value, and it has two names. Thus, `a = 10` also changes `x`.
If an argument is `mut`, you cannot pass the same list to another argument in the same call. For example, `extend(a, a)` does not compile for `def extend(mut a: List[Int], b: List[Int])`, because the function could change `b` without noticing it. Pass a copy instead, i.e., `extend(a, a.copy())`.

:::::: details What happens in the memory - `mut`

The following example examines the functionality of the `mut` keyword
**from the memory's perspective**, so that you can understand the concepts and
mechanics better. For this purpose, we need to import the `Pointer` class from
the `memory` module, which allows us to print the address of a variable or an
argument.

::: code-group

```mojo
# src/basic/functions/mut_keyword.mojo
from std.memory import Pointer


def changeit(mut a: Int8) raises:
    a = 10
    print(
        String(
            "In function call: argument `a` is of the value {} and the"
            " address {}"
        ).format(a, String(Pointer(to=a)))
    )


def main() raises:
    var x: Int8 = 5
    print(
        String(
            "Before change:    variable `x` is of the value {} and the"
            " address {}"
        ).format(x, String(Pointer(to=x)))
    )
    changeit(x)
    print(
        String(
            "After change:     variable `x` is of the value {} and the"
            " address {}"
        ).format(x, String(Pointer(to=x)))
    )
```

```output mojo
Before change:    variable `x` is of the value 5 and the address 0x16b6a8fb0
In function call: argument `a` is of the value 10 and the address 0x16b6a8fb0
After change:     variable `x` is of the value 10 and the address 0x16b6a8fb0
```

:::

Let's use a diagram to illustrate what happens in the memory when you run the
code.

First, you create variable with the name `x` and type `Int8,` and assign value
`5` to it. Mojo assigns a space in the memory, which is of 1-byte (8-bit) length
at the address `16b6a8fb0` and store the value `5` as `00000101` (binary
representation) at the address. See the following illustration.

```memory
[stack] `var x: Int8 = 5` in `main()`
Value   | | | 00000101 {.hl} | | | |
Address | 16b6a8fae | 16b6a8faf | 16b6a8fb0 | 16b6a8fb1 | 16b6a8fb2 | 16b6a8fb3
name    | | | `x`
```

Next, you pass this value into the function `changeit()` with the `mut` keyword.
Mojo will then mark argument `a` as a **mutable** reference of `x`. The argument
`a` is an alias of `x`, which means they are of the same type and has the same
address `16b6a8fb0`. See the illustration above this box.

Then, you assign a value `10` to the `a`. Since `a` is marked as **mutable**,
this re-assignment of value is allowed. The new value `00001010` (binary
representation of the integer 10) is then stored into the memory location at
address `16b6a8fb0`. Now the updated illustration of the memory goes as follows.

```memory
[stack] `a = 10` in `changeit()` changes the byte of `x`
name    | | | `a`
Value   | | | 00001010 {.hl} | | | |
Address | 16b6a8fae | 16b6a8faf | 16b6a8fb0 | 16b6a8fb1 | 16b6a8fb2 | 16b6a8fb3
name    | | | `x`
```

Finally, you go out of the function `changeit()` and back to the `main()`
function. The name `a` can no longer be used. But the value belongs to `x`, which is
still there, and it is now `10`. The final illustration of the memory is
as follows:

```memory
[stack] back in `main()`: `a` is gone, `x` is now 10
Value   | | | 00001010 {.hl} | | | |
Address | 16b6a8fae | 16b6a8faf | 16b6a8fb0 | 16b6a8fb1 | 16b6a8fb2 | 16b6a8fb3
name    | | | `x`
```

::::::

:::::: tip Compared to Rust

You can modify the value of passed-in variable at its original address if you
use `mut` keyword. It is similar to Rust's mutable reference, e.g.,
`fn foo(a: &mut i8)`. But keep in mind that the reference in Mojo is more an
alias than a safe pointer, which means a de-referencing is not needed. We will
cover this topic in detail in Chapter [Ownership](../advanced/ownership) and
[References and pointers](../advanced/references).

Let's re-write the previous example in Rust for comparison.

::: code-group

```rust
fn changeit(a: &mut i8) {
    *a = 10;
}

fn main() {
    let mut x: i8 = 5;
    changeit(&mut x);
    println!("x = {}", x);
}
```

```mojo
def changeit(mut a: Int8):
    a = 10

def main():
    var x: Int8 = 5
    changeit(x)
    print("x =", x)
```

:::

::::::

### Keyword `var`

The keyword `var` gives the function a value of its own, which is usually a **copy** of the value that you pass in.
In other words, the following things will happen:

1. The value of the variable you passed into the function will be copied to a
   new address in the memory, and the argument of the function will get this new
   address and the value at that address.
1. The argument **owns** the value at the new address. It can modify the value
   at the address.
1. Since the address of the argument in the function is different from that of
   the variable you passed into the function, the value of the variable outside
   the function will not be modified.

If we apply the
[four-status model of ownership](../advanced/ownership.md#four-statuses-of-ownership)
introduced in Chapter [Ownership](../advanced/ownership.md) later, this means
that a **isolated status** is created.

::: info the very same `var` keyword

You may notice that the keyword `var` is also used to declare a variable. Yes,
they are the very same keyword. When using `var` in the function declaration, it
indicates that the argument is an **owned copy** of the value passed in, just
like that you declare a new variable in the function scope that owns its value.

Simplicity is good. That is why Mojo reuses the same keyword here.

:::

For an `Int` or a `String`, Mojo makes this copy for you. However, recall from Chapter [Copy and move](../basic/copy) that a list is never copied silently. If you pass a list to a `var` argument, you get an error:

```mojo fails
# src/basic/functions/with_zero_errors.mojo
# This code will not compile
def with_zero(var numbers: List[Int]) -> List[Int]:
    numbers.append(0)
    return numbers^


def main():
    var a: List[Int] = [1, 2, 3]
    var b = with_zero(a)
    print(a, b)
```

```console
error: value of type 'List[Int]' cannot be implicitly copied, it does not conform to 'ImplicitlyCopyable'
    var b = with_zero(a)
                      ^
```

You have to decide what you want. Either you give the function a copy and keep your list, or you give your list away with `^`:

```mojo
# src/basic/functions/with_zero.mojo
def with_zero(var numbers: List[Int]) -> List[Int]:
    numbers.append(0)
    return numbers^


def main():
    var a: List[Int] = [1, 2, 3]
    var b = with_zero(a.copy())  # Give a copy and keep `a`
    print(a, b)
    var c = with_zero(a^)  # Give `a` away
    print(c)
```

```output mojo
[1, 2, 3] [1, 2, 3, 0]
[1, 2, 3, 0]
```

In the second call, the list is handed over without a copy. However, you cannot use `a` any more after `a^`.

Let's now look at the same thing with a small number. If we call the following function with `var x: Int8 = 5`, then `a` is a copy of `x` at a new address:

```mojo norun nocheck
def changeit(var a: Int8):
    a = 10
```

When the function starts, before the line `a = 10` runs, the memory looks as follows:

```memory
[stack] `a` is passed with `var`: a copy at a new address
name    | | | | | | | `a`
Value   | | | 00000101 | | | | 00000101 {.hl} | |
Address | 16bb384f5 | 16bb384f6 | 16bb384f7 | 16bb384f8 | ... | 16bb3850f | 16bb38510 | 16bb38511
name    | | | `x`
```

There are now two values at two addresses. Thus, `a = 10` does not change `x`.

:::::: details What happens in the memory - `var`

The following example examines the functionality of the `var` keyword
**from the memory's perspective**. In the function signature of `changeit()`, we
use the `var` keyword to indicate that the argument `a` is an owned copy of the
value passed in.

::: code-group

```mojo
# src/basic/functions/var_keyword.mojo
from std.memory import Pointer


def changeit(var a: Int8) raises:
    print(
        String(
            "Within function call: argument `a` is of the value {} and the"
            " address {}"
        ).format(a, String(Pointer(to=a)))
    )
    a = 10
    print("Within function call: change value of a to 10 with `a = 10`")
    print(
        String(
            "Within function call: argument `a` is of the value {} and the"
            " address {}"
        ).format(a, String(Pointer(to=a)))
    )


def main() raises:
    var x: Int8 = 5
    print(
        String(
            "Before function call: variable `x` is of the value {} and the"
            " address {}"
        ).format(x, String(Pointer(to=x)))
    )
    changeit(x)
    print(
        String(
            "After function call:  variable `x` is of the value {} and the"
            " address {}"
        ).format(x, String(Pointer(to=x)))
    )
```

```output mojo
Before function call: variable `x` is of the value 5 and the address 0x16bb384f7
Within function call: argument `a` is of the value 5 and the address 0x16bb38510
Within function call: change value of a to 10 with `a = 10`
Within function call: argument `a` is of the value 10 and the address 0x16bb38510
After function call:  variable `x` is of the value 5 and the address 0x16bb384f7
```

:::

You will see that:

1. The variable passed into the function (`x`) and the argument (`a`) have the
   same value `5` at the beginning of the function call, but they are at
   different addresses in the memory.
1. The value of the argument `a` is changed to `10` within the function, but the
   value of the variable `x` outside the function remains `5`.

Let's use a diagram to illustrate what happens in the memory when you run the
code.

First, you create variable with the name `x` and type `Int8` and assign value
`5` to it. Mojo assigns a space in the memory, which is of 1-byte (8-bit) length
at the address `16bb384f7`, and then store the value `5` as `00000101` (binary
representation) at the address. See the following illustration.

```memory
[stack] `var x: Int8 = 5` in `main()`
Value   | | | 00000101 {.hl} | |
Address | 16bb384f5 | 16bb384f6 | 16bb384f7 | 16bb384f8
name    | | | `x`
```

Next, you pass this variable `x` into the function `changeit()` with the `var`
keyword. Mojo will then copy the value (`0b00000101`) to a new address
`0x16bb38510`, and let the argument `a` to own this new value and the address.
These two variables are completely isolated from each other. See the illustration above this box.

Then, you re-assign a value `10` to the `a`. Since `a` is marked as **owned**,
it has the exclusive ownership of its value. The re-assignment of value is thus
allowed. The new value `00001010` (binary representation of the integer 10) is
then stored into the memory location at address `16bb38510`. Now the updated
illustration of the memory goes as follows.

```memory
[stack] `a = 10` in `changeit()` changes only the copy
name    | | | | | | | `a`
Value   | | | 00000101 | | | | 00001010 {.hl} | |
Address | 16bb384f5 | 16bb384f6 | 16bb384f7 | 16bb384f8 | ... | 16bb3850f | 16bb38510 | 16bb38511
name    | | | `x`
```

Finally, you go out of the function `changeit()` and back to the `main()`
function. The name `a` can no longer be used, and the
value owned by it is destroyed. But `x` is still there and its value is still `5`. The final
illustration of the memory is as follows:

```memory
[stack] back in `main()`: `a` is destroyed, its byte is uninitialized
Value   | | | 00000101 | | | |  | |
Address | 16bb384f5 | 16bb384f6 | 16bb384f7 | 16bb384f8 | ... | 16bb3850f | 16bb38510 | 16bb38511
name    | | | `x`
```

::::::

#### A list as a default value

The keyword `var` is also useful if you want to use a list as a default value. What does the following program print in the two languages? Try to answer it before you look at the output.

::: code-group

```mojo
# src/basic/functions/default_list.mojo
def add(x: Int, var items: List[Int] = []) -> List[Int]:
    items.append(x)
    return items^


def main():
    print(add(1))
    print(add(2))
```

```output mojo
[1]
[2]
```

```python
# src/basic/functions/default_list.py
def add(x: int, items: list[int] = []) -> list[int]:
    items.append(x)
    return items


def main():
    print(add(1))
    print(add(2))


main()
```

```output python
[1]
[1, 2]
```

:::

If the last line of the Python output surprises you, you are not alone. In Python, the default list is created only once, and all calls share it. The second call gets the list that already contains `1`. Python programmers therefore write `items=None` and create a new list in the function.

In Mojo, each call gets its own list, because `var items` means that the function owns the value of this argument. The other two kinds of arguments do not have this problem either:

- Without `var`, `items` is read-only, so `items.append(x)` does not compile.
- With `mut`, you get the error `'mut' arguments must not have defaults`. If a function changes a variable of the caller, the caller has to pass in a variable.

### Two notes on references

You can skip these two boxes when you read this chapter for the first time.

::: details You may also see `ref` in other people's code

Besides `imm`, `mut`, and `var`, Mojo has a fourth keyword, `ref`. You will meet
it in the Mojo standard library and in other people's code, so it is good to
recognize it.

The keyword `ref` is mainly used in two other places: to create a reference in
the local scope, as in `ref b = a`, and to return a reference from a function.
It can also be used before an argument. If you write it on its own, the argument
is a read-only reference, just like `imm`:

```mojo
def show(ref x: Int):
    print(x)
```

To make the reference mutable, you have to tell Mojo where the value comes from,
by giving the argument an **origin**:

```mojo
def bump[o: Origin[mut=True]](ref [o] x: Int):
    x += 1
```

This is much more verbose than simply writing `mut x: Int`, and it is why `ref`
is rarely used for arguments. We will come back to `ref` in Chapter
[References and pointers](../advanced/references.md) and to origins in Chapter
[Lifetimes and origins](../advanced/lifetimes.md).

:::

::: details Arguments and reference - Mojo vs Rust

The arguments in Mojo behave very differently from those in Rust.

In Rust, if you pass a value (of a variable) into a function, the function will take over the **ownership** of the value, unless its type is `Copy`, e.g., `i32`. This means that the argument in the function will take over the ownership (type, the address, and the value) from the outside variable that you passed in. After that, the variable, though outside the function, will no longer exist (dead). You can no longer use the variable.

In order to use the value in a function without transferring the ownership to
it, you can pass a reference or mutable reference of the value into the
function, e.g., `&a` or `&mut a`. These references can be thought of as safe
pointers that point to the address of the value (of the variable you passed into
the function). You have to de-reference the reference to get access to the
value, e.g., `*a`, though sometimes the de-referencing is
automatically done by the compiler.

This transfer of ownership is a key feature of Rust's value model, which ensures
memory safety. But it is also very confusing for new users.

In Mojo, if you pass a value (of a variable) into a function, the function (and
the argument) will not take over the ownership of the value, unless you ask for it with `var` and `^`, as in `with_zero(a^)` above. Instead, the
argument will act as an **alias** of the variable you passed in. It has the same
type, value, and sometimes the same address. Since the argument is of the type
of the variable you passed in, it has the same methods and behaves the same. You
can just use the argument as if it is the variable you passed in. No
de-referencing is needed. Moreover, the variable you passed in will still exist
after the function call.

From my perspective, this is a more intuitive model for users and leads to less
mental burden.

Note that the term "reference" means something different in Mojo than in Rust. In
Rust, a reference is a safe pointer to a value. In Mojo, however, it is an alias
(body double) of the variable. For example, an argument can be a (immutable or
mutable) reference of the variable being passed into the function. When
accessing the value of the argument, you do not need to de-reference it.

We will discuss more about the references system in Mojo in the later chapter
[References and pointers](../advanced/references.md).

:::

## Function overloading

Function overloading is a cool feature of Mojo which does not appear in Python.
For example, you want to implement a function called `bigger` that can either
take in one or two arguments of the integral type. If one argument is passed in,
then it returns the argument itself. If two arguments are passed in, then it
returns the bigger one. In Python, you would probably use the following trick:

::: code-group

```python
# src/basic/functions/bigger.py
def bigger(a: int, b: int | None = None) -> int:
    """Returns the bigger of one or two integers.
    
    Args:
        a (int): First integer.
        b (int | None): Second integer. Defaults to None.
    
    Returns:
        int: The bigger of the two integers if both are provided,
            otherwise returns the first integer.
    """
    
    if b is None:
        return a
    return a if a > b else b

def main():
    print(bigger(1, 2))
    print(bigger(3))

main()
```

:::

In the above code, we set the argument `b` to be either an integer or a `None`
type. If the user only passes in one variable, `b` will be `None` and the value
of `a` will be returned. If the user passes in two values, then the bigger
number will be returned.

In Mojo, an `Int` can never be `None`. The same trick works if you use the type `Optional[Int]` and write `b: Optional[Int] = None`. However, you then have to take the number out of the `Optional` before you can compare it (see Section [Optional values](../basic/matching#optional-values) of Chapter Pattern matching). Luckily, Mojo allows function overloading. This feature allows you to define several functions with the same name, as long as their arguments are different. See the following example:

::: code-group

```mojo
# src/basic/functions/bigger.mojo
def bigger(a: Int) -> Int:
    return a


def bigger(a: Int, b: Int) -> Int:
    return a if a > b else b


def main():
    print(bigger(1, 2))
    print(bigger(3))
```

:::

You can run this code and see that it works as expected.

So what we learnt from the above example?

1. You can define the functions multiple times with the same name, e.g.,
   `bigger()`.
1. You have to make sure that the arguments of the functions are different,
   e.g., one function takes one argument and the other takes two arguments.
1. The Mojo compiler will check the number and the types of the arguments you
   passed into the function, and then infer which function signature to use.

Of course, you can continue this overloading to more accept more variants. This
feature would be very useful when you want to implement a function but with
different settings.

::: danger Do not abuse function overloading

Though function overloading is useful, it may also lead to problems. For
example, you overload a function `foo()` with 10 different signatures. These
signature are very different from each other. If someone is using your function,
they will see 10 different signatures as functional hints in VS Code. They have
to scroll to check which one is their intended.

Moreover, the moment they types in the first argument, the number of visible
functional hints will decrease so as to match the type of the argument. So they
cannot see other overloads anymore. If they want to see the alternative
signatures, they have to delete everything after the left parenthesis `(`.

The root cause is that Mojo does not (yet) support a unified docstring for all
function overloads. The Python type of one-line docstring that summarize all
possible combination of arguments is not possible.

Thus, try not to abuse the function overloading. Do not use function overloading
as a container to hold everything. If two functions are aimed for different
purposes, give them two different names. You should always make the function
names self-explanatory. For example,

```mojo
def from_object(a: String) -> Matrix:
    ...

def from_object(*a: Float64) -> Matrix:
    ...

def from_object(a: List[Int]) -> Matrix:
    ...

def from_object(a: PyObject) -> Matrix:
    ...
```

is inferior to

```mojo
def from_string(a: String) -> Matrix:
    ...

def from_float(*a: Float64) -> Matrix:
    ...

def from_list(a: List[Int]) -> Matrix:
    ...

def from_pyobject(a: PyObject) -> Matrix:
    ...
```

:::

## Lambda expressions

Python lets you write a small, throw-away function inline with something called
"lambda expression". It functions the same as a normal function defined by the
`def` keyword, but you do not need to bind it to an identifier. Since
**Mojo v1.0.0**, Mojo also has it.

The idea is the same as in Python: the body is a single expression, and there is no `return` keyword. Nevertheless, Mojo is a compiled language, so it has to know the types of the arguments and of the result. You can write them down exactly as in a `def` signature:

1. The arguments are written in parentheses and carry types.
1. The return type is written after an arrow.

Since **Mojo v1.3.0**, you can also leave some or all of the types out, and Mojo infers them from the context. We will come back to this in Section [Type inference of lambda expressions](#type-inference-of-lambda-expressions). For now, let's write all the types. See below for a comparison.

::: code-group

```mojo
var double = lambda (x: Int) -> Int: x * 2
```

```python
double = lambda x: x * 2
```

:::

Did you notice that? The syntax of Mojo's lambda expression is actually very
similar to a function definition with the `def` keyword. You just need to
replace the function name with `lambda ` (note the white space), and you get a
lambda expression. Let's compare:

```mojo
# Function definition
def function(x: Int) -> Int:
    return x * 2

# Lambda expression
var function = lambda (x: Int) -> Int: x * 2
```

You can see that `function(x: Int) -> Int:` and `lambda (x: Int) -> Int:` are so
similar to each other. Remember this, and you will spend much less effort on
memorizing the syntax of lambda expressions.

---

Since a lambda is just a shorthand for a nested `def`, you can pass a lambda
expression to any function whose argument is a function. Here is a complete
example:

::: code-group

```mojo
# src/basic/functions/lambda_expression.mojo
def apply_twice(f: def(Int) thin -> Int, x: Int) -> Int:
    return f(f(x))


def main():
    var double = lambda (x: Int) -> Int: x * 2
    print(double(21))
    print(apply_twice(double, 3))
    print(apply_twice(lambda (x: Int) -> Int: x + 1, 40))
```

```output mojo
42
12
42
```

```python
# src/basic/functions/lambda_expression.py
def apply_twice(f, x: int) -> int:
    return f(f(x))


def main():
    double = lambda x: x * 2
    print(double(21))
    print(apply_twice(double, 3))
    print(apply_twice(lambda x: x + 1, 40))

main()
```

```output python
42
12
42
```

:::

The function `apply_twice` takes in two arguments, the first one being a function and the second one being an integer. Note that, different from Python, we have to explicitly describe the function in the signature of `apply_twice()`, i.e., what it takes in and what it returns.

So in the example, the code `def(Int) thin -> Int` in the signature of
`apply_twice()` is how you describe the first argument: It is a function that
takes an `Int` and gives back an `Int`. The word `thin` means that the function
carries no captured variables with it, which is the case for our `double`. A lambda that does capture something from the surrounding scope, e.g., `lambda x: x + k`, needs another type. We will come to this in Section [Nested functions and closures](#nested-functions-and-closures).

::: tip Keep them small

Just as in Python, a `lambda` is at its best when it is short enough to read at
a glance. If you find yourself wanting a second line, write a `def`. Some geeks
love compacting complicated logic into one-liners, which is cool, but tortures
the reader. 😏

:::

### Type inference of lambda expressions

Look at the last line of the example above again: `apply_twice(lambda (x: Int) -> Int: x + 1, 40)`. The signature of `apply_twice()` already says that `f` takes an `Int` and returns an `Int`, so writing the types once more in the lambda tells the compiler nothing new. Since **Mojo v1.3.0**, you can leave them out, and Mojo infers the missing types from the context. In other words, Mojo looks at the type that is expected at the place where you write the lambda. If you leave out all the argument types, you can also drop the parentheses, and the lambda looks exactly like Python's.

This is especially handy with the `sort()` function of the standard library, which takes a list and a function that compares two elements. The function returns `True` if the first element should come before the second one. Let's see an example:

::: code-group

```mojo
# src/basic/functions/lambda_type_inference.mojo
def apply_twice(f: def(Int) thin -> Int, x: Int) -> Int:
    return f(f(x))


def main():
    print(apply_twice(lambda (x: Int) -> Int: x + 1, 40))  # Fully typed
    print(apply_twice(lambda (x: Int): x + 1, 40))  # Result type inferred
    print(apply_twice(lambda x: x + 1, 40))  # No types at all

    var numbers = [3, 1, 4, 2, 5]
    sort(numbers, lambda (a, b): a > b)
    print(numbers)
```

```output mojo
42
42
42
[5, 4, 3, 2, 1]
```

```python
# src/basic/functions/lambda_type_inference.py
def apply_twice(f, x: int) -> int:
    return f(f(x))


def main():
    print(apply_twice(lambda x: x + 1, 40))

    numbers = [3, 1, 4, 2, 5]
    numbers.sort(key=lambda x: -x)
    print(numbers)


main()
```

```output python
42
[5, 4, 3, 2, 1]
```

:::

In this example:

1. The three calls of `apply_twice()` give the same result. In the second one, Mojo infers the result type `Int` from the expression `x + 1`. In the third one, Mojo infers both the argument type and the result type from the signature of `apply_twice()`.
1. In `sort(numbers, lambda (a, b): a > b)`, Mojo knows that `numbers` contains values of the type `Int`, so `a` and `b` are `Int`, and the result of `a > b` is a `Bool`. Since `a > b` puts the bigger number first, the numbers are sorted in descending order.
1. Python's `sort()` method takes a different kind of function: a "key" function that turns each element into the value to sort by. Thus, the Python code uses `key=lambda x: -x` to get the same order.

You can also give the types of some arguments and leave out the others, e.g., `lambda (x: Int, y): x + y`, as long as the context tells Mojo the type of `y`.

With such a lambda, you can also sort a list of tuples by any of their elements. The following program sorts people by their ages, the oldest first:

::: code-group

```mojo
# src/basic/functions/sort_pairs.mojo
def main():
    var people: List[Tuple[String, Int]] = [("Ada", 36), ("Bob", 41), ("Cyd", 29)]
    sort(people, lambda (a, b): a[1] > b[1])
    for name, age in people:
        print(name, age)
```

```output mojo
Bob 41
Ada 36
Cyd 29
```

```python
# src/basic/functions/sort_pairs.py
def main():
    people = [("Ada", 36), ("Bob", 41), ("Cyd", 29)]
    people.sort(key=lambda p: p[1], reverse=True)
    for name, age in people:
        print(name, age)


main()
```

```output python
Bob 41
Ada 36
Cyd 29
```

:::

Here, `a` and `b` are two tuples of the list, and `a[1] > b[1]` compares their ages. Note that Python keeps the order of people who have the same age, while Mojo may change it. If this order is important, write `sort[stable=True](...)`.

---

However, type inference only works when there is a context. When you assign a lambda to a variable without a type annotation, there is no expected type for Mojo to look at, so you still have to write the argument types:

```mojo
# src/basic/functions/lambda_not_fully_typed.mojo
def main():
    var double = lambda x: x * 2
    print(double(21))
```

Running this code gives you the following error:

```console
error: lambda is not fully typed, add missing type annotations on arguments and parameters
    var double = lambda x: x * 2
                 ^
```

The result type can still be inferred from the body, so `var double = lambda (x: Int): x * 2` is fine, and `double(21)` gives `42`. The same applies to a lambda that returns nothing: `lambda (x: Int): print(x)` has the result type `None`. Alternatively, you can give the variable a type, e.g., `var double: def(Int) thin -> Int = lambda x: x * 2`. The annotation is then the context, and Mojo takes the types of the lambda from it.

::: warning Passing a lambda variable without a result type

In Mojo v1.3.0, a lambda that is stored in a variable and has an inferred result type cannot yet be passed to an argument of a function type such as `def(Int) thin -> Int`. For example, with `var triple = lambda (x: Int): x * 3`, the call `apply_twice(triple, 3)` gives the error `TODO: function type conversions between closures not supported yet`. To work around it, write the result type, as in `lambda (x: Int) -> Int: x * 3`, or put the lambda directly in the call. If the type of the argument has no `thin`, as in the next section, the result type does not help a lambda like `triple`, which captures nothing. Put it directly in the call.

:::

## Nested functions and closures

Let's say we want to count how many numbers in a list are bigger than 10. Next week, we may want to count the even numbers, or the negative ones. Thus, we write a function `count_if()`, which takes a list and another function that says yes or no to each number.

The limit `10` is stored in a variable of `main()`, and the function `is_big()` has to know it. In Python, you would define `is_big()` inside `main()`, and it could simply use the variable `limit`. Let's try it in Mojo:

```mojo fails
# src/basic/functions/capture_errors.mojo
# This code will not compile
def main():
    var limit = 10

    def is_big(x: Int) -> Bool:
        return x > limit

    print(is_big(14))
```

```console
error: Could not infer capture convention of the captured value limit
        return x > limit
                   ^
```

The function `is_big()` is a **nested function**, i.e., a function inside another function. It uses the variable `limit`, which belongs to `main()`. We say that it **captures** this variable. A function together with the variables that it captures is called a **closure**.

Now the error message makes sense. The "convention" is simply the modifier that you already know from arguments, i.e., `imm`, `mut`, or `var`. Mojo asks you: may `is_big()` only read `limit`, may it change it, or does it get its own copy? You may wonder why Python never asks you this. In Python, the nested function simply looks up the name when it runs. In Mojo, however, a variable is a vault with an owner, so the compiler has to know whether the function may look into this vault, change what is inside, or get a vault of its own. You write the answer in curly brackets after the arguments. Here, reading is enough, so we write `{imm limit}`:

::: code-group

```mojo
# src/basic/functions/count_if.mojo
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
# src/basic/functions/count_if.py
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

It works! Let's look at the details:

1. The type of the argument `f` is `Some[def(Int) -> Bool]`. You can read it as "some function that takes an `Int` and returns a `Bool`". It also accepts functions that capture variables, while the type with `thin` in the last section does not. Thus, if you pass such a function to `apply_twice()`, you get the same error again, and you have to change the type of `f`.
1. In the last line, we pass a lambda that uses `limit`, too. A lambda does not need the curly brackets if it only reads the variable.
1. In Python, you write nothing at all. The nested function can always read the variables around it.

---

What is the difference between the three modifiers? The following example uses all of them:

::: code-group

```mojo
# src/basic/functions/captures.mojo
def main():
    var k = 1
    var calls = 0

    def now(x: Int) {imm k, mut calls} -> Int:
        calls += 1
        return x + k

    def then(x: Int) {var k} -> Int:
        return x + k

    k = 100
    print(now(5))
    print(then(5))
    print(now(6))
    print("calls:", calls)
```

```output mojo
105
6
106
calls: 2
```

```python
# src/basic/functions/captures.py
def main():
    k = 1
    calls = 0

    def now(x: int) -> int:
        nonlocal calls
        calls += 1
        return x + k

    def then(x: int, k: int = k) -> int:
        return x + k

    k = 100
    print(now(5))
    print(then(5))
    print(now(6))
    print("calls:", calls)


main()
```

```output python
105
6
106
calls: 2
```

:::

Let's see what the two functions see after the line `k = 100`. The first row shows the variables of `main()`. Below it, a cell with a dashed border is an alias of the variable above it, and a cell with a solid border is a copy:

```match
title: `now()` sees the new value of `k`, and `then()` has kept the old one

main()   | k = 100              | calls = 0
now(5)   | k = 100 {.name .yes} | calls = 0 {.name .yes}  => yes: 5 + 100 = 105
then(5)  | k = 1                |                         => yes: 5 + 1 = 6
```

- `{imm k}`: The function `now()` gets a read-only alias of `k`. This is also how Python behaves. If a function only reads the variables around it, you can also write `{imm}` without any names.
- `{mut calls}`: The function `now()` may also change `calls`, and `main()` sees the change. In Python, you need the line `nonlocal calls` for this. If you capture several variables, separate them with commas.
- `{var k}`: The function `then()` gets its own vault with a copy of `k`. The copy is made at the line where the function is defined. In Python, people write `k=k` as a default value to get this result.

As with arguments, `{var k}` alone does not compile for a list, because Mojo does not copy it silently. Use `imm` or `mut` instead, or give the list away with `{var k^}`. After that, you cannot use `k` outside the nested function any more.

::: warning Nested functions - Mojo vs Python

Two things that you may know from Python are not possible in Mojo v1.3.0:

- A nested function cannot call itself. If you need recursion, define the function outside `main()`.
- A function cannot simply return a nested function that captures variables, as Python decorators do.

:::

## Exercises

This was a long chapter. Have a cup of coffee, and then try the following exercises.

::: tip Exercise: find the error

The following function should add the sum of all numbers to the end of the list, but it does not compile. What does the error message mean, and how do you correct it?

```mojo fails
# src/basic/functions/add_total_errors.mojo
# This code will not compile
def add_total(numbers: List[Int]):
    var total = 0
    for x in numbers:
        total += x
    numbers.append(total)


def main():
    var a: List[Int] = [1, 2, 3]
    add_total(a)
    print(a)
```

:::

::: details Answer

The message is `invalid call to 'append': invalid use of mutating method on rvalue of type 'List[Int]'`. It means that the argument `numbers` is read-only, and `append()` would change it. Write `mut` before the name of the argument:

```mojo nocheck
def add_total(mut numbers: List[Int]):
```

Now the program prints `[1, 2, 3, 6]`.

:::

::: tip Exercise: `imm`, `mut`, or `var`?

Which modifier belongs to each of the three arguments? For the function with `var`, how can you call it with a list `names`?

```mojo norun nocheck
def largest(___ numbers: List[Int]) -> Int:
    var result = numbers[0]
    for x in numbers:
        result = max(result, x)
    return result


def clear_negatives(___ numbers: List[Int]):
    for ref x in numbers:
        if x < 0:
            x = 0


def with_title(___ names: List[String]) -> List[String]:
    names.insert(0, "Names")
    return names^
```

:::

::: details Answer

`largest()` only reads the list, so it takes `imm`, which you can also leave out. `clear_negatives()` changes the list of the caller and returns nothing, so it takes `mut`. `with_title()` changes the list and then gives it away with `^`. For this, it has to own the list, so it takes `var`. You can call it with `names.copy()` or with `names^`:

```mojo
# src/basic/functions/modifiers_exercise.mojo
def largest(imm numbers: List[Int]) -> Int:
    var result = numbers[0]
    for x in numbers:
        result = max(result, x)
    return result


def clear_negatives(mut numbers: List[Int]):
    for ref x in numbers:
        if x < 0:
            x = 0


def with_title(var names: List[String]) -> List[String]:
    names.insert(0, "Names")
    return names^


def main():
    var numbers: List[Int] = [3, -1, 7]
    clear_negatives(numbers)
    print(numbers, largest(numbers))

    var names: List[String] = ["Ada", "Bob"]
    print(with_title(names.copy()))  # `names` is still there
    print(with_title(names^))  # `names` is given away
```

```output mojo
[3, 0, 7] 7
[Names, Ada, Bob]
[Names, Ada, Bob]
```

:::

::: tip Exercise: what does it print?

What does the following program print? Pay attention to the line `price = 20`.

```mojo
# src/basic/functions/captures_exercise.mojo
def main():
    var price = 10
    var total = 0

    def buy(n: Int) {imm price, mut total}:
        total += n * price

    def old_price(n: Int) {var price} -> Int:
        return n * price

    buy(2)
    price = 20
    buy(1)
    print(total)
    print(old_price(3))
```

:::

::: details Answer

It prints `40` and `30`. The function `buy()` reads the current price, so the first call adds `2 * 10` and the second call adds `1 * 20`. The function `old_price()` has copied the price before it was changed, so it returns `3 * 10`.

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
# src/basic/functions/apply_to_all_exercise.mojo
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
