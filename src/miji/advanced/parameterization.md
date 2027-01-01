# Parameterization

Parameterization is not difficult, as you will see in this chapter soon. But it is a very powerful tool that allows us to improve the performance of our programs during execution. We do not have this feature in Python and, I have to say, it is not something that is mandatory to write a program to solve daily problems. So I put this topic in the advanced part of the Miji.

This chapter will cover the following topics:

- [Parameterization](#parameterization)
  - [Compile time vs runtime](#compile-time-vs-runtime)
  - [Parameterized functions](#parameterized-functions)
  - [Advantages of parameterization](#advantages-of-parameterization)
  - [Parameterized data structures](#parameterized-data-structures)
  - [Define a parameterized struct](#define-a-parameterized-struct)
  - [Next step](#next-step)

## Compile time vs runtime

We have learned this in the first part of this Miji when we wrote our [first Mojo program](../start/hello.md): running a Mojo program takes two steps: **compile** and **run** (we can also say **build** and **execute**):

1. The first step **translates** the Mojo code into very efficient machine code. This period is called **compile time**. You can think that the compile time is when you type `pixi run mojo build file.mojo` in your terminal.
1. After that, the Mojo compiler is no longer needed, and the machine code can be **executed** directly. It only needs a few libraries that come with Mojo. This period is called **runtime**. You can think that the runtime is when you type `./file` in your terminal.

In our previous examples, we usually combine these steps into one. So every time we run a Mojo program, we do one compile and one execute. However, this is only for tutorial purposes. In real life, we can compile our Mojo code once and then run it many, many times. Think of a game, a calculator, or a web server. We just run the executable file.

Since we do fewer compilations but more executions, a question arises: **can we shift some work from runtime to compile time?** This is what parameterization is about.

Parameterization in Mojo is done via the concept "**parameter**". A parameter in Mojo is **a variable at compile time but a constant at runtime**. How can this be achieved? The answer is that the compiler will replace the parameter with the value you provide at compile time. When you execute the program, the parameter becomes a fixed value. You can still read it, but you cannot change it anymore.

## Parameterized functions

To understand how parameters work, let's start with "**parameterized functions**". A parameterized function is a function that takes a parameter and uses it to generate code at compile time.

Let's see the following example. You ask the user to input three sentences. The first sentence is printed two times, the second sentence is printed four times, and the third sentence is printed six times. The code looks like this:

```mojo
# src/advanced/parameterization/print_sentences.mojo
def print_sentence_twice(sentence: String):
    for _i in range(2):
        print(sentence)


def print_sentence_four_times(sentence: String):
    for _i in range(4):
        print(sentence)


def print_sentence_six_times(sentence: String):
    for _i in range(6):
        print(sentence)


def main() raises:
    var first_sentence = String(input("Please enter the first sentence: "))
    print_sentence_twice(first_sentence)

    var second_sentence = String(input("Please enter the second sentence: "))
    print_sentence_four_times(second_sentence)

    var third_sentence = String(input("Please enter the third sentence: "))
    print_sentence_six_times(third_sentence)
```

If we run this program, we will see that it works as expected. However, the code is not very efficient. We have three functions that do almost the same thing, and we have to write the same code three times. This is not good.

You must have come up with a better solution: we can write a single function that takes an argument for the number of times to print the sentence, as in the following code:

```mojo
# src/advanced/parameterization/print_sentences_argument.mojo
def print_sentence(sentence: String, times: Int):
    for _i in range(times):
        print(sentence)


def main() raises:
    var first_sentence = String(input("Please enter the first sentence: "))
    print_sentence(first_sentence, times=2)

    var second_sentence = String(input("Please enter the second sentence: "))
    print_sentence(second_sentence, times=4)

    var third_sentence = String(input("Please enter the third sentence: "))
    print_sentence(third_sentence, times=6)
```

It is better. But we have another question:

At runtime, the only thing that users need to input is the sentences. The number of times to print each sentence is fixed: two, four, and six. The users cannot change them. Can we then make the `times` argument a constant number at runtime, so that it is written directly into the machine code and there is no need to pass it to the function?

Yes, we can. What we need to do is simply take the `times` argument out of the parentheses `()` and put it in the square brackets `[]`. In this way, it becomes a **parameter**. The code will look like this:

```mojo
# src/advanced/parameterization/print_sentences_parameter.mojo
def print_sentence[times: Int](sentence: String):
    for _i in range(times):
        print(sentence)


def main() raises:
    var first_sentence = String(input("Please enter the first sentence: "))
    print_sentence[times=2](first_sentence)

    var second_sentence = String(input("Please enter the second sentence: "))
    print_sentence[times=4](second_sentence)

    var third_sentence = String(input("Please enter the third sentence: "))
    print_sentence[times=6](third_sentence)
```

That is it! Now, if you run this program, you will see that it works exactly the same as the previous one. However, the compiler will do more work at compile time:

- It will replace the `times` parameter everywhere in the body of the function `print_sentence()` with the value you provide when you call the function.
- It will make one copy of `print_sentence()` for each different value of `times`. That is to say, there will be three copies of the function in the compiled code, for 2, 4, and 6. If you call `print_sentence[times=6]()` twice, there is still only one copy for 6. Your code will be expanded to something similar to `src/advanced/parameterization/print_sentences.mojo`.

::: tip Square brackets - Mojo vs Python

In Python, square brackets after a name mean indexing (`my_list[0]`) or type hints (`list[int]`). In Mojo, square brackets in a function definition or a function call hold the compile-time parameters.

You may also think of `functools.partial(print_sentence, times=2)` in Python. It is different: `partial` only stores the argument and passes it to the function at runtime, while a Mojo parameter makes the compiler generate new code for each value.

:::

Below is an intuitive illustration of how the code is expanded at compile time. (Note that the real expansion is more complex, so the following code is just a general idea of how it works.)

```mojo
def print_sentence[times: Int](sentence: String):
    for _i in range(times):
        print(sentence)
```

is expanded to:

```mojo
# This is roughly what the expanded code looks like.
# Note that it is just an illustration.
def print_sentence_times_2(sentence: String):
    for _i in range(2):
        print(sentence)
    # Or even this, after loop unrolling:
    # print(sentence)
    # print(sentence)


def print_sentence_times_4(sentence: String):
    for _i in range(4):
        print(sentence)


def print_sentence_times_6(sentence: String):
    for _i in range(6):
        print(sentence)
```

Since the number of prints is constant at runtime, it is written directly into the machine code. Moreover, short loops can also be unfolded by the compiler at compile time, as shown in the comment above. So the code can be faster.

::: tip Keyword parameters and positional parameters

Just like what we learned in Chapter [Functions](../basic/functions.md) under Sections [Keyword arguments](../basic/functions.md#keyword-arguments) and [Positional arguments](../basic/functions.md#positional-arguments), you can also put the name of the parameter in the square brackets `[]` and make it a **keyword parameter**. This is useful when you have multiple parameters and you want to specify only some of them so that it is more readable. In the previous example, all three calls use the keyword parameter `times=`. You can also write `print_sentence[6](third_sentence)`, which passes it as a positional parameter.

:::

Since the compiler needs the value of a parameter, the value must be known at compile time. If you pass a variable whose value is only known at runtime, for example a number that the user inputs, the compilation fails:

```mojo norun nocheck
def main() raises:
    var n = Int(input("How many times? "))
    print_sentence[n]("Hello")  # Error
```

The compiler reports the following error:

```console
error: invalid call to 'print_sentence': cannot use a dynamic value in a parameter list
```

Similarly, you cannot assign a new value to a parameter inside the function. `times = 3` gives `error: expression must be mutable in assignment`.

::: info Parameters and templates - Mojo vs C++

If you know C/C++, a Mojo parameter is closer to a C++ template parameter (`template <int N>`) than to a C macro. A macro is plain text substitution done before compiling, with no type checking. A Mojo parameter has a type, and the compiler checks it. For example, `print_sentence["two"](sentence)` is rejected with the following error:

```console
error: invalid call to 'print_sentence': 'print_sentence' parameter 'times' has 'Int' type, but value has type 'StringLiteral["two"]'
```

:::

## Advantages of parameterization

The main advantage of parameterization is that it allows you to shift some work from runtime to compile time. It may take more time to compile the code, but it will make the runtime faster. Since the final executable is expected to run many times or by many people, the overall social benefit is positive.

Moreover, by moving some work to compile time, you can also take advantage of the compiler's **optimizations**: the Mojo compiler analyzes the code you wrote and sees whether some values can be reused, some calculations can be simplified, or some code can be removed. It can also do some early calculations and replace the code with the results before runtime.

However, parameterization has a cost: each different value of a parameter makes another copy of the function, so the program can become larger. Use parameters for values that are fixed and few, not for every argument.

## Parameterized data structures

Some data structures (defined by the `struct` keyword) in Mojo can also be parameterized. For example, the `SIMD` type has a fixed length and cannot be resized at runtime. This means that when you declare a `SIMD` instance in Mojo, you have to specify its length. Since arguments are evaluated at runtime, you can only do that via a parameter.

Remember that in Chapter [Data type - SIMD](./simd.md), we have seen the following code:

```mojo
# src/advanced/simd/create_simd.mojo
def main():
    var a = SIMD[DType.float64, 4](1.0, 2.0, 3.0, 4.0)
    var b = SIMD[DType.int64, 8](89, 117, 104, 97, 111, 90, 104, 117)
    var c = SIMD[DType.bool, 2](True, False)
    var d = SIMD[DType.float32](1.0)
    print("a =", a)
    print("b =", b)
    print("c =", c)
    print("d =", d)
```

Actually, the data type and the number we put in the square brackets `[]` are just "parameters" of the `SIMD` type itself, not of its constructor. They specify the data type and the length of the SIMD instance. `SIMD[DType.float64, 4]` is already a complete type, and `(1.0, 2.0, 3.0, 4.0)` is the call to its constructor. The compiler replaces the parameters with the values you provide at compile time and then generates the code for that specific type and length. When you run the executable, SIMD instances with a fixed data type and a fixed length are created.

Just like in a function call, you can name the parameters of `SIMD` by keyword. The constructors in the previous example can also be written as:

```mojo
# src/advanced/parameterization/create_simd_with_keyword_parameters.mojo
def main():
    var a = SIMD[dtype = DType.float64, length=4](1.0, 2.0, 3.0, 4.0)
    var b = SIMD[dtype = DType.int64, length=8](
        89, 117, 104, 97, 111, 90, 104, 117
    )
    var c = SIMD[dtype = DType.bool, length=2](True, False)
    var d = SIMD[dtype = DType.float32, length=1](1.0)

    print("a =", a)
    print("b =", b)
    print("c =", c)
    print("d =", d)
```

::: warning The parameter is called `length`, not `size`

Since **Mojo v1.0.0**, the second parameter of `SIMD` is named `length`. Positional uses such as `SIMD[DType.float32, 4]` are unaffected, but if you name it by keyword, it must be `length=`; `size=` is now an error.

The same renaming happened across the standard library, where `size` meant "how many elements": `InlineArray[T, size]` became `Array[T, length]`, and `List.resize(new_size=, value=)` became `List.resize(length=, fill=)`. The old names `InlineArray`, `SIMD.size` and `SIMDSize` were removed in Mojo v1.1.0.

:::

## Define a parameterized struct

You can also define parameters for your own structs. Put parameters in the square brackets `[]` after the name of the struct. For example, the following `Repeater` struct stores a text and prints it a fixed number of times:

```mojo
# src/advanced/parameterization/repeater.mojo
struct Repeater[times: Int]:
    var text: String

    def __init__(out self, text: String):
        self.text = text

    def show(self):
        for _i in range(Self.times):
            print(self.text)


def main():
    var a = Repeater[2]("Hello")
    var b = Repeater[times=3]("Mojo")
    a.show()
    b.show()
    print("b repeats", b.times, "times")
```

Running the code gives the following result:

```console
Hello
Hello
Mojo
Mojo
Mojo
b repeats 3 times
```

In this example, `Repeater[2]` and `Repeater[3]` are two different types, just like `SIMD[DType.float64, 4]` and `SIMD[DType.float64, 8]`. Note that inside the struct, you have to write `Self.times` to access the parameter. If you write `times` alone, you get `error: unqualified access to struct parameter 'times'; use 'Self.times' instead`.

## Next step

Now you have a basic understanding of how parameterization works in Mojo. You can use it to write more efficient code. However, it is not the end of the story. With the `comptime` keyword, you can let the compiler choose branches, unroll loops, and check your parameters before the program runs (Chapter [Compile-time programming](../advanced/comptime.md)). After that, we will meet another, yet more powerful, concept called **generic** (Chapter [Generic and traits](../advanced/generic.md)), where a type can also be a parameter. It can further improve the efficiency and readability of your code, and can make your code more Pythonic.
