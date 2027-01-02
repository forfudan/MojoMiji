---
title: "Arbitrary-precision numbers in Mojo with Decimo"
---

# Arbitrary-precision numbers

> If both can be halved, halve them. If not, set down the numbers of the denominator and the numerator, subtract the smaller from the larger, and keep subtracting one from the other, to find their equal number.  
> 可半者半之；不可半者，副置分母、子之數，以少減多，更相減損，求其等也。  
> -- *Jiu-Zhang Suan-Shu 九章算術 (The Nine Chapters on the Mathematical Art)*

In Python, you rarely think about how big a number can be. The type `int` never overflows, `decimal.Decimal` keeps money exact to the cent, and `fractions.Fraction` keeps one third as one third. Mojo's built-in numbers are different. As we have seen in Chapter [Data types - basic](../basic/types.md), `Int` and `Float64` are fixed-width types of 64 bits. They are fast, but an `Int` silently overflows, and a `Float64` silently rounds.

In this chapter, we will use [Decimo](https://decimo.mojo-lang.com), a library of arbitrary-precision numbers written in pure Mojo, to get Python's behavior back when we need it. The chapter follows one thread: a fixed-width integer cannot hold every integer, so we need big integers; a binary number cannot hold 1/10 exactly, so we need decimal numbers; and a decimal number cannot hold 1/3 exactly, so we need fractions. Each step has a counterpart in Python:

| Python               | Mojo with decimo                   | Section                             |
| -------------------- | ---------------------------------- | ----------------------------------- |
| `int`                | `BigInt`, or its alias `BInt`      | [Big integers](#big-integers)       |
| `decimal.Decimal`    | `BigDecimal`, `BDec`, or `Decimal` | [Exact decimals](#exact-decimals)   |
| `fractions.Fraction` | `Rational`, or `Frac`              | [Exact fractions](#exact-fractions) |

This chapter covers the following topics:

- How to install decimo in your project.
- How to compute with big integers, and where Mojo divides integers differently from Python.
- How to compute with exact decimal numbers, choose the precision, and round the results.
- How to compute with exact fractions, and solve a system of linear equations without rounding errors.
- How to choose a number type for your task.

## Install decimo

Decimo is published on the channel modular-community. To use it, make sure that the channel is in the `channels` list of your `pixi.toml`, and then add the package:

```toml
[workspace]
channels = ["https://conda.modular.com/max", "https://repo.prefix.dev/modular-community", "conda-forge"]
```

```bash
pixi add "decimo>=0.17.0,<0.18.0"
```

Version 0.17.0 is the release that works with Mojo v1.3.0. Pinning a range like this, rather than writing `decimo = "*"`, keeps a future release of the library from quietly breaking your project. The example project `my-first-mojo-project` already has decimo, and the code of this chapter is in its folder `src/extend/decimo`.

::: info Run the examples on this page

You can run the examples with `BigInt` on this page without installing anything. The compiler behind the **Run** button does not have decimo, so this page sends the core of `BigInt` together with your code. It covers the arithmetic operators, the comparisons, and the conversion from and to strings. You have to wait 10 to 20 seconds for the output. If the compiler is too busy, try again later. For the other types and functions, install decimo as shown above.

:::

## Big integers

### Overflow of integers

Recall from Section [Integer overflow](../basic/types.md#integer-overflow) of Chapter [Data types - basic](../basic/types.md) that an `Int` wraps around when a result is too big for 64 bits. There is no error and no warning. Let's multiply two integers in Mojo and in Python:

::: code-group

```mojo
# src/extend/decimo/int_overflow.mojo
from decimo import BigInt


def main():
    var a = 1234567890123456789
    var b = 12
    print(a, "*", b, "=", a * b)
    print(a, "*", b, "=", BigInt(a) * BigInt(b))
    print(a, "*", b, "=", BigInt(a * b))
```

```output mojo
1234567890123456789 * 12 = -3631929392228070148
1234567890123456789 * 12 = 14814814681481481468
1234567890123456789 * 12 = -3631929392228070148
```

```python
# src/extend/decimo/int_overflow.py
def main():
    a = 1234567890123456789
    b = 12
    print(a, "*", b, "=", a * b)


main()
```

```output python
1234567890123456789 * 12 = 14814814681481481468
```

:::

The first line of the Mojo output is wrong: the product of two positive integers is negative. This is because the true result, 14814814681481481468, is bigger than the maximum of `Int`, 9223372036854775807. The second line converts both numbers into `BigInt` before the multiplication, and it gives the same result as Python.

The third line is a trap: `BigInt(a * b)` computes `a * b` first, as an `Int`, and only then converts the wrong result into a `BigInt`. This is the same mistake as in Section [Exercises on integer types](../basic/types.md#exercises-on-integer-types) of Chapter [Data types - basic](../basic/types.md), where `Int128(x ** 5)` overflows before the conversion. Thus, always convert the numbers **before** the operation.

### Compute with BigInt

In the exercise of Chapter [Control flows](../basic/control.md#print-fibonacci-sequence), we printed the Fibonacci numbers with `Int`, and we had to stop at the 93rd one. Counting from F(0) = 0, the 94th number is F(93) = 12200160415121876738, which is bigger than the maximum of `Int`. With `BigInt`, we can drop this limit. The following function returns the n-th Fibonacci number:

::: code-group

```mojo
# src/extend/decimo/fibonacci_bigint.mojo
from decimo import BigInt


def fibonacci(n: Int) -> BigInt:
    """Returns the n-th Fibonacci number, starting from F(0) = 0."""
    var prev = BigInt(0)
    var curr = BigInt(1)
    for _ in range(n):
        prev, curr = curr.copy(), prev + curr
    return prev^


def main():
    for n in [93, 94, 100]:
        print("F(" + String(n) + ") =", fibonacci(n))
```

```output mojo
F(93) = 12200160415121876738
F(94) = 19740274219868223167
F(100) = 354224848179261915075
```

```python
# src/extend/decimo/fibonacci_bigint.py
def fibonacci(n: int) -> int:
    """Returns the n-th Fibonacci number, starting from F(0) = 0."""
    prev = 0
    curr = 1
    for _ in range(n):
        prev, curr = curr, prev + curr
    return prev


def main():
    for n in [93, 94, 100]:
        print("F(" + str(n) + ") =", fibonacci(n))


main()
```

```output python
F(93) = 12200160415121876738
F(94) = 19740274219868223167
F(100) = 354224848179261915075
```

:::

The Mojo code is almost the same as the Python code. A `BigInt` works with the operators that you know, e.g., `+`, `-`, `*`, `//`, `%`, `**`, and the comparisons, and you can mix it with an `Int`, e.g., `curr + 1` or `curr > 100`.

There is one difference: we write `curr.copy()` instead of `curr`. A `BigInt` keeps its digits on the heap, like a `List`, so Mojo does not copy it implicitly. We have discussed this in Section [Implicitly copy values](../basic/copy.md#implicitly-copy-values) of Chapter [Copy and move](../basic/copy.md). For the same reason, the function returns `prev^`, which moves the value out instead of copying it.

### Division of integers

Python has two kinds of division. `/` is the true division, which always gives a `float`, and `//` is the floor division, which rounds down to an integer. Mojo's `//` and `%` behave the same as Python's, for both `Int` and `BigInt`. However, Mojo's `/` does not:

::: code-group

```mojo
# src/extend/decimo/integer_division.mojo
from decimo import BigInt


def main() raises:
    var x = -7
    var y = 2
    print(x / y, x // y, x % y)

    var a = BigInt(-7)
    var b = BigInt(2)
    print(a / b, a // b, a % b)
    print(a.truncate_divide(b), a.truncate_modulo(b))
```

```output mojo
-3 -4 1
-3 -4 1
-3 -1
```

```python
# src/extend/decimo/integer_division.py
def main():
    x = -7
    y = 2
    print(x / y, x // y, x % y)


main()
```

```output python
-3.5 -4 1
```

:::

::: warning Division of integers - Mojo vs Python

In Python, `-7 / 2` gives the float `-3.5`. In Mojo, `/` between two integer values gives an integer, rounded toward zero, so `x / y` gives `-3` when `x` is `-7` and `y` is `2`. This is true for both `Int` and `BigInt`. Note that `print(-7 / 2)` with literals prints `-3.5`, because the compiler computes it at compile time, as we will see in Section [Inexact floating-point numbers](#inexact-floating-point-numbers). If you want the result `-3.5`, convert the numbers first, e.g., `Float64(x) / Float64(y)`, or use the types in the next sections.

:::

`//` rounds toward negative infinity, so `-7 // 2` is `-4`, and `-7 % 2` is `1`, as in Python. If you need the division that rounds toward zero, e.g., to port code from C, `BigInt` has the methods `truncate_divide()` and `truncate_modulo()`, which give `-3` and `-1`.

### Exercises on big integers

::: tip Exercise: the factorial of 100

Write a function `factorial(n: Int) -> BigInt` that computes `n! = 1 * 2 * ... * n` with a loop. Print `100!` and its number of digits. You can get the number of digits with the method `number_of_digits()` of `BigInt`. Compare the result with `math.factorial(100)` in Python.

:::

::: details Answer

```mojo
# src/extend/decimo/factorial_exercise.mojo
from decimo import BigInt


def factorial(n: Int) -> BigInt:
    """Returns n! = 1 * 2 * ... * n."""
    var result = BigInt(1)
    for i in range(2, n + 1):
        result *= i
    return result^


def main():
    var f = factorial(100)
    print(f)
    print("100! has", f.number_of_digits(), "digits")
```

```output mojo
93326215443944152681699238856266700490715968264381621468592963895217599993229915608941463976156518286253697920827223758251185210916864000000000000000000000000
100! has 158 digits
```

`result *= i` multiplies a `BigInt` by an `Int`, so we do not need to convert `i`. Decimo also has a method for this, `BigInt(100).factorial()`.

:::

## Exact decimals

### Inexact floating-point numbers

We live in a world of decimal numbers, but computers store a `Float64` in binary. A fraction can be written with finitely many digits in base N only if the prime factors of its denominator are also prime factors of N. For example, 1/10 is exact in base 10, because $10 = 2 \times 5$. However, it is not exact in base 2, because 2 does not have the factor 5. In binary, 0.1 is 0.000110011001100... with the digits repeating forever, so a `Float64` keeps only the nearest value that fits in 64 bits.

The small errors show up as soon as we compute with such numbers:

::: code-group

```mojo
# src/extend/decimo/float_inexactness.mojo
def main():
    var a = 0.1
    var b = 0.2
    print(a + b)
    print(a + b == 0.3)
```

```output mojo
0.30000000000000004
False
```

```python
# src/extend/decimo/float_inexactness.py
def main():
    a = 0.1
    b = 0.2
    print(a + b)
    print(a + b == 0.3)


main()
```

```output python
0.30000000000000004
False
```

:::

Note that we put the numbers into variables. If you write `print(0.1 + 0.2)` in Mojo, it prints `0.3`, because `0.1 + 0.2` contains only literals, and the compiler computes it at compile time with arbitrary precision, before it converts the result into a `Float64`. We have seen the same effect in the answer in Section [Exercises on integer types](../basic/types.md#exercises-on-integer-types) of Chapter [Data types - basic](../basic/types.md). Python does not do this, so `print(0.1 + 0.2)` in Python prints `0.30000000000000004`.

### The BigDecimal type

A decimal type stores the digits in base 10, together with the position of the decimal point. It computes with the digits as we do on paper, so 0.1 stays exactly 0.1. Python has the type `Decimal` in the module `decimal`. Decimo has the type `BigDecimal`, which also has the aliases `BDec` and `Decimal`:

::: code-group

```mojo norun
# src/extend/decimo/decimal_basics.mojo
from decimo import BigDecimal


def main() raises:
    var a = BigDecimal("0.1")
    var b = BigDecimal("0.2")
    print(a + b)
    print(a + b == BigDecimal("0.3"))

    var f = 0.1
    print(BigDecimal.from_float_scalar(f))

    var one = BigDecimal(1)
    var three = BigDecimal(3)
    print(one / three)
    print(one.true_divide(three, precision=50))
```

```output mojo
0.3
True
0.1000000000000000055511151231257827021181583404541015625
0.3333333333333333333333333333
0.33333333333333333333333333333333333333333333333333
```

```python
# src/extend/decimo/decimal_basics.py
from decimal import Decimal, getcontext


def main():
    a = Decimal("0.1")
    b = Decimal("0.2")
    print(a + b)
    print(a + b == Decimal("0.3"))

    f = 0.1
    print(Decimal(f))

    one = Decimal(1)
    three = Decimal(3)
    print(one / three)
    getcontext().prec = 50
    print(one / three)


main()
```

```output python
0.3
True
0.1000000000000000055511151231257827021181583404541015625
0.3333333333333333333333333333
0.33333333333333333333333333333333333333333333333333
```

:::

In this example, we can see three things:

1. A decimal created from a string, e.g., `BigDecimal("0.1")`, is exact, so `0.1 + 0.2` is exactly `0.3`.
1. A decimal created from a float keeps the error of the float. In Python, `Decimal(0.1)` gives the long number in the third line, which is the true value of the float `0.1`. This is a common mistake in Python. Decimo does not let you make it by accident: `BigDecimal(f)` does not compile when `f` is a float, and you have to write `BigDecimal.from_float_scalar(f)` to say that you want the value of the float.
1. A result may have too many digits, e.g., 1/3 never ends. Thus, both libraries round the result of every operator to 28 significant digits by default. In Python, you change the precision for all later operations with `getcontext().prec = 50`. In decimo, you give the precision to a single call, e.g., `one.true_divide(three, precision=50)`. Other methods also take the keyword `precision`, e.g., `sqrt()`, `power()`, and `log()`.

::: warning Division of decimals - BigDecimal vs BigInt

For decimals, `//` and `%` round toward zero, not toward negative infinity. For example, `BigDecimal(-7) // BigDecimal(2)` gives `-3`, and `BigDecimal(-7) % BigDecimal(2)` gives `-1`. This is the same as Python's `Decimal`, but different from `int` and `BigInt`. Note also that `/` gives `-3.5` for decimals, as in Python.

:::

### Round decimals

Money is the most common use of decimals. Let's put 1000.00 in a bank at an interest rate of 5% per year for ten years, and round the balance to cents:

::: code-group

```mojo norun
# src/extend/decimo/compound_interest.mojo
from decimo import BigDecimal, RoundingMode


def main() raises:
    var balance = BigDecimal("1000.00")
    var rate = BigDecimal("0.05")
    for _ in range(10):
        balance = balance * (1 + rate)
    print(balance)
    print(balance.round(2))

    var price = BigDecimal("2.665")
    print(price.round(2))
    print(price.round(2, RoundingMode.ROUND_HALF_UP))
```

```output mojo
1628.8946267774414062500000
1628.89
2.66
2.67
```

```python
# src/extend/decimo/compound_interest.py
from decimal import ROUND_HALF_UP, Decimal


def main():
    balance = Decimal("1000.00")
    rate = Decimal("0.05")
    for _ in range(10):
        balance = balance * (1 + rate)
    print(balance)
    print(round(balance, 2))

    price = Decimal("2.665")
    print(round(price, 2))
    print(price.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP))


main()
```

```output python
1628.8946267774414062500000
1628.89
2.66
2.67
```

:::

After ten years, the balance has 26 significant digits. This is fewer than 28, so `*` has not rounded it yet. If you need an exact product with any number of digits, use the method `multiply()`, which never rounds. `round(2)` rounds it to two decimal places, i.e., to cents. You can also write `round(balance, 2)`, as in Python. However, Python's `round()` does not take a rounding mode, so the Python code uses `quantize()` for the last line.

The last two lines show how a tie is rounded. Both decimo and Python round `2.665` to `2.66` by default, not `2.67`, because they round a tie to the even digit. This is called **banker's rounding**, and it avoids a bias when many numbers are rounded. If you want to round a tie up, as you learned at school, give the rounding mode `RoundingMode.ROUND_HALF_UP`. Decimo uses the same names as Python, e.g., `ROUND_DOWN`, `ROUND_UP`, `ROUND_HALF_EVEN`, `ROUND_CEILING`, and `ROUND_FLOOR`.

### Exercises on decimals

::: tip Exercise: split a bill

Three friends share a bill of 100.00. Write a function `split_bill(total: BigDecimal, n: Int) raises -> List[BigDecimal]` that splits the total into `n` parts in cents. The parts must add up to the total exactly, so one of them has to take the extra cent.

Hint: round `total / n` down to cents with `RoundingMode.ROUND_DOWN`, and give the rest to the last person.

:::

::: details Answer

```mojo norun
# src/extend/decimo/split_bill_exercise.mojo
from decimo import BigDecimal, RoundingMode


def split_bill(total: BigDecimal, n: Int) raises -> List[BigDecimal]:
    """Splits `total` into `n` parts in cents, which add up to `total`."""
    var share = (total / n).round(2, RoundingMode.ROUND_DOWN)
    var parts = List[BigDecimal]()
    for _ in range(n - 1):
        parts.append(share.copy())
    parts.append(total - share * (n - 1))  # The rest goes to the last one
    return parts^


def main() raises:
    var total = BigDecimal("100.00")
    var parts = split_bill(total, 3)
    var paid = BigDecimal("0.00")
    for part in parts:
        print(part)
        paid += part
    print("Paid:", paid)
```

```output mojo
33.33
33.33
33.34
Paid: 100.00
```

`share.copy()` is needed, because a `BigDecimal` is not implicitly copyable, just like a `BigInt`. In the last part, `share * (n - 1)` is 66.66, and `100.00 - 66.66` gives 33.34, so the parts add up to exactly 100.00.

:::

## Exact fractions

### The Rational type

A decimal number still cannot hold 1/3 exactly, because 3 is not a factor of 10. A fraction can: it keeps the numerator and the denominator as two integers. Python has the type `Fraction` in the module `fractions`. Decimo has the type `Rational`, which also has the alias `Frac`:

::: code-group

```mojo norun
# src/extend/decimo/fractions_basics.mojo
from decimo import BigDecimal, Rational


def main() raises:
    var a = Rational(1, 3)
    var b = Rational(1, 6)
    print(a + b)
    print(a * 3 == 1)
    print(Rational(3, -6))

    var pi = Rational(BigDecimal.pi(30))
    print(pi.limit_denominator(1000))
```

```output mojo
1/2
True
-1/2
355/113
```

```python
# src/extend/decimo/fractions_basics.py
import math
from fractions import Fraction


def main():
    a = Fraction(1, 3)
    b = Fraction(1, 6)
    print(a + b)
    print(a * 3 == 1)
    print(Fraction(3, -6))

    pi = Fraction(math.pi)
    print(pi.limit_denominator(1000))


main()
```

```output python
1/2
True
-1/2
355/113
```

:::

`Rational(1, 3)` is the fraction 1/3. Every fraction is kept in its lowest terms, with a positive denominator, so `Rational(3, -6)` becomes `-1/2`. The epigraph of this chapter is the rule for reducing a fraction in *The Nine Chapters on the Mathematical Art*: subtract the smaller number from the larger one again and again, until the two are equal, and then divide both the numerator and the denominator by it. We now call it the Euclidean algorithm for the greatest common divisor.

The last line finds the fraction closest to pi whose denominator is at most 1000. The answer, 355/113, was already known to ZU Chongzhi 祖沖之 in the fifth century. In Mojo, we create the fraction from a `BigDecimal` with 30 digits of pi. In Python, we create it from the float `math.pi`. Both give the same answer.

### Solve a linear system exactly

In Section [The linamo library](../apply/matrix.md#the-linamo-library) of Chapter [Matrix library in Mojo](../apply/matrix.md), we solved a problem from *The Nine Chapters on the Mathematical Art* with linamo, and one of the results was off from the exact answer in the last digit. The exact answer is 37/4, 17/4, and 11/4. The small errors come from `Float64`. Let's see this with a simple version of Gaussian elimination, which is how the book solves the problem:

::: code-group

```mojo
# src/extend/decimo/linear_system_float.mojo
def main():
    # 3x + 2y + z = 39, 2x + 3y + z = 34, x + 2y + 3z = 26
    # Each row holds the coefficients and the right-hand side
    var m: List[List[Float64]] = [
        [3.0, 2.0, 1.0, 39.0],
        [2.0, 3.0, 1.0, 34.0],
        [1.0, 2.0, 3.0, 26.0],
    ]
    var n = len(m)

    # Elimination: make zeros below the diagonal
    for col in range(n):
        for row in range(col + 1, n):
            var factor = m[row][col] / m[col][col]
            for k in range(col, n + 1):
                m[row][k] -= factor * m[col][k]

    # Back substitution: solve from the last row upwards
    var x: List[Float64] = [0.0, 0.0, 0.0]
    for row in range(n - 1, -1, -1):
        var total = m[row][n]
        for k in range(row + 1, n):
            total -= m[row][k] * x[k]
        x[row] = total / m[row][row]

    print(x[0], x[1], x[2])
```

```output mojo
9.25 4.250000000000001 2.749999999999999
```

```python
# src/extend/decimo/linear_system_float.py
def main():
    # 3x + 2y + z = 39, 2x + 3y + z = 34, x + 2y + 3z = 26
    # Each row holds the coefficients and the right-hand side
    m = [
        [3.0, 2.0, 1.0, 39.0],
        [2.0, 3.0, 1.0, 34.0],
        [1.0, 2.0, 3.0, 26.0],
    ]
    n = len(m)

    # Elimination: make zeros below the diagonal
    for col in range(n):
        for row in range(col + 1, n):
            factor = m[row][col] / m[col][col]
            for k in range(col, n + 1):
                m[row][k] -= factor * m[col][k]

    # Back substitution: solve from the last row upwards
    x = [0.0, 0.0, 0.0]
    for row in range(n - 1, -1, -1):
        total = m[row][n]
        for k in range(row + 1, n):
            total -= m[row][k] * x[k]
        x[row] = total / m[row][row]

    print(x[0], x[1], x[2])


main()
```

```output python
9.25 4.25 2.75
```

:::

The code works in two steps:

1. The elimination subtracts a multiple of one row from each row below it, so that the numbers below the diagonal become zero.
1. The back substitution solves the last row for z, puts z into the row above it to solve for y, and then does the same for x.

Let's see how the numbers in `m` change. The zeros that the elimination makes are marked in green:

```match
title: the list `m` during the elimination, with its numbers as exact fractions
guides: no

name            | x | y   | z   | 
at the start    | 3 | 2   | 1   | 39
                | 2 | 3   | 1   | 34
                | 1 | 2   | 3   | 26
---
after `col = 0` | 3 | 2   | 1   | 39
                | 0 {.yes} | 5/3 | 1/3 | 8
                | 0 {.yes} | 4/3 | 8/3 | 13
---
after `col = 1` | 3 | 2   | 1   | 39 | | x = 37/4 {.name}
                | 0 {.yes} | 5/3 | 1/3 | 8 | | y = 17/4 {.name}
                | 0 {.yes} | 0 {.yes} | 12/5 | 33/5 | | z = 11/4 {.name}
```

A `Float64` can only keep the nearest value of a number such as `5/3`, so small errors can appear in the result.

The code uses only `List`, `for` loops, and `range()` with a negative step, which we have seen in Chapter [Control flows](../basic/control.md).

::: info Same code, different results - Mojo vs Python

You may notice that Python gives exactly 4.25 and 2.75, but Mojo does not. Python is not more exact here; it is only luckier. The Mojo compiler may turn `a -= b * c` into one instruction, the **fused multiply-add** (FMA), which rounds once instead of twice. This changes the last bit of some results. If you use `math.fma()` (available since Python 3.13) in Python for the same lines, you get the same results as in Mojo. Conversely, if you run the Mojo code with `mojo run --fp-mode contract=off`, which forbids the fusion, you get the same results as in Python. Either way, a `Float64` can be off in the last digit.

:::

::: tip Exercise: solve the system with fractions

Change the code above so that it uses `Rational` instead of `Float64`, and prints `37/4 17/4 11/4`. Keep the steps of the elimination unchanged.

Hint: you can write `[3, 2, 1, 39]` for a `List[Rational]`, because an `Int` converts to a `Rational` implicitly. Do not forget that a `Rational` is not implicitly copyable, and that every operation on `Rational` may raise an error, e.g., when you divide by zero.

:::

::: details Answer

```mojo norun
# src/extend/decimo/linear_system_rational_exercise.mojo
from decimo import Rational


def main() raises:
    # 3x + 2y + z = 39, 2x + 3y + z = 34, x + 2y + 3z = 26
    # Each row holds the coefficients and the right-hand side
    var m: List[List[Rational]] = [
        [3, 2, 1, 39],
        [2, 3, 1, 34],
        [1, 2, 3, 26],
    ]
    var n = len(m)

    # Elimination: make zeros below the diagonal
    for col in range(n):
        for row in range(col + 1, n):
            var factor = m[row][col] / m[col][col]
            for k in range(col, n + 1):
                m[row][k] -= factor * m[col][k]

    # Back substitution: solve from the last row upwards
    var x: List[Rational] = [0, 0, 0]
    for row in range(n - 1, -1, -1):
        var total = m[row][n].copy()
        for k in range(row + 1, n):
            total -= m[row][k] * x[k]
        x[row] = total / m[row][row]

    print(x[0], x[1], x[2])
```

```output mojo
37/4 17/4 11/4
```

Apart from the import and the literals, e.g., `3` instead of `3.0`, only three things change: the element type, `.copy()` when we take a value out of the list, and `raises` on `main()`. The steps of the elimination are the same. This is the point of a type that behaves like a number: we change the type, and the same code gives the exact answer.

:::

## Which type to choose

The types of decimo are slower than `Int` and `Float64`, because each value keeps its digits on the heap, and each operation works on many digits instead of one machine word. Thus, use the built-in types by default, and choose a type of decimo when you need its exactness:

| You need                                      | Mojo                             | Python               |
| --------------------------------------------- | -------------------------------- | -------------------- |
| Fast integers whose range you know            | `Int`, `Int64`, `UInt8`, etc.    | `int`                |
| Integers of any size                          | `BigInt` (`BInt`)                | `int`                |
| Fast real numbers, where tiny errors are fine | `Float64`, `Float32`             | `float`              |
| Exact decimal numbers, e.g., money            | `BigDecimal` (`BDec`, `Decimal`) | `decimal.Decimal`    |
| Exact fractions                               | `Rational` (`Frac`)              | `fractions.Fraction` |
| Decimal numbers in 128 bits                   | `Decimal128` (`Dec128`)          | none                 |
| Binary floating-point numbers with more bits  | `BigFloat` (`BFlt`)              | none, see `mpmath`   |

The last two types have no counterpart in Python's standard library:

- `Decimal128` stores a decimal number in 128 bits, with 28 or 29 significant digits. Because it has a fixed size, it is faster than `BigDecimal`, but it can hold numbers only up to about $7.9 \times 10^{28}$. It is like `decimal` in C#.
- `BigFloat` is a binary floating-point number like `Float64`, but you can choose how many **bits** it uses. By default, it uses 53 bits, the same as `Float64`, so `0.1 + 0.2` is not exact. With more bits, e.g., 200, it gives about 60 correct digits.

Let's see both types in an example:

```mojo norun
# src/extend/decimo/other_types.mojo
from decimo import BigFloat, Decimal128


def main() raises:
    var a = Decimal128("0.1")
    var b = Decimal128("0.2")
    print(a + b)
    print(Decimal128(1) / Decimal128(3))
    print(Decimal128.MAX())

    var c = BigFloat("0.1")
    var d = BigFloat("0.2")
    print(c + d)
    print(BigFloat(2).sqrt(200))
```

```output mojo
0.3
0.3333333333333333333333333333
79228162514264337593543950335
0.30000000000000004
1.4142135623730950488016887242096980785696718753769480731766796
```

`Decimal128` gives `0.3` exactly and cuts 1/3 at 28 digits after the decimal point. `Decimal128.MAX()` is the largest value that it can hold. `BigFloat` with 53 bits gives the same `0.30000000000000004` as `Float64`, while `sqrt(200)` uses 200 bits and gives about 60 correct digits of the square root of 2.

This chapter shows only a small part of decimo. For example, `BigDecimal` also has `sqrt()`, `exp()`, `ln()`, the trigonometric functions, and constants such as pi with any precision. See the [user manual of decimo](https://decimo.mojo-lang.com) for the full API.
