---
description: "Write and run your first Mojo program, Hello, world, and see what the main() function and the command pixi run mojo do, compared with Python."
---

# My first Mojo program

Now we have set up everything, finally. In this chapter, let's write our first
Mojo program and run it.

[[toc]]

## Hello, world

Let's create a folder in our project directory called `src`. Then we create a
sub-folder `start`. Within this folder, we create a file called `hello.mojo`.
Your project directory should look like this:

```console
my-first-mojo-project
├── pixi.toml
└── src
    └── start
        └── hello.mojo
```

We open the `hello.mojo` file and type the following code:

::: code-group

```mojo
def main():
    print("Hello, world!")
```

:::

You may be surprised (or even a little bit disappointed) to see that the code is
100% identical to Python code. But yes, it is just the design philosophy of
Mojo. It is designed to similar to Python, so that a Python user, like you, can
learn it easily.

Do you see the **Run** button at the right end of the header line of the code
block above, the line that says `mojo`? Click it, and in a few seconds the
words "Hello, world!" will appear right below the code. That button is on
most Mojo programs in this Miji, so you can try them out on this website. You can even click on the code and change the words between
the quotation marks, then run it again.

Now, let's run this code. You can type the following command in your terminal:

::: code-group

```bash
pixi run mojo src/start/hello.mojo
```

:::

And you will see the output:

```console
Hello, world!
```

Congratulations! You have successfully run your first Mojo program. 🎉

## What has happened?

You may ask have many questions in your mind: Why I have to define a function
called `main()`? What happens when I run `pixi run mojo src/start/hello.mojo`?
What is the difference between `pixi run mojo` and `python`?

Here are the answers to your questions.

### The `main()` function

This might be the first difference you notice between Mojo and Python. In
Python, you can run code in a file without defining a main function. However, in
Mojo, you have to define a function called `main()` to run your code. By putting
the code in the `main()` function, you tell Mojo that this is the
**entry point** of your program. The mojo compiler will execute the code from
the `main()` function.

We will come back to this in Section
[`main()` function and REPL](../basic/functions.md#main-function-and-repl) in Chapter
[Functions](../basic/functions.md).

::: tip `main()` function in Python

Some Python users also define a `main()` function in their Python code. But they
have to write `main()` so that Python interpreter will run the code within the
`main()` function. For example,

```python
def main():
    print("Hello, world!")
main()  # Run the main function
```

In Mojo, you do not need to write the last line.

:::

### Behind `pixi run mojo file.mojo`

`pixi run mojo file.mojo` is a short form of `pixi run mojo run file.mojo`.
There are two steps:

1. `pixi run mojo`: You tells pixi to run the Mojo compiler that is installed in
   your current environment (`.pixi/envs`).
1. `mojo file.mojo` You asks Mojo compiler to run the `file.mojo` file.

You may find the second step similar to `python file.py`, where you ask Python
interpreter to run the `file.py` file. The output of running the `hello.mojo`
file with Mojo is also the same as the output of running the `hello.py` file
with Python.

However, there are some key differences between `mojo file.mojo` and
`python file.py`. In Python, the software "Python" (we call it an "interpreter")
reads the `file.py` file and executes the code in it. The python interpreter has
to be kept running in the background in order to generate the output "hello,
world!".

On the contrary, the Mojo compiler first reads the file `hello.mojo` and compiles it into a binary executable file. After compilation, the Mojo compiler is no longer needed, and the binary executable file is executed directly. The following figure compares the two ways:

```flow
title: how `hello.py` and `hello.mojo` are run

`hello.py` {#py}              | `hello.mojo` {#mojo}
  your code                   | your code
Python interpreter {#interp}  | Mojo compiler {#comp}
  needed until your program ends | needed only once
"Hello, world!" {#out1}       | `hello` {#exe}
                              | your program in machine code
| "Hello, world!" {#out2}

py -> interp : `python hello.py`
mojo -> comp : `mojo build hello.mojo`
interp -> out1
comp -> exe
exe -> out2 : `./hello`
```

::: tip Two commands

`pixi run mojo file.mojo` is actually a short cut for the following two
commands. You can try yourself:

```bash
pixi run mojo build src/start/hello.mojo  # Compile the Mojo file
./hello                                   # Run the compiled binary file
```

These are the two commands on the right side of the figure. The first command puts the file `hello` into the root directory. The second command runs this file to get the output "Hello, world!". You can test it in your terminal.

The file "hello" contains your program as machine code, so it does not need the Mojo compiler any more. However, it still uses some small libraries (dynamic libraries), e.g., to start the program and to report a crash. These libraries come with Mojo and are not part of your operating system. They are in the folder `.pixi` of your project. Thus, the file will not run if you copy only this file to another computer, or if you delete or move the project folder. The box below explains why.

:::

::: background Why does a compiled Mojo file need extra libraries?

You may wonder: the file "hello" is already machine code. Why can it not run alone on another computer?

The answer is that "machine code" does not mean "everything is inside". Most compiled programs use **dynamic libraries**. These are files with machine code that many programs can share. Their names end with `.dylib` on macOS, `.so` on Linux, and `.dll` on Windows. Your program only stores the names of the libraries that it needs, and where to look for them. When you start the program, the operating system first looks for all of them. If one of them is missing, the program stops before the first line of your code is executed.

The file "hello" uses two kinds of dynamic libraries:

1. The libraries of the operating system. For example, they write the text "Hello, world!" to your screen. Every computer with the same operating system has them.
1. The libraries of Mojo. For example, they read the arguments of the command line, clean up at the end, and report where a crash happened. They are installed together with Mojo, and your operating system does not have them.

There is nothing wrong with the second kind. Other languages, such as C++ and Swift, also have libraries of their own. However, macOS already includes them, because Apple uses these languages itself. Thus, you do not notice them on a Mac.

---

Now you will surely ask: why can we not take the functions that we need from these libraries, put them into the executable file, and leave out the rest?

The answer is that this is possible. It is called **static linking**. The functions become a part of your program, and the tool that builds the file can leave out what is never used. The file becomes larger, but it does not need these libraries any more. Go and Rust do this with their own libraries by default.

In fact, early versions of Mojo did this, too. In October 2024, the developers changed it on purpose. The [description of the change](https://github.com/modular/modular/commit/7b14cb04d00cae34476f67d1e738613906773a3e) gives a reason: a Mojo program can load other libraries that are also written in Mojo. If each of them brought its own copy of the libraries of Mojo, their global data would also exist several times. With one shared library, there is only one copy.

Thus, as of v1.3.0, the command `mojo build` has no option to put the libraries of Mojo into your program. There is also a wish that goes further: a file that does not even need the libraries of the operating system. A user asked for it in November 2023, in [issue #1317](https://github.com/modular/modular/issues/1317). A developer of Mojo answered that it was "definitely something we want to look into", but not in the short term. As of December 2026, the issue is still open.

---

What can you do if you want to give your program to somebody else today?

The easiest way is to share the source code, so that others can build the program themselves. You can also ship the libraries of Mojo together with your program, but then you have to check whether the license allows it. In December 2026, a user asked a similar question about Python packages that contain compiled Mojo code, in [issue #8163](https://github.com/modular/modular/issues/8163), and suggested a small package with only these libraries. A member of the Modular team agreed that such a package, `mojo-runtime`, would be the better solution. With it, other people would no longer have to install the whole compiler to run your program. As of December 2026, the package does not exist yet, and the question about the license is still open.

Finally, note that `mojo build` compiles the program for the processor of your own computer. If the program should also run on older computers, choose an older processor, e.g., with `--target-cpu apple-m1`.

:::

## Next step

Now you have successfully run your first Mojo program. I believe that you cannot
wait to write another mojo script. For example, something like this:

::: code-group

```mojo
def main():
    var a = 1.0
    var b = 2.0
    print(a + b)
```

:::

Then, let's go to the next Part of the Miji, where we try two find out a quick
path for you to migrate from the Pythonic world to the Magician world.
