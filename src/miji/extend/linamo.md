---
title: "Linear algebra in Mojo with Linamo"
---

# Linear algebra

> Put three bundles of top-grade millet, two of middle-grade millet, one of low-grade millet, and their yield of thirty-nine *dou*, in the right column. Arrange the middle and the left columns in the same way. Multiply the whole middle column by the top-grade millet of the right column, and subtract the right column from it again and again.  
> 置上禾三秉，中禾二秉，下禾一秉，實三十九斗，於右方。中、左禾列如右方。以右行上禾遍乘中行，而以直除。  
> -- *Jiu-Zhang Suan-Shu 九章算術 (The Nine Chapters on the Mathematical Art)*

In Chapter [Matrix library in Mojo](../apply/matrix.md), we wrote `matmojo`, a small matrix package with a `Matrix` that owns its elements and a `MatrixView` that looks into them. It was enough to understand how a matrix library works. For real work, however, you need much more: fast code, routines such as `solve()` and `det()`, and elements that are not built-in numbers, e.g., fractions. In Python, you would use NumPy and its module `numpy.linalg` for this.

In this chapter, we will use [linamo](https://github.com/mojomath/linamo), a library of matrices and linear algebra written in Mojo. As in `matmojo`, a `Matrix` stores its elements in one `List`, and a `MatrixView` has strides and an offset, so you already know how it works inside. We will look at what you can do with it that is not possible with `matmojo`, and where it differs from NumPy.

This chapter covers the following topics:

- How to install linamo, how to create and print matrices, and why you cannot divide a matrix of integers with `/`.
- How views work in linamo, and why they are safer than in NumPy.
- How the operators and the reductions work, and the most important difference from NumPy.
- How to solve linear systems and fit a line.
- How to use the same code with other element types, e.g., the arbitrary-precision numbers of decimo.
- How to move matrices between linamo and NumPy, and what to change when you port code from NumPy.

## Install linamo

Linamo is published on the channel Mojo Forge. To use it, add the channel at the end of the `channels` list in your `pixi.toml`, and then add the package:

```toml
[workspace]
channels = ["https://conda.modular.com/max", "https://repo.prefix.dev/modular-community", "conda-forge", "https://forge.mojolang.org"]
```

```bash
pixi add "linamo>=0.5.0,<0.6.0"
```

This chapter is written for linamo v0.5.0 and Mojo v1.3.0. Linamo brings decimo with it, so you do not need to add decimo separately. The example project `my-first-mojo-project` already has linamo, and the code of this chapter is in its folder `src/extend/linamo`.

In almost every program, `import linamo as la` is the only import that you need. Every type and routine is then reached as `la.<name>`, like `np.<name>` in NumPy.

## Create matrices

### Create and print a matrix

Let's create a few matrices, in Mojo with linamo and in Python with NumPy:

::: code-group

```mojo norun
# src/extend/linamo/create_matrices.mojo
import linamo as la


def main() raises:
    var a = la.matrix[Float64]([[1.0, 2.0, 3.0], [4.0, 5.0, 6.0]])
    print(a)
    print(la.zeros[Float64](2, 3))
    print(la.eye[Float64](3))
    print("a has", a.nrows(), "rows and", a.ncols(), "columns")
```

```output mojo
Matrix[float64] 2x3
[[ 1.0  2.0  3.0 ]
 [ 4.0  5.0  6.0 ]]
Matrix[float64] 2x3
[[ 0.0  0.0  0.0 ]
 [ 0.0  0.0  0.0 ]]
Matrix[float64] 3x3
[[ 1.0  0.0  0.0 ]
 [ 0.0  1.0  0.0 ]
 [ 0.0  0.0  1.0 ]]
a has 2 rows and 3 columns
```

```python
# src/extend/linamo/create_matrices.py
import numpy as np


def main():
    a = np.array([[1.0, 2.0, 3.0], [4.0, 5.0, 6.0]])
    print(a)
    print(np.zeros((2, 3)))
    print(np.eye(3))
    print("a has", a.shape[0], "rows and", a.shape[1], "columns")


main()
```

```output python
[[1. 2. 3.]
 [4. 5. 6.]]
[[0. 0. 0.]
 [0. 0. 0.]]
[[1. 0. 0.]
 [0. 1. 0.]
 [0. 0. 1.]]
a has 2 rows and 3 columns
```

:::

The element type is written in square brackets, e.g., `la.matrix[Float64]`, in the same way as `List[Float64]`. The routines `la.zeros()` and `la.eye()` create a matrix of zeros and an identity matrix, like `np.zeros()` and `np.eye()`. When printed, a matrix starts with a line of its type and shape, and then the rows. If you need other ways to create a matrix, e.g., from a range or from random numbers, see the [user manual of linamo](https://linamo.mojo-lang.com).

### Matrices of integers

If you leave out the element type, linamo takes it from the elements of the list. Be careful when you write them without a decimal point, because you will then get a matrix of integers:

```mojo norun
# src/extend/linamo/integer_matrix.mojo
import linamo as la


def main() raises:
    var k = la.matrix([[1, 2], [3, 4]])  # The elements are integers
    print(k)
    print(k // 2)  # Rounds down
    var f = k.astype[Float64]()
    print(f / 2)
```

```output mojo
Matrix[int] 2x2
[[ 1  2 ]
 [ 3  4 ]]
Matrix[int] 2x2
[[ 0  1 ]
 [ 1  2 ]]
Matrix[float64] 2x2
[[ 0.5  1.0 ]
 [ 1.5  2.0 ]]
```

The elements `1`, `2`, `3`, and `4` are integers, so `k` is a matrix of integers. You can divide it with `//`, which rounds down, like `//` in Python and NumPy. However, `k / 2` does not compile. To get a matrix of floating-point numbers, convert it with `astype[Float64]()`, or write the element type from the start.

::: warning Division of integers - linamo vs NumPy

In NumPy, `/` always gives floating-point numbers, even for an array of integers, so `np.array([[1, 2], [3, 4]]) / 2` gives `0.5`, `1.0`, `1.5`, and `2.0`. In linamo, `/` does not compile for a matrix of integers.

You may remember from Section [Division of integers](../extend/decimo.md#division-of-integers) of Chapter [Arbitrary-precision numbers](../extend/decimo.md) that `/` on two `Int` values rounds toward zero in Mojo. It is easy to overlook this in a matrix with many elements, so in linamo you have to choose: use `//`, or convert the matrix first.

:::

For the same reason, the routines that need a division, e.g., `la.mean()`, `la.solve()`, `la.inv()`, and `la.det()`, do not compile for a matrix of integers:

```mojo norun
# src/extend/linamo/integer_matrix_solve.mojo
# This code will not compile
import linamo as la


def main() raises:
    var k = la.matrix([[1, 2], [3, 4]])
    var b = la.matrix([[5], [6]])
    print(la.solve(k, b))
```

The compiler prints a long error message. The useful line is near the end:

```console
note: constraint failed: This routine divides, and integer division truncates. Convert the matrix first: `a.astype[Float64]()` for an integer dtype, a `Decimal` matrix for `BInt`.
```

Thus, write `la.matrix[Float64]` whenever you want to compute with real numbers, even if the elements are written as integers.

## Views of a matrix

### Read-only views

As in `matmojo`, `a[i, j]` is one element, and `a[0:2, 1:3]` is a view of some rows and columns. The view looks into the elements of `a` without copying them, and it is read-only. The following example shows what you can do with a view:

```mojo norun
# src/extend/linamo/views.mojo
import linamo as la


def main() raises:
    var a = la.matrix[Float64]([[1.0, 2.0, 3.0], [4.0, 5.0, 6.0]])
    var v = a[0:2, 1:3]  # A read-only view
    print(v)

    a[0, 1] = 20.0  # Write one element
    a += 100.0  # Add a number to every element
    print(v)
```

```output mojo
MatrixView[float64] 2x2, strides (3, 1), offset 1
[[ 2.0  3.0 ]
 [ 5.0  6.0 ]]
MatrixView[float64] 2x2, strides (3, 1), offset 1
[[ 120.0  103.0 ]
 [ 105.0  106.0 ]]
```

The header of the view shows the strides `(3, 1)` and the offset `1`, the same numbers as for the view `s` in Section [Slices and the transpose](../apply/matrix.md#slices-and-the-transpose) of Chapter [Matrix library in Mojo](../apply/matrix.md).

There is one big difference from `matmojo`. In `matmojo`, writing one element of the matrix ends every view of it, because `__setitem__()` takes `mut self`. In linamo, writing elements keeps the views valid, so `v` shows the new values after `a[0, 1] = 20.0` and `a += 100.0`. Linamo achieves this by returning a reference from `__getitem__()`, as in the answer of the exercise in Section [Exercises on views](../apply/matrix.md#exercises-on-views) of Chapter [Matrix library in Mojo](../apply/matrix.md), so that a write to one element does not need `mut self`. In the same way, the in-place operators with a number, e.g., `a += 100.0`, take `ref self` instead of `mut self`.

Recall that in `matmojo`, only the operator `@` could take a view, and only on its right side. Otherwise, we had to copy the view with `to_matrix()` first. In linamo, the operators and the routines take a matrix or a view alike, e.g., `a[:, 0:2] + a[:, 1:3]` or `la.sum(a[0, :])`.

There are two differences from NumPy when you read a matrix. First, `a.transpose()` copies the elements into a new matrix, while `a.T` in NumPy and `transpose()` in our `matmojo` give a view. Second, as in `matmojo`, a single negative index, e.g., `a[-1, 0]`, raises an error instead of counting from the end. In a slice, however, a negative number counts from the end, as in Python. For example, `a[-1:, :]` is a view of the last row.

### Writable views

To write through a view, you have to ask for it by name. Only the methods with `_mut` in the name, e.g., `view_mut()`, give a writable view. You may remember this name from the exercise in Section [Exercises on views](../apply/matrix.md#exercises-on-views) of Chapter [Matrix library in Mojo](../apply/matrix.md). Let's see an example:

```mojo norun
# src/extend/linamo/writable_view.mojo
import linamo as la


def main() raises:
    var a = la.matrix[Float64]([[1.0, 2.0, 3.0], [4.0, 5.0, 6.0]])
    var v = a[0:2, 1:3]  # A read-only view
    var w = a.view_mut(slice(0, 2), slice(0, 2))  # A writable view
    w.set(0.0)  # Set all elements of the view to zero
    print(a)
    print(v)  # Still valid, and it sees the change
```

```output mojo
Matrix[float64] 2x3
[[ 0.0  0.0  3.0 ]
 [ 0.0  0.0  6.0 ]]
MatrixView[float64] 2x2, strides (3, 1), offset 1
[[ 0.0  3.0 ]
 [ 0.0  6.0 ]]
```

`a.view_mut(slice(0, 2), slice(0, 2))` is a writable view of the first two columns, and `w.set(0.0)` sets all of its elements to zero. Here, `slice(0, 2)` means the same as `0:2`, as in Python. You can use the short form with the colon only in square brackets, so as an argument of a method, write `slice(0, 2)`.

A write through a writable view also keeps the other views valid, so the read-only view `v` still works, and it sees the zero in its first column.

In NumPy, every slice is a writable view, and nothing in the code tells you so:

```python
# src/extend/linamo/numpy_views.py
import numpy as np


def main():
    a = np.array([[1.0, 2.0, 3.0], [4.0, 5.0, 6.0]])
    v = a[0:2, 1:3]  # A view, which can be written
    v[0, 0] = 99.0
    print(a)


main()
```

```output python
[[ 1. 99.  3.]
 [ 4.  5.  6.]]
```

Writing `v[0, 0]` changes `a`, which is easy to forget. In linamo, the same line does not compile, because `v` is read-only.

::: warning Assign to a slice - linamo vs NumPy

In NumPy, you can assign a number to a slice, e.g., `a[0:2, 0:2] = 9.0`. In linamo, this does not compile, because `a[0:2, 0:2]` is a read-only view. Write `a.view_mut(slice(0, 2), slice(0, 2)).set(9.0)` instead. The shorter `a.set(slice(0, 2), slice(0, 2), 9.0)` also works, but it ends the other views of `a`, as we will see in the next section.

:::

### Safety of views

A view must not be used after its matrix gets a new block of memory, e.g., after `a` is assigned a new matrix. The compiler checks this for you:

```mojo norun
# src/extend/linamo/view_invalidated.mojo
# This code will not compile
import linamo as la


def main() raises:
    var a = la.matrix[Float64]([[1.0, 2.0], [3.0, 4.0]])
    var v = a[0:1, :]
    a = la.zeros[Float64](2, 2)  # `a` gets a new block of memory
    print(v)
```

```console
error: use of invalidated interior reference 'a._data["element"]'
    print(v)
         ^
note: origin was invalidated here
    a = la.zeros[Float64](2, 2)  # `a` gets a new block of memory
                         ^
```

This is the same check that we saw in Section [Safety of views](../apply/matrix.md#safety-of-views) of Chapter [Matrix library in Mojo](../apply/matrix.md). Whether a view stays valid depends on what you do with its matrix:

1. Writing elements keeps the views of a matrix valid: `a[i, j] = x`, an in-place operator with a number, e.g., `a += 1.0`, and a write through a writable view.
1. The operations that take the whole matrix as `mut` end its views: an assignment to `a`, an in-place operator with another matrix, e.g., `a += b`, and the method `a.set()`. If you need a view after such an operation, create it again. If you need the old elements, copy them first with `to_matrix()`, e.g., `var c = a[0:1, :].to_matrix()`. Then `c` has its own elements and stays valid.

You may wonder why `a += b` ends the views, although it does not move the elements. The reason is that the compiler only looks at the signature. A method with `mut self` could replace the memory of `a`, so the compiler does not take the risk.

### Exercises on views

::: tip Exercise: a checkerboard

Create a 5x5 matrix of zeros, and turn it into a checkerboard of zeros and ones, starting with a one in the upper-left corner. Use writable views with a step, and no loops. Print the matrix and the number of ones.

Hint: a slice can have a step, e.g., `slice(0, 5, 2)` is the rows 0, 2, and 4. To count the ones, you can use `la.sum(board)`, which adds up all elements of a matrix.

:::

::: details Answer

```mojo norun
# src/extend/linamo/checkerboard_exercise.mojo
import linamo as la


def main() raises:
    var board = la.zeros[Float64](5, 5)
    # Even rows and even columns, then odd rows and odd columns
    board.view_mut(slice(0, 5, 2), slice(0, 5, 2)).set(1.0)
    board.view_mut(slice(1, 5, 2), slice(1, 5, 2)).set(1.0)
    print(board)
    print("Number of ones:", la.sum(board))
```

```output mojo
Matrix[float64] 5x5
[[ 1.0  0.0  1.0  0.0  1.0 ]
 [ 0.0  1.0  0.0  1.0  0.0 ]
 [ 1.0  0.0  1.0  0.0  1.0 ]
 [ 0.0  1.0  0.0  1.0  0.0 ]
 [ 1.0  0.0  1.0  0.0  1.0 ]]
Number of ones: 13.0
```

The first view contains the elements at even rows and even columns, and the second one those at odd rows and odd columns. Together, they are the black squares of the board.

:::

## Operators and reductions

### Operators

The operators `+` and `-` work element by element, as in NumPy. With a number, `*`, `/`, `+`, and `-` also work on every element. However, the multiplication of two matrices is different:

::: code-group

```mojo norun
# src/extend/linamo/operators.mojo
import linamo as la


def main() raises:
    var a = la.matrix[Float64]([[1.0, 2.0], [3.0, 4.0]])
    var b = la.matrix[Float64]([[5.0, 6.0], [7.0, 8.0]])
    print(a * b)  # Matrix multiplication, the same as `a @ b`
    print(a.mul(b))  # Element-wise multiplication
    print(a**2)  # The same as `a @ a`
    print(a * 10.0 + 1.0)  # With a number, element by element
```

```output mojo
Matrix[float64] 2x2
[[ 19.0  22.0 ]
 [ 43.0  50.0 ]]
Matrix[float64] 2x2
[[  5.0  12.0 ]
 [ 21.0  32.0 ]]
Matrix[float64] 2x2
[[  7.0  10.0 ]
 [ 15.0  22.0 ]]
Matrix[float64] 2x2
[[ 11.0  21.0 ]
 [ 31.0  41.0 ]]
```

```python
# src/extend/linamo/operators.py
import numpy as np


def main():
    a = np.array([[1.0, 2.0], [3.0, 4.0]])
    b = np.array([[5.0, 6.0], [7.0, 8.0]])
    print(a @ b)  # Matrix multiplication
    print(a * b)  # Element-wise multiplication
    print(np.linalg.matrix_power(a, 2))  # The same as `a @ a`
    print(a * 10.0 + 1.0)  # With a number, element by element


main()
```

```output python
[[19. 22.]
 [43. 50.]]
[[ 5. 12.]
 [21. 32.]]
[[ 7. 10.]
 [15. 22.]]
[[11. 21.]
 [31. 41.]]
```

:::

::: warning Multiplication of matrices - linamo vs NumPy

In linamo, `a * b` is the **matrix multiplication**, the same as `a @ b`. The element-wise multiplication is the method `a.mul(b)`. In NumPy, it is the other way around: `a * b` multiplies element by element.

If you port code from NumPy, be careful: for square matrices, `a * b` runs without any error, but gives another result. The same is true for `a**2`. In NumPy, it squares every element. In linamo, it is the matrix power `a @ a`, like `np.linalg.matrix_power(a, 2)`.

When you port code, replace `a * b` by `a.mul(b)` and `a**2` by `a.pow(2)`. For the matrix multiplication, write `@`, which means the same in both libraries.

:::

Note that you cannot divide two matrices with `/`. The element-wise division is the method `a.div(b)`.

### Reductions and masks

A **reduction** combines many elements into fewer, e.g., a sum or a mean. Linamo has the common reductions of NumPy, e.g., `la.sum()`, `la.prod()`, `la.mean()`, `la.min()`, and `la.max()`. Two of them have longer names: `np.std()` is `la.stddev()`, and `np.var()` is `la.variance()`. There is no median yet. As in NumPy, you can give an axis, and the elements are combined along it.

```match
title: `la.sum(x, axis=0)` goes down the columns, and `la.mean(x, axis=1)` goes along the rows
guides: no

name              |     |     |      | | mean
`x`               | 1.0 | 2.0 | 3.0  | | 2.0 {.yes}
                  | 5.0 | 6.0 | 10.0 | | 7.0 {.yes}
sum               | 6.0 {.yes} | 8.0 {.yes} | 13.0 {.yes}
```

Let's see them in a program:

::: code-group

```mojo norun
# src/extend/linamo/reductions.mojo
import linamo as la


def main() raises:
    var x = la.matrix[Float64]([[1.0, 2.0, 3.0], [5.0, 6.0, 10.0]])
    print(la.sum(x))  # All elements
    print(la.sum(x, axis=0))  # Combine the rows: one sum for each column
    print(la.mean(x, axis=1))  # Combine the columns: one mean for each row

    var big = x > 4.0  # A mask of booleans
    print(big)
    print(la.any(big), la.all(big))

    var mu = la.mean(x, axis=0)  # 1x3
    print(x - la.broadcast_to(mu, 2, 3))  # Subtract the mean of each column
```

```output mojo
27.0
Matrix[float64] 1x3
[[ 6.0  8.0  13.0 ]]
Matrix[float64] 2x1
[[ 2.0 ]
 [ 7.0 ]]
Matrix[bool] 2x3
[[ False  False  False ]
 [  True   True   True ]]
True False
Matrix[float64] 2x3
[[ -2.0  -2.0  -3.5 ]
 [  2.0   2.0   3.5 ]]
```

```python
# src/extend/linamo/reductions.py
import numpy as np


def main():
    x = np.array([[1.0, 2.0, 3.0], [5.0, 6.0, 10.0]])
    print(np.sum(x))  # All elements
    print(np.sum(x, axis=0))  # Combine the rows: one sum for each column
    print(np.mean(x, axis=1))  # Combine the columns: one mean for each row

    big = x > 4.0  # A mask of booleans
    print(big)
    print(np.any(big), np.all(big))

    mu = np.mean(x, axis=0)  # Shape (3,)
    print(x - mu)  # Broadcasting: subtract the mean of each column


main()
```

```output python
27.0
[ 6.  8. 13.]
[2. 7.]
[[False False False]
 [ True  True  True]]
True False
[[-2.  -2.  -3.5]
 [ 2.   2.   3.5]]
```

:::

Linamo has no 1-D arrays. Thus, the sums of the columns are a 1x3 matrix, i.e., one row, and the means of the rows are a 2x1 matrix, i.e., one column. NumPy gives 1-D arrays of shapes `(3,)` and `(2,)` instead.

A comparison with a number, e.g., `x > 4.0`, gives a **mask**, i.e., a matrix of booleans. `la.any()` and `la.all()` tell whether any or all of its elements are true. To count the true elements, convert the mask first, e.g., `la.sum(big.astype[Int64]())`. Note that you cannot select elements with a mask as in NumPy, e.g., `x[x > 4.0]`.

::: warning Broadcasting - linamo vs NumPy

NumPy **broadcasts**: in `x - mu`, it stretches the row `mu` to the shape of `x` automatically. In linamo, you have to stretch the row yourself with `la.broadcast_to(mu, 2, 3)`. Otherwise, the subtraction raises an error, because the shapes are different. A number, e.g., `x - 1.0`, still works on every element.

:::

### Exercises on operators and reductions

::: tip Exercise: the Luo Shu square again

In Section [Exercises on arithmetic](../apply/matrix.md#exercises-on-arithmetic) of Chapter [Matrix library in Mojo](../apply/matrix.md), we checked whether the Luo Shu is a magic square with matrix multiplications and loops. Write the function `is_magic()` again with linamo, without any loops.

Hint: The function `la.matrix()` creates a matrix, and its type is `la.Matrix`, so the argument of `is_magic()` can be written as `m: la.Matrix[Int64]`. `la.trace()` gives the sum of the main diagonal. A view with a negative step, e.g., `m[::-1, :]`, turns the rows upside down, so its main diagonal is the other diagonal of `m`.

:::

::: details Answer

```mojo norun
# src/extend/linamo/luo_shu_exercise.mojo
import linamo as la


def is_magic(m: la.Matrix[Int64]) raises -> Bool:
    """Returns True if all rows, columns, and diagonals have the same sum."""
    if m.nrows() != m.ncols():
        return False
    var target = la.trace(m)  # The main diagonal
    return (
        la.all(la.sum(m, axis=0) == target)  # The columns
        and la.all(la.sum(m, axis=1) == target)  # The rows
        and la.trace(m[::-1, :]) == target  # The other diagonal
    )


def main() raises:
    var luo_shu = la.matrix[Int64]([[4, 9, 2], [3, 5, 7], [8, 1, 6]])
    print("Luo Shu is a magic square:", is_magic(luo_shu))
    luo_shu[0, 0] = 2
    luo_shu[0, 2] = 4
    print("After swapping 2 and 4:", is_magic(luo_shu))
```

```output mojo
Luo Shu is a magic square: True
After swapping 2 and 4: False
```

`la.sum(m, axis=0) == target` compares each column sum with the number `target` and gives a mask, and `la.all()` checks that all of them are true. We do not write any loop, because `la.sum()` and `la.all()` go through the elements for us.

Note that `la.Matrix[Int64]` does not accept a view. If you write `m: la.ReadView[Int64, _]` instead, the function takes a matrix and a view alike. The `_` means that the view can come from any matrix.

:::

## Routines of linear algebra

### Solve a linear system

We have met the problem of the three kinds of millet in Section [The linamo library](../apply/matrix.md#the-linamo-library) of Chapter [Matrix library in Mojo](../apply/matrix.md) and in Section [Solve a linear system exactly](../extend/decimo.md#solve-a-linear-system-exactly) of Chapter [Arbitrary-precision numbers](../extend/decimo.md). Recall that three bundles of top-grade millet, two of middle-grade millet, and one of low-grade millet yield 39 *dou* of grain, and two other combinations yield 34 and 26 *dou*. How much does one bundle of each grade yield?

The epigraph of this chapter is the method that *The Nine Chapters on the Mathematical Art* uses to solve it. The method arranges the numbers in columns, multiplies one column by a number, and subtracts another column from it until the numbers become zero. This is what we now call Gaussian elimination, and it is what `la.solve()` does. Note that the book writes each equation as a column. In our matrix `a`, each equation is a row:

::: code-group

```mojo norun
# src/extend/linamo/solve_system.mojo
import linamo as la


def main() raises:
    # 3x + 2y + z = 39, 2x + 3y + z = 34, x + 2y + 3z = 26
    var a = la.matrix[Float64]([[3, 2, 1], [2, 3, 1], [1, 2, 3]])
    var b = la.matrix[Float64]([[39], [34], [26]])  # A column, 3x1
    var x = la.solve(a, b)
    print(x)
    print(x[0, 0], x[1, 0], x[2, 0])
    print(la.allclose(a @ x, b))
```

```output mojo
Matrix[float64] 3x1
[[ 9.25        ]
 [ 4.25        ]
 [ 2.75000000… ]]
9.25 4.25 2.750000000000001
True
```

```python
# src/extend/linamo/solve_system.py
import numpy as np


def main():
    # 3x + 2y + z = 39, 2x + 3y + z = 34, x + 2y + 3z = 26
    a = np.array([[3, 2, 1], [2, 3, 1], [1, 2, 3]], dtype=np.float64)
    b = np.array([39, 34, 26], dtype=np.float64)  # A vector, shape (3,)
    x = np.linalg.solve(a, b)
    print(x)
    print(x[0], x[1], x[2])
    print(np.allclose(a @ x, b))


main()
```

```output python
[9.25 4.25 2.75]
9.25 4.250000000000001 2.749999999999999
True
```

:::

`la.solve(a, b)` returns the matrix `x` such that `a @ x` is `b`. One bundle of each grade yields 9¼, 4¼, and 2¾ *dou*, the same answer as in the book. When printed, a cell that is too long ends with `…`. The second print shows that the third element is in fact 2.750000000000001, while NumPy is off in the second and the third elements. Both are off only in the last digits, which may be different on your computer. Thus, compare floating-point results with `la.allclose()` rather than `==`, as you would use `np.allclose()` in NumPy.

If the system does not have exactly one solution, `la.solve()` often raises an error with the message `The matrix is singular.`, as `np.linalg.solve()` raises a `LinAlgError`. With `Float64`, however, rounding can hide this in both libraries, and you may then get very large, meaningless numbers without an error.

::: warning Vectors - linamo vs NumPy

In NumPy, the right-hand side `b` and the result `x` can be 1-D arrays. In linamo, both are matrices with one column, here 3x1. Thus, write `x[1, 0]` instead of `x[1]`.

:::

### Fit a line

Suppose that we measure the height of a bean sprout on five days: 2.1, 3.9, 6.2, 7.8, and 10.1 cm. We want to find the line `y = a + b * x` that fits these heights best, where `x` is the day and `y` is the height. We have five equations, one for each measurement, but only two unknowns. Such a system has no exact solution, so we look for the `a` and `b` that make the squared errors as small as possible. This is called the **least squares** method, and it is what `la.lstsq()` does:

::: code-group

```mojo norun
# src/extend/linamo/fit_line.mojo
import linamo as la


def main() raises:
    # The height y of a bean sprout in cm on the days x = 1, 2, 3, 4, 5
    # We look for a and b, so that y is close to a + b * x
    var m = la.matrix[Float64](
        [[1, 1], [1, 2], [1, 3], [1, 4], [1, 5]]
    )  # A column of ones for a, and a column of x for b
    var y = la.matrix[Float64]([[2.1], [3.9], [6.2], [7.8], [10.1]])
    var c = la.lstsq(m, y)
    print("a =", c[0, 0])
    print("b =", c[1, 0])
```

```output mojo
a = 0.05000000000000103
b = 1.9899999999999998
```

```python
# src/extend/linamo/fit_line.py
import numpy as np


def main():
    # The height y of a bean sprout in cm on the days x = 1, 2, 3, 4, 5
    # We look for a and b, so that y is close to a + b * x
    m = np.array(
        [[1, 1], [1, 2], [1, 3], [1, 4], [1, 5]], dtype=np.float64
    )  # A column of ones for a, and a column of x for b
    y = np.array([2.1, 3.9, 6.2, 7.8, 10.1])
    c = np.linalg.lstsq(m, y)[0]
    print("a =", c[0])
    print("b =", c[1])


main()
```

```output python
a = 0.05000000000000122
b = 1.9899999999999998
```

:::

The sprout grows by about 1.99 cm a day.

In the following figure, the dots are the five measurements. The distances between the dots and the line are too small to see, so they are drawn again below, 11 times as large. Each square has such a distance as its side. A square with a dashed border means that the dot is below the line:

```sketch
title: no other line makes the total area of the five squares smaller
size: 600 428

text 6 10 height in cm {.note}
text 40 250 0 {.end .note}
line 50 250 540 250 {.gray}
text 40 178 4 {.end .note}
line 50 178 540 178 {.gray}
text 40 106 8 {.end .note}
line 50 106 540 106 {.gray}
text 40 34 12 {.end .note}
line 50 34 540 34 {.gray}
line 50 228 530 56 {.hl .thick}
dot 90 212
text 82 196 2.1 {.end}
dot 190 180
text 182 164 3.9 {.end}
dot 290 138
text 282 122 6.2 {.end}
dot 390 110
text 382 94 7.8 {.end}
dot 490 68
text 482 52 10.1 {.end}
text 370 150 `y = 0.05 + 1.99 * x`
text 6 286 the distance from the line, 11 times as large {.note}
line 50 356 540 356
text 46 356 0 {.end .note}
box 84 344 12 12 {.hl}
text 104 349 +0.06
text 90 418 day 1 {.middle .note}
box 177 356 26 26 {.hl .dashed}
text 211 371 −0.13
text 190 418 day 2 {.middle .note}
box 272 320 36 36 {.hl}
text 316 337 +0.18
text 290 418 day 3 {.middle .note}
box 369 356 42 42 {.hl .dashed}
text 419 379 −0.21
text 390 418 day 4 {.middle .note}
box 480 336 20 20 {.hl}
text 508 345 +0.10
text 490 418 day 5 {.middle .note}
```

The sum of the five squares is 0.107. For the line `y = 2 * x`, which you may have guessed, it is 0.110.

Each row of the matrix `m` is one equation: the first column multiplies `a`, and the second one multiplies `b`. Note that `np.linalg.lstsq()` returns four values, and the solution is the first one, `[0]`. `la.lstsq()` returns only the solution.

### Other routines

Linamo has many routines of `numpy.linalg`, with the same names. However, it does not compute eigenvalues yet.

| NumPy                   | linamo           | Meaning                                   |
| ----------------------- | ---------------- | ----------------------------------------- |
| `np.linalg.solve(a, b)` | `la.solve(a, b)` | Solve `a @ x = b`                         |
| `np.linalg.lstsq(a, b)` | `la.lstsq(a, b)` | Least squares                             |
| `np.linalg.det(a)`      | `la.det(a)`      | Determinant                               |
| `np.linalg.inv(a)`      | `la.inv(a)`      | Inverse                                   |
| `np.linalg.norm(a)`     | `la.norm(a)`     | Norm, the Frobenius norm by default       |
| `np.linalg.cond(a)`     | `la.cond(a)`     | Condition number                          |
| `np.linalg.svd(a)`      | `la.svd(a)`      | Singular value decomposition              |
| `np.linalg.qr(a)`       | `la.qr(a)`       | QR decomposition                          |
| `np.linalg.cholesky(a)` | `la.cholesky(a)` | Cholesky decomposition                    |
| `scipy.linalg.lu(a)`    | `la.lu(a)`       | LU decomposition, returned as `(L, U, P)` |
| `np.trace(a)`           | `la.trace(a)`    | Sum of the main diagonal                  |

Some routines return their results in a different form from NumPy and SciPy, e.g., `la.lu()` and `la.qr()`. See the section on linear algebra in the [user manual of linamo](https://linamo.mojo-lang.com) for the details.

### Exercises on linear algebra

::: tip Exercise: chickens and rabbits

The *Sun-Zi Suan-Jing 孫子算經 (The Mathematical Classic of Master Sun)*, another Chinese book of mathematics, has the following problem: there are chickens and rabbits in a cage, with 35 heads and 94 feet. How many chickens and how many rabbits are there? Write the problem as a linear system and solve it with `la.solve()`.

:::

::: details Answer

```mojo norun
# src/extend/linamo/chickens_rabbits_exercise.mojo
import linamo as la


def main() raises:
    # chickens + rabbits = 35 heads, 2 * chickens + 4 * rabbits = 94 feet
    var a = la.matrix[Float64]([[1, 1], [2, 4]])
    var b = la.matrix[Float64]([[35], [94]])
    var x = la.solve(a, b)
    print("Chickens:", x[0, 0])
    print("Rabbits:", x[1, 0])
```

```output mojo
Chickens: 23.0
Rabbits: 12.0
```

Each chicken has one head and two feet, and each rabbit has one head and four feet. Thus, the first row of `a` counts the heads, and the second row counts the feet. Fortunately, nobody has to put half a rabbit into the cage, although `Float64` would not object to it.

:::

## Element types

### Matrices of other element types

A matrix of linamo can hold elements of any numeric type, not only the built-in numeric types such as `Int64` and `Float64`. In particular, it can hold the arbitrary-precision numbers of decimo, which we discussed in Chapter [Arbitrary-precision numbers](../extend/decimo.md). Linamo re-exports them, so `la.BInt`, `la.Decimal`, and `la.Rational` work after `import linamo as la`. The basic operators and many routines work in the same way for these types.

For example, the Fibonacci numbers can be computed with the power of a matrix: the upper-right element of `[[1, 1], [1, 0]]**n` is the n-th Fibonacci number. Let's compute the 100th one with 64-bit integers and with big integers:

::: code-group

```mojo norun
# src/extend/linamo/fibonacci_matrix.mojo
import linamo as la


def main() raises:
    var f = la.matrix[Int64]([[1, 1], [1, 0]])
    print("Int64:", (f**100)[0, 1])  # Overflows silently

    var g = la.matrix[la.BInt]([[1, 1], [1, 0]])
    print("BInt: ", (g**100)[0, 1])
```

```output mojo
Int64: 3736710778780434371
BInt:  354224848179261915075
```

```python
# src/extend/linamo/fibonacci_matrix.py
import numpy as np


def main():
    f = np.array([[1, 1], [1, 0]], dtype=np.int64)
    print("int64:", np.linalg.matrix_power(f, 100)[0, 1])  # Overflows silently

    g = np.array([[1, 1], [1, 0]], dtype=object)  # Python's int
    print("int:  ", np.linalg.matrix_power(g, 100)[0, 1])


main()
```

```output python
int64: 3736710778780434371
int:   354224848179261915075
```

:::

The 100th Fibonacci number does not fit in 64 bits, so `Int64` overflows silently, and NumPy's `int64` gives the same wrong number. The matrix of `BInt` gives the correct number, which is the same as in Section [Compute with BigInt](../extend/decimo.md#compute-with-bigint) of Chapter [Arbitrary-precision numbers](../extend/decimo.md). Only the element type in the brackets is different.

Recall that these numbers keep their digits on the heap, so they are not copied implicitly. If you want to store an element in a variable, write `var e = g[0, 1].copy()`. To print it, you do not need a copy.

### Exact solutions

In Section [Solve a linear system exactly](../extend/decimo.md#solve-a-linear-system-exactly) of Chapter [Arbitrary-precision numbers](../extend/decimo.md), we solved the problem of the three kinds of millet with fractions, by writing the elimination ourselves. With linamo, we only need to change the element type of the matrices in Section [Solve a linear system](#solve-a-linear-system):

```mojo norun
# src/extend/linamo/exact_solve.mojo
import linamo as la


def main() raises:
    # 3x + 2y + z = 39, 2x + 3y + z = 34, x + 2y + 3z = 26
    var a = la.matrix[la.Decimal]([[3, 2, 1], [2, 3, 1], [1, 2, 3]])
    var b = la.matrix[la.Decimal]([[39], [34], [26]])
    var x = la.solve(a, b)
    print("Decimal: ", x[0, 0], x[1, 0], x[2, 0])

    var c = la.matrix[la.Rational]([[3, 2, 1], [2, 3, 1], [1, 2, 3]])
    var d = la.matrix[la.Rational]([[39], [34], [26]])
    var y = la.solve(c, d)
    print("Rational:", y[0, 0], y[1, 0], y[2, 0])
```

```output mojo
Decimal:  9.25000000000000000000000000 4.249999999999999999999999999 2.750000000000000000000000001
Rational: 37/4 17/4 11/4
```

We have now solved the same problem with three element types, but only one of them gives the exact answer. The elimination divides, e.g., by 3, and neither `Float64` nor `Decimal` can hold 1/3 or 2/3 exactly. `Float64` has about 16 digits and is off in the last one. `Decimal` rounds each division to 28 significant digits by default, so it is off in the 28th digit. `Rational` keeps the fractions, so it gives 37/4, 17/4, and 11/4.

`Decimal` and `Rational` are much slower than `Float64`. Moreover, not everything works for them. You can use the operators `+`, `-`, `*`, and `@`, and routines such as `la.solve()`, `la.inv()`, `la.det()`, and `la.sum()`. However, comparisons such as `x > 4.0`, and the routines `la.max()`, `la.allclose()`, `la.lstsq()`, `la.qr()`, and `la.svd()` do not compile. Thus, use `Float64` by default, and `Rational` when you need the exact answer.

### Exercises on element types

::: tip Exercise: the inverse of a Hilbert matrix

The 4x4 **Hilbert matrix** has the element `1 / (i + j + 1)` at row `i` and column `j`, where `i` and `j` start from 0. It is famous for being hard to invert with floating-point numbers, although its inverse has only integers. Create the Hilbert matrix twice, once with `Float64` and once with `la.Rational`, and print the lower-right element of its inverse for both.

Hint: `la.Rational(1, 3)` is the fraction 1/3.

:::

::: details Answer

```mojo norun
# src/extend/linamo/hilbert_exercise.mojo
import linamo as la


def main() raises:
    comptime n = 4
    var f = la.zeros[Float64](n, n)
    var r = la.zeros[la.Rational](n, n)
    for i in range(n):
        for j in range(n):
            f[i, j] = 1.0 / Float64(i + j + 1)
            r[i, j] = la.Rational(1, i + j + 1)
    print("Float64: ", la.inv(f)[n - 1, n - 1])
    print("Rational:", la.inv(r)[n - 1, n - 1])
```

```output mojo
Float64:  2799.999999999732
Rational: 2800
```

The exact element is 2800. `Float64` is correct to only 13 digits for a 4x4 matrix, and the error grows quickly with the size of the matrix. With `Rational`, the inverse is exact.

:::

## Work with NumPy

Linamo can exchange matrices with NumPy, which you can use from Mojo as in Chapter [Use Python in Mojo](../basic/py4mojo.md). NumPy is not installed together with linamo, so add it to your project first, e.g., with `pixi add numpy`:

```mojo norun
# src/extend/linamo/numpy_interop.mojo
from std.python import Python
import linamo as la


def main() raises:
    var np = Python.import_module("numpy")
    var arr = np.array([[1.0, 2.0], [3.0, 4.0]])
    var a = la.from_numpy[Float64](arr)  # Copies the elements into Mojo
    a[0, 0] = 100.0
    print(arr)  # Unchanged

    var back = la.to_numpy(la.inv(a))  # Copies the elements into NumPy
    print(back.shape, back.dtype)
    print(np.linalg.inv(back))
```

```output mojo
[[1. 2.]
 [3. 4.]]
(2, 2) float64
[[100.   2.]
 [  3.   4.]]
```

`la.from_numpy[Float64]()` copies the elements of a 2-D NumPy array into a new matrix, and `la.to_numpy()` copies the elements of a matrix or a view into a new NumPy array. Since both copy, the change of `a[0, 0]` does not change `arr`. At the end, NumPy inverts the inverse of `a`, so we get `a` back, with the 100.0 that we wrote.

Data often comes as 1-D arrays, which `la.from_numpy()` does not take. Turn such an array into a matrix with one column first, e.g., `arr.reshape(-1, 1)`.

## If you come from NumPy

If you port code from NumPy, the following operations are written differently in linamo:

| NumPy                    | linamo                                          | Note                                 |
| ------------------------ | ----------------------------------------------- | ------------------------------------ |
| `a * b`                  | `a.mul(b)`                                      | `a * b` is the matrix multiplication |
| `a / b`                  | `a.div(b)`                                      | `a / b` does not compile             |
| `a**2`                   | `a.pow(2)`                                      | `a**2` is `a @ a`                    |
| `k / 2` with integers    | `k.astype[Float64]() / 2`                       | `k / 2` does not compile             |
| `a[0:2, 0:2] = 9.0`      | `a.view_mut(slice(0, 2), slice(0, 2)).set(9.0)` | A slice is read-only                 |
| `a.T`                    | `a.transpose()`                                 | A new matrix, not a view             |
| `a[-1, 0]`               | `a[a.nrows() - 1, 0]`                           | A single index cannot be negative    |
| `x - mu`                 | `x - la.broadcast_to(mu, 2, 3)`                 | No automatic broadcasting            |
| `v[1]` of a 1-D array    | `v[1, 0]` of a matrix with one column           | No 1-D arrays                        |
| `np.std(x)`, `np.var(x)` | `la.stddev(x)`, `la.variance(x)`                | Longer names                         |

## Beyond this chapter

Linamo works only with 2-D matrices. If you need arrays with any number of dimensions, e.g., for images or tensors, see [NuMojo](https://github.com/Mojo-Numerics-and-Algorithms-group/NuMojo), a library for N-dimensional arrays in Mojo, which is closer to NumPy as a whole.

This chapter shows only a part of linamo. For example, it also has matrices in column-major order, the type `StaticMatrix` with a shape known at compile time, and complex elements. See the [user manual of linamo](https://linamo.mojo-lang.com) for the full API.
