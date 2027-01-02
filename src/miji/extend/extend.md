# Extending Mojo

Mojo comes with its own standard library, but it is not aimed to cover all the functionalities that users may need. The designers must find a balance between the size of the standard library and the coverage of functionalities. If some use cases are not common enough, they should be left for users to implement themselves. This gives room for third-party libraries to flourish.

In this part, we will first write a library ourselves, then use two finished ones, and finally extend a program of our own.

Chapter [Matrix library in Mojo](../apply/matrix.md) builds a matrix type that works with different types of numbers, with views and matrix multiplication. It uses several features of the advanced part, e.g., parameters, references, and origins.

The two finished libraries are both written in Mojo. I am also the author of both, so my choice is not neutral. Chapter [Arbitrary-precision numbers](./decimo.md) uses decimo for big integers, exact decimals, and fractions, like Python's `int`, `decimal`, and `fractions`. Chapter [Linear algebra](./linamo.md) uses linamo for matrices and linear algebra, like NumPy and `numpy.linalg`. You can read the chapter on decimo directly after the basic part, but please read the one on matrices before the one on linamo.

Chapter [Chinese calendar in Mojo](./chinese-calendar.md) is the last project. It adds the Chinese dates to our [calendar app](../apply/calendar.md), with a table that the compiler checks, bit operations, and a trait. You do not need to read Chinese for it. It does not use the other chapters of this part, so you can also read it directly after Chapter [Generic and traits](../advanced/generic.md).
