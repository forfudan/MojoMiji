# Compile-time programming

> Victory goes to the one who has made more calculations in the temple before the battle.  
> -- *Sunzi (The Art of War)*

In Chapter [Parameterization](../advanced/parameterization.md), we learned that a Mojo program is first compiled and then executed, and that parameters let us shift some work from runtime to compile time. However, parameters are not the only tool for this. Mojo has a keyword, `comptime`, that asks the compiler to do a job before the program runs: to calculate a value, to choose a branch, to repeat a block of code, or to check a condition.

Python has no real counterpart to `comptime`, apart from a small trick that we will see later. In Python, almost everything happens at runtime. Even a module-level constant `SIZE = 4` is just a variable that is created when the module is imported. So, if you come from Python, this chapter is about a new way of thinking: some lines of your code are instructions to the compiler, not to the CPU.

This chapter will cover the following topics:

- [Two programs](#two-programs)
- [`comptime` values](#comptime-values)
- [Values known at compile time](#values-known-at-compile-time)
- [`comptime if`](#comptime-if)
- [`comptime for`](#comptime-for)
- [`comptime match`](#comptime-match)
- [Check parameters: `comptime assert` and `where`](#check-parameters-comptime-assert-and-where)
- [Reflection](#reflection)
- [Older spellings](#older-spellings)

## Two programs

When you write a Mojo file, you can think of it as two programs at the same time:

1. **Program A** is run by the compiler, on your machine, at compile time.
1. **Program B** is the executable file that the compiler produces. It runs later, at runtime, maybe on another machine and maybe many, many times.

The keyword `comptime` means: "this part belongs to Program A". The compiler works out the result and only puts the result into Program B. The following table is a map of this chapter:

| You write                     | What the compiler does                            | What is left in the executable    |
| ----------------------------- | ------------------------------------------------- | --------------------------------- |
| `comptime X = expr`           | Evaluates `expr` and remembers the result as `X`  | The value of `X`                  |
| `comptime if cond:`           | Evaluates `cond` and keeps only the taken branch  | Only the taken branch             |
| `comptime for i in values:`   | Makes one copy of the body for each value of `i`  | The copies, each with a fixed `i` |
| `comptime match x:`           | Picks the case that matches `x`                   | Only the body of that case        |
| `comptime assert cond, "msg"` | Evaluates `cond` and stops with `msg` if it fails | Nothing                           |

However, `comptime` applies only to the line it is attached to. The **body** of a `comptime if`, `comptime for`, or `comptime match` is still ordinary runtime code, unless it has its own `comptime` keywords inside. The compiler only decides whether, or how many times, the body exists in Program B.

The following figure shows a small file and what is left of it. The right side only shows the idea, because the real Program B is machine code. A dash means that nothing is left of this line, and the underlined numbers were calculated by the compiler. Only the person who runs the program knows the answer to "How many?", so the last two lines stay. We will look at each of these keywords in the following sections:

```sketch
title: your file, and what is left of it when the program runs
size: 610 346

text 6 12 what you write {.bold}
text 366 12 what is left {.bold}
line 340 0 340 346 {.gray .thick}
code 6 42 24
| `comptime` PRICE = 3 * 4
|
| def main() raises:
|     `comptime` assert PRICE > 0, "no price"
|     `comptime` if PRICE > 10:
|         print("expensive")
|     else:
|         print("cheap")
|     `comptime` for i in range(1, 3):
|         print(i, PRICE)
|
|     var n = Int(input("How many? "))
|     print(n * PRICE)
code 366 42 24
| -
|
| def main() raises:
|     -
|     -
|     print("expensive")
|     -
|     -
|     -
|     print({+1+}, {+12+})
|     print({+2+}, {+12+})
|     var n = Int(input("How many? "))
|     print(n * {+12+})
arrow 166 258 384 258
line 166 258 310 258 340 282
arrow 340 282 384 282
```

If you know C, `comptime SIZE = 4` may remind you of `#define SIZE 4`. The difference is that a `comptime` value has a type, and the compiler checks it, similar to the comparison in the box "Parameters and templates - Mojo vs C++" of Chapter [Parameterization](../advanced/parameterization.md#parameterized-functions).

## `comptime` values

The simplest use of `comptime` is to give a name to a value that is known at compile time. You have seen this in Chapter [Modules and packages](../basic/packages.md), where `comptime CURRENCY = "EUR"` defines a constant. It can also give a new name to a type, which is called a type alias. Let's see a few more examples:

```mojo
# src/advanced/comptime/comptime_values.mojo
comptime SIZE = 4
comptime Vec4 = SIMD[DType.float32, 4]


def fib(n: Int) -> Int:
    if n < 2:
        return n
    return fib(n - 1) + fib(n - 2)


comptime FIB20 = fib(20)


struct Length:
    comptime unit = "cm"
    var value: Float64

    def __init__(out self, value: Float64):
        self.value = value

    def show(self):
        print(self.value, Self.unit)


struct Grid[rows: Int, cols: Int]:
    comptime size = Self.rows * Self.cols


def main():
    var v = Vec4(1.5)
    print("SIZE =", SIZE)
    print("v =", v)
    print("FIB20 =", FIB20)
    Length(3.5).show()
    print("Unit of Length:", Length.unit)
    print("Size of Grid[3, 4]:", Grid[3, 4].size)
```

```output mojo
SIZE = 4
v = [1.5, 1.5, 1.5, 1.5]
FIB20 = 6765
3.5 cm
Unit of Length: cm
Size of Grid[3, 4]: 12
```

In this example:

1. `SIZE` is a constant and `Vec4` is a type alias. `Vec4(1.5)` is just `SIMD[DType.float32, 4](1.5)`, which fills all four elements with `1.5`.
1. `FIB20` is calculated by calling an ordinary function `fib()`. The call happens inside the compiler, so the executable only contains the number `6765`. This means that the recursion costs your users nothing at runtime. It only costs you some time when you compile, and only once.
1. A `comptime` value can also be a member of a struct. `Length.unit` belongs to the type, not to an instance, so you can read it without creating a `Length`. Inside the struct, you write `Self.unit` (`self.unit` also works). If you know Python, it is like a class attribute, except that it is calculated at compile time and cannot be changed.
1. A `comptime` member can be calculated from the parameters of the struct. `Grid[3, 4].size` is `12`, and `Grid[2, 5].size` would be `10`. As with `Self.unit`, you write `Self.rows` and `Self.cols` to refer to the parameters inside the struct.

A `comptime` value is a constant at runtime. For example, if you write `SIZE = 5` in `main()`, you will get `error: expression must be mutable in assignment`.

::: warning Materialize a `comptime` list

A `comptime` value of a simple type, such as `Int` or `Float64`, is copied into your runtime code wherever you use it. However, this is not the case for types that cannot be copied implicitly, such as `List` or `Array`. The following code does not compile:

```mojo
def main():
    comptime numbers: List[Int] = [1, 2, 4]
    var a = numbers  # Error
```

```console
error: cannot materialize comptime value of type 'List[Int]' to runtime because it is not 'ImplicitlyCopyable'
note: use 'materialize' to explicitly materialize the value
```

As the note suggests, write `var a = materialize[numbers]()`. This creates a new runtime copy of the list, which you can then modify. Note that each `materialize[numbers]()` creates another copy. If you only want to read a big table, see Section [Read the table](../extend/chinese-calendar.md#read-the-table) of Chapter Chinese calendar in Mojo.

:::

## Values known at compile time

Since Program A runs before Program B, the compiler can only use values that it knows at compile time. These include:

- Literals, e.g., `42`, `True`, `"hello"`.
- Other `comptime` values.
- Parameters of functions and structs, e.g., `times` in `print_sentence[times: Int]` or `Self.rows` in `Grid`.
- Results of functions that are called with these values, e.g., `fib(20)`.

It cannot use the arguments of a function, `var` variables, or values that come from files or user input. For example, the following code does not compile:

```mojo fails
# src/advanced/comptime/comptime_dynamic_value.mojo
# This code will not compile
def main() raises:
    var n = Int(input("Enter a number: "))
    comptime m = n * 2
    print(m)
```

The compiler reports `error: cannot use a dynamic value in comptime initializer`. A "dynamic value" is a value that is only known at runtime. You get a similar error message for every form in this chapter:

| Where you put a runtime value | Error message                                                |
| ----------------------------- | ------------------------------------------------------------ |
| `comptime m = n * 2`          | `cannot use a dynamic value in comptime initializer`         |
| `print_sentence[n]("Hi")`     | `cannot use a dynamic value in a parameter list`             |
| `comptime if n > 0:`          | `cannot use a dynamic value in 'comptime if' condition`      |
| `comptime for i in range(n):` | `cannot use a dynamic value in 'for' iterator expression`    |
| `comptime match n:`           | `cannot use a dynamic value in 'match' subject`              |
| `comptime assert n > 0, ""`   | `cannot use a dynamic value in 'comptime assert' expression` |
| `def f(n: Int) where n > 0:`  | `cannot use a dynamic value in 'requires' clause`            |

## `comptime if`

A `comptime if` statement evaluates its condition at compile time and keeps only the branch that is taken. The other branches are removed from the executable.

You may ask: "A plain `if` on a parameter also compiles. Why do we need `comptime if`?" Let's see an example where it makes a difference. The function `first_or_zero[n]()` creates an array of `n` sevens and returns the first element. If `n` is zero, there is no first element, so it returns `0` instead.

```mojo
# src/advanced/comptime/first_or_zero.mojo
def first_or_zero[n: Int]() -> Int:
    comptime if n > 0:
        var arr = Array[Int, n](fill=7)
        return arr[0]
    else:
        return 0


def main():
    print(first_or_zero[3]())
    print(first_or_zero[0]())
```

```output mojo
7
0
```

Now replace `comptime if` with a plain `if`:

```mojo
# src/advanced/comptime/first_or_zero_plain_if.mojo
# This code will not compile
def first_or_zero[n: Int]() -> Int:
    if n > 0:
        var arr = Array[Int, n](fill=7)
        return arr[0]
    else:
        return 0


def main():
    print(first_or_zero[3]())
    print(first_or_zero[0]())
```

The compilation fails for `first_or_zero[0]()`:

```console
error: function instantiation failed
note: call expansion failed with parameter value(s): ("n": 0)
...
note: constraint failed: index is out of bounds
```

The reason is that, with a plain `if`, both branches are kept in the function. For `n = 0`, the first branch reads `arr[0]` of an empty `Array[Int, 0]`, and the compiler refuses it, even though this branch would never run. With `comptime if`, the first branch is removed for `n = 0` before the compiler **instantiates** the function, i.e., before it makes the copy of the function for this value (see Section [Parameterized functions](../advanced/parameterization.md#parameterized-functions)).

::: tip What is removed and what is not

The untaken branch of a `comptime if` is still parsed and type-checked. For example, `var s: Int = "hello"` in an untaken branch is still an error. What is skipped is everything that depends on the value of the parameter: the instantiation of `Array[Int, n]`, the bounds check of `arr[0]`, and `comptime assert` statements (see [below](#check-parameters-comptime-assert-and-where)).

:::

You can continue the chain with plain `elif` and `else`. They belong to the same `comptime if`, so you do not need to write `comptime` again. The bodies, however, are runtime code. In the following example, the `else` branch contains a runtime loop:

```mojo
# src/advanced/comptime/describe_number.mojo
def describe[n: Int]():
    comptime if n == 0:
        print("zero")
    elif n < 0:
        print("negative")
    else:
        print("positive")
        var total = 0
        for i in range(n):
            total += i
        print("Sum of the numbers below it:", total)


def main():
    describe[0]()
    describe[-2]()
    describe[4]()
```

```output mojo
zero
negative
positive
Sum of the numbers below it: 6
```

The compiler makes three copies of `describe()`, one for each value of `n`, and each copy contains only one branch:

```match
title: what is left of `describe()` in each copy
guides: no

name     | `describe[0]` | `describe[-2]` | `describe[4]`
`n == 0` | `print("zero")` {.yes} | removed {.any} | removed {.any}
`n < 0`  | removed {.any} | `print("negative")` {.yes} | removed {.any}
`else`   | removed {.any} | removed {.any} | `print("positive")`, loop {.yes}
```

The loop in the copy for `n = 4` still runs at runtime.

::: info `comptime if` - Mojo vs Python

Do you know that Python also removes some code before running it? When Python compiles a function into bytecode, it treats `__debug__` as a constant, which is `True` by default and `False` if you run Python with the `-O` option. With `-O`, the whole branch of `if __debug__:` is removed. You can check it with the `dis` module:

```python
import dis


def check(x):
    if __debug__:
        print("Checking", x)
    return x * 2


dis.dis(check)
```

If you run this code with `python -O`, there is no `print` in the bytecode. However, this works only for a few special constants, such as `__debug__` and `False`. In Mojo, `comptime if` works with any condition that is known at compile time, including the parameters of a function.

:::

## `comptime for`

A `comptime for` loop is unrolled by the compiler: it makes one copy of the body for each value of the loop variable. In each copy, the loop variable is a fixed value that is known at compile time. Thus, you can use it as a parameter.

Recall the function `print_sentence[times]()` in Chapter [Parameterization](../advanced/parameterization.md). Let's call it with `times` being 1, 2, and 3:

```mojo
# src/advanced/comptime/comptime_for_sentences.mojo
def print_sentence[times: Int](sentence: String):
    for _i in range(times):
        print(sentence)


def main():
    comptime for i in range(1, 4):
        print_sentence[i]("Line " + String(i))
```

```output mojo
Line 1
Line 2
Line 2
Line 3
Line 3
Line 3
```

If you remove `comptime`, `i` becomes a runtime variable, and the compiler reports `error: cannot use a dynamic value in type parameter`.

A `comptime for` loop can also iterate over values written in square brackets, such as SIMD lengths or `DType` values. Note that `[1, 2, 4, 8]` here is an `Array`, not a `List`, as we learned in Chapter [Data types - composite](../basic/composite.md#arrays):

```mojo
# src/advanced/comptime/comptime_for_values.mojo
from std.sys import simd_width_of


def main():
    comptime for width in [1, 2, 4, 8]:
        var v = SIMD[DType.int32, width](1)
        print("Width", width, "-> sum:", v.reduce_add())

    comptime for dtype in [DType.uint8, DType.float32, DType.float64]:
        print(dtype, "fits", simd_width_of[dtype](), "elements in one register")
```

On my Apple M-series computer, the output is:

```output mojo
Width 1 -> sum: 1
Width 2 -> sum: 2
Width 4 -> sum: 4
Width 8 -> sum: 8
uint8 fits 16 elements in one register
float32 fits 4 elements in one register
float64 fits 2 elements in one register
```

The first loop creates four SIMDs of four different types, `SIMD[DType.int32, 1]` to `SIMD[DType.int32, 8]`. This is not possible with a plain `for` loop, because the length of a SIMD must be known at compile time. The second loop asks the compiler how many elements of each data type fit into one SIMD register of the machine. This number is fixed when you compile. If you compile on another computer, you may see other numbers.

## `comptime match`

Recall that we learned the `match` statement in Chapter [Pattern matching](../basic/matching.md). A `comptime match` statement works in the same way, but the subject must be known at compile time, and only the body of the matching case is kept. You can use `|` to combine patterns and `if` to make a conditional case:

```mojo
# src/advanced/comptime/size_class.mojo
def size_class[n: Int]() -> String:
    comptime match n:
        case 0:
            return "empty"
        case 1 | 2 | 3:
            return "small"
        case _ if n < 100:
            return "medium"
        case _:
            return "large"


def kind[dtype: DType]() -> String:
    comptime match dtype:
        case DType.float32 | DType.float64:
            return "floating-point"
        case DType.bool:
            return "boolean"
        case _:
            return "other"


def main():
    print(size_class[0](), size_class[2](), size_class[42](), size_class[500]())
    print(kind[DType.float32](), kind[DType.bool](), kind[DType.int8]())
```

```output mojo
empty small medium large
floating-point boolean other
```

In this example, `size_class[42]()` does not match the first two cases and is caught by the conditional case `case _ if n < 100:`. Each copy of `size_class()` keeps only one `return` statement. When you compare one parameter with many values, `comptime match` is shorter and clearer than a long chain of `comptime if` and `elif`.

You can also match on a type, for example, to do something different when the type is `Int` or `String`. We will see this in Section [Conditions on types](../advanced/generic.md#conditions-on-types) of Chapter Generic and traits, because it needs type parameters.

## Check parameters: `comptime assert` and `where`

Sometimes not every value of a parameter makes sense. For example, a function that repeats a text `times` times should not accept `times = 0`. Mojo provides two ways to check a parameter at compile time.

The first way is the `comptime assert` statement inside the function body. If the condition is false, the compilation fails with your message:

```mojo
# src/advanced/comptime/comptime_assert.mojo
# This code will not compile
def repeat[times: Int](text: String):
    comptime assert times > 0, "times must be positive"
    for _i in range(times):
        print(text)


def main():
    repeat[2]("Hello")
    repeat[0]("Hello")
```

```console
error: function instantiation failed
note: call expansion failed with parameter value(s): ("times": 0)
note: function instantiation failed
note: constraint failed: times must be positive
```

The second way is the `where` clause in the function signature, followed by the condition and, optionally, `else` and a message:

```mojo
# src/advanced/comptime/where_clause.mojo
# This code will not compile
def repeat[times: Int](text: String) where times > 0 else "times must be positive":
    for _i in range(times):
        print(text)


def main():
    repeat[2]("Hello")
    repeat[0]("Hello")
```

```console
error: invalid call to 'repeat': violated constraint
note: constraint declared here evaluated to False, expected '(times > Int(0))': times must be positive
```

Both ways stop the compilation, but they differ in when and where the error appears:

|                          | `comptime assert`                                      | `where`                                       |
| ------------------------ | ------------------------------------------------------ | --------------------------------------------- |
| Where you write it       | In the body of the function                            | In the signature of the function              |
| When the error appears   | When the function is instantiated, as a chain of notes | At the call, when the compiler type-checks it |
| Callers with a parameter | No extra work                                          | Must prove the condition                      |
| Good for                 | Checks deep inside the code, e.g., in a branch         | Rules that the caller must follow             |

The third row needs some explanation. If a function calls `repeat[k]()` with its own parameter `k`, the compiler cannot know whether `k > 0` is true. With `where`, it refuses the call:

```mojo
def twice[k: Int]():
    repeat[k]("Hello")  # Error
    repeat[k]("Mojo")
```

```console
error: invalid call to 'repeat': lacking evidence to prove correctness
note: constraint declared here needs evidence for '(k > Int(0))': times must be positive
```

To fix it, the caller has to pass the rule on, e.g., `def twice[k: Int]() where k > 0:`, or check it with `comptime assert k > 0` or `comptime if k > 0:` before the call. With `comptime assert` in `repeat()`, `twice()` compiles without any change, and the check happens only when `twice()` is instantiated with a concrete value.

The following figure puts the checks of this chapter in order. The steps are on the left, and the red boxes on the right show what stops you at each step. Python would find all these mistakes only in step 3:

```flow
title: the three times at which a mistake can show up

your source file {#src}
1. check the types, once {#types} | the program does not compile {#e1 .no}
  also in branches not taken      | a wrong type, a broken `where`
2. make the copies {#copies}      | the program does not compile {#e2 .no}
  one for each value used         | a failed `comptime assert`
3. run the executable {#run}      | the program stops {#e3 .no}
  input, plain `if`, loops        | `lst[9]` in a list of one

src -> types
types -> e1 {.no}
types -> copies {.yes}
copies -> e2 {.no}
copies -> run {.yes}
run -> e3 {.no}
```

I would recommend `where` for rules about the parameters of a function, because the caller sees the rule in the signature and the error message points to the wrong call. `comptime assert` is useful when the check depends on a branch, for example, inside a `comptime if`. Moreover, `where` lets you define two functions with the same name and different conditions, e.g., `f[n: Int]() where n > 0` and `f[n: Int]() where n <= 0`, and the compiler picks the one whose condition is true.

In Section [Conditions on types](../advanced/generic.md#conditions-on-types) of Chapter Generic and traits, we will use `where` to put conditions on types as well.

## Reflection

The compiler knows the name of each struct and the names and types of its fields. **Reflection** lets you ask the compiler for this information at compile time. Together with `comptime for`, it lets you write code that goes through the fields of a struct one by one:

```mojo
# src/advanced/comptime/reflect_fields.mojo
from std.reflection import reflect


struct Book:
    var title: String
    var pages: Int
    var price: Float64


def main():
    comptime info = reflect[Book]
    print("Type name:", info.base_name())
    print("Number of fields:", info.field_count())
    comptime for i in range(info.field_count()):
        comptime name = info.field_names()[i]
        print("  ", name, ":", info.FieldAt[i].name())
```

```output mojo
Type name: Book
Number of fields: 3
   title : String
   pages : SIMD[DType.int, 1]
   price : SIMD[DType.float64, 1]
```

In this example, `reflect[Book]` is a type that describes the struct `Book`, and we give it a short name `info` with `comptime`. `base_name()` returns the name of the struct (`name()` would also include the name of the module). `field_count()` returns the number of fields, `field_names()` returns their names, and `FieldAt[i]` describes the type of the `i`-th field. Before v1.3.0, it was called `field_at[i]`, which still works with a deprecation warning. Note that `Int` and `Float64` are printed as SIMD types. This is because they are aliases of SIMD types, as we learned in Chapter [Data type - SIMD](../advanced/simd.md#type-of-simd).

You may want to go one step further and print the values of the fields of a `Book` instance. This needs `info.field_ref[i](book)` and a check that the type of each field can be printed, i.e., `comptime if conforms_to(T, Writable)`, which we will learn in Section [Conditions on types](../advanced/generic.md#conditions-on-types) of Chapter Generic and traits. A real-world use of reflection is the command-line argument parser [ArgMojo](https://github.com/forfudan/argmojo): you declare a struct whose fields are the options of your program, and the library walks through the fields with `comptime for` to build the parser.

## Older spellings

The `comptime` keyword is relatively new. If you read Mojo code that was written for Mojo v1.0 or earlier, you may see the following spellings. All of them except the last one were removed in Mojo v1.1.0. Before that, each of them gave a deprecation warning: `alias` from v0.26.1, and the other three from v0.26.2, the release that brought the new forms. The last one still works:

| Old spelling          | New spelling            | Error message with Mojo v1.3.0                                                      |
| --------------------- | ----------------------- | ----------------------------------------------------------------------------------- |
| `@parameter` + `if`   | `comptime if`           | `'if' statement does not support decorators; remove the decorator`                  |
| `@parameter` + `for`  | `comptime for`          | `'for' statement does not support decorators; remove the decorator`                 |
| `__comptime_assert`   | `comptime assert`       | `use of unknown declaration '__comptime_assert'`                                    |
| `alias X = ...`       | `comptime X = ...`      | `expressions must not appear at file scope; move this into a function body`         |
| `where (cond, "msg")` | `where cond else "msg"` | No error, still accepted                                                            |

::: background Why `alias` became `comptime`

Before Mojo v0.25.7, the keyword for these declarations was `alias`. In November 2025, the Mojo team announced the rename on the forum, in [Mojo change: renaming `alias` to `comptime`](https://forum.modular.com/t/mojo-change-renaming-alias-to-comptime/2430). The post says that `alias` "doesn't accurately describe what this feature does. It's not just creating aliases—it's performing compile-time computation and meta-programming." The word fits a type, e.g., `alias MyType = SomeType[T]`, but it "actively confuses" for a constant such as `alias SOLAR_MASS = 4 * PI * PI`. The post also points out that Mojo used `alias` for compile-time values but `@parameter` for the compile-time `if` and `for`, although they are related. The new word was borrowed from Zig, which "has used comptime successfully for years".

The thread is long, and not everyone agreed. Forum members suggested `param`, `static`, and `@ct` instead, and one forum member wrote that `alias` has "the perfect amount of terminological strangeness", adding, "Sadly, that ship has sailed." Mojo v0.25.7 (November 2025) accepted both words, v0.26.1 began to warn on `alias`, and v1.1.0 removed it. `@parameter if` and `@parameter for` were removed in the same release.

:::

::: background Why `@parameter if` became `comptime if`

Until Mojo v0.26.2, a compile-time `if` was written with a decorator, `@parameter`, followed by an ordinary `if`. The design proposal [Replace `@__parameter` with `comptime` Statement Modifier](https://github.com/modular/modular/blob/main/Mojo/proposals/parameter-to-comptime.md) (the file still says "Proposed", but the syntax shipped in v0.26.2) starts from the fact that the decorator "does not align with the existing `comptime` keyword" (see the box above), and that `@parameter if` and `@parameter for` "are non-intuitive and require explanation to every newcomer to the Mojo ecosystem."

The proposal also lists the spellings that lost. `if comptime x > 3:` was rejected, partly because it is unclear whether an `elif` below it is also evaluated at compile time. Putting `comptime` in front of the `if` makes it clear that the whole `if`/`elif` chain is. The proposal thought about asking for `comptime` before each `elif` too, admitting that "it'd be somewhat less confusing on the screen", but kept the old behavior. This is why `comptime elif` is an error. A decorator such as `@comptime` was rejected because "decorators cannot be applied to subexpressions". New keywords such as `comptime_if` and `comptime_unroll` were "a serious contender", but the team preferred not to add several keywords when `comptime` already existed. The proposal also noted that users of Zig already know `comptime if` and `comptime for`.

The loop was the hardest case. The proposal admits that "`@parameter for` is not really a `for` loop — there is no iteration happening", because the compiler copies the body instead of looping. However, `unroll` is "also misleading, and no good compromise was found." It even says that the team "may revisit" the loop keyword if `comptime for` is not well received.

`comptime if` and `comptime for` arrived in Mojo v0.26.2 (March 2026), next to the old forms. The release notes of v0.26.2 said that the old forms would be "deprecated soon", but the compiler of that release already warned about them. They were removed in v1.1.0. The proposal also said that the modifier would apply to `match` "once Mojo has it", and `comptime match` came in v1.2.0.

:::

## Next step

In this chapter, we have seen how to ask the compiler to do some work before the program runs. So far, all the parameters in this chapter have been values: numbers, SIMD lengths, and `DType`s. In the next chapter, [Generic and traits](../advanced/generic.md), you will see that a type can also be a parameter, which makes `comptime` even more useful.
