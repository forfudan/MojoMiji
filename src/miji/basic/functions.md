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

Note that there is something wrapped within square brackets `[]`. This is related to parameterization. Python 3.12 added a similar syntax, `def f[T](x: T)`, but only for type checkers, while the Mojo compiler itself uses what is in the brackets. We will cover it in Chapter [Parameterization](../advanced/parameterization.md) as an advanced topic. For now, we can safely ignore it. So the following is a simplified version of the function declaration syntax:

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
arguments and the return type. Failing to do so will cause a compilation error.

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
function `sumint()`. Mojo will match the first value `1` to the first argument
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

::: warning `assert` is skipped by default

Mojo has an `assert` statement that looks the same as in Python, e.g., `assert index < size, "index is out of range"`. However, if the condition is false, Python normally raises an error, while Mojo **does nothing**, because the check is switched off by default. To switch it on, add `-D ASSERT=all` when you run your program, e.g., `pixi run mojo run -D ASSERT=all file.mojo`. A failed `assert` then stops the program, and you cannot catch it with `except`. Thus, use `assert` only to find mistakes during development. If a wrong value must always be caught, raise an error instead.

:::

::: warning Arguments are evaluated before the function is called

Mojo evaluates every argument first, and only then enters the function. Python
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
references system of Mojo in Chapter [Reference](../advanced/references.md).

::: info You may also see `ref` in other people's code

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
[Reference system](../advanced/references.md) and to origins in Chapter
[Lifetimes and origins](../advanced/lifetimes.md).

:::

::: warning Arguments and reference - Mojo vs Rust

The arguments in Mojo behaves very differently from those in Rust.

In Rust, if you pass a value (of a variable) into a function, the function will take over the **ownership** of the value, unless its type is `Copy`, e.g., `i32`. This means that the argument in the function will take over the ownership (type, the address, and the value) from the outside variable that you passed in. After that, the variable, though outside the function, will no longer exist (dead). You can no longer use the variable any more.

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
the argument) will not take over the ownership of the value. Instead, the
argument will act as an **alias** of the variable you passed in. It has the same
type, value, and sometimes the same address. Since the argument is of the type
of the variable you passed in, it has the same methods and behaves the same. You
can just use the argument as if it is the variable you passed in. No
de-referencing is needed. Moreover, the variable you passed in will still exist
after the function call.

From my perspective, this is a more intuitive model for users and leads to less
mental burden.

Note that the term "reference" means differently in Mojo compared to Rust. In
Rust, a reference is a safe pointer to a value. In Mojo, however, it is an alias
(body double) of the variable. For example, an argument can be a (immutable or
mutable) reference of the variable being passed into the function. When
accessing the value of the argument, you do not need to de-reference it.

We will discuss more about the references system in Mojo in the later chapter
[Reference system](../advanced/references.md).

:::

### Keyword `imm`

If an argument is declared with the keyword `imm` ("immutable"), then a
read-only reference of the value is passed into the function. If we apply our
[conceptual model of variables](../basic/variables.md#conceptual-model-of-mojo-variables),
the following things will happen:

1. The argument will get the same address as the variable you passed into the
   function, so it can access the value at that address.
1. The value at the address is marked as "immutable", meaning that you cannot
   change it within the function. The value of the variable outside the function
   will thus be protected from being modified.

If we apply the
[four-status model of ownership](../advanced/ownership.md#four-statuses-of-ownership)
introduced in Chapter [Ownership](../advanced/ownership.md) later, this means
that a **immutable referenced status** is created.

---

The `imm` convention is memory efficient because nothing has been copied in the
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

Here is an example that reads elements from a list and prints them. Note that
the keyword `imm` can be omitted, as it is the default behavior of arguments.

::: code-group

```mojo
# src/basic/functions/read_keyword.mojo

def main():
    var lst: List[String] = ["Mojo", "Miji", "is", "interesting"]
    print(lst)
```

:::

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

For the history of these keywords and the reasons behind each rename, see the collapsed box "How `borrowed` and `inout` became `imm` and `mut`" in Section [Conventions of references](../advanced/references.md#conventions-of-references) of Chapter [Reference system and pointers](../advanced/references.md).

:::

### keyword `mut`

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
that a **mutable aliases status** is created.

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
address `16b6a8fb0`. See the following illustration.

```memory
[stack] `a` is passed with `mut`: it is `x` under another name
name    | | | `a`
Value   | | | 00000101 {.hl} | | | |
Address | 16b6a8fae | 16b6a8faf | 16b6a8fb0 | 16b6a8fb1 | 16b6a8fb2 | 16b6a8fb3
name    | | | `x`
```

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
function. The argument `a` is no longer in scope and is destroyed. But `x` is
still there and its value is now `10`. The final illustration of the memory is
as follows:

```memory
[stack] back in `main()`: `a` is gone, `x` is now 10
Value   | | | 00001010 {.hl} | | | |
Address | 16b6a8fae | 16b6a8faf | 16b6a8fb0 | 16b6a8fb1 | 16b6a8fb2 | 16b6a8fb3
name    | | | `x`
```

:::::: tip Compared to Rust

You can modify the value of passed-in variable at its original address if you
use `mut` keyword. It is similar to Rust's mutable reference, e.g.,
`fn foo(a: &mut i8)`. But keep in mind that the reference in Mojo is more an
alias than a safe pointer, which means a de-referencing is not needed. We will
cover this topic in detail in Chapter [Ownership](../advanced/ownership) and
[Reference system](../advanced/references).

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

### keyword `var`

The keyword `var` allows you to pass a **copy** of the value into the function.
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
These two variables are completely isolated from each other. See the following
illustration.

```memory
[stack] `a` is passed with `var`: a copy at a new address
name    | | | | | | | `a`
Value   | | | 00000101 | | | | 00000101 {.hl} | |
Address | 16bb384f5 | 16bb384f6 | 16bb384f7 | 16bb384f8 | ... | 16bb3850f | 16bb38510 | 16bb38511
name    | | | `x`
```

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
function. The argument `a` is no longer in scope and is destroyed, so is the
value owned by it. But `x` is still there and its value is still `5`. The final
illustration of the memory is as follows:

```memory
[stack] back in `main()`: `a` is destroyed, its byte is uninitialized
Value   | | | 00000101 | | | |  | |
Address | 16bb384f5 | 16bb384f6 | 16bb384f7 | 16bb384f8 | ... | 16bb3850f | 16bb38510 | 16bb38511
name    | | | `x`
```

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
carries no captured variables with it, which is the case for our `double`. A
lambda that does capture something from the surrounding scope, e.g., `lambda x: x + k`, is a value with state, and a type with `thin` does not accept it. For such a lambda, you can write the signature with a parameter in square brackets, e.g., `def apply_twice[F: def(Int) -> Int](f: F, x: Int) -> Int:`. We will leave that case aside for now.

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
1. In `sort(numbers, lambda (a, b): a > b)`, Mojo knows that `numbers` is a list of `Int`, so `a` and `b` are `Int`, and the result of `a > b` is a `Bool`. Since `a > b` puts the bigger number first, the list is sorted in descending order.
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

In Mojo v1.3.0, a lambda that is stored in a variable and has an inferred result type cannot yet be passed to an argument of a function type such as `def(Int) thin -> Int`. For example, with `var triple = lambda (x: Int): x * 3`, the call `apply_twice(triple, 3)` gives the error `TODO: function type conversions between closures not supported yet`. To work around it, write the result type, as in `lambda (x: Int) -> Int: x * 3`, or put the lambda directly in the call.

:::
