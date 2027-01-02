# Mojo Miji

This is the repository of the [Mojo Miji](https://mojo-lang.com), a guide to the Mojo programming language from a Pythonista's perspective, written by [Yuhao Zhu (朱宇浩)](https://zhuyuhao.com).

Mojo is a compiled programming language with a syntax close to that of Python, and its programs can run much faster. The Miji is a free online book that teaches Mojo to Python users, from the first program to ownership, compile-time programming, and small projects. It has many examples in both Python and Mojo, and you can edit and run most of the Mojo code on the page. It also has diagrams that show what happens in the memory, exercises with answers, and some comparisons with Rust.

**Read it at [mojo-lang.com](https://mojo-lang.com).** The Miji is compatible with Mojo v1.3.0.

The following figure, for example, shows what happens when a function changes a list. Click on it to read the chapter.

[![With mut, the argument is another name for the variable of the caller, and the function can change the list](docs/figure.png)](https://mojo-lang.com/basic/modifiers)

The term "Miji" is derived from the Chinese word "<ruby>秘<rt>mì</rt>籍<rt>jí</rt></ruby>", which means "secret book" or "manual". You can read this Miji as a complementary resource to the [official Mojo manual](https://mojolang.org/docs/manual/). It is an independent book, not affiliated with or endorsed by Modular.

## Contents

| Part                                                   | What you will find                                                                      |
| ------------------------------------------------------ | --------------------------------------------------------------------------------------- |
| [I. Start](https://mojo-lang.com/start/start)          | Install Mojo and write your first program                                               |
| [II. Move](https://mojo-lang.com/move/move)            | Convert Python code into Mojo, and what is the same or different                        |
| [III. Basic](https://mojo-lang.com/basic/basic)        | Variables, data types, functions, structs, pattern matching, and enums                  |
| [IV. Apply](https://mojo-lang.com/apply/apply)         | The board game weiqi (Go), a calendar app, and Mojo functions in Python                 |
| [V. Advanced](https://mojo-lang.com/advanced/advanced) | Parameterization, SIMD, traits, ownership, and lifetimes                                |
| [VI. Extend](https://mojo-lang.com/extend/extend)      | A matrix library, arbitrary-precision numbers, linear algebra, and the Chinese calendar |
| [VII. Miscellaneous](https://mojo-lang.com/misc/misc)  | A glossary, a lookup table from Python to Mojo, and tips                                |

If you do not want to read everything, or if you already know Rust or C++, see [How to read this Miji](https://mojo-lang.com/guide). If you know how to write something in Python and want to see it in Mojo, look it up in [From Python to Mojo](https://mojo-lang.com/misc/from-python).

## Code

If you are looking for the example programs of this book, see the repository [my-first-mojo-project](https://github.com/forfudan/my-first-mojo-project). You can clone it and run the programs on your computer.

## Errors and suggestions

If you find any errors or inaccuracies in this Miji, please open an issue. Because the book is constantly updated to keep up with Mojo, please do not send a pull request, as it may cause conflicts. Thank you for your understanding and support!

If this Miji has helped you, you can give it a star. It helps other Pythonistas to find it.

## Citation

If you find this Miji useful, consider listing it in your citations.

```tex
@misc{Zhu.MojoMiji,
    author       = {Zhu, Yuhao},
    year         = {2027},
    title        = {{Mojo Miji: A Guide to Mojo Programming Language from a Pythonista's Perspective}},
    url          = {https://mojo-lang.com},
    note         = {Online book, compatible with Mojo v1.3.0}
}
```

## License

The book is under the license [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/), Copyright (c) 2024-present, Yuhao Zhu (朱宇浩). The template of the website (VitePress) is under the MIT License, Copyright (c) 2019-present, Yuxi (Evan) You. See [LICENSE](LICENSE) for the full text of both.
