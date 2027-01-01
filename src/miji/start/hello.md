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
every complete Mojo program in this Miji, so you can always try a program out
on this website. You can even click on the code and change the words between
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

On the contrary, in Mojo, the process is a bit different:

- The Mojo compiler first reads the `file.mojo` file and compiles it into a
  binary executable file. After compilation, the Mojo compiler is no longer
  needed. This step can also be done by running `pixi run mojo build file.mojo`.
- The binary executable file is executed alone. It generates the output "hello,
  world!". This step can also be done by running `./file`.

::: tip Two commands

`pixi run mojo file.mojo` is actually a short cut for the following two
commands. You can try yourself:

```bash
pixi run mojo build src/start/hello.mojo  # Compile the Mojo file
./hello                                   # Run the compiled binary file
```

The first command compiles the `hello.mojo` file into a binary executable file
called `hello` in the root directory. The second command runs the `hello` file
to get the output "Hello, world!". You can test it in your terminal.

The file "hello" contains your program as machine code, so it does not need the Mojo compiler any more. However, it still uses some small libraries (dynamic libraries), e.g., to start the program and to report a crash. These libraries come with Mojo and are not part of your operating system. If you copy only this file to another computer without them, it will not run.

:::

::: background Why does a compiled Mojo file need extra libraries?

You may wonder: the file "hello" is already machine code. Why can it not run alone on another computer?

The answer is that "machine code" does not mean "everything is inside". Most compiled programs use **dynamic libraries**. These are files with machine code that many programs can share. Their names end with `.dylib` on macOS, `.so` on Linux, and `.dll` on Windows. Your program only stores the names of the libraries that it needs. When you start the program, the operating system first looks for all of them. If one of them is missing, the program stops before the first line of your code is executed.

The file "hello" uses two kinds of dynamic libraries:

1. The libraries of the operating system. For example, they write the text "Hello, world!" to your screen. Every computer with the same operating system has them.
1. The libraries of Mojo. For example, they read the arguments of the command line, clean up at the end, and report where a crash happened. They are installed together with Mojo, and no operating system comes with them.

There is nothing wrong with the second kind. Other languages, such as C++ and Swift, also have libraries of their own. However, macOS already includes them, so you do not notice them on a Mac. Mojo is still too young for that.

---

Now you will surely ask: why can we not take the functions that we need from these libraries, put them into the executable file, and leave out the rest?

The answer is that this is possible in principle. It is called **static linking**. The functions become a part of your program, and the tool that builds the file can leave out what is never used. The file becomes larger, but you can copy it to another computer with the same system and run it there. Go and Rust do this with their own libraries by default.

However, Mojo cannot do it yet, as of v1.3.0. The command `mojo build` has no option for it, and Mojo only comes with the dynamic version of its libraries. Users already asked for static linking in November 2023, in [issue #1317](https://github.com/modular/modular/issues/1317). A developer of Mojo answered that it was "definitely something we want to look into", but not in the short term, because they were still changing how Mojo compiles programs. In September 2026, after the release of v1.0, a user asked again whether there was a plan. As of December 2026, nobody has answered, and the issue is still open.

---

What can you do if you want to give your program to somebody else today? The easiest way is to share the source code, so that others can build the program themselves. You can also ship the libraries of Mojo together with your program, but then you have to check whether the license allows it. In December 2026, a user asked exactly this question in [issue #8163](https://github.com/modular/modular/issues/8163), and suggested a small package that contains only these libraries. A member of the Modular team agreed that such a package, `mojo-runtime`, would be the better solution. It does not exist yet, but it would mean that other people no longer have to install the whole compiler to run your program.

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
