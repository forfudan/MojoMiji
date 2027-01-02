---
title: "Generics and traits in Mojo"
---

# Generic and traits

[Parameterization](../advanced/parameterization.md) is about setting the value of a certain type to be fixed at compile time. We can also extend this idea to set a **type with certain features** to be fixed at compile time. This is about **generic**. **Generic** is a model that allows you to write code that can operate on different types, improving maintainability, readability, and extensibility of your code. This is particularly useful when you want to write functions or data structures that can work with any type that meets certain requirements, rather than being limited to a specific type.

If you are used to duck typing in Python, we will compare the two approaches in Section [Generic in Python and in Mojo](#generic-in-python-and-in-mojo).

This chapter will discuss the following topics:

- [Generic and traits](#generic-and-traits)
  - [Generic](#generic)
  - [Traits](#traits)
  - [What the compiler does with generic](#what-the-compiler-does-with-generic)
  - [Use multiple traits in one struct](#use-multiple-traits-in-one-struct)
  - [Use multiple traits for one type in functions](#use-multiple-traits-for-one-type-in-functions)
  - [Define a generic struct](#define-a-generic-struct)
  - [Generic unions](#generic-unions)
  - [Conditions on types](#conditions-on-types)
  - [Default implementation of methods in traits](#default-implementation-of-methods-in-traits)
  - [Generic in Python and in Mojo](#generic-in-python-and-in-mojo)
  - [Built-in traits in Mojo](#built-in-traits-in-mojo)
  - [Dunder methods and built-in functions](#dunder-methods-and-built-in-functions)
  - [Dunder methods and operator overloading](#dunder-methods-and-operator-overloading)
  - [Exercises](#exercises)

## Generic

What is generic? What is generic good for? Let's answer these questions with a
simple example.

In `src/advanced/generic/favorite_food.mojo`, we define three different types of animals: `Cat`, `Bird`, and `Human`. Each animal type has a `name` field, a `food` field, a `get_name()` method that returns the name of the animal as a string, and a `speech()` method that returns a string representing what they have said about their favorite food (note that different animals have different ways of greeting).

Then, we create three functions that print the name of the speaker and what they said on display.

```mojo
# src/advanced/generic/favorite_food.mojo
struct Cat:
    var name: String
    var food: String

    def __init__(out self, name: String, food: String):
        self.name = name
        self.food = food

    def get_name(self) -> String:
        return self.name

    def speech(self) raises -> String:
        return String("Meow! I love {}.").format(self.food)


struct Bird:
    var name: String
    var food: String

    def __init__(out self, name: String, food: String):
        self.name = name
        self.food = food

    def get_name(self) -> String:
        return self.name

    def speech(self) raises -> String:
        return String("Bugubugu! I love {}.").format(self.food)


struct Human:
    var name: String
    var food: String

    def __init__(out self, name: String, food: String):
        self.name = name
        self.food = food

    def get_name(self) -> String:
        return self.name

    def speech(self) raises -> String:
        return String("Hi! I love {}.").format(self.food)


def cat_says_what(animal: Cat) raises:
    print(animal.get_name(), "says:", animal.speech())


def bird_says_what(animal: Bird) raises:
    print(animal.get_name(), "says:", animal.speech())


def human_says_what(animal: Human) raises:
    print(animal.get_name(), "says:", animal.speech())


def main() raises:
    var saku = Cat("Saku", "chicken")
    var bili = Bird("Bili", "worms")
    var yuhao = Human(
        "Yuhao",
        (
            "生煎包 (sanci moedeu), a pan-fried baozi which is popular in Shanghai"
            " and Suzhou"
        ),
    )

    cat_says_what(saku)
    bird_says_what(bili)
    human_says_what(yuhao)
```

```output mojo
Saku says: Meow! I love chicken.
Bili says: Bugubugu! I love worms.
Yuhao says: Hi! I love 生煎包 (sanci moedeu), a pan-fried baozi which is popular in Shanghai and Suzhou.
```

This is expected, but then, another animal comes, a `Dog`.

```mojo
...

struct Dog:
    var name: String
    var food: String

    def __init__(out self, name: String, food: String):
        self.name = name
        self.food = food

    def get_name(self) -> String:
        return self.name

    def speech(self) raises -> String:
        return String("Auuuuuw! I love {}.").format(self.food)
```

To achieve the same result, we need to write another function `dog_says_what()`:

```mojo
def dog_says_what(dog: Dog) raises:
    print(dog.get_name(), "says:", dog.speech())
```

Here comes a problem. If we constantly add new animals, we will need to write a new function `..._says_what()` for each animal. But the code within the bodies of the functions `cat_says_what()`, `bird_says_what()`, `human_says_what()`, and `dog_says_what()` is **completely identical**!

Why can't we just reuse the same code for all animal types?

It seems not possible, using what we have learned so far. In Python, we could simply write `def who_says_what(animal)` and rely on duck typing. However, because Mojo is a statically typed language, the type of the input argument of a function must be known at compile time. We cannot write a function without specifying a concrete type for the input argument.

In order to solve this problem, Mojo introduces the powerful tool, "**generic**".

The core idea behind generic is to allow you to pass any type into a function, as long as the type meets certain requirements. In our example, the types should at least have (1) a `name` field and (2) a `speech()` method that returns a string. The generic function can be written in the following format:

```mojo
# Pseudo code
def who_says_what(animal: CertainType):  where the CertainType must have a `name` field and a `speech()` method
    print(animal.name, "says:", animal.speech())
```

Then you can call this function with any type that meets the requirements: `who_says_what(cat)`, `who_says_what(bird)`, `who_says_what(human)`, and `who_says_what(dog)`.

But in the code above, the requirements are specified in **English**, which is not understandable by the compiler. We have to use a more formal way to do this, which is called **traits**.

## Traits

**Traits** to types are just like types to values. They are a way to specify and regulate the behavior of types, e.g., which methods a type must have and what their signatures are. If a type declares a trait and implements all the methods that the trait requires, we say that the type **conforms to** the trait.

::: warning No fields in traits

As of Mojo v1.3.0, you cannot define a field in a trait. If you try, the compiler reports `traits do not support 'var' fields; use 'comptime' to declare associated types`. Thus, a trait lists methods. It can also hold `comptime` members, and we will see an example in Chapter [Chinese calendar in Mojo](../extend/chinese-calendar.md#a-trait-for-the-labels).

That explains why, in our example, we have to define a method `get_name()` in the trait and in all structs. It is because we cannot use `animal.name` directly in the generic function.

:::

Defining a trait is similar to defining a struct. We use the keyword `trait`:

```mojo
trait Animal:
    def get_name(self) -> String:
        ...

    def speech(self) raises -> String:
        ...
```

It looks very similar to a struct. The main differences are:

- We cannot define fields, only methods (see the box above).
- We do not need to provide an implementation for the methods. We only need to
  define the method signature, including the method name, the input arguments,
  and the return type.
- We use `...` to indicate that we do not provide a concrete implementation for the method. It is just a **placeholder**. The code will be provided by the types that conform to the trait.

Thus, you can think of **a trait as a prototype, a template, or a placeholder for types** that conform to the trait.

Now, we can rewrite our pseudo code above into a valid generic function `who_says_what()` that takes any type that meets the requirements in the `Animal` trait (in other words, any type that conforms to the `Animal` trait):

```mojo
def who_says_what[CertainType: Animal](animal: CertainType) raises:
    print(animal.get_name(), "says:", animal.speech())
```

To read this, we should say: the argument `animal` is of type `CertainType`, where `CertainType` is a **type parameter** that must conform to the `Animal` trait, i.e., implement all the methods defined in it.

Yep, it is just like the English sentence in the pseudo code we wrote above, but now it is not a natural language, but a formal language that the Mojo compiler can understand. Note that the type parameter and its trait must be specified in the square brackets `[]` after the function name, just like the parameters in Chapter [Parameterization](../advanced/parameterization.md).

Finally, we let `Cat`, `Bird`, and `Human` declare that they conform to the `Animal` trait by putting the trait name in the parentheses after the struct name. We also rewrite `main()` to use the generic function `who_says_what()`. The complete code is as follows:

```mojo
# src/advanced/generic/favorite_food_with_trait.mojo
trait Animal:
    def get_name(self) -> String:
        ...

    def speech(self) raises -> String:
        ...


struct Cat(Animal):  # Explicitly specify that Cat implements the Animal trait
    var name: String
    var food: String

    def __init__(out self, name: String, food: String):
        self.name = name
        self.food = food

    def get_name(self) -> String:
        return self.name

    def speech(self) raises -> String:
        return String("Meow! I love {}.").format(self.food)


struct Bird(Animal):  # Explicitly specify that Bird implements the Animal trait
    var name: String
    var food: String

    def __init__(out self, name: String, food: String):
        self.name = name
        self.food = food

    def get_name(self) -> String:
        return self.name

    def speech(self) raises -> String:
        return String("Bugubugu! I love {}.").format(self.food)


struct Human(
    Animal
):  # Explicitly specify that Human implements the Animal trait
    var name: String
    var food: String

    def __init__(out self, name: String, food: String):
        self.name = name
        self.food = food

    def get_name(self) -> String:
        return self.name

    def speech(self) raises -> String:
        return String("Hi! I love {}.").format(self.food)


def who_says_what[CertainType: Animal](animal: CertainType) raises:
    print(animal.get_name(), "says:", animal.speech())


def main() raises:
    var saku = Cat("Saku", "chicken")
    var bili = Bird("Bili", "worms")
    var yuhao = Human(
        "Yuhao",
        (
            "生煎包 (sanci moedeu), a pan-fried baozi which is popular in Shanghai"
            " and Suzhou"
        ),
    )

    who_says_what(saku)
    who_says_what(bili)
    who_says_what(yuhao)
```

If we run this code, we will get the same output as before.

::: tip Name of the type parameter

In the code above, I use `CertainType` as the name of the type parameter. It is just a placeholder, and you can use any valid identifier you like. During compilation, the Mojo compiler will automatically replace this placeholder with the actual type names.

In practice, you probably will never see such a long name as `CertainType`. Instead, you will see shorter names like `T`, `U`, or `V`. For example, you can
write the function as:

```mojo
def who_says_what[T: Animal](animal: T) raises:
    print(animal.get_name(), "says:", animal.speech())
```

:::

::: tip `Some[Trait]` as a shorthand

If the type parameter is only used for the type of one argument, you do not need to give it a name. You can write `Some[Animal]` as the type of the argument instead:

```mojo
def who_says_what(animal: Some[Animal]) raises:
    print(animal.get_name(), "says:", animal.speech())
```

This means "some type that conforms to the `Animal` trait", and it works in the same way as `[T: Animal](animal: T)`, except that the type has no name. Thus, you cannot use the type elsewhere in the signature, or pass it explicitly as in `who_says_what[Cat](saku)`. You will often see this form in the standard library, e.g., `write_to(self, mut writer: Some[Writer])`. You have already used this form for functions, e.g., `Some[def(Int) -> Bool]` in Section [Nested functions and closures](../basic/functions#nested-functions-and-closures).

:::

By using generic, we can now easily add new animal types without having to write new functions, as long as the new type conforms to the `Animal` trait. For example, we can add a `Dog` and a `Wolf` as follows:

```mojo norun nocheck
# `Dog` and `Wolf` are defined in the same way as `Cat`, with `(Animal)`
def main() raises:
    var saku = Cat("Saku", "chicken")
    var bili = Bird("Bili", "worms")
    var yuhao = Human("Yuhao", "生煎包 (sanci moedeu), a pan-fried baozi which is popular in Shanghai and Suzhou")
    var jimi = Dog("Jimi", "bones")
    var wia = Wolf("Wia", "meat")

    who_says_what(saku)
    who_says_what(bili)
    who_says_what(yuhao)
    who_says_what(jimi)
    who_says_what(wia)
```

In the code in `src/advanced/generic/favorite_food_with_trait.mojo`, we explicitly put the trait name `Animal` in the parentheses after the struct name, like `struct Cat(Animal):`, `struct Bird(Animal):`, `struct Human(Animal):`. This is called **explicit conformance**. It means that the `Cat` struct explicitly declares that it conforms to the `Animal` trait.

Note that a struct has to do two things: name the trait and implement all of its methods. Having the methods is not enough, as the `Robot` in the following figure shows:

```match
title: only `Cat` conforms to the trait `Animal`

trait Animal         | `Animal` in the parentheses | `get_name()` | `speech()`
struct Cat(Animal)   | `(Animal)`                  | `get_name()` | `speech()`     => yes: conforms
struct Stone(Animal) | `(Animal)`                  | `get_name()` | missing {.no}  => no: no `speech()`
struct Robot         | missing {.no}               | `get_name()` | `speech()`     => no: trait not named
```

::: background Why conformance became explicit

In Mojo versions before v25.5, naming the trait after the struct name was optional. You could also write `struct Cat:`, `struct Bird:`, and `struct Human:`. If a struct had all the methods of the `Animal` trait, the compiler added the conformance for you. This is called **implicit conformance**, and it is close to how a `typing.Protocol` works in Python.

The design proposal [Trait Composition](https://github.com/modular/modular/blob/main/Mojo/proposals/trait_composition.md) explains what implicit conformance was mostly used for. Mojo could not yet write `Copyable & Comparable`, so the standard library defined empty traits that only combined other traits, e.g., `trait _CopyableComparable(Copyable, Comparable): ...`, and let types conform to them implicitly. A survey on March 11, 2025 found that "out of 161 instances of implicit conformances, 117 were found to be empty traits". The proposal calls implicit conformance "a workaround for trait composition", and expects the `&` operator to "facilitate the future removal of implicit conformance".

That is the order in which it happened. Mojo v25.3 added `&`, which you will see in Section [Use multiple traits for one type in functions](#use-multiple-traits-for-one-type-in-functions). Mojo v25.4 deprecated implicit conformance, and its [release notes](https://mojolang.org/releases/v0.25.4/) advise you to "replace empty, non-load-bearing traits with trait compositions". Mojo v25.5 removed it. Now, if you write `struct Cat:` and pass a `Cat` to `who_says_what()`, the compiler reports `argument type 'Cat' does not conform to trait 'Animal'`.

:::

## What the compiler does with generic

When the Mojo compiler sees a generic function, it will automatically generate a specialized version of the function for each type that is used as an argument. It is similar to what we have done in the first example, `src/advanced/generic/favorite_food.mojo`, where we wrote a function for each type of animal. But now, it is done automatically by the compiler. For example, when we call the generic function below with `Human`, `Cat`, and `Bird`,

```mojo
def who_says_what[CertainType: Animal](animal: CertainType) raises:
    print(animal.get_name(), "says:", animal.speech())
```

the compiler expands it into the following three functions (the names are only for illustration):

```mojo
def who_says_what_Human(animal: Human) raises:
    print(animal.get_name(), "says:", animal.speech())

def who_says_what_Cat(animal: Cat) raises:
    print(animal.get_name(), "says:", animal.speech())

def who_says_what_Bird(animal: Bird) raises:
    print(animal.get_name(), "says:", animal.speech())
```

Before that, the compiler checks the body of the generic function once, using only the methods required by the trait. This is why `animal.name` is an error inside `who_says_what()`, even if every animal has a `name` field. Because each call is specialized at compile time, there is no runtime cost. Python, on the other hand, keeps one function and looks up the methods at run time. This also means that a Mojo `List` holds elements of one type, so you cannot put a `Cat` and a `Bird` into the same list, as you would do in Python.

## Use multiple traits in one struct

Sometimes, you may want a struct to conform to multiple traits. You can do this by separating the trait names with a comma in the parentheses after the struct name. For example, if we have another trait `Measurable` that requires a `length()` method, we can write:

```mojo
# src/advanced/generic/favorite_food_with_multiple_traits.mojo
trait Animal:
    def get_name(self) -> String:
        ...

    def speech(self) raises -> String:
        ...


trait Measurable:
    def length(self) -> Int:
        ...


struct Cat(Animal, Measurable):
    var name: String
    var food: String

    def __init__(out self, name: String, food: String):
        self.name = name
        self.food = food

    def get_name(self) -> String:
        return self.name

    def speech(self) raises -> String:
        return String("Meow! I love {}.").format(self.food)

    def length(self) -> Int:
        return self.name.byte_length()


struct Bird(Animal, Measurable):
    var name: String
    var food: String

    def __init__(out self, name: String, food: String):
        self.name = name
        self.food = food

    def get_name(self) -> String:
        return self.name

    def speech(self) raises -> String:
        return String("Bugubugu! I love {}.").format(self.food)

    def length(self) -> Int:
        return self.food.byte_length()


struct Human(Animal, Measurable):
    var name: String
    var food: String

    def __init__(out self, name: String, food: String):
        self.name = name
        self.food = food

    def get_name(self) -> String:
        return self.name

    def speech(self) raises -> String:
        return String("Hi! I love {}.").format(self.food)

    def length(self) -> Int:
        return self.name.byte_length() + self.food.byte_length()


def who_says_what[T: Animal](animal: T) raises:
    print(animal.get_name(), "says:", animal.speech())


def mysterious_number[U: Measurable](animal: U):
    print("The mysterious number of me is:", animal.length())


def main() raises:
    var saku = Cat("Saku", "chicken")
    var bili = Bird("Bili", "worms")
    var yuhao = Human(
        "Yuhao",
        (
            "生煎包 (sanci moedeu), a pan-fried baozi which is popular in Shanghai"
            " and Suzhou"
        ),
    )

    who_says_what(saku)
    mysterious_number(saku)
    who_says_what(bili)
    mysterious_number(bili)
    who_says_what(yuhao)
    mysterious_number(yuhao)
```

```output mojo
Saku says: Meow! I love chicken.
The mysterious number of me is: 4
Bili says: Bugubugu! I love worms.
The mysterious number of me is: 5
Yuhao says: Hi! I love 生煎包 (sanci moedeu), a pan-fried baozi which is popular in Shanghai and Suzhou.
The mysterious number of me is: 88
```

In this example, each struct conforms to both the `Animal` trait and the `Measurable` trait. The generic function `who_says_what()` requires the type to conform to the `Animal` trait, while the function `mysterious_number()` requires the type to conform to the `Measurable` trait.

## Use multiple traits for one type in functions

In the previous example, we defined two functions, `who_says_what()` and
`mysterious_number()`, to print some information about the animal.

```mojo
def who_says_what[T: Animal](animal: T) raises:
    print(animal.get_name(), "says:", animal.speech())

def mysterious_number[U: Measurable](animal: U):
    print("The mysterious number of me is:", animal.length())
```

You may wonder if we can combine these two functions into one. Yes, we can. In this case, the type `T` must simultaneously conform to both the `Animal` trait and the `Measurable` trait. This is allowed in Mojo. You just need to use the `&` operator to combine the two traits in the type parameter declaration, like this:

```mojo
def who_says_what[T: Animal & Measurable](animal: T) raises:
    print(animal.get_name(), "says:", animal.speech())
    print("The mysterious number of me is:", animal.length())
```

In the code, we use `T: Animal & Measurable` to indicate that the type `T` must
conform to both the `Animal` trait and the `Measurable` trait. In other words,
the type `T` must implement all the methods defined in both traits, i.e.,
`get_name()`, `speech()`, and `length()`.

The traits and the structs are the same as in the previous example, so we only show the rest of the code:

```mojo
# src/advanced/generic/use_multiple_traits_for_one_type_in_functions.mojo
def who_says_what[T: Animal & Measurable](animal: T) raises:
    print(animal.get_name(), "says:", animal.speech())
    print("The mysterious number of me is:", animal.length())


def main() raises:
    var saku = Cat("Saku", "chicken")
    var bili = Bird("Bili", "worms")
    var yuhao = Human(
        "Yuhao",
        (
            "生煎包 (sanci moedeu), a pan-fried baozi which is popular in Shanghai"
            " and Suzhou"
        ),
    )

    who_says_what(saku)
    who_says_what(bili)
    who_says_what(yuhao)
```

Note that we do not need to define the `mysterious_number()` function anymore, because it is now combined into the `who_says_what()` function. The output is identical to the previous example.

::: background How `Comparable` changed shape

Before Mojo v25.3, combining multiple traits *ad hoc* in a type parameter declaration was not possible. You had to first declare a new trait that combines all the required methods from the other traits. For example, the built-in `Comparable` trait **was** defined as:

```mojo
# Mojo v25.3 standard library
# mojo/stdlib/src/builtin/comparable.mojo
trait Comparable(
    EqualityComparable,
    LessThanComparable,
    GreaterThanComparable,
    LessThanOrEqualComparable,
    GreaterThanOrEqualComparable,
):
    """A type which can be compared with other instances of itself."""
```

From Mojo v25.3, you can use the `&` operator to combine multiple traits in a type parameter declaration, which is more concise and readable.

The design proposal [Trait Composition](https://github.com/modular/modular/blob/main/Mojo/proposals/trait_composition.md) explains the choice of `&`. A type must meet the requirements of all the traits at once, so "a 'conjunction' related operator is more appropriate". The proposal rejected `and`, which short-circuits in ordinary code, and a plain comma, which already separates parameters. There is no `|` for traits either: a type that satisfies `T1 | T2` "may not satisfy either `T1` or `T2` in whole", so there is not much one could do with it.

Due to this change, from Mojo v25.4, the built-in `Comparable` trait became a trait alias of the combined traits:

```mojo
# Mojo v25.4 standard library
# mojo/stdlib/stdlib/builtin/comparable.mojo
alias Comparable = EqualityComparable & LessThanComparable & GreaterThanComparable & LessThanOrEqualComparable & GreaterThanOrEqualComparable
"""A type which can be compared with other instances of itself."""
```

Note that, from Mojo v0.25.7, `Comparable` is no longer a trait alias of the combined traits, but a standalone, regular trait. In Mojo v1.3.0, it inherits from the `Equatable` trait (formerly `EqualityComparable`) and provides default implementations for three of its four methods:

```mojo
# Mojo v1.3.0 standard library
# Mojo/stdlib/std/builtin/comparable.mojo
# Some code omitted for brevity
trait Comparable(Equatable):
    def __lt__(self, rhs: Self) -> Bool:
        ...

    def __gt__(self, rhs: Self) -> Bool:
        return rhs < self

    def __le__(self, rhs: Self) -> Bool:
        return not rhs < self

    def __ge__(self, rhs: Self) -> Bool:
        return not self < rhs
```

Mojo v0.25.7 also removed four of the traits that each stood for one operator, such as `LessThanComparable`. The [release notes](https://mojolang.org/releases/v0.25.7/) give the reason in one line: "It is extremely rare that a type would only implement one of these, so one can just use `Comparable` instead."

:::

## Define a generic struct

So far in this chapter, only functions were generic. However, you have already used generic types many times, e.g., `List[Int]` and `Optional[String]`. You have also defined a struct with a parameter, `Repeater[times: Int]`, in Section [Define a parameterized struct](../advanced/parameterization#define-a-parameterized-struct). Now let's put the two together and write a struct whose parameter is a type.

Let's take the "Back" button of a browser as an example. When you click on a link, the browser remembers the page that you leave. When you click on "Back", it returns to the page that you left last. Such a container is called a **stack**: you put an item on the top, and you take an item from the top, as with a pile of plates. (The stack in the memory is named after the same pile of plates, but here we only talk about the container.)

Without generic, we would need a `StringStack` for pages, an `IntStack` for numbers, and so on, and their methods would be completely identical, just like `cat_says_what()` and `bird_says_what()`. With generic, we write one struct `Stack[T]`:

::: code-group

```mojo
# src/advanced/generic/stack.mojo
struct Stack[T: Movable & Deinitable](Sized):
    var _items: List[Self.T]

    def __init__(out self):
        self._items = []

    def push(mut self, var item: Self.T):
        self._items.append(item^)

    def pop(mut self) raises -> Self.T:
        if len(self._items) == 0:
            raise Error("The stack is empty")
        return self._items.pop()

    def __len__(self) -> Int:
        return len(self._items)


def main() raises:
    # You leave these pages one after another
    var history = Stack[String]()
    history.push("home")
    history.push("news")
    history.push("weather")

    # You click on "Back"
    var page = history.pop()
    print("Back to:", page)
    print("Pages on the stack:", len(history))

    var numbers = Stack[Int]()
    numbers.push(3)
    print(numbers.pop() + 1)
```

```output mojo
Back to: weather
Pages on the stack: 2
4
```

```python
# src/advanced/generic/stack.py
class Stack[T]:
    def __init__(self):
        self._items: list[T] = []

    def push(self, item: T):
        self._items.append(item)

    def pop(self) -> T:
        if len(self._items) == 0:
            raise IndexError("The stack is empty")
        return self._items.pop()

    def __len__(self) -> int:
        return len(self._items)


def main():
    # You leave these pages one after another
    history = Stack[str]()
    history.push("home")
    history.push("news")
    history.push("weather")

    # You click on "Back"
    page = history.pop()
    print("Back to:", page)
    print("Pages on the stack:", len(history))

    numbers = Stack[int]()
    numbers.push(3)
    print(numbers.pop() + 1)


main()
```

```output python
Back to: weather
Pages on the stack: 2
4
```

:::

The following figure shows what the click on "Back" does. The top of the stack is on the right:

```match
title: `pop()` moves the top page out of the stack

before `pop()` | "home" | "news" | "weather"
history        | "home" {.yes} | "news" {.yes} |
page           |        |        | "weather" {.yes}
```

The type parameter `T` stands in the square brackets after the name of the struct, and inside the struct you write `Self.T`. The traits say what the stack does with its items. `push()` moves an item into the list and `pop()` moves it out, so `T` must be `Movable`. When the stack is destroyed, its items are destroyed, too, so `T` must be `Deinitable`. We never copy an item, so we do not ask for `Copyable`. The trait `Sized` in the parentheses belongs to the stack itself, and it allows us to call `len(history)`.

`Stack[String]` and `Stack[Int]` are two different types. If you push a text onto a stack of numbers, e.g., `numbers.push("home")`, the program does not compile:

```console
error: invalid call to 'push': value passed to 'item' cannot be converted from 'StringLiteral["home"]' to 'Int'
```

The Python code in the second tab looks almost the same (it needs Python 3.12 or later). However, Python does not check the type when it runs the program. Thus, `numbers.push("home")` works there, and only a type checker would find the mistake.

## Generic unions

Like a struct, a union can have a type as its parameter (for unions, see Chapter [Enums and unions](../basic/enums)). This allows you to write one type that works with many payload types. For example, a parser may succeed with a value of any type, or fail with a message. In Section [Enums and unions as error types](../basic/enums#enums-and-unions-as-error-types), we wrote a function `parse_age()` that raises an error if the text is not an age. This time, let's return the failure as a value, in a union `Parsed[T]`:

```mojo
# src/advanced/generic/parse_age.mojo
union Parsed[T: Copyable & Deinitable](Copyable):
    case ok(Self.T)
    case error(String)

    def value_or(self, default: Self.T) -> Self.T:
        match self:
            case .ok(value):
                return value.copy()
            case .error(_):
                return default.copy()


def parse_age(text: String) -> Parsed[Int]:
    try:
        var age = Int(text)
        if age < 0:
            return .error("negative age: " + text)
        return .ok(age)
    except:
        return .error("not a number: " + text)


def main():
    for text in ["42", "-3", "forty"]:
        var result = parse_age(text)
        match result:
            case .ok(age):
                print("Age:", age)
            case .error(message):
                print("Error:", message)
        print("Age or 0:", result.value_or(0))
```

```output mojo
Age: 42
Age or 0: 42
Error: negative age: -3
Age or 0: 0
Error: not a number: forty
Age or 0: 0
```

In this example,

1. `Parsed[T: Copyable & Deinitable]` declares the parameter `T` in the same way as `Stack`. Here, `T` must be `Copyable`, because `value_or()` returns a copy.
1. `parse_age()` returns a `Parsed[Int]`. The return type is known, so `return .ok(age)` and `return .error(...)` use the short form.
1. The caller decides how to handle the two cases. It can match them one by one, or call `value_or()` to fall back to a default.

In Python, you would usually raise an exception instead, and the caller would catch it. In Mojo, you can use either way (see Chapter [Error handling and raises](../basic/errors)). A union is handy when a failure is a normal result, e.g., a wrong input from the user, and you want the caller to deal with it on the spot.

::: warning The parameter of a generic union must be `Deinitable`

You may think that `T: Copyable` is enough for `Parsed`. However, a union must be able to destroy its old payload when you replace the case, so the type of every payload must be `Deinitable`. If you leave it out, i.e., `union Parsed[T: Copyable](Copyable):`, Mojo gives the error `case 'ok' has non-'Deinitable' payload type 'T'`. See the file `src/advanced/generic/generic_union_without_deinitable.mojo`.

:::

## Conditions on types

In Chapter [Compile-time programming](../advanced/comptime.md), we used `comptime if`, `comptime match`, and `where` with values, e.g., numbers and `DType`s. Now that a type can be a parameter, we can use these tools with types as well. The function `conforms_to(T, Trait)` returns `True` at compile time if the type `T` conforms to the trait `Trait`.

Let's go back to our animals. This time, we have a `Cat` that conforms to both `Animal` and `Measurable`, and a `Fish` that conforms only to `Animal`. We want one function `who_says_what()` that works for both and prints the mysterious number only when there is one. This is not possible with what we have learned so far. With `[T: Animal]`, the compiler refuses `animal.length()`. With `[T: Animal & Measurable]`, as in Section [Use multiple traits for one type in functions](#use-multiple-traits-for-one-type-in-functions), the compiler refuses `Fish`. We will also write a function `kind_of()` that names the type with `comptime match`, and a new `mysterious_number()` that uses `where`.

```mojo
# src/advanced/generic/conditions_on_types.mojo
trait Animal:
    def get_name(self) -> String:
        ...

    def speech(self) raises -> String:
        ...


trait Measurable:
    def length(self) -> Int:
        ...


struct Cat(Animal, Measurable):
    var name: String
    var food: String

    def __init__(out self, name: String, food: String):
        self.name = name
        self.food = food

    def get_name(self) -> String:
        return self.name

    def speech(self) raises -> String:
        return String("Meow! I love {}.").format(self.food)

    def length(self) -> Int:
        return self.name.byte_length()


struct Fish(Animal):
    var name: String

    def __init__(out self, name: String):
        self.name = name

    def get_name(self) -> String:
        return self.name

    def speech(self) raises -> String:
        return String("...")


def who_says_what[T: Animal](animal: T) raises:
    print(animal.get_name(), "says:", animal.speech())
    comptime if conforms_to(T, Measurable):
        print("The mysterious number of me is:", animal.length())
    else:
        print("I do not have a mysterious number.")


def kind_of[T: Animal]() -> String:
    comptime match T:
        case == Cat:
            return "a cat"
        case == Fish:
            return "a fish"
        case _:
            return "an unknown animal"


def mysterious_number[U: AnyType](animal: U) where conforms_to(U, Measurable):
    print("The mysterious number of me is:", animal.length())


def main() raises:
    var saku = Cat("Saku", "chicken")
    var nemo = Fish("Nemo")
    who_says_what(saku)
    who_says_what(nemo)
    print(saku.get_name(), "is", kind_of[Cat]())
    print(nemo.get_name(), "is", kind_of[Fish]())
    mysterious_number(saku)
```

```output mojo
Saku says: Meow! I love chicken.
The mysterious number of me is: 4
Nemo says: ...
I do not have a mysterious number.
Saku is a cat
Nemo is a fish
The mysterious number of me is: 4
```

In this example:

1. In `who_says_what()`, the type `T` is only required to conform to `Animal`. The `comptime if conforms_to(T, Measurable)` statement checks the type at compile time. Inside the taken branch, the compiler knows that `T` is also `Measurable`, so you can call `animal.length()`. For `Fish`, this branch is removed.
1. In `kind_of()`, `comptime match T` compares the type `T` with other types. `case == Cat` means "if `T` is exactly `Cat`".
1. In `mysterious_number()`, the type `U` can be any type, but the `where` clause requires it to conform to `Measurable`. If you call `mysterious_number(nemo)`, you get `error: invalid call to 'mysterious_number': violated constraint`, together with the note `expected 'conforms_to(U, Measurable)'`.

For one trait, `where conforms_to(U, Measurable)` has the same effect as `[U: Measurable]`, and the latter is shorter. The `where` form is useful when you want to combine a condition on a type with other conditions, e.g., on a value parameter, in one place:

```mojo
def show[T: AnyType, n: Int](x: T) where conforms_to(T, Writable) and n > 0:
    comptime for _i in range(n):
        print(x)
```

::: info Checking types - Mojo vs Python

In Python, you check a type with `isinstance()` or `hasattr()`, and the check happens at runtime, every time the code runs. In Mojo, `conforms_to()` is evaluated by the compiler. The branch that is not taken does not exist in the executable, so the check costs nothing at runtime.

:::

## Default implementation of methods in traits

In the examples above, we defined the methods in the traits without providing any implementation, but just using `...` as a placeholder:

```mojo
trait Animal:
    def get_name(self) -> String:
        ...
```

Later, we implemented these methods in each struct that conforms to the trait:

```mojo
struct Cat(Animal, Measurable):
    # Some code omitted for brevity
    def get_name(self) -> String:
        return self.name
    # Some code omitted for brevity

struct Bird(Animal, Measurable):
    # Some code omitted for brevity
    def get_name(self) -> String:
        return self.name
    # Some code omitted for brevity

struct Human(Animal, Measurable):
    # Some code omitted for brevity
    def get_name(self) -> String:
        return self.name
    # Some code omitted for brevity
```

You may notice that the implementation of the `get_name()` method is identical in all structs. It is a bit redundant to write the same code again and again. Luckily, Mojo allows you to provide a **default implementation** for methods in traits. This means that you can define the method in the trait (already) with a concrete implementation, and the types that conform to the trait can choose to use the default implementation or override it with their own implementation.

To demonstrate, let's amend the previous example with a new trait `Talkative` that has a method `greet()` with a default implementation:

```mojo
# src/advanced/generic/default_implementation_of_methods.mojo
trait Talkative:
    def greet(self) -> None:
        print("Hello!")


struct Cat(Talkative):
    var name: String
    var food: String

    def __init__(out self, name: String, food: String):
        self.name = name
        self.food = food


struct Bird(Talkative):
    var name: String
    var food: String

    def __init__(out self, name: String, food: String):
        self.name = name
        self.food = food

    def greet(self) -> None:
        print("Hello! Bugu, bugu, bugu, bugu, bugu!")


struct Human(Talkative):
    var name: String
    var food: String

    def __init__(out self, name: String, food: String):
        self.name = name
        self.food = food

    def greet(self) -> None:
        print(
            "Hello! I am {}, I am a talkative person. I can say more than just"
            " hello and I love talking about food and weather. My favorite food"
            " is {}, a pan-fried baozi which is popular in Shanghai and Suzhou."
            .format(self.name, self.food)
        )


def main():
    var saku = Cat("Saku", "chicken")
    var bili = Bird("Bili", "worms")
    var yuhao = Human(
        "Yuhao",
        "生煎包 (sanci moedeu)",
    )

    saku.greet()
    bili.greet()
    yuhao.greet()
```

```output mojo
Hello!
Hello! Bugu, bugu, bugu, bugu, bugu!
Hello! I am Yuhao, I am a talkative person. I can say more than just hello and I love talking about food and weather. My favorite food is 生煎包 (sanci moedeu), a pan-fried baozi which is popular in Shanghai and Suzhou.
```

Let's analyze the code above carefully.

1. We define a trait `Talkative` with a method `greet()` that has a default
   implementation. The default implementation simply prints "Hello!".
1. We define a struct `Cat` that conforms to the `Talkative` trait but
   **does not** provide its own implementation of the `greet()` method. Thus,
   when we call `saku.greet()`, it uses the default implementation from the
   `Talkative` trait and simply prints "Hello!".
1. We define a struct `Bird` that conforms to the `Talkative` trait and
   **overrides** the default implementation of the `greet()` method with its own
   implementation. Thus, when we call `bili.greet()`, it uses the implementation
   from the `Bird` struct and prints "Hello! Bugu, bugu, bugu, bugu, bugu!".
1. We define a struct `Human` that conforms to the `Talkative` trait and **overrides** the default implementation of the `greet()` method with its own implementation. This time, the `greet()` method prints a more detailed greeting message that includes both the `name` field and the `food` field of the human type. Thus, when we call `yuhao.greet()`, it uses the implementation from the `Human` struct and prints the detailed greeting message.

---

This feature is straightforward but powerful. You have already used it in Section [Copy and compare structs](../basic/structs#copy-and-compare-structs) of Chapter Structs. Now you can see why it works: many built-in traits of Mojo come with default implementations. When you write your own structs, for some common functionalities, e.g., life cycle management, copy and move operations, etc., you can just declare the corresponding built-in traits in the parentheses after the struct name. Then Mojo will automatically provide the default implementation for you. See the following example:

::: code-group

```mojo
# src/advanced/generic/default_implementation_of_builtin_traits.mojo
struct Pixel(Copyable, Equatable, Writable):
    var x: Int
    var y: Int

    def __init__(out self, x: Int, y: Int):
        self.x = x
        self.y = y


def main():
    var point1 = Pixel(212, 149)
    var point2 = point1.copy()
    print(point1)
    print(point1 == point2)
    print(point1 != Pixel(-12, 391))
```

```output mojo
Pixel(x=212, y=149)
True
True
```

:::

The struct `Pixel` defines no method except `__init__()`. However, we can copy it with `copy()` because it conforms to `Copyable`, compare it with `==` and `!=` because it conforms to `Equatable`, and print it because it conforms to `Writable`. The default implementations of `Equatable` and `Writable` (as well as those of `Hashable` and `Defaultable`) use **reflection**: the compiler goes through the fields of the struct one by one, and compares them or writes them out. If you want a different behavior, you can override the method, as we will do in Section [Dunder methods and built-in functions](#dunder-methods-and-built-in-functions).

::: tip Default methods before Mojo v0.25.6

Before Mojo v0.25.6 (2025-09-22), default methods in traits were not supported. Thus, you had to implement all the methods defined in a trait in each struct that conforms to the trait, even if the implementation was identical.

This change significantly reduces the amount of boilerplate code you need to write, especially when many types share the same implementation for certain methods. It also improves code maintainability and has some spirit of "inheritance". You may think that the trait is like a **base class**, and the structs that conform to the trait are like **derived classes**. However, the analogy holds only for methods: a trait has no fields, and you cannot use it as the type of a variable. In Python, the closer counterpart is an abstract base class (`abc.ABC`), which can also provide default methods.

:::

## Generic in Python and in Mojo

As a Pythonista, you may have heard about a concept called "**duck typing**", which means that:

It is the methods that an object owns that determine whether it is of a certain type, but not how the object is defined in the `class` block or whether several objects are inherited from the same parent.

For example, if an object has a method `eat()`, a method `walk()`, a method `speak()`, and a method `think()`, then it is considered to be of the type "human", even though it is not defined in a class called `Human`. If the `len()` function can be applied to several objects (because they all define `__len__()`), then these objects all belong to the same type "sized", even though they do not belong to the same class or inherit from the same parent class.

You may still use the idea of duck typing in Mojo, but replace it with **traits**: if several types implement the same methods, they can conform to the same trait. You can use the trait to write generic functions that can operate on all these types.

If you have used `typing.Protocol` in Python, a trait is similar to a protocol. However, there are three differences. First, a Python class matches a protocol as long as it has the methods, while a Mojo struct must declare the trait explicitly. Second, Python checks the protocol only with a type checker such as mypy, while Mojo checks the trait at compile time, and the program does not compile if a type does not conform. Third, a Python protocol can be used directly as the type of an argument, while a Mojo trait cannot. If you write `def who_says_what(animal: Animal)`, the compiler reports a confusing error that mentions `AnyTrait[Animal]`. Write `[T: Animal](animal: T)` or `animal: Some[Animal]` instead.

Since Python 3.12, you can even write a generic function in Python with almost the same syntax as in Mojo: `def who_says_what[T: Animal](animal: T)` (PEP 695). However, Python ignores the bound `Animal` at run time, and only a type checker such as mypy checks it, while the Mojo compiler enforces it.

## Built-in traits in Mojo

Mojo provides quite a lot of built-in traits that you can use in your code. Sometimes, you may not even be aware that you are using them. For example, many dunder methods, such as `__abs__()`, `__len__()`, and `__lt__()`, are actually required by built-in traits. Some non-dunder methods, such as `write_to()`, are also required by built-in traits.

Let's look at one of these built-in traits, `Absable`, which is used to take the
absolute value of a number. Types that conform to the `Absable` trait can be
used with the built-in function `abs()` to get the absolute value of the number.
See the following example:

```mojo
# src/advanced/generic/absable_trait.mojo
def main():
    var a = -1
    var b = -0.5
    print(abs(a))
    print(abs(b))
```

```output mojo
1
0.5
```

The Mojo developers cannot write a separate `abs()` function for every type of number, such as `Int`, `Float64`, complex numbers, etc. It is not practical and not extensible. Instead, Mojo does the following internally:

First, it provides a built-in trait called `Absable`, which requires the type to implement the dunder method `__abs__()` that returns the absolute value (or magnitude, distance from zero) of the number. A simple illustration of the `Absable` trait is as follows:

```mojo
# Mojo v1.3.0 standard library
# Mojo/stdlib/std/math/math.mojo
# Some code omitted for brevity
trait Absable:
    def __abs__(self) -> Self:
        ...
```

Then, it provides a built-in function `abs()` that takes any type that conforms to the `Absable` trait and calls the `__abs__()` method to get the absolute value. A simple illustration of the `abs()` function is as follows:

```mojo
# Mojo v1.3.0 standard library
# Mojo/stdlib/std/math/math.mojo
# Some code omitted for brevity
def abs[T: Absable](value: T) -> T:
    return value.__abs__()
```

Finally, it defines the dunder method `__abs__()` in each type that supports a model of absolute value. For example, `Int` is an alias of `Scalar[DType.int]` (see Chapter [Data types - basic](../basic/types.md)), and the `SIMD` type conforms to the `Absable` trait as follows:

```mojo
# Mojo v1.3.0 standard library
# Mojo/stdlib/std/simd.mojo
# Some code omitted for brevity
struct SIMD[dtype: DType, length: SIMDLength](
    Absable,
    ...
):
    def __abs__(self) -> Self:
        return Self(mlir_value=__mlir_op.`pop.abs`(self._mlir_value))
```

Do not worry about the body of `__abs__()`. It calls a low-level operation of the compiler, `pop.abs`, which computes the absolute value of each element.

If a type does not conform to the `Absable` trait, it cannot be used with the `abs()` function. For example, if we try to take the absolute value of a string,
we will get a compilation error:

```mojo
def main():
    var c = String("Hello, Mojo!")
    print(abs(c))
```

```console
error: invalid call to 'abs': value passed to 'value' cannot be converted from 'String' to 'T', argument type 'String' does not conform to trait 'Absable'
    print(abs(c))
          ~~~ ^
```

::: tip Dunders in Python

You may be familiar with these dunder methods and built-in functions. You may also have once defined these dunders to allow other users to apply the built-in functions to your custom types. Yes, your knowledge of Python's dunder methods and built-in functions can be directly applied to Mojo, and the coding style is very close. There are two differences. First, Mojo will do some checks on the types and traits during compile time, while Python checks the methods at run time. Second, for a built-in function, Mojo also asks you to name the trait after the struct name, e.g., `struct Vector(Sized)`.

This is another reason why Mojo is so Pythonic.

:::

## Dunder methods and built-in functions

The examples above show that you can utilize the built-in functions on your own types by defining dunder methods. The dunder methods are entry points for universal built-in functions, which are provided by Mojo, to work on your custom types. This feature is very powerful, as it allows users to use their familiar built-in functions on any new types of values they encounter.

For example, you see a variable `v` of the `Vector` type. Even though you have never learned about the details of the `Vector` type, you can still, naturally, use the built-in functions like `print(v)` to display it on your screen, `len(v)` to get the number of items, and `for i in v:` to iterate over the items in the vector.

On the other hand, if you want the other users to access your custom type with the built-in functions, you need to declare the corresponding built-in traits and implement their methods. For example, if you want others to use the `len()` function to get the length of your type, you need to put the built-in trait `Sized` in the parentheses after the struct name and implement its method `__len__()`. If you only define `__len__()` without declaring `Sized`, calling `len()` on your type fails with `no matching function in call to 'len'`. The same applies to other built-in functions, such as `String()`, `repr()`, `Int()`, and `Float64()`. To emphasize,

**To use a built-in function on your struct, declare the matching built-in trait after the struct name and define the method it requires (unless the trait provides a default implementation).**

You may remember that we have already discussed this topic in Section [Basic methods](../basic/structs.md#basic-methods) of Chapter [Structs](../basic/structs.md). But let's rewind a bit and take a look at another example.

In the following example, we define a custom type `Pixel` that represents a pixel in a 2D space with `x` and `y` coordinates. In order to display the pixel in a human-readable format, we want to (1) define the string representation of the pixel, (2) call the built-in `String()` constructor to convert the pixel to its string representation, and (3) print the string representation of the pixel.

To use the `String()` constructor on a custom type, the type must conform to the `Writable` trait, which requires the method `write_to(self, mut writer: Some[Writer])`. The `String()` constructor and the `print()` function both use this method to obtain a textual representation of the object. As we saw in Section [Default implementation of methods in traits](#default-implementation-of-methods-in-traits), the default implementation would print `Pixel(x=212, y=149)`. Here, we override it to print `Pixel(212, 149)`. The code is as follows:

```mojo
struct Pixel(Writable):
    var x: Int
    var y: Int

    def __init__(out self, x: Int, y: Int):
        self.x = x
        self.y = y

    def write_to(self, mut writer: Some[Writer]):
        writer.write("Pixel(", self.x, ", ", self.y, ")")


def main():
    var point1 = Pixel(212, 149)
    var point2 = Pixel(-12, 391)
    print(String(point1))
    print(String(point2))
```

```output mojo
Pixel(212, 149)
Pixel(-12, 391)
```

In the code, the `write_to()` method writes a textual representation of the pixel into the given writer. When we use `String(point1)` and `String(point2)`, the `String()` constructor will automatically call `write_to()` to assemble the string, and `print()` then prints it to the console.

::: warning `__str__()` and `__repr__()` - Mojo vs Python

If you come from Python, note that Mojo has no `__str__()` or `__repr__()`. Earlier versions of Mojo provided the `Stringable` trait (with `__str__()`) and
the `Representable` trait (with `__repr__()`). Both traits have been removed in
Mojo v1.0.0b1. Use the `Writable` trait with `write_to()` for printing and string conversion, and with `write_repr_to()` for the built-in function `repr()`.

:::

Below is a summary of the most common methods, the built-in traits that require them, and the built-in functions they enable.

| Method                              | Built-in trait | Built-in function     | Description                                                                    |
| ----------------------------------- | -------------- | --------------------- | ------------------------------------------------------------------------------ |
| `write_to()`                        | `Writable`     | `print()`, `String()` | Write the object to a writer instance to enable printing and string conversion |
| `write_repr_to()`                   | `Writable`     | `repr()`              | Write the object to a writer instance to enable the built-in function `repr()` |
| `__len__()`                         | `Sized`        | `len()`               | Length of the object                                                           |
| `__abs__()`                         | `Absable`      | `abs()`               | Absolute value of the object                                                   |
| `__int__()`                         | `Intable`      | `Int()`               | Convert the object to an integer with the constructor                          |
| `__float__()`                       | `Floatable`    | `Float64()`           | Convert the object to a floating-point number with the constructor             |
| `__bool__()`                        | `Boolable`     | `Bool()`              | Convert the object to a boolean value with the constructor                     |
| `__round__()`, `__round__(ndigits)` | `Roundable`    | `round()`             | Round the object (both overloads are required)                                 |
| `__hash__()`                        | `Hashable`     | `hash()`              | Hash value of the object                                                       |
| `__init__(out self)`                | `Defaultable`  | `T()`                 | Create the object with default values                                          |

Note that a `for` loop only needs the methods `__iter__()` and `__next__()`, as we saw in Chapter [Structs - iterators and context managers](../basic/iteration). If you also want to use `enumerate()` on your struct, you have to declare the trait `Iterable`, which asks for more than a method. We do not cover it here. If your struct has a list, it is easier to use `enumerate()` on the list.

## Dunder methods and operator overloading

Not only are the behaviors of built-in functions impacted by the dunder methods, but also the behaviors of operators. However, **not all dunder methods that overload operators belong to a trait**. We will summarize this at the end of this section.

For example, we want to add two `Pixel` objects together using our own rules, let's say, the sum of two pixels being the summed squares of each coordinate:

$$
(x_1, y_1) + (x_2, y_2) = (x_1^2 + x_2^2, y_1^2 + y_2^2)
$$

We can do this by defining a method, e.g., `pixel1.add(pixel2)`. But it is not very intuitive.

A more intuitive way is to use the `+` operator to add two `Pixel` objects together. However, Mojo won't do this automatically for you. You need to define the behavior of the `+` operator for the `Pixel` type yourself. This is called **operator overloading**.

You may remember that we have already discussed this topic in Section [Arithmetic operators](../basic/structs.md#arithmetic-operators) of Chapter [Structs](../basic/structs.md). Let's quickly recap it here.

To overload an operator, you need to define the corresponding dunder method in your type. For the `+` operator, the dunder method is `__add__()`. When you use the `+` operator on two `Pixel` objects, Mojo will automatically call the `__add__()` method of the first `Pixel` object and pass the second `Pixel` object as an argument. That is to say, the following transformation will happen:

```text
pixel1 + pixel2 -> pixel1.__add__(pixel2)
```

Let's try to implement this and update the `Pixel` type in `src/advanced/generic/pixel.mojo`:

```mojo
# src/advanced/generic/pixel.mojo


struct Pixel(Writable):
    var x: Int
    var y: Int

    def __init__(out self, x: Int, y: Int):
        self.x = x
        self.y = y

    def write_to(self, mut writer: Some[Writer]):
        writer.write("Pixel(", self.x, ", ", self.y, ")")

    def __add__(self, other: Pixel) -> Pixel:
        return Pixel(self.x**2 + other.x**2, self.y**2 + other.y**2)


def main():
    var point1 = Pixel(212, 149)
    var point2 = Pixel(-12, 391)
    print(String(point1))
    print(String(point2))

    var point3 = point1 + point2  # point1.__add__(point2)
    print(String(point3))
```

```output mojo
Pixel(212, 149)
Pixel(-12, 391)
Pixel(45088, 175082)
```

Below is a table summarizing the most common dunder methods, the operators they overload, and the built-in traits that require them.

| Dunder method                              | Built-in trait | Built-in operator | Description                        |
| ------------------------------------------ | -------------- | ----------------- | ---------------------------------- |
| `__add__()`                                |                | `+`               | Addition                           |
| `__sub__()`                                |                | `-`               | Subtraction                        |
| `__mul__()`                                |                | `*`               | Multiplication                     |
| `__truediv__()`                            |                | `/`               | Division                           |
| `__floordiv__()`                           |                | `//`              | Floor division                     |
| `__mod__()`                                |                | `%`               | Modulus                            |
| `__pow__()`                                |                | `**`              | Power                              |
| `__gt__()`                                 | `Comparable`   | `>`               | Greater than                       |
| `__ge__()`                                 | `Comparable`   | `>=`              | Greater than or equal to           |
| `__lt__()`                                 | `Comparable`   | `<`               | Less than                          |
| `__le__()`                                 | `Comparable`   | `<=`              | Less than or equal to              |
| `__eq__()`                                 | `Equatable`    | `==`              | Equal                              |
| `__ne__()`                                 | `Equatable`    | `!=`              | Not equal                          |
| `__getitem__()`                            |                | `a[]`             | Indexing and slicing               |
| `__setitem__()`                            |                | `a[] = b`         | Assignment by index or slice       |
| `__init__(out self, *, copy: Self)`        | `Copyable`     | `y = x.copy()`    | Copy the value to another variable |
| `__init__(out self, *, deinit move: Self)` | `Movable`      | `y = x^`          | Move the value to another variable |

An operator works as soon as you define its dunder method, even if your struct does not declare the trait. The trait only matters when your type is passed to generic code. For example, `<` works with `__lt__()` alone, but the built-in function `sort()` can sort a list of your type without a comparison function only if the type conforms to `Comparable`. The exception is `!=`: if your struct defines only `__eq__()`, then `==` works but `!=` does not, because the default `__ne__()` comes from the `Equatable` trait.

Note that `y = x` copies the value only if the type conforms to the `ImplicitlyCopyable` trait. For a type that is only `Copyable`, you have to write `y = x.copy()`.

## Exercises

Do not worry if you have to read some sections of this chapter twice. For these two exercises, you only need the main idea.

::: tip Exercise: the largest element

You have met the function `largest()` twice: for integers in Chapter [Functions](../basic/functions#exercises), and for expenses in Chapter [Modules and packages](../basic/packages#exercises). Now write it once, for a list of any type that can be compared. Try it with integers, floating-point numbers, and strings. If the list is empty, it raises an error.

Start with `[T: Comparable]`. The compiler will say that `T` does not conform to `ImplicitlyCopyable`. Can you ask for less than that?

:::

::: details Answer

```mojo
# src/advanced/generic/largest_exercise.mojo
def largest[T: Comparable & Copyable](items: List[T]) raises -> T:
    if len(items) == 0:
        raise Error("The list is empty")
    var best = 0
    for i in range(1, len(items)):
        if items[i] > items[best]:
            best = i
    return items[best].copy()


def main() raises:
    print(largest([3, 9, 4]))
    print(largest([2.5, 0.5]))
    var fruits: List[String] = ["pear", "plum", "apple"]
    print(largest(fruits))
```

```output mojo
9
2.5
plum
```

We keep the position of the largest item, and copy the item only once, at the end. With `.copy()`, the trait `Copyable` is enough. `ImplicitlyCopyable` also works for the three lists in `main()`, but then the function refuses all types that are only `Copyable`.

Did you keep the largest item itself in a variable, e.g., `var best = items[0].copy()`? This is also correct, but then `T` must be `Deinitable`, too, because the old item is destroyed each time you find a larger one.

Note that a list of `Expense` does not work yet, because Mojo does not know how to compare two expenses. If you add `Comparable` to the struct and define `__lt__()`, which compares the amounts, `largest()` accepts this list as well.

:::

::: tip Exercise: peek

Add a method `peek()` to the struct `Stack` in Section [Define a generic struct](#define-a-generic-struct). It returns a copy of the top item and leaves the item in the stack. If the stack is empty, it raises an error. Which trait does `T` need now, and why did `pop()` not need it?

Note that a Mojo list has no negative indices, so you cannot write `self._items[-1]`.

:::

::: details Answer

`T` must also be `Copyable`. `pop()` moves the item out of the list, so there is still only one item. `peek()` leaves it there, so the caller needs a copy. (`Copyable` already includes `Movable`, so you can replace one by the other.)

```mojo
# src/advanced/generic/peek_exercise.mojo
struct Stack[T: Copyable & Deinitable](Sized):
    var _items: List[Self.T]

    def __init__(out self):
        self._items = []

    def push(mut self, var item: Self.T):
        self._items.append(item^)

    def pop(mut self) raises -> Self.T:
        if len(self._items) == 0:
            raise Error("The stack is empty")
        return self._items.pop()

    def peek(self) raises -> Self.T:
        if len(self._items) == 0:
            raise Error("The stack is empty")
        return self._items[len(self._items) - 1].copy()

    def __len__(self) -> Int:
        return len(self._items)


def main() raises:
    var history = Stack[String]()
    history.push("home")
    history.push("news")
    print(history.peek(), len(history))
    print(history.pop(), len(history))
    print(history.peek(), len(history))
```

```output mojo
news 2
news 1
home 1
```

Now, however, the whole stack refuses items that cannot be copied, although only `peek()` copies them. With `where` from Section [Conditions on types](#conditions-on-types), you can keep `T: Movable & Deinitable` for the struct and put the condition on this method alone:

```mojo norun nocheck
    def peek(self) raises -> Self.T where conforms_to(Self.T, Copyable):
```

:::
