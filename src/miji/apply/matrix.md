# Matrix library in Mojo

> Two and four are the shoulders, six and eight are the feet, three on the left and seven on the right, nine on the head and one under the feet, and five in the center.  
> 二四爲肩，六八爲足，左三右七，戴九履一，五居中央。  
> -- ZHEN Luan 甄鸞 (Northern Zhou), commentary on *Shu-Shu Ji-Yi 數術記遺 (Notes on the Traditions of Arithmetic Methods)*

A matrix is a table of numbers, arranged in rows and columns. It is one of the most important data structures in numerical computing. In Python, you would use NumPy for matrices: `numpy.array([[1.0, 2.0], [3.0, 4.0]])` creates a 2x2 matrix, `a @ b` multiplies two matrices, and `a[0:2, 1:3]` takes a part of a matrix. A matrix is not as flexible as an N-dimensional array, which we will see in Chapter [NuMojo](../extend/numojo.md), but it is simpler, and it is enough for most problems of linear algebra.

In this chapter, we will write a small matrix package in Mojo. Let's call it `matmojo`, short for "matrix in Mojo". It contains two types. The type `Matrix` owns its elements, and the type `MatrixView` looks into the elements of a matrix without copying them, like a slice of a NumPy array. Along the way, we will use much of what you have learned in the previous chapters: structs, operators, errors, parameterization, references and origins, and packages. At the end of the chapter, we will see what a full matrix library in Mojo, linamo, adds to these ideas.

This chapter covers the following topics:

- How to store a matrix in one list, and how strides tell us where each element is.
- How to define the `Matrix` type, construct it, print it, and index it with `a[i, j]`.
- How to define the arithmetic operators, including the matrix multiplication `@`.
- How to define views for slices and the transpose, and how origins keep them safe.
- How to make the code a package of its own, and how the library linamo compares.

## Internal representation of a matrix

Before we write the `Matrix` type, let's think about how to store a matrix in memory, and how to find an element in it.

### Contiguous memory layout

Consider the following 2x3 matrix, with two rows and three columns:

$$
\begin{pmatrix}
1.12 & 2.3 & -0.12 \\
2.1 & -0.2 & 1.45
\end{pmatrix}
$$

The most natural way to represent it is a list of lists, one list for each row. In Python, you would write:

```python
A = [[1.12, 2.3, -0.12], [2.1, -0.2, 1.45]]
```

This is easy to write, but it is not efficient. Recall the figure in Section [Copy and move a list](../basic/composite.md#copy-and-move-a-list) of Chapter [Composite data types](../basic/composite.md): each inner list has its own block of memory on the heap, so the rows of the matrix are scattered in memory. To visit all the elements, the program has to jump from one block to another. Moreover, nothing stops two rows from having different lengths.

A more efficient way is to store all the elements in **one** list, row after row:

```python
B = [1.12, 2.3, -0.12, 2.1, -0.2, 1.45]
```

The elements are now next to each other in one block of memory. This is called a **contiguous** memory layout.

### Indices and strides

You may ask: how do we find the element at row `i` and column `j` in a one-dimensional list? The answer is a simple formula. For a matrix with `n` columns, the element at row `i` and column `j` is

$$
A_{i, j}= B_{i \cdot n + j}
$$

The formula is intuitive: to reach row `i`, we skip the first `i` rows, which contain `i * n` elements, and then we skip the first `j` elements of row `i`. The position `i * n + j` is also called the **offset** of the element.

We call the pair `(n, 1)` the **strides** of the matrix. The strides tell us how many elements we need to skip to go to the next row or to the next column. For our 2x3 matrix, the strides are `(3, 1)`: if you are at $A_{0, 2}$, you skip `3` elements to reach $A_{1, 2}$, and `1` element to reach the next column.

With the strides `(s0, s1)`, the offset of an element is the inner product (dot product) of its indices and the strides, i.e., `i * s0 + j * s1`:

$$
A_{i, j} = B_{(i, j) \cdot (s_0, s_1)} = B_{i \cdot s_0 + j \cdot s_1}
$$

This formula looks like a small rewrite of the first one. However, it is the key to the views in Section [Views of a matrix](#views-of-a-matrix): by choosing other strides, we can read the same elements in another order without moving them.

### Row-major vs column-major

In the example above, we stored the elements row by row. This is called **row-major** order, and the strides of a matrix with `m` rows and `n` columns are `(n, 1)`. We can also store the elements column by column. This is called **column-major** order, and the strides are `(1, m)`:

```python
C = [1.12, 2.1, 2.3, -0.2, -0.12, 1.45]
```

Which order is faster depends on how you visit the elements. If you often go along a row, row-major order keeps the elements of the row next to each other. If you often go along a column, column-major order does. The default order of C is row-major, and that of Fortran is column-major. Thus, the two orders are also called "C-contiguous" and "F-contiguous".

In `matmojo`, we use row-major order only, so the strides of a matrix are always `(n, 1)`. This keeps the code simple, and we can focus on how Mojo works.

::: info Row-major and column-major in NumPy

A `numpy.ndarray` is row-major by default, but you can create a column-major array with `order='F'`. The library linamo, which we will see in Section [The linamo library](#the-linamo-library), also supports both orders.

:::

### Fixed-size vs dynamic-size matrix

The size of a matrix is often not known at compile time, e.g., when the matrix is read from a file. Thus, we store the elements in a `List`, which allocates its memory on the heap at runtime.

If you work with small matrices of a known size, e.g., 2x2 or 4x4, you can also store the elements in a `SIMD` value of a fixed size on the stack, which makes the operations faster.

## Files of the package

The code of this chapter is in the folder `src/apply/matrix` of the example project `my-first-mojo-project`:

```console
src/apply/matrix
├── matmojo
│   ├── __init__.mojo
│   └── matrix.mojo
├── matrix_basics.mojo
├── matrix_arithmetic.mojo
├── magic_square.mojo
├── matrix_view.mojo
├── view_invalidated_by_write.mojo
├── numpy_view.py
└── matrix_linamo.mojo
```

The folder `matmojo` is a **package**, because it has an `__init__.mojo` file. The module `matrix.mojo` contains the two types, and `__init__.mojo` re-exports them, so that we can write `from matmojo import Matrix` instead of `from matmojo.matrix import Matrix`:

```mojo
# src/apply/matrix/matmojo/__init__.mojo
"""MatMojo: a small matrix package, written in the Mojo Miji."""

from .matrix import Matrix, MatrixView
```

The other `.mojo` files are programs that use the package. We run them from the root of the project. For example, the following command runs the first one:

```bash
pixi run mojo run src/apply/matrix/matrix_basics.mojo
```

Mojo looks for imported packages in the folder of the program that you run, so the programs find `matmojo` next to them. See Chapter [Modules, packages, and imports](../basic/packages.md) if you want to review how packages work.

## The Matrix type

Now let's write the `Matrix` type. We will go through the module `matrix.mojo` piece by piece. The full file is in the folder of the package.

### Fields of the matrix

A matrix needs its elements and its shape:

```mojo
struct Matrix[dtype: DType = DType.float64](Copyable, Writable):
    """A matrix that owns its elements, stored in row-major order."""

    var _data: List[Scalar[Self.dtype]]
    var _nrows: Int
    var _ncols: Int
```

Let's look at the code line by line.

1. The struct has a parameter `dtype`, the data type of the elements, as in Chapter [Parameterization](../advanced/parameterization.md). The elements are `Scalar[dtype]`, e.g., `Scalar[DType.float64]`, which is the same as `Float64`. The default value `DType.float64` is used when Mojo has nothing to infer `dtype` from, e.g., `Matrix(2, 3)` is a matrix of `Float64`, just as `numpy.zeros((2, 3))` is `float64`.
1. The struct conforms to `Copyable`, so you can copy a matrix with `a.copy()`, and to `Writable`, so you can print it.
1. The elements are in the field `_data`, row after row. The fields `_nrows` and `_ncols` are the numbers of rows and columns. We do not need a field for the strides, because they are always `(_ncols, 1)`.

The names of the fields start with an underscore. As in Python, this means that they are private: the users of the package should not use them directly. Mojo does not enforce this, but it is a convention that everyone understands. The users get the shape through two methods instead:

```mojo
    def nrows(self) -> Int:
        """Returns the number of rows."""
        return self._nrows

    def ncols(self) -> Int:
        """Returns the number of columns."""
        return self._ncols
```

This way, the users can read the shape through the methods, and they should not change it. For example, they should not make `_nrows` and `_ncols` disagree with the length of `_data`.

The following figure shows a 2x3 matrix `a` of `Float64` in memory. The two numbers of the shape are on the stack, together with the three fields of the list. The six elements are in one block on the heap, row after row.

```values
title: `a: Matrix` keeps its shape on the stack and its elements on the heap

[stack]
a: Matrix[DType.float64]
  _data: List[Float64] {cols=3} | _nrows: 2 {rows=2} | _ncols: 3 {rows=2}
  pointer {#p} | capacity: 6 | length: 6

[heap] the elements, row after row
{#e}
  1.0 | 2.0 | 3.0 | 4.0 | 5.0 | 6.0

p -> e
```

### Construct a matrix

We give the type two constructors. The first one creates a matrix of a given shape, with every element set to the same value:

```mojo
    def __init__(
        out self,
        nrows: Int,
        ncols: Int,
        fill: Scalar[Self.dtype] = Scalar[Self.dtype](0),
    ):
        """Creates a matrix of the given shape, with every element `fill`."""
        self._data = List[Scalar[Self.dtype]](length=nrows * ncols, fill=fill)
        self._nrows = nrows
        self._ncols = ncols
```

For example, `Matrix(2, 3)` is a 2x3 matrix of zeros, like `numpy.zeros((2, 3))`, and `Matrix[DType.int32](2, 2, fill=1)` is a 2x2 matrix of 32-bit integers, all `1`.

You may wonder why the default value of `fill` is `Scalar[Self.dtype](0)` instead of simply `0`. If we write `= 0`, Mojo infers `dtype` from the integer literal `0`, and `Matrix(2, 3)` becomes a matrix of integers. With `Scalar[Self.dtype](0)`, the default value says nothing about `dtype`, so Mojo uses the default `DType.float64`.

The second constructor creates a matrix from a list of rows, like `numpy.array()`:

```mojo
    def __init__(out self, rows: List[List[Scalar[Self.dtype]]]) raises:
        """Creates a matrix from rows, e.g., `[[1.0, 2.0], [3.0, 4.0]]`."""
        self._nrows = len(rows)
        self._ncols = len(rows[0]) if len(rows) > 0 else 0
        self._data = List[Scalar[Self.dtype]](
            capacity=self._nrows * self._ncols
        )
        for row in rows:
            if len(row) != self._ncols:
                raise Error("All rows must have the same length.")
            for value in row:
                self._data.append(value)
```

We copy the rows one by one into the single list `_data`. Since we know the number of elements in advance, we reserve the memory with `capacity=`, so that the list does not have to grow while we append. If the rows have different lengths, the input is not a matrix, and the constructor raises an error. Thus, it is a raising function, and you call it in a `try` block or in a function that raises.

With this constructor, `Matrix([[1.0, 2.0], [3.0, 4.0]])` works without any type annotation. The elements decide `dtype`, as in NumPy: floating-point literals give a matrix of `Float64`, and `Matrix([[1, 2], [3, 4]])` gives a matrix of integers.

### Print a matrix

The type conforms to `Writable`, so it needs a `write_to()` method:

```mojo
    def write_to(self, mut writer: Some[Writer]):
        self.view().write_to(writer)
```

It asks a view of the whole matrix to print the elements, which we will write in Section [Views of a matrix](#views-of-a-matrix). For now, it is enough to know that a matrix prints like a nested list, one row per line:

```console
[[1.0, 2.0, 3.0],
 [4.0, 5.0, 6.0]]
```

### Read and write elements

In Python, you read an element of a list of lists with two pairs of brackets, `A[i][j]`. In NumPy, you write `a[i, j]`. We can support the second form in Mojo, because `__getitem__()` and `__setitem__()` can take more than one index:

```mojo
    def __getitem__(self, i: Int, j: Int) raises -> Scalar[Self.dtype]:
        """Returns the element at row `i` and column `j`, e.g., `a[0, 1]`."""
        check_index(i, j, self._nrows, self._ncols)
        return self._data[i * self._ncols + j]

    def __setitem__(mut self, i: Int, j: Int, value: Scalar[Self.dtype]) raises:
        """Sets the element at row `i` and column `j`, e.g., `a[0, 1] = 2.0`.
        """
        check_index(i, j, self._nrows, self._ncols)
        self._data[i * self._ncols + j] = value
```

The expression `a[0, 1]` calls `a.__getitem__(0, 1)`, and `a[0, 1] = 2.0` calls `a.__setitem__(0, 1, 2.0)`. Both methods find the element with the formula `i * n + j` from Section [Indices and strides](#indices-and-strides). Note that `__setitem__()` changes the matrix, so it takes `mut self`.

Before they touch the list, both methods call the function `check_index()`, which is defined at the top of the module:

```mojo
def check_index(i: Int, j: Int, nrows: Int, ncols: Int) raises:
    """Raises an error if row `i` or column `j` is out of range."""
    if not (0 <= i < nrows and 0 <= j < ncols):
        raise Error(
            "Index (", i, ", ", j, ") is out of range for a ",
            nrows, "x", ncols, " matrix."
        )
```

Why do we need this check? The list checks its own index, but it does not know the shape of the matrix. For example, in a 2x3 matrix, `a[0, 5]` gives the offset `0 * 3 + 5 = 5`, which is a valid position in the list. Without the check, `a[0, 5]` would silently return `a[1, 2]`. The condition `0 <= i < nrows` is a chained comparison, as in Python. The view will use the same function, so that both types report a wrong index in the same way.

Note that negative indices are not allowed, as for `List` since Mojo v1.0.0, which we discussed in Section [Index or slice a list](../basic/composite.md#index-or-slice-a-list) of Chapter [Composite data types](../basic/composite.md).

Let's try these methods:

```mojo norun
# src/apply/matrix/matrix_basics.mojo
"""Creates matrices, reads and writes their elements, and prints them."""

from matmojo import Matrix


def main() raises:
    var a = Matrix([[1.0, 2.0, 3.0], [4.0, 5.0, 6.0]])
    var z = Matrix[DType.int32](2, 2)  # a 2x2 matrix of zeros
    print(a)
    print(z)
    print("a has", a.nrows(), "rows and", a.ncols(), "columns")

    a[1, 2] = 60.0
    print("a[1, 2] =", a[1, 2])

    try:
        print(a[2, 0])
    except e:
        print("Error:", e)
```

```output mojo
[[1.0, 2.0, 3.0],
 [4.0, 5.0, 6.0]]
[[0, 0],
 [0, 0]]
a has 2 rows and 3 columns
a[1, 2] = 60.0
Error: Index (2, 0) is out of range for a 2x3 matrix.
```

## Arithmetic of matrices

A matrix becomes useful when we can compute with it. As in Section [Arithmetic operators](../basic/structs.md#arithmetic-operators) of Chapter [Structs](../basic/structs.md), we define the operators with special methods:

| Expression | Method called     | Meaning                               |
| ---------- | ----------------- | ------------------------------------- |
| `a + b`    | `a.__add__(b)`    | Element-wise addition                 |
| `a - b`    | `a.__sub__(b)`    | Element-wise subtraction              |
| `a * 2.0`  | `a.__mul__(2.0)`  | Multiply every element by a scalar    |
| `2.0 * a`  | `a.__rmul__(2.0)` | The same, with the scalar on the left |
| `a @ b`    | `a.__matmul__(b)` | Matrix multiplication                 |

### Element-wise operations

The sum of two matrices of the same shape is the matrix of the sums of their elements. Since both matrices store their elements in the same order, we can simply go through the two lists together:

```mojo
    def __add__(self, other: Self) raises -> Self:
        """Adds two matrices element by element, e.g., `a + b`."""
        self._check_same_shape(other)
        var result = Self(self._nrows, self._ncols)
        for k in range(len(self._data)):
            result._data[k] = self._data[k] + other._data[k]
        return result^

    def _check_same_shape(self, other: Self) raises:
        if self._nrows != other._nrows or self._ncols != other._ncols:
            raise Error("The two matrices must have the same shape.")
```

Inside the struct, `Self` means `Matrix[Self.dtype]`, so `other` must be a matrix of the same data type. A matrix of `Float64` plus a matrix of `Int32` is a compile error, not a runtime error. If the shapes differ, `_check_same_shape()` raises an error. The result is a new matrix of zeros that we fill in, and `result^` moves it out of the function, as we discussed in Section [Transfer a value](../advanced/ownership.md#transfer-a-value) of Chapter [Ownership](../advanced/ownership.md). `__sub__()` is the same, with `-`.

::: warning No broadcasting - Mojo vs NumPy

In NumPy, `a + 1.0` adds `1.0` to every element, and `a + b` works for many pairs of different shapes, which is called broadcasting. `matmojo` does not broadcast. `a + b` raises an error if the shapes differ, and `a * b` with two matrices does not compile, because `__mul__()` only takes a scalar.

:::

Multiplying by a scalar needs two methods:

```mojo
    def __mul__(self, scalar: Scalar[Self.dtype]) -> Self:
        """Multiplies every element by a scalar, e.g., `a * 2.0`."""
        var result = Self(self._nrows, self._ncols)
        for k in range(len(self._data)):
            result._data[k] = self._data[k] * scalar
        return result^

    def __rmul__(self, scalar: Scalar[Self.dtype]) -> Self:
        """Multiplies every element by a scalar, e.g., `2.0 * a`."""
        return self * scalar
```

For `a * 2.0`, Mojo calls `a.__mul__(2.0)`. For `2.0 * a`, Mojo first tries the `__mul__()` method of the scalar, which does not know about matrices. When that fails, it calls `a.__rmul__(2.0)`, the "reflected" version. This works in the same way as in Python. Note that `__mul__()` does not raise, because a scalar fits any shape.

### Matrix multiplication

The product of an `m x n` matrix `A` and an `n x p` matrix `B` is an `m x p` matrix `C`, where

$$
C_{i, j} = \sum_{k} A_{i, k} \cdot B_{k, j}
$$

Python has the operator `@` for this since Python 3.5, and NumPy implements it. In Mojo, `@` calls `__matmul__()`. Our first version takes another matrix:

```mojo
    def __matmul__(self, other: Self) raises -> Self:
        """Multiplies two matrices, e.g., `a @ b`."""
        if self._ncols != other._nrows:
            raise Error(
                "Cannot multiply a ", self._nrows, "x", self._ncols,
                " matrix by a ", other._nrows, "x", other._ncols, " matrix."
            )
        var result = Self(self._nrows, other._ncols)
        for i in range(self._nrows):
            for k in range(self._ncols):
                var a = self._data[i * self._ncols + k]
                # Go along row k of `other` and row i of `result`
                for j in range(other._ncols):
                    result._data[i * other._ncols + j] += (
                        a * other._data[k * other._ncols + j]
                    )
        return result^
```

The formula suggests three nested loops in the order `i`, `j`, `k`. However, we write them in the order `i`, `k`, `j`. The result is the same, because we only change the order in which the products are added. Why do we do this?

In the order `i`, `j`, `k`, the innermost loop goes down a column of `other`: it reads `other[0, j]`, `other[1, j]`, `other[2, j]`, and so on. In row-major order, these elements are `p` positions apart in memory. In the order `i`, `k`, `j`, the innermost loop goes along row `k` of `other` and row `i` of `result`, whose elements are next to each other. The CPU reads memory in small blocks into its **cache**, and when the next element is in the same block, it is already in the cache. For large matrices, this simple change makes a big difference: on my computer, for two 1024x1024 matrices, the order `i`, `j`, `k` takes about three times as long as the order `i`, `k`, `j`.

We will change this method a little in Section [Mix a matrix and a view](#mix-a-matrix-and-a-view). Let's first try the operators:

```mojo norun
# src/apply/matrix/matrix_arithmetic.mojo
"""Adds, subtracts, scales, and multiplies matrices."""

from matmojo import Matrix


def main() raises:
    var a = Matrix([[1.0, 2.0], [3.0, 4.0]])
    var b = Matrix([[5.0, 6.0], [7.0, 8.0]])
    print(a + b)
    print(b - a)
    print(2.0 * a)
    print(a @ b)

    var c = Matrix([[1.0, 2.0, 3.0]])  # one row, three columns
    try:
        print(a @ c)
    except e:
        print("Error:", e)
```

```output mojo
[[6.0, 8.0],
 [10.0, 12.0]]
[[4.0, 4.0],
 [4.0, 4.0]]
[[2.0, 4.0],
 [6.0, 8.0]]
[[19.0, 22.0],
 [43.0, 50.0]]
Error: Cannot multiply a 2x2 matrix by a 1x3 matrix.
```

### Exercises on arithmetic

::: tip Exercise: the Luo Shu square

The epigraph of this chapter describes the Luo Shu (洛書), a square of nine numbers from ancient China. Put nine on the top and one at the bottom, three on the left and seven on the right, two and four at the upper corners, and six and eight at the lower corners. You get the following 3x3 matrix:

$$
\begin{pmatrix}
4 & 9 & 2 \\
3 & 5 & 7 \\
8 & 1 & 6
\end{pmatrix}
$$

Every row, every column, and both diagonals add up to 15. Such a square is called a **magic square**. Write a function `is_magic()` that returns `True` if a matrix is a magic square. Then check it with the Luo Shu, and with the Luo Shu after swapping 2 and 4.

Hint: multiplying an n x n matrix by an n x 1 matrix of ones gives the sums of its rows. Use matrix multiplication for the rows and the columns, and a loop only for the diagonals.

:::

::: details Answer

```mojo
# src/apply/matrix/magic_square.mojo
"""Checks whether a matrix is a magic square, e.g., the Luo Shu."""

from matmojo import Matrix


def is_magic[dtype: DType](m: Matrix[dtype]) raises -> Bool:
    """Returns True if all rows, columns, and diagonals have the same sum."""
    var n = m.nrows()
    if m.ncols() != n:
        return False

    var row_sums = m @ Matrix[dtype](n, 1, fill=1)  # n x 1
    var col_sums = Matrix[dtype](1, n, fill=1) @ m  # 1 x n
    var target = row_sums[0, 0]
    var diagonal: Scalar[dtype] = 0
    var anti_diagonal: Scalar[dtype] = 0
    for i in range(n):
        if row_sums[i, 0] != target or col_sums[0, i] != target:
            return False
        diagonal += m[i, i]
        anti_diagonal += m[i, n - 1 - i]
    return diagonal == target and anti_diagonal == target


def main() raises:
    var luo_shu = Matrix([[4, 9, 2], [3, 5, 7], [8, 1, 6]])
    print(luo_shu)
    print("Luo Shu is a magic square:", is_magic(luo_shu))

    luo_shu[0, 0] = 2
    luo_shu[0, 2] = 4
    print("After swapping 2 and 4:", is_magic(luo_shu))
```

```output mojo
[[4, 9, 2],
 [3, 5, 7],
 [8, 1, 6]]
Luo Shu is a magic square: True
After swapping 2 and 4: False
```

The elements of `luo_shu` are integers, so its `dtype` is an integer type. To accept any element type, `is_magic()` takes the `dtype` as a parameter, and uses it to create the matrices of ones with `fill=1`. The product `m @ Matrix[dtype](n, 1, fill=1)` is an n x 1 matrix of the sums of the rows, and `Matrix[dtype](1, n, fill=1) @ m` is a 1 x n matrix of the sums of the columns.

After swapping 2 and 4, the first row still adds up to 15, but the first column becomes 2 + 3 + 8 = 13, so the function returns `False`.

:::

## Views of a matrix

### Why we need views

Suppose that we want the upper-right 2x2 part of a matrix, or its transpose. The simplest way is to create a new matrix and copy the elements into it. However, copying takes time and memory, especially when the matrix is large and we only want to read the part once.

Python's lists and NumPy's arrays take different approaches here. Slicing a Python list creates a new list. Slicing a NumPy array creates a **view**: a new array object that looks into the same memory as the original array. The transpose `a.T` is also a view. Let's see this in Python:

```python
# src/apply/matrix/numpy_view.py
"""In NumPy, slicing and transposing give views; slicing a list gives a copy."""

import numpy as np

a = np.array([[1.0, 2.0, 3.0], [4.0, 5.0, 6.0]])
s = a[0:2, 1:3]
t = a.T
print(s.base is a, t.base is a)  # both share the elements of `a`
print(a.strides, s.strides, t.strides)  # in bytes: 8 bytes per element

a[0, 1] = 20.0  # NumPy lets you change `a` while the views are alive
print(s[0, 0], t[1, 0])

lst = [1.0, 2.0, 3.0]
part = lst[0:2]  # a new list
lst[0] = 10.0
print(part)
```

```output python
True True
(24, 8) (24, 8) (8, 24)
20.0 20.0
[1.0, 2.0]
```

The views `s` and `t` share the elements of `a`, so the change `a[0, 1] = 20.0` is visible through both of them. The slice of the list is a copy, so it does not see the change.

Look at the strides that NumPy prints. They are counted in bytes, and a `float64` takes 8 bytes, so `(24, 8)` means `(3, 1)` elements. The slice `s` has the same strides as `a`: it only starts at another element. The transpose `t` has the strides `(8, 24)`, i.e., `(1, 3)` elements: the two strides are swapped. This is how a view works: it keeps the elements where they are, and it changes the strides and the starting position.

Mojo's `List` is closer to NumPy here. Recall from Section [Index or slice a list](../basic/composite.md#index-or-slice-a-list) that slicing a `List` gives a `Span`, which is a view of the list. A `Span` is one-dimensional, so we cannot use it alone for a matrix. We will build our own view on top of it.

### The MatrixView type

A view of a matrix holds a `Span` of all the elements of the matrix, and the information to find its own elements in it:

```mojo
struct MatrixView[dtype: DType, origin: ImmOrigin](Writable):
    """A read-only view of the elements of a `Matrix`, which it does not own.
    """

    var _data: Span[Scalar[Self.dtype], Self.origin]
    var _nrows: Int
    var _ncols: Int
    var _strides: Tuple[Int, Int]
    var _offset: Int
```

The fields are the following:

1. `_data` is a span of **all** the elements of the matrix, not only those of the view.
1. `_nrows` and `_ncols` are the shape of the view.
1. `_strides` is the pair of strides from Section [Indices and strides](#indices-and-strides).
1. `_offset` is the position of the first element of the view, i.e., of `view[0, 0]`, in `_data`.

The parameter `origin` is the origin of the elements that the view looks into. We discussed origins in Chapter [Lifetimes and origins](../advanced/lifetimes.md). `ImmOrigin` means that the origin is immutable, so the view can read the elements, but it cannot change them.

With these fields, the view finds an element with the formula of the strides, plus the offset:

```mojo
    def _get(self, i: Int, j: Int) -> Scalar[Self.dtype]:
        """Returns an element, without checking the indices."""
        var position = (
            self._offset + i * self._strides[0] + j * self._strides[1]
        )
        return self._data[position]
```

The public `__getitem__()` of the view calls `check_index()` first and then `_get()`. Its other methods, `to_matrix()` and `write_to()`, call `_get()` directly, because their loops never leave the shape of the view. The view also has the methods `nrows()` and `ncols()`, like the matrix, and `strides()` and `offset()`, so that we can look at its strides.

The constructor of the view takes the shape, the strides, and the offset as **keyword-only** arguments, because the `*` comes before them:

```mojo
    def __init__(
        out self,
        data: Span[Scalar[Self.dtype], Self.origin],
        *,
        nrows: Int,
        ncols: Int,
        strides: Tuple[Int, Int],
        offset: Int,
    ):
```

Five integers in a row are easy to mix up. With keywords, a call such as `MatrixView(span, nrows=2, ncols=2, strides=(3, 1), offset=1)` says what each number means.

### A view of the whole matrix

The simplest view shows the whole matrix. It has the same shape and the strides `(ncols, 1)`, and it starts at the first element:

```mojo
    def view(self) -> MatrixView[Self.dtype, origin_of(self._data[0])]:
        """Returns a view of the whole matrix."""
        return MatrixView(
            Span(self._data),
            nrows=self._nrows,
            ncols=self._ncols,
            strides=(self._ncols, 1),
            offset=0,
        )
```

The return type deserves a closer look, because the other two views have the same one. `MatrixView[Self.dtype, origin_of(self._data[0])]` says that the view looks into the elements of `self._data`. Recall the rule from Section [Reference as returned value: `ref`](../advanced/references.md#reference-as-returned-value-ref) of Chapter [References](../advanced/references.md): if you return a part of a value, name that part with `origin_of()`. For example, the elements of a list `lst` are named by `origin_of(lst[0])`. Here, the part is the elements of `self._data`. Note that `Span(self._data)` carries the same origin, so the types agree. We will see why this matters in Section [Safety of views](#safety-of-views).

Now you can also understand `write_to()` of the matrix: it creates a view of the whole matrix and lets the view print the elements. This way, we write the printing loop only once, in the view, and every view can be printed.

### Slices and the transpose

A slice of a matrix, e.g., `a[0:2, 1:3]`, takes some rows and some columns. In terms of views, it only changes the shape, the offset, and, if there is a step, the strides:

```mojo
    def __getitem__(
        ref self, rows: Slice, cols: Slice
    ) -> MatrixView[Self.dtype, origin_of(self._data[0])]:
        """Returns a view of some rows and columns, e.g., `a[0:2, 1:3]`."""
        # `ref self` makes `a[0:2, 1:3].to_matrix()` work, see the chapter
        var row_start, row_end, row_step = rows.indices(self._nrows)
        var col_start, col_end, col_step = cols.indices(self._ncols)
        return MatrixView(
            Span(self._data),
            nrows=len(range(row_start, row_end, row_step)),
            ncols=len(range(col_start, col_end, col_step)),
            strides=(self._ncols * row_step, col_step),
            offset=row_start * self._ncols + col_start,
        )
```

When you write `a[0:2, 1:3]`, Mojo creates two `Slice` values, `0:2` and `1:3`, and calls this overload of `__getitem__()`. The other overload, with two `Int` arguments, handles `a[0, 1]`. The method `indices()` of `Slice` fills in the missing parts for a given length, as in Python: for a matrix with 3 columns, `:` becomes `(0, 3, 1)`, and `1:` becomes `(1, 3, 1)`. Then we compute the following:

1. The number of rows is the length of `range(row_start, row_end, row_step)`, and the same for the columns.
1. The first element of the view is `a[row_start, col_start]`, whose position is `row_start * ncols + col_start`.
1. Taking every second row doubles the row stride, and taking every second column doubles the column stride.

As in Python, the bounds of a slice may be negative, and so may the step. For example, `a[-1:, :]` is the last row, and `a[::-1, :]` reverses the rows. It has a negative row stride, and its offset points to the first element of the last row.

For `a[0:2, 1:3]` of our 2x3 matrix, the view has the shape 2x2, the strides `(3, 1)`, and the offset `1`. The following figure shows that the view `s` and the matrix `a` point to the same block of elements. The four elements of the view are shaded.

```values
title: `s = a[0:2, 1:3]` looks into the elements of `a`

[stack]
a: Matrix[DType.float64]
  _data: List[Float64] {cols=3} | _nrows | _ncols
  pointer {#p} | capacity: 6 | length: 6 | 2 | 3
s: MatrixView
  _data: Span {cols=2} | _nrows | _ncols | _strides | _offset
  pointer {#q} | length: 6 | 2 | 2 | (3, 1) | 1

[heap] the elements of `a`
{#e}
  1.0 | 2.0 {.hl} | 3.0 {.hl} | 4.0 | 5.0 {.hl} | 6.0 {.hl}

p -> e
q -> e
```

The transpose swaps the rows and the columns. As we saw in NumPy, this only swaps the shape and the strides:

```mojo
    def transpose(self) -> MatrixView[Self.dtype, origin_of(self._data[0])]:
        """Returns a view in which the rows and the columns are swapped."""
        return MatrixView(
            Span(self._data),
            nrows=self._ncols,
            ncols=self._nrows,
            strides=(1, self._ncols),
            offset=0,
        )
```

For our 2x3 matrix `a`, the transpose `t` is a 3x2 view with the strides `(1, 3)`. The element `t[i, j]` is at the position `i * 1 + j * 3`, which is the position of `a[j, i]`. Thus, the transpose does not move any element.

You may have noticed that the slicing method takes `ref self` instead of `self`. The logic of the view does not need it. It works around a pitfall of Mojo:

::: warning A subscript that is used right away

If a struct defines `__setitem__()`, Mojo handles some subscripts in a special way. When the result of `a[...]` is used right away, e.g., as the receiver of a method call in `a[0:2, 1:3].to_matrix()`, Mojo prepares to write a changed element back with `__setitem__()`. It does so even if the method changes nothing, and even if no `__setitem__()` could take the result back, as in our case.

In this case, a slicing method that takes `self` does not receive `a` as a plain variable. The origin in the type of the view then refers to a temporary value instead of `a`, and the compiler stops with a confusing error:

```console
error: cannot implicitly convert 'MatrixView[.float64, origin_of(a._data["element"])]' value to 'MatrixView[.float64, origin_of(*[1,0]._data["element"])]'
    var b = a[0:2, 1:3].to_matrix()
            ~^~~~~~~~~~
```

The same happens when the subscript is an argument whose origin must be inferred, e.g., `b @ a[0:2, 1:3]`. However, `var s = a[0:2, 1:3]` and `print(a[0:2, 1:3])` work. With `ref self`, the method binds to `a` itself, and all of them work. The view still stays read-only, because the parameter `origin` of `MatrixView` only accepts immutable origins. A struct without `__setitem__()` does not have this problem.

:::

### Safety of views

A view does not own its elements, so it depends on the matrix. What happens if the matrix changes while the view is still in use? In NumPy, the change is visible through the view, as we saw above. Moreover, NumPy refuses to resize an array that has views, and if you bind a new array to the name `a`, the view keeps the old array alive through its attribute `base`.

A Mojo view has no such protection at runtime. It is only a span, i.e., a pointer and a length. If the matrix freed its elements, the view would read memory that belongs to nobody. Instead, the compiler checks this at compile time with the origin of the view. Let's try to change a matrix while its transpose is in use:

```mojo norun
# src/apply/matrix/view_invalidated_by_write.mojo
# This code will not compile
from matmojo import Matrix


def main() raises:
    var a = Matrix([[1.0, 2.0], [3.0, 4.0]])
    var t = a.transpose()
    a[0, 1] = 9.0  # change the matrix while `t` is still in use
    print(t)
```

```console
error: use of invalidated interior reference 'a._data["element"]'
    print(t)
         ^
note: origin was invalidated here
    a[0, 1] = 9.0  # change the matrix while `t` is still in use
     ^
```

This is the same error that we saw in Section [What interior origins buy you](../advanced/references.md#what-interior-origins-buy-you) of Chapter [References](../advanced/references.md). The view `t` carries the origin of the elements of `a._data`, written `a._data["element"]` in the message. The call `a.__setitem__(0, 1, 9.0)` takes `mut self`, so it may change or even move these elements. After that, the compiler considers every reference into them invalid, and it refuses to let you use `t`.

Note that the order matters. If you print `t` before you change `a`, the code compiles, because the view is no longer used. In other words, between the creation of a view and its last use, you cannot change its matrix. If you need both, finish with the view first, or copy it into a matrix of its own.

::: info Why `origin_of(self._data[0])` and not `origin_of(self._data)`

The origin `origin_of(self._data)` stands for the list itself, i.e., its three fields on the stack. The origin `origin_of(self._data[0])` stands for the elements on the heap. A span of a list carries the second one. Only with it can the compiler see that changing or reassigning `a` makes the view invalid. If you forced the view to carry the origin of the list instead, e.g., with the function `rebind()`, which changes the type of a value without checking, the compiler would accept `a = Matrix(...)` while the view is alive, and the view would then read freed memory.

:::

### Copy a view into a matrix

A view is cheap, but our arithmetic operators only take matrices. To compute with a view, we copy its elements into a new matrix with `to_matrix()`:

```mojo
    def to_matrix(self) -> Matrix[Self.dtype]:
        """Copies the elements of the view into a new matrix."""
        var result = Matrix[Self.dtype](self._nrows, self._ncols)
        for i in range(self._nrows):
            for j in range(self._ncols):
                result._data[i * self._ncols + j] = self._get(i, j)
        return result^
```

This is what `List(span)` does for a span of a list. The new matrix owns its elements, so it no longer depends on the original matrix, and you can change both of them freely. For example, `a[0:2, 1:3].to_matrix() + a[0:2, 0:2].to_matrix()` adds two parts of a matrix.

Note that the method sets `result._data` directly, although the field is private. Mojo does not enforce privacy, so this compiles anyway. We allow it here because the two types live in the same module and are written together.

### Mix a matrix and a view

The product `a @ a.transpose()` is very common in statistics. With what we have, we have to write `a @ a.transpose().to_matrix()`, which copies the transpose only to read it once. It would be better if `@` could take a view directly.

The operator `@` calls `__matmul__()`, and Mojo allows several methods with the same name, as long as their arguments have different types. This is function overloading, which we discussed in Section [Function overloading](../basic/functions.md#function-overloading) of Chapter [Functions](../basic/functions.md). So we add a second `__matmul__()` that takes a view:

```mojo
    def __matmul__(self, other: Self) raises -> Self:
        """Multiplies two matrices, e.g., `a @ b`."""
        return self @ other.view()

    def __matmul__[
        origin: ImmOrigin, //
    ](self, other: MatrixView[Self.dtype, origin]) raises -> Self:
        """Multiplies a matrix by a view, e.g., `a @ a.transpose()`."""
        if self._ncols != other.nrows():
            raise Error(
                "Cannot multiply a ", self._nrows, "x", self._ncols,
                " matrix by a ", other.nrows(), "x", other.ncols(), " matrix."
            )
        var result = Self(self._nrows, other.ncols())
        for i in range(self._nrows):
            for k in range(self._ncols):
                var a = self._data[i * self._ncols + k]
                # Go along row k of `other` and row i of `result`
                for j in range(other.ncols()):
                    result._data[i * result._ncols + j] += a * other._get(k, j)
        return result^
```

Let's see what has changed.

1. The new method takes `other: MatrixView[Self.dtype, origin]`. Views of different matrices carry different origins, so they are different types. Thus, the method needs a parameter `origin` that matches the origin of any view. The `//` after it makes the parameter **infer-only**: you do not write it, and Mojo infers it from the argument, as for the parameter `mut` of `Pointer` in Section [`Origin` and `origin_of()`](../advanced/lifetimes.md#origin-and-origin-of) of Chapter [Lifetimes and origins](../advanced/lifetimes.md).
1. The loop is the same as before, but it reads `other._get(k, j)` through the view. The indices are always in range, so we skip the check, as in `to_matrix()`. A view of a whole matrix gives the same elements as the matrix itself, so the result does not change.
1. Through a transpose, the innermost loop goes down a column of the matrix again, so the trick of the order `i`, `k`, `j` no longer helps. It is still faster than copying the transpose, if you only multiply once.
1. The old method now turns the other matrix into a view and calls the new method. We keep only one copy of the loop.

Now `a @ a.transpose()` works without a copy, and so does `b @ a[0:2, 1:3]` for a matrix `b` with two columns. Let's put all the views together:

```mojo norun
# src/apply/matrix/matrix_view.mojo
"""Views share the elements of a matrix: slices and the transpose."""

from matmojo import Matrix


def main() raises:
    var a = Matrix([[1.0, 2.0, 3.0], [4.0, 5.0, 6.0]])

    var s = a[0:2, 1:3]  # rows 0 and 1, columns 1 and 2
    print(s)
    print("strides:", s.strides(), "offset:", s.offset())

    var t = a.transpose()  # rows become columns
    print(t)
    print("strides:", t.strides(), "offset:", t.offset())

    # A matrix can be multiplied by a view directly
    print(a @ t)

    # To add a view, copy it into a matrix first
    print(s.to_matrix() + a[0:2, 0:2].to_matrix())

    # Once the views are no longer used, `a` can be changed again
    a[0, 0] = 100.0
    print(a)
```

```output mojo
[[2.0, 3.0],
 [5.0, 6.0]]
strides: (3, 1) offset: 1
[[1.0, 4.0],
 [2.0, 5.0],
 [3.0, 6.0]]
strides: (1, 3) offset: 0
[[14.0, 32.0],
 [32.0, 77.0]]
[[3.0, 5.0],
 [9.0, 11.0]]
[[100.0, 2.0, 3.0],
 [4.0, 5.0, 6.0]]
```

The strides are the same as those that NumPy printed, but counted in elements instead of bytes. The last line changes `a`, which is allowed, because `s` and `t` are not used after it.

::: background Operators on views only

We could go one step further. If `Matrix` could turn into a view by itself, every operator could take its right operand as a view, and it would accept a matrix or a view alike. Every routine of linear algebra could also be written once, on views. Mojo supports such automatic conversions with a constructor marked `@implicit`. Linamo is designed in this way.

We do not do this in `matmojo`, because it needs a few more advanced tricks. Every operator needs an infer-only origin parameter, the implicit constructor has a complicated signature, and `Matrix` cannot keep its `__setitem__()`, because of the pitfall in the warning above. If you are curious, read the source code of linamo after this chapter.

:::

### Exercises on views

::: tip Exercise: a writable view

Our views are read-only. Add a method `view_mut()` to `Matrix` that returns a view through which the elements can be changed, so that the following code multiplies every element of `a` by 10:

```mojo
var v = a.view_mut()
for i in range(v.nrows()):
    for j in range(v.ncols()):
        v[i, j] *= 10.0
```

Writing through a read-only view, e.g., `a.transpose()[0, 1] = 10.0`, should still be a compile error.

Hint: the origin of the view has to be able to be mutable, and `__getitem__()` of the view has to return a reference instead of a value.

:::

::: details Answer

First, the view gets the mutability of its origin as an infer-only parameter, like `Pointer`. Its docstring should no longer say "read-only":

```mojo
struct MatrixView[mut: Bool, //, dtype: DType, origin: Origin[mut=mut]](
    Writable
):
    """A view of the elements of a `Matrix`, which it does not own."""
```

Second, `__getitem__()` of the view returns a reference with the origin of the view. Through a mutable origin, you can assign to the reference. Through an immutable one, you can only read it.

```mojo
    def __getitem__(
        self, i: Int, j: Int
    ) raises -> ref[Self.origin] Scalar[Self.dtype]:
        """Returns the element at row `i` and column `j` of the view."""
        check_index(i, j, self._nrows, self._ncols)
        return self._data[
            self._offset + i * self._strides[0] + j * self._strides[1]
        ]
```

Third, `view_mut()` takes `mut self`, so `origin_of(self._data[0])` is a mutable origin:

```mojo
    def view_mut(
        mut self,
    ) -> MatrixView[Self.dtype, origin_of(self._data[0])]:
        """Returns a view through which the elements can be changed."""
        return MatrixView(
            Span(self._data),
            nrows=self._nrows,
            ncols=self._ncols,
            strides=(self._ncols, 1),
            offset=0,
        )
```

Fourth, the slicing method takes `ref self`, so for a `var` matrix, its origin would now be mutable. To keep slices read-only, wrap the origin in `ImmOrigin()`, and turn the span into an immutable one with `as_imm()`:

```mojo
    def __getitem__(
        ref self, rows: Slice, cols: Slice
    ) -> MatrixView[Self.dtype, ImmOrigin(origin_of(self._data[0]))]:
        ...
        return MatrixView(
            Span(self._data).as_imm(),
            ...
        )
```

Finally, the overload of `__matmul__()` now takes views of any origin, so its parameter becomes `origin: Origin, //` instead of `origin: ImmOrigin, //`.

Writing through `a.transpose()` or `a[0:1, :]` now fails with `error: expression must be mutable in assignment`, because they still have immutable origins. Note that `a @ a.view_mut()` does not compile either, because `a` would be passed both immutably, as `self`, and mutably, through the view.

:::

::: tip Exercise: the transpose of a view

Add a method `transpose()` to `MatrixView`, so that `a[0:2, 1:3].transpose()` is a view of the transpose of the slice, and `a.transpose().transpose()` prints the same as `a`. Do not copy any element.

:::

::: details Answer

The transpose of a view swaps its shape and its strides, and keeps its span and its offset:

```mojo
    def transpose(self) -> Self:
        """Returns a view of the same elements, with rows and columns swapped.
        """
        return Self(
            self._data,
            nrows=self._ncols,
            ncols=self._nrows,
            strides=(self._strides[1], self._strides[0]),
            offset=self._offset,
        )
```

`Self` is a view with the same origin, so the new view looks into the same elements. For `a[0:2, 1:3]`, the result has the strides `(1, 3)` and the offset `1`, and it contains the rows `[2.0, 5.0]` and `[3.0, 6.0]`.

:::

## Make matmojo a standalone package

So far, `matmojo` lives in the folder of the example project. If you want to use it in other projects, or share it with others, you can make it a project of its own, in the same way as the calendar app in Section [Make it a standalone project](calendar.md#make-it-a-standalone-project) of Chapter [Calendar app in Mojo](calendar.md):

```bash
pixi init matmojo -c "https://conda.modular.com/max" -c "conda-forge"
cd matmojo
pixi add "mojo>=1.3.0,<1.4.0"
mkdir src tests
```

Then copy the folder `matmojo` into `src`, and the example programs into `tests`. Besides the files that pixi creates, such as `pixi.lock`, the project looks like this:

```console
matmojo
├── pixi.toml
├── src
│   └── matmojo
│       ├── __init__.mojo
│       └── matrix.mojo
└── tests
    ├── matrix_arithmetic.mojo
    ├── matrix_basics.mojo
    └── matrix_view.mojo
```

The programs in `tests` no longer find the package next to them. You can tell Mojo where to look with the option `-I` (see Section [Test your packages](../basic/packages.md#test-your-packages)), or precompile the package into a `.mojoc` file in the folder `tests`, as in Section [Precompile your packages](../basic/packages.md#precompile-your-packages) of Chapter [Modules, packages, and imports](../basic/packages.md). The two pixi tasks below do the second:

```toml
[tasks]
pack = "mojo precompile src/matmojo -o tests/matmojo.mojoc"
test = { cmd = "mojo run tests/matrix_basics.mojo", depends-on = ["pack"] }
```

Now `pixi run test` precompiles the package and runs a test program. Remember that a `.mojoc` file only works with the version of Mojo that created it. To share the package with others, share the source code, or publish it on a channel, as we will discuss in Chapter [Extend Mojo](../extend/extend.md).

## The linamo library

Our `matmojo` has about 240 lines of code. It is enough to understand how a matrix library works, but it is far from a library for real work. [Linamo](https://github.com/mojomath/linamo) is a matrix library in pure Mojo that starts from the same ideas: a `Matrix` that owns a `List` of elements, and a `MatrixView` with strides and an offset. It adds many things on top of them:

- Elements of any type, not only `DType` scalars. For example, a matrix of `BInt`, the arbitrary-precision integer of [Decimo](https://github.com/forfudan/decimo), never overflows. We will discuss Decimo in Chapter [Arbitrary-precision numbers](../extend/decimo.md).
- Row-major and column-major order, and the type `StaticMatrix` with a shape known at compile time.
- Fast kernels with SIMD for the arithmetic and the matrix multiplication.
- Routines of linear algebra, e.g., `solve()`, `det()`, `inv()`, `lu()`, `qr()`, and `svd()`.
- Writable views, operators that take a matrix or a view alike, and conversion to and from NumPy arrays.

Linamo is published on the channel Mojo Forge. To use it, add the channel at the end of the `channels` list in `pixi.toml`, and then add the package:

```toml
[workspace]
channels = ["https://conda.modular.com/max", "https://repo.prefix.dev/modular-community", "conda-forge", "https://forge.mojolang.org"]
```

```bash
pixi add "linamo>=0.4.0,<0.5.0"
```

Let's solve a problem from *The Nine Chapters on the Mathematical Art*, a Chinese book of mathematics from about two thousand years ago. Three bundles of top-grade millet, two of middle-grade millet, and one of low-grade millet yield 39 *dou* of grain. Two, three, and one bundles yield 34 *dou*, and one, two, and three bundles yield 26 *dou*. The book solves the problem by arranging the numbers in a table and eliminating them column by column, which is what we now call Gaussian elimination. With linamo, it is one call of `solve()`:

```mojo norun
# src/apply/matrix/matrix_linamo.mojo
"""The same ideas with the library linamo, and a few things that it adds."""

import linamo as la


def main() raises:
    # A matrix, a view of some of its elements, and a transpose
    var a = la.matrix[Float64]([[1.0, 2.0, 3.0], [4.0, 5.0, 6.0]])
    print(a[0:2, 1:3])
    print(a.transpose())

    # The problem of the Nine Chapters: m @ x = b, where x is the grain
    # yielded by one bundle of top, middle, and low-grade millet
    var m = la.matrix[Float64](
        [[3.0, 2.0, 1.0], [2.0, 3.0, 1.0], [1.0, 2.0, 3.0]]
    )
    var b = la.matrix[Float64]([[39.0], [34.0], [26.0]])
    print(la.solve(m, b))
    print(la.det(m))

    # Any type of element, e.g., integers that never overflow
    var fib = la.matrix[la.BInt]([[1, 1], [1, 0]])
    print((fib**100)[0, 0])
```

```output mojo
MatrixView[float64] 2x2, strides (3, 1), offset 1
[[ 2.0  3.0 ]
 [ 5.0  6.0 ]]
Matrix[float64] 3x2
[[ 1.0  4.0 ]
 [ 2.0  5.0 ]
 [ 3.0  6.0 ]]
Matrix[float64] 3x1
[[ 9.25        ]
 [ 4.25000000… ]
 [ 2.74999999… ]]
12.0
573147844013817084101
```

The code above shows the following:

1. The slice `a[0:2, 1:3]` is a view, with the same strides and offset as in `matmojo`. Note that linamo's `transpose()` returns a new matrix instead of a view.
1. One bundle of each grade yields 9¼, 4¼, and 2¾ *dou*, the same answer as in the book. The dots `…` mean that the floating-point results have more digits than linamo prints: `4.25000000…` is a little more than 4.25. This is the usual rounding error of floating-point numbers, which we discussed in Section [Floating-point numbers](../basic/types.md#floating-point-numbers) of Chapter [Data types](../basic/types.md).
1. The matrix `[[1, 1], [1, 0]]` to the power of 100 contains the 101st Fibonacci number, which has 21 digits and would overflow an `Int64`. With `BInt` elements, it is exact.

If you need arrays with more than two dimensions, linamo is not the right tool. We will see NumPy-style N-dimensional arrays in Chapter [NuMojo](../extend/numojo.md).
