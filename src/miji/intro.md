---
title: "Introduction to Mojo for Python users"
---

# Introduction

> Everything is about programming except for programming itself. Programming is
> about control.  
> -- Yuhao Zhu, *Gate of Heaven*

Mojo is a new programming language developed by Modular, a company co-founded by [Chris Lattner](https://www.nondot.org/sabre/), the creator of Swift and LLVM. Since July 2026, Modular has been [a part of Qualcomm](https://www.qualcomm.com/news/releases/2026/07/qualcomm-completes-acquisition-of-modular). Mojo was made known to the public in 2023. Its [standard library](https://github.com/modular/modular) has been open-sourced step by step since March 2024, and its compiler since August 2026. Mojo was first described as a future superset of the Python programming language, with modern features such as static typing, ownership, traits, and meta-programming, so that Python users could move to it easily and gain speed and safety. In October 2024, Modular changed this wording: Mojo is to use Python's syntax and to work seamlessly with Python code. The box below tells the story.

::: background Is Mojo a superset of Python?

For its first years, Modular described Mojo as a future superset of Python. Until October 2024, the page [Why Mojo](https://github.com/modular/modular/blob/a4c8e2208d480aa46745702f60bcdb3369ccbb0e/docs/why-mojo.md) said that "the right *long-term goal* for Mojo is to provide a **superset of Python** (that is, to make Mojo compatible with existing Python programs)".

In October 2024, Modular changed the wording in its docs, "to provide more context than the word 'superset' can communicate alone" ([commit](https://github.com/modular/modular/commit/cb307d0f57bb07b37528e8f6e2c859a1e07db941)). The long-term goal became to adopt the "**syntax of Python**", and the vision became "the best way to extend Python". In August 2025, Modular published a [vision document](https://mojolang.org/project/vision/) and a [roadmap](https://mojolang.org/project/roadmap/). The vision calls Mojo a "Member of the Python family" that "adopts Python's syntax and should feel familiar to Python developers", and says that its "primary focus is on building features that unlock high-performance, portable compute—not on quickly achieving surface-level Python compatibility." The roadmap is careful about the rest: "Mojo may or may not evolve into a full superset of Python, and it's okay if it doesn't."

On the forum, in the thread [Mojo as a Python superset](https://forum.modular.com/t/mojo-as-a-python-superset/2490) (November 2025), Chris Lattner said that the goal is still there: "it is still a goal for Mojo to grow into an effective superset of Python, it will just take time", but "we are just not prioritizing work to enable this." He took up the old `object` type, which another user had brought up, as an example. Because "the core type system wasn't ready yet", it "led to an unending stream of bug reports". Building the type system first, he wrote, avoids "exposing a false promise of compatibility far ahead of when it will actually work well." He also thinks that "people overindex on what 'superset' means. C++ is considered a superset of C even though it isn't literally source compatible." In the same thread, a community member wrote that being a superset "is also quite hard, and I personally think it was too strong of a choice of wording."

:::

I started to use Mojo at the early stage of its development in early 2024. Later, I participated in the development of the [NuMojo library](https://github.com/Mojo-Numerics-and-Algorithms-group/NuMojo), which is a library for numerical computing similar to NumPy and SciPy in Python, and wrote some libraries of my own, such as [Decimo](https://decimo.mojo-lang.com) for arbitrary-precision numbers and [Linamo](https://linamo.mojo-lang.com) for matrices and linear algebra. During this process, Mojo kept growing — and so did I. I learned a tremendous amount about Mojo and found it to be a powerful, promising, attractive, and genuinely fun programming language. I also encountered many challenges and pitfalls that I had to overcome. Mojo's syntax and surface style are quite close to Python's, yet there are significant semantic differences that demand careful attention.

That is why I decided to write this Miji — to introduce the most important
features and functionalities of Mojo to new users, so that they can quickly get
started with Mojo and avoid the pitfalls that I encountered.

As far as I am concerned, there are broadly two approaches to learning Mojo:

**The Pythonista's path.** For Python users, Mojo's syntax, keywords, style,
conventions, and ecosystem feel immediately familiar. They come to Mojo
primarily to harness the power of static compilation — faster execution and
stronger safety guarantees. However, many Pythonistas are not yet well-versed in
the properties of statically compiled languages, especially concepts at the
memory level. A Pythonista-oriented pedagogy therefore emphasizes
*comparison and intuition*: presenting abundant side-by-side code examples,
mapping the commonalities between Python and Mojo, pointing out the differences,
and gradually guiding the reader into Mojo's deeper, novel features.

**The systems programmer's path.** Experienced programmers who already master
one or more statically compiled languages arrive with solid prior knowledge of
memory management, compilation theory, and type systems. Their semantic
footprint is already large; what they mainly need to learn is the syntactic
side. This approach favors a systematic, structured curriculum in the tradition
of classical static-language tutorials — walking through Mojo's implementation
details step by step and drawing comparisons to established languages such as C
and Rust.

For this Miji, I have chosen the first approach: standing alongside Pythonistas
and guiding them through Mojo one step at a time. The Miji is designed to help
Python users quickly adapt to Mojo by highlighting the similarities and
differences between the two languages. Along the way, the guide covers Mojo's
coding style, syntax, data types, control structures, meta-programming,
ownership semantics, and selected third-party packages.

The term "Miji" is derived from the Chinese word
"<ruby>秘<rt>mì</rt>籍<rt>jí</rt></ruby>", which means "secret book" or
"manual". It is often used to refer to a guide or handbook that provides
valuable insights, tips, and shortcuts for mastering a particular subject. Since
it is called "secret book", it does not necessarily follow the same structure,
conceptual models, or definitions as in a conventional tutorial. Instead, it
tries to provide **additional** insights, tips, conceptual models that are not
present in the official documentation but would be helpful for understanding
Mojo from a Pythonista's perspective, e.g.,
[quaternary system of variable](./basic/variables#conceptual-model-of-mojo-variables),
[four statuses of ownership](./advanced/ownership#four-statuses-of-ownership),
etc. You can read this Miji as a **complementary** resource to the
[official Mojo manual](https://mojolang.org/docs/manual/). It is an
independent book, not affiliated with or endorsed by Modular.

In that sense, throughout this Miji, I will focus on providing concrete examples in both Python and Mojo, with exercises in some chapters, allowing you to easily compare the two languages. I will also draw graphs and diagrams to illustrate memory layouts or internal representations of Mojo objects, since Mojo emphasizes the importance of memory safety. In some chapters, I will compare Mojo with Rust as well, because both languages have the concept of ownership but treat it differently. Finally, I will tell you about the [pits that I fell into](./misc/tips) when I used Mojo, so that you can avoid them.

To be as interactive as possible, I put a "Run" button at the top right corner of most of the code blocks, so you can run the code on the page to see the real output. You can also edit the sample code to check out anything you like.

You do not need to be an expert in Python to read this Miji, but you should either have a basic understanding of Python, such as data types, control structures, functions, classes, and modules, or have experience in programming with another statically typed programming language, such as C, C++, Rust, or Java. If you are a Pythonista, you will be more comfortable with reading this Miji.

This Miji is structured as follows:

1. [START](./start/start): The first part introduces how to set up the Mojo
   environment on your computer so that you are able to write your
   [first Mojo program](./start/hello) (yes, it is "hello, world!").
1. [MOVE](./move/move): The second part shows you how to
   [convert Python code into Mojo code](./move/examples). It starts with 4
   concrete sample programs, then moves to the [similarities](./move/common),
   and finally presents the [differences](./move/different) between the two
   languages. If you are familiar with Python, after reading this part, you will
   be able to write Mojo code with a certain level of confidence.
   *If you have no experience in Python, you can skip this part.*
1. [BASIC](./basic/basic): The third part covers the basic features of Mojo, starting with a [conceptual model of variables](./basic/variables) and [how values are copied and moved](./basic/copy), and then introducing [data types](./basic/types), [functions](./basic/functions), [operators](./basic/operators), [control flows](./basic/control), [error handling](./basic/errors), [structs](./basic/structs), [pattern matching](./basic/matching), [enums and unions](./basic/enums), [modules](./basic/packages), [files](./basic/files), [use Python in Mojo](./basic/py4mojo) etc. Most of these features are also present in Python, but Mojo has some differences that you should be aware of. This part will help you to understand the basic syntax and semantics of Mojo.
1. [APPLY](./apply/apply): The fourth part consists of three small projects: the board game [weiqi](./apply/weiqi), a [calendar app](./apply/calendar), and [a Mojo function that you can call from Python](./advanced/mojo4py). The basic part is enough for all of them, so you can already build something useful before you go on to the harder topics.
1. [ADVANCED](./advanced/advanced): The fifth part introduces some more advanced features of Mojo, such as [SIMD](./advanced/simd), [iterators and context managers](./basic/iteration), [parameterization](./advanced/parameterization), [compile-time programming](./advanced/comptime), [generic](./advanced/generic), [ownership](./advanced/ownership), [reference system](./advanced/references), [lifetime system](./advanced/lifetimes), [unsafe Mojo](./advanced/unsafe) etc. Most of these features are not present in Python, but they are essential for writing efficient and safe Mojo code. This part will help you become a more proficient Mojo programmer, a true Magician.
1. [EXTEND](./extend/extend): In the sixth part, we first write a small [matrix library](./apply/matrix) ourselves. Then, this part introduces third-party packages that extend the functionality of Mojo, such as [Decimo](./extend/decimo) for arbitrary-precision numbers and [Linamo](./extend/linamo) for matrices and linear algebra. For efficiency, the standard library of Mojo cannot provide all the features. These third-party packages may help fulfill our needs. At the end, we add the [Chinese calendar](./extend/chinese-calendar) to our calendar app.
1. [MISCELLANEOUS](./misc/misc): The final part covers miscellaneous topics,
   which may be further integrated into the previous parts in the future. This
   part also includes a [glossary](./misc/glossary) of key terms and concepts
   related to Mojo, as well as a list of
   [information, tips, and warnings](./misc/tips) that are scattered throughout
   the Miji. It is particularly helpful if you are already a Magician but want
   to avoid common pitfalls and mistakes that I encountered while using Mojo.

You do not have to read all of them in this order. See [How to read this Miji](./guide) for some suggestions.

Is Mojo still unstable and proprietary?

No, said Chris. Mojo reached its version 1.0 on 11 August 2026. Most features of the core language are now [stable](https://mojolang.org/docs/api-docs/stability/), which means that new versions should mostly add things and seldom break your code. One week later, on 18 August 2026 at ModCon, Modular open-sourced the Mojo compiler and its tools under the Apache 2.0 license with LLVM exceptions^[https://www.modular.com/blog/mojo-open-source]. The part that generates code for GPUs followed in October 2026, under a license of Modular's own^[https://www.modular.com/blog/max-license]. The compiler is still written in C++ and does not yet compile itself. Since September 2026, Modular also accepts contributions to it from outside, for now bug fixes and refactors^[https://github.com/modular/modular/blob/main/Mojo/docs/contributing/contribution-areas.md].

That said, Mojo is still a young language. Only a small part of the standard library is marked as stable so far, and new features are added with almost every release. For example, v1.2.0 added pattern matching in October 2026, and v1.3.0 added enums and unions in December 2026. This Miji follows v1.3.0.

Therefore, this Miji is expected to be updated continuously over a long period (around five years). When a new version of Mojo is released, I will try to revise the text and the examples accordingly. Still, some of the examples and explanations in this Miji may become outdated as Mojo evolves. Thank you in advance for your understanding and patience! If you see any errors or inaccuracies in this Miji, please feel free to open an issue on the [GitHub repository](https://github.com/forfudan/MojoMiji). Your feedback is greatly appreciated.

Yuhao Zhu (朱宇浩)  
First version: May 2025  
Revision: March 2026  
Second revision: August 2026  
Third revision: January 2027  
Rotterdam, the Netherlands
