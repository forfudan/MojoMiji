# Extending Mojo

Mojo comes with its own standard library, but it is not aimed to cover all the functionalities that users may need. The designers must find a balance between the size of the standard library and the coverage of functionalities. If some use cases are not common enough, they should be left for users to implement themselves. This gives room for third-party libraries to flourish.

In this part, I will discuss two libraries in Mojo's ecosystem, both written in Mojo. I am also the author of both libraries, so my choice is not neutral. Chapter [Arbitrary-precision numbers](./decimo.md) uses decimo for big integers, exact decimals, and fractions, like Python's `int`, `decimal`, and `fractions`. Chapter [Linear algebra](./linamo.md) uses linamo for matrices and linear algebra, like NumPy and `numpy.linalg`.
