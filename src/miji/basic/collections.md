---
description: "Dictionaries, sets, and tuples in Mojo, compared with Python: create, read, loop, count words, group values, sort by value, unpack, and return several values."
title: "Dictionaries, sets, and tuples in Mojo"
---

# Data types - dict, set, tuple

> If one seeks me in forms, if one seeks me in sounds, he practices a deviant way, and cannot see the Tathagata.  
> 若以色見我，以音聲求我，是人行邪道，不能見如來。  
> -- *Jin-Gang Jing 金剛經 (The Diamond Sutra)*, translated by the Buddhist Text Translation Society

In Chapter [Data types - composite](../basic/composite), we met lists and arrays, which keep their elements in a row and number them from `0`. This is not always what we need. Sometimes we want to look up a value by a name instead of a number, to know whether we have already seen something, or to keep a few values of different types together. Python has `dict`, `set`, and `tuple` for these jobs, and Mojo has `Dict`, `Set`, and `Tuple`. If you use them in Python every day, you will soon feel at home in this chapter.

The following table helps you to choose:

| You want to                                             | Python  | Mojo                 | Example in Mojo                                |
| ------------------------------------------------------- | ------- | -------------------- | ---------------------------------------------- |
| keep many values of one type in order                   | `list`  | `List[Int]`          | `var lst: List[Int] = [3, 1, 2]`               |
| look up a value by its key                              | `dict`  | `Dict[String, Int]`  | `var prices: Dict[String, Int] = {"apple": 3}` |
| keep every value only once, and ask whether it is there | `set`   | `Set[Int]`           | `var seen: Set[Int] = {1, 2}`                  |
| keep a few values together, also of different types     | `tuple` | `Tuple[String, Int]` | `var person = ("Ada", 36)`                     |

This chapter covers the following topics:

- Construct a dictionary, and read and write its values
- What happens if a key is missing
- Count words and group values with a dictionary
- Iterate over a dictionary, and remove keys from it
- Why a dictionary finds a key so fast, and what can be a key
- Sets
- Construct, index, and unpack a tuple
- Return several values from a function
- Lists of tuples, and sorting a dictionary by its values
- Exercises

## Dictionaries

A `Dict` (dictionary) is a mutable, variable-length composite data type that is used to store a collection of key-value pairs. You can think of it as a real-world dictionary, where each key is a word and each value is the definition of that word. You can use the word (key) to look up the definition (value) in the dictionary. In a real-world dictionary, the words are unique, and each word has only one definition. Similarly, in a `Dict`, the keys are unique, and each key has only one value associated with it.

Mojo's `Dict` type is similar to Python's `dict` type, Rust's `HashMap` type, C#'s `Dictionary` type, or C++'s `std::unordered_map` type. Compared to Python's `dict`, all keys in a Mojo `Dict` must be **of the same type**, and so must all values. As in Python, a dictionary remembers the order in which the keys were added.

The good news is that most things work as in Python. The following table lists the differences that you should know:

| Functionality                                    | Mojo `Dict`                                                  | Python `dict`                          |
| ------------------------------------------------ | ------------------------------------------------------------ | -------------------------------------- |
| Types                                            | One type for all keys, one for all values                    | Any types                              |
| Read a missing key                               | Raises an error, and the compiler asks for `raises` or `try` | Raises a `KeyError`                    |
| Iterate over `items()`                           | Gives entries: `entry.key` and `entry.value`                 | Gives tuples: `for key, value in ...`  |
| Remove a key                                     | `_ = d.pop(key)`                                             | `del d[key]` or `d.pop(key)`           |
| `b = a`                                          | Does not compile, write `a.copy()` or `a^`                   | `b` is another name of the same object |
| Add or remove keys in a loop over the dictionary | Not always detected                                          | Usually raises a `RuntimeError`        |

### Construct a dictionary

You write a dictionary with curly brackets, just as in Python. Let's use one for the prices in a fruit shop:

::: code-group

```mojo
# src/basic/collections/dict_basics.mojo
def main() raises:
    var prices: Dict[String, Int] = {"apple": 3, "banana": 2}
    prices["cherry"] = 10  # Add a new key
    prices["apple"] = 4  # Change the value of an existing key
    print(prices)
    print("An apple costs", prices["apple"])
    print("Number of keys:", len(prices))
    print("banana" in prices, "durian" in prices)
```

```output mojo
{apple: 4, banana: 2, cherry: 10}
An apple costs 4
Number of keys: 3
True False
```

```python
# src/basic/collections/dict_basics.py
def main():
    prices: dict[str, int] = {"apple": 3, "banana": 2}
    prices["cherry"] = 10  # Add a new key
    prices["apple"] = 4  # Change the value of an existing key
    print(prices)
    print("An apple costs", prices["apple"])
    print("Number of keys:", len(prices))
    print("banana" in prices, "durian" in prices)


main()
```

```output python
{'apple': 4, 'banana': 2, 'cherry': 10}
An apple costs 4
Number of keys: 3
True False
```

:::

In this example:

1. The type `Dict[String, Int]` says that the keys are strings and the values are integers. If the dictionary is not empty, you can leave the type out: `var prices = {"apple": 3, "banana": 2}` is also a `Dict[String, Int]`. For an empty dictionary, Mojo cannot guess the type, so you have to write it, e.g., `var prices: Dict[String, Int] = {}`.
1. `prices["cherry"] = 10` adds a new key, and `prices["apple"] = 4` changes the value of a key that already exists.
1. To add all pairs of another dictionary, write `prices.update(other)`. As in Python, the value of `other` is used if a key is in both.
1. `len()` gives the number of keys, and `in` tells you whether a key is there.
1. The function `main()` is marked with `raises`, because reading `prices["apple"]` can raise an error. We will look at this in Section [A missing key](#a-missing-key).

::: warning Values of different types - Mojo vs Python

In Python, a dictionary is often used as a small record, for example, `{"name": "Ada", "age": 36}`. In Mojo, this does not compile, because one value is a string and the other one is an integer. Use a [tuple](#tuples) for a few values that belong together, or a [struct](../basic/structs) if you want to give them names.

:::

As with lists, a dictionary is not copied by `=`. In Python, `other = prices` gives the same dictionary a second name, while `var other = prices` does not compile in Mojo. Write `prices.copy()` if you want an independent copy, or `prices^` if you want to hand the dictionary over. The reasons are the same as for lists (see Chapter [Copy and move](../basic/copy)).

### A missing key

What happens if you ask for the price of a durian, but the shop does not sell any, perhaps out of consideration for the neighbors? Python raises a `KeyError` when the line runs. Mojo raises an error, too, and the compiler wants you to be prepared for it. Recall that a function that may raise an error has to say so with the keyword `raises`. If it does not, you get an error message, **even if you have just checked that the key is there**:

```mojo fails
# src/basic/collections/dict_missing_key_errors.mojo
# This code will not compile
def main():
    var prices: Dict[String, Int] = {"apple": 3, "banana": 2}
    if "apple" in prices:
        print(prices["apple"])
```

```console
error: cannot call function that may raise in a context that cannot raise
        print(prices["apple"])
              ~~~~~~^~~~~~~~~
```

The compiler does not conclude from `if "apple" in prices:` that the next line is safe. The same is true for `prices["apple"] += 1`, because it first has to read the old value. Writing a value with `prices["apple"] = 4` never raises an error.

This may look a little overcautious, but there are three easy ways to satisfy the compiler:

1. Use `get()` with a second argument, the value that you want to get if the key is missing. It never raises an error.
1. Put the code into a `try` block.
1. Mark the function with `raises`, as we did in the first example. If a key is missing, the error goes to the caller of the function. If nobody catches it, the program stops.

The first two ways look like this:

```mojo
# src/basic/collections/dict_missing_key.mojo
def main():
    var prices: Dict[String, Int] = {"apple": 3, "banana": 2}
    print(prices.get("apple", 0))
    print(prices.get("durian", 0))

    try:
        print(prices["durian"])
    except:
        print("We do not sell durians.")
```

```output mojo
3
0
We do not sell durians.
```

In many cases, `get()` with a second argument is the simplest way. We will discuss `try` and `raises` in Chapter [Error handling and raises](../basic/errors).

If you call `get()` with only one argument, Python returns `None` for a missing key. In Mojo, you get an `Optional`, which you can think of as a box that contains either a value or nothing. You look into the box with `if`, and you take the value out with `value()`:

::: code-group

```mojo
# src/basic/collections/dict_get_optional.mojo
def main():
    var prices: Dict[String, Int] = {"apple": 3, "water": 0}
    for name in ["apple", "water", "durian"]:
        var price = prices.get(name)
        if price:
            print(name, "costs", price.value())
        else:
            print("We do not sell", name)
```

```output mojo
apple costs 3
water costs 0
We do not sell durian
```

```python
# src/basic/collections/dict_get_optional.py
def main():
    prices = {"apple": 3, "water": 0}
    for name in ["apple", "water", "durian"]:
        price = prices.get(name)
        if price is not None:
            print(name, "costs", price)
        else:
            print("We do not sell", name)


main()
```

```output python
apple costs 3
water costs 0
We do not sell durian
```

:::

Note that the water is free, but `if price:` is still true, because the box is not empty. Always look into the box first: if it is empty, `value()` stops the whole program. This is enough to work with `get()`. You will learn more about such boxes in Section [Optional values](../basic/matching#optional-values) of Chapter Pattern matching.

### Count words

A typical job of a dictionary is to count things. The following program counts how often each word appears in a list:

::: code-group

```mojo
# src/basic/collections/count_words.mojo
def main():
    var words: List[String] = ["the", "cat", "and", "the", "dog"]
    var counts: Dict[String, Int] = {}
    for word in words:
        counts[word] = counts.get(word, 0) + 1
    print(counts)
```

```output mojo
{the: 2, cat: 1, and: 1, dog: 1}
```

```python
# src/basic/collections/count_words.py
def main():
    words = ["the", "cat", "and", "the", "dog"]
    counts: dict[str, int] = {}
    for word in words:
        counts[word] = counts.get(word, 0) + 1
    print(counts)


main()
```

```output python
{'the': 2, 'cat': 1, 'and': 1, 'dog': 1}
```

:::

As a Pythonista, you may find this program very familiar. Actually, the loop is **completely identical** in the two languages. For each word, `counts.get(word, 0)` gives the number so far, or `0` if the word is new. Then we add `1` and store the result. Note that `main()` does not need `raises`, because `get()` with a second argument never raises an error.

If the words come from a text, you will probably use `text.split()`. However, there is one difference from Python: `split()` gives you **views** into the text instead of new strings. Recall that a slice of a list is also a [view](../basic/composite#index-or-slice-a-list), which looks into the same memory and copies nothing. Such a view is not a `String`, while our keys are of the type `String`. Thus, we create a `String` from each part:

```mojo
# src/basic/collections/count_words_of_text.mojo
def main():
    var text: String = "the cat and the dog"
    var counts: Dict[String, Int] = {}
    for part in text.split():
        var word = String(part)
        counts[word] = counts.get(word, 0) + 1
    print(counts)
```

```output mojo
{the: 2, cat: 1, and: 1, dog: 1}
```

If you forget `String(part)` and use `part` as the key, you get a long error message that says that the value `cannot be converted`. We will come back to these views in Chapter [Data type - string](../basic/string).

Mojo also has the type `Counter`, which you may know from Python. After `from std.collections import Counter`, `Counter(words)` counts all words of a list at once, and it gives `0` for a word that is not there.

If you want to print the most frequent word first, see Section [Sort a dictionary by its values](#sort-a-dictionary-by-its-values).

### Group values

The second typical job is to sort things into groups. Then the values of the dictionary are lists. In Python, you may use `defaultdict(list)` or `setdefault()` for it. Mojo also has `setdefault()`:

::: code-group

```mojo
# src/basic/collections/group_words.mojo
def main() raises:
    var words: List[String] = ["ant", "cat", "horse", "dog", "mouse"]
    var groups: Dict[Int, List[String]] = {}
    for word in words:
        groups.setdefault(word.byte_length(), []).append(word)
    print(groups)

    groups[3].append("bee")  # Change the list in the dictionary
    var short_words = groups[3].copy()  # Take a copy of the list
    print(short_words)
```

```output mojo
{3: [ant, cat, dog], 5: [horse, mouse]}
[ant, cat, dog, bee]
```

```python
# src/basic/collections/group_words.py
def main():
    words = ["ant", "cat", "horse", "dog", "mouse"]
    groups: dict[int, list[str]] = {}
    for word in words:
        groups.setdefault(len(word), []).append(word)
    print(groups)

    groups[3].append("bee")  # Change the list in the dictionary
    short_words = groups[3].copy()  # Take a copy of the list
    print(short_words)


main()
```

```output python
{3: ['ant', 'cat', 'dog'], 5: ['horse', 'mouse']}
['ant', 'cat', 'dog', 'bee']
```

:::

In this example:

1. We use the length of a word as the key. In Mojo, `len(word)` does not compile for a string, because you have to say what you want to count. `byte_length()` counts bytes, and each of these letters takes one byte (see Chapter [Data type - string](../basic/string)).
1. `groups.setdefault(key, [])` returns the list of this key. If the key is not there yet, it first adds the key with the second argument, here an empty list. Then, `append()` adds the word to this list.
1. `groups[3]` refers to the list **in** the dictionary, so `groups[3].append("bee")` changes this list. If you want to take the list out and store it in a variable, you have to write `.copy()`, because lists are not copied by `=`.
1. If you copy the whole dictionary with `groups.copy()`, Mojo also copies the lists in it. In Python, `groups.copy()` is a shallow copy, so both dictionaries share the same lists.

### Iterate over a dictionary

A `for` loop over a dictionary gives you the keys, just as in Python. If you need the keys and the values, use `items()`:

::: code-group

```mojo
# src/basic/collections/dict_iteration.mojo
def main():
    var prices: Dict[String, Int] = {"apple": 3, "banana": 2}

    for name in prices:
        print(name)

    for entry in prices.items():
        print(entry.key, "costs", entry.value)

    for ref entry in prices.items():
        entry.value += 1
    print(prices)
```

```output mojo
apple
banana
apple costs 3
banana costs 2
{apple: 4, banana: 3}
```

```python
# src/basic/collections/dict_iteration.py
def main():
    prices: dict[str, int] = {"apple": 3, "banana": 2}

    for name in prices:
        print(name)

    for name, price in prices.items():
        print(name, "costs", price)

    for name in prices:
        prices[name] += 1
    print(prices)


main()
```

```output python
apple
banana
apple costs 3
banana costs 2
{'apple': 4, 'banana': 3}
```

:::

The two languages differ in what `items()` gives you. Python gives you tuples, so you can write `for name, price in prices.items()`. Mojo gives you **entries**, and each entry has two fields, `entry.key` and `entry.value`. If you write `for name, price in prices.items()` in Mojo, you will get the error `cannot unpack value ... into 2 values`.

If you want to change the values in the loop, write `ref` before the name, as in the last loop. Recall that without `ref`, the loop variable of a `for` loop is read-only.

If you only need the values, loop over `prices.values()`.

You can also build a new dictionary in one line, which is called **dictionary comprehension**. For example, `{entry.key: entry.value * 2 for entry in prices.items()}` is a dictionary in which everything costs twice as much.

### Remove a key

Mojo has no `del` statement for dictionaries. Instead, you can use `pop()`, which removes the key and returns its value. If you do not need the value, you can assign it to `_`, for example, `_ = prices.pop("apple")`. Note that `pop(key)` raises an error if the key is missing, while `pop(key, default)` returns the default value.

The next program removes everything that costs less than `5`:

```mojo
# src/basic/collections/dict_remove_keys.mojo
def main() raises:
    var prices: Dict[String, Int] = {"apple": 3, "banana": 2, "cherry": 10}
    for name in List(prices.keys()):
        if prices[name] < 5:
            _ = prices.pop(name)
    print(prices)
```

```output mojo
{cherry: 10}
```

Note that the loop goes over `List(prices.keys())`, which is a separate list of the keys, and not over `prices` itself. We will see the reason in the following box.

::: danger Do not add or remove keys in a loop over the same dictionary - Mojo vs Python

If the number of keys changes while you loop over a dictionary, Python stops with the error `RuntimeError: dictionary changed size during iteration`. Mojo finds fewer of these mistakes. In a loop `for name in prices:`, the line `_ = prices.pop(name)` does not compile, because `name` refers to a key inside the dictionary. However, other changes, such as adding a new key or `prices.pop(name.copy())`, do compile. There is no error when the program runs, but the result may be wrong:

- The loop may skip some keys, or also visit the new ones. If each round adds a new key, the loop never ends.
- The loop variable refers to a place inside the dictionary. If this key is removed, or if the dictionary grows and moves its entries to another place, the variable still refers to the old place, where you may find anything.

Thus, if you want to add or remove keys, loop over `List(prices.keys())`. Changing the **value** of a key that already exists is fine in both languages.

:::

### Hashes and keys

How does a dictionary find a key so fast? When I was in high school, I was a librarian in the school library. Literature was downstairs, and the more serious books, such as history and popular science, were upstairs. I had touched almost every book up there at least once, so I knew where to find it. If you have not spent your youth in this way, you look up the number of the book, and this number tells you the right shelf. A dictionary does something similar: it calculates a number from the key, which is called the **hash** of the key, and this number tells the dictionary where to look. Thus, it takes about the same time to find a key among ten keys as among a million keys. In a list, however, `in` has to compare the elements one by one, just like a visitor who starts at the first shelf and walks.

Therefore, a key must be of a type that Mojo can calculate a hash from. Integers, strings, and tuples of them are fine. A [struct](../basic/structs) of your own can also be a key if you declare that it is `Copyable`, `Equatable`, and `Hashable` (see Section [Copy and compare structs](../basic/structs#copy-and-compare-structs) of Chapter Structs).

You may know that a list cannot be a key in Python, because you could change the list afterwards. Mojo allows it, because the dictionary owns its keys. You give it a copy of your list with `d[lst.copy()] = 1`, or the list itself with `d[lst^] = 1`. If you change your own list later, the key stays the same.

::: danger Never change a key in a loop with `ref`

In a loop such as `for ref entry in prices.items()`, you can change `entry.value`. Mojo also allows you to change `entry.key`, but you should never do it. In our school library, some books had no clear home. I remember an annotated edition of the Chinese classics which stood sometimes under the classics, sometimes under literature, and sometimes under popular novels. If you went to the wrong shelf, you did not find it, although it was in the library all the time. The same happens in a dictionary if you change a key: the new key sends you to the novels, while the entry still stands among the classics. The old key sends you to the right shelf, but the title on the book is now a different one. Thus, the dictionary will not find the entry any more, neither by the old key nor by the new one.

You can think of a dictionary as a row of numbered shelves, with only one entry on each shelf. (If a shelf is taken, the entry goes to the next free one.) Suppose that the key `"apple"` belongs on shelf 12 (our classics), and the key `"mango"` on shelf 10 (our novels). The following figure shows what happens if you change `"apple"` to `"mango"` in the loop. In the rows with "look up", the box shows the shelf to which the key sends you:

```match
title: after the change, neither the old key nor the new key finds the entry
guides: no

name              | shelf 5 | shelf 10 | shelf 12
before the change | `"banana"`: 2 | empty {.any} | `"apple"`: 3
look up `"apple"` | | | `"apple"` {.yes} => yes: found
---
name              | shelf 5 | shelf 10 | shelf 12
after the change  | `"banana"`: 2 | empty {.any} | `"mango"`: 3
look up `"apple"` | | | `"apple"` {.no} => no: another key
look up `"mango"` | | `"mango"` {.no} | => no: an empty shelf
```

To rename a key, remove it with `pop()` and add the value with the new key.

:::

## Sets

A `Set` is a dictionary with only the words and no definitions. It keeps every value only once, and it can quickly tell you whether a value is there. Unlike `Dict`, it has to be imported if you write the name `Set` in your program:

::: code-group

```mojo
# src/basic/collections/set_basics.mojo
from std.collections import Set


def main():
    var fruits: Set[String] = {"apple", "banana"}
    fruits.add("cherry")
    fruits.add("apple")  # It is already there, so nothing changes
    fruits.discard("banana")
    print(fruits, len(fruits), "apple" in fruits)

    var a: Set[Int] = {1, 2, 3}
    var b: Set[Int] = {3, 4}
    print(a | b)  # In `a` or in `b`
    print(a & b)  # In both
    print(a - b)  # In `a`, but not in `b`
```

```output mojo
{apple, cherry} 2 True
{1, 2, 3, 4}
{3}
{1, 2}
```

```python
# src/basic/collections/set_basics.py
def main():
    fruits: set[str] = {"apple", "banana"}
    fruits.add("cherry")
    fruits.add("apple")  # It is already there, so nothing changes
    fruits.discard("banana")
    print(sorted(fruits), len(fruits), "apple" in fruits)

    a: set[int] = {1, 2, 3}
    b: set[int] = {3, 4}
    print(a | b)  # In `a` or in `b`
    print(a & b)  # In both
    print(a - b)  # In `a`, but not in `b`


main()
```

```output python
['apple', 'cherry'] 2 True
{1, 2, 3, 4}
{3}
{1, 2}
```

:::

In this example:

1. `add()` adds a value. If it is already there, nothing happens. `discard()` removes a value, and it does nothing if the value is not there.
1. `|` gives the values that are in one of the two sets or in both, `&` gives the values that are in both sets, and `-` gives the values that are only in the first one.
1. In Mojo, a set keeps the order in which the values were added. In Python, the order of a set is not fixed, so the Python code prints the fruits with `sorted()`.

You may ask: if the hash decides where a value is, how can a set keep the order? The answer is that it also keeps a list of the shelf numbers, in the order in which the values were added. The following figure shows `fruits` after `fruits.add("cherry")`, without some of the details:

```values
title: the hash tells the set where a value is, and a list keeps the order

[stack]
fruits: Set[String]
  shelves {#s} | length: 3 | order {#o}

[heap]
16 shelves {#shelves}
  ... | shelf 2 | ... | shelf 5 | ... | shelf 12 | ...
  | `"cherry"` {.hl} | | `"banana"` {.hl} | | `"apple"` {.hl} | |
shelf numbers in order {#order}
  12 | 5 | 2

s -> shelves
o -> order
```

To find `"banana"`, the set calculates the hash and goes directly to shelf 5. To print all values, it follows the list: shelf 12, shelf 5, and shelf 2. Thus, you get the fruits in the order in which you added them. A `Dict` in Mojo works in the same way, but there is also a value next to each key.

For an empty set, write `Set[String]()`. You can build a set from a list with `Set(lst)`, and you can also use a comprehension. For example, `{String(part) for part in text.split()}` is the set of all words in a text.

::: warning A bare literal gives you a set of one array

If you want to build a set from a list in a variable, write the type of the list, e.g., `var lst: List[Int] = [3, 3, 1]`. Then `Set(lst)` is `{3, 1}`, as you expect. Without the type, `lst` is an [array](../basic/composite#arrays), and `Set(lst)` is a set with only one element, the array itself: `{[3, 3, 1]}`. Mojo does not warn you about it.

:::

Sets are useful for remembering what you have already seen. Let's write a program that keeps only the first occurrence of each word and does not change the order:

```mojo
# src/basic/collections/unique_words.mojo
from std.collections import Set


def main():
    var words: List[String] = ["the", "cat", "and", "the", "dog"]
    var seen = Set[String]()
    var unique: List[String] = []
    for word in words:
        if word not in seen:
            seen.add(word)
            unique.append(word)
    print(unique)
```

```output mojo
[the, cat, and, dog]
```

## Tuples

A `Tuple` holds a few values that belong together. The values can be of different types, for example, a name and an age. However, the number of values and their types are fixed when the program is compiled.

### Construct and index a tuple

You write a tuple with parentheses, and you read its elements with square brackets:

::: code-group

```mojo
# src/basic/collections/tuple_basics.mojo
def main():
    var person = ("Ada", 36)
    print(person, len(person))
    print(person[0], "is", person[1], "years old.")

    person[1] = 37  # Mojo allows you to change an element
    print(person)

    var name, age = person  # Unpack the tuple
    print(name, age)
```

```output mojo
(Ada, 36) 2
Ada is 36 years old.
(Ada, 37)
Ada 37
```

```python
# src/basic/collections/tuple_basics.py
def main():
    person = ("Ada", 36)
    print(person, len(person))
    print(person[0], "is", person[1], "years old.")

    # person[1] = 37 is a TypeError, so we need a new tuple
    person = (person[0], 37)
    print(person)

    name, age = person  # Unpack the tuple
    print(name, age)


main()
```

```output python
('Ada', 36) 2
Ada is 36 years old.
('Ada', 37)
Ada 37
```

:::

The type of `person` is `Tuple[String, Int]`. In Mojo, you always write the word `Tuple` in a type: `(String, Int)` is a tuple of two types, and not a type.

::: warning Tuples - Mojo vs Python

There are some differences between tuples in Mojo and in Python:

- In Mojo, you can change an element, as in `person[1] = 37`. In Python, a tuple is immutable.
- In Mojo, the index must be known when the program is compiled. The elements can be of different types, so the compiler has to know which one you mean. `person[0]` is fine, but `person[i]` with a variable `i` does not compile. Negative indices do not compile either.
- For the same reason, you cannot iterate over a tuple in Mojo. If all values have the same type and you want to iterate over them, use a list or an array.

:::

The elements lie next to each other in the tuple itself. The following figure shows `person` in memory:

```memory
title: the elements of a tuple are next to each other, but have different types and sizes

[stack] local variable `var person = ("Ada", 36)`, 32 bytes
Element | `person[0]` {cols=3} | `person[1]`
Type    | String {cols=3} | Int
Size    | 24 bytes {cols=3} | 8 bytes
Value   | "Ada" {cols=3} | 36
Address | 26c6a898 {cols=3} | 26c6a8b0
```

You may wonder why the three letters of `"Ada"` take 24 bytes. A `String` always has this size, no matter how long the text is, and the text itself may be in another place. We will come back to this in Section [Where a String keeps its bytes](../basic/string#where-a-string-keeps-its-bytes) of Chapter Data type - string.

Compare this with the [figure of an array](../basic/composite#memory-layout-of-array-type). In an array, all elements have the same type and the same size, so Mojo can calculate the address of any element while the program runs. In a tuple, however, each element has a type and a size of its own. Thus, the compiler has to know the index in advance.

If one of the elements is a list, only its metadata is in the tuple, and the elements of that list are still on the heap. As for copying, a tuple is copied by `=` only if all its elements can be copied by `=`. For example, `var b = a` works for a `Tuple[String, Int]`, but not for a `Tuple[String, List[Int]]`.

### Unpack a tuple

In the last example, `var name, age = person` creates two variables from one tuple. This is called **tuple unpacking**. You can also put parentheses around the names, `var (name, age) = person`. The number of names must be equal to the number of elements. If one of the elements is a list, you have to hand over the whole tuple with `^`, e.g., `var name, numbers = row^`. Otherwise, unpacking would have to copy the list, and the program does not compile.

With unpacking, you can also swap two integers in one line, a trick that you may know from Python: `a, b = b, a`. For lists and other types that are not copied by `=`, you have to hand over the values with `a, b = b^, a^`, or you can use the function `swap(a, b)`.

### Return several values from a function

Tuples are also the way to return more than one value from a function. Recall that the type after `->` is the type of the result:

::: code-group

```mojo
# src/basic/collections/min_max.mojo
def min_max(numbers: List[Int]) -> Tuple[Int, Int]:
    var low = numbers[0]
    var high = numbers[0]
    for number in numbers:
        low = min(low, number)
        high = max(high, number)
    return low, high


def main():
    var low, high = min_max([3, 1, 4, 1, 5])
    print("From", low, "to", high)
```

```output mojo
From 1 to 5
```

```python
# src/basic/collections/min_max.py
def min_max(numbers: list[int]) -> tuple[int, int]:
    low = numbers[0]
    high = numbers[0]
    for number in numbers:
        low = min(low, number)
        high = max(high, number)
    return low, high


def main():
    low, high = min_max([3, 1, 4, 1, 5])
    print("From", low, "to", high)


main()
```

```output python
From 1 to 5
```

:::

The function returns one tuple, and the caller unpacks it into `low` and `high`. If you return lists, hand them over with `^`, e.g., `return even^, odd^` in a function with the result type `Tuple[List[Int], List[Int]]`.

### Lists of tuples

A list of tuples is a simple table, in which each tuple is a row. You can unpack the tuples directly in the `for` loop. The functions `enumerate()` and `zip()`, which you know from Python, also give you tuples:

```mojo
# src/basic/collections/list_of_tuples.mojo
def main():
    var people: List[Tuple[String, Int]] = [("Ada", 36), ("Bob", 41)]
    people.append(("Cyd", 36))
    for name, age in people:
        print(name, "is", age)

    var names: List[String] = ["Ada", "Bob"]
    var cities: List[String] = ["London", "Paris"]
    for i, name in enumerate(names):
        print(i, name)
    for name, city in zip(names, cities):
        print(name, "lives in", city)
```

```output mojo
Ada is 36
Bob is 41
Cyd is 36
0 Ada
1 Bob
Ada lives in London
Bob lives in Paris
```

Note that you have to write the type `List[Tuple[String, Int]]` here. Without it, `people` is an array, which has no `append()`.

### Sort a dictionary by its values

Let's come back to the words that we have counted. Which one is the most frequent? We put the counts and the words as tuples into a list, and then we sort this list. Tuples are compared from left to right, so the count comes first:

::: code-group

```mojo
# src/basic/collections/sort_by_count.mojo
def main():
    var counts: Dict[String, Int] = {"cat": 1, "the": 3, "and": 2}
    var pairs: List[Tuple[Int, String]] = []
    for entry in counts.items():
        pairs.append((entry.value, entry.key))
    sort(pairs)
    pairs.reverse()
    for count, word in pairs:
        print(count, word)
```

```output mojo
3 the
2 and
1 cat
```

```python
# src/basic/collections/sort_by_count.py
def main():
    counts: dict[str, int] = {"cat": 1, "the": 3, "and": 2}
    pairs = [(count, word) for word, count in counts.items()]
    pairs.sort(reverse=True)
    for count, word in pairs:
        print(count, word)


main()
```

```output python
3 the
2 and
1 cat
```

:::

It works, and the winner is `the`! Note that `sort()` puts the smallest count first, so we reverse the list afterwards. If you do not want to change the order of the elements in the tuples, you can tell `sort()` how to compare them. See Section [Type inference of lambda expressions](../basic/functions#type-inference-of-lambda-expressions) of Chapter Functions.

## Exercises

Now it is your turn! Try to solve the exercises before you open the answers. If your program does not compile at the first attempt, don't worry. The compiler is strict with everybody.

::: tip Exercise: find the error

The following program does not compile, although the key `"apple"` is there. Why? Correct it in two ways.

```mojo fails
def main():
    var stock: Dict[String, Int] = {"apple": 3}
    stock["apple"] += 1
    print(stock)
```

:::

::: details Answer

`stock["apple"] += 1` first reads the old value, and reading a key can raise an error. The compiler does not know that the key is there. The first way is to write `def main() raises:`. The second way is to use `get()`:

```mojo
# src/basic/collections/stock_exercise.mojo
def main():
    var stock: Dict[String, Int] = {"apple": 3}
    stock["apple"] = stock.get("apple", 0) + 1
    print(stock)
```

```output mojo
{apple: 4}
```

The two ways are different if the key is missing. The first one stops with an error, while the second one starts to count from `0`.

:::

::: tip Exercise: group people by age

The following list contains names and ages. Write a program that creates a dictionary with the age as the key and a list of names as the value. The result should be `{36: [Ada, Cyd], 41: [Bob]}`.

```mojo
var people: List[Tuple[String, Int]] = [("Ada", 36), ("Bob", 41), ("Cyd", 36)]
```

:::

::: details Answer

```mojo
# src/basic/collections/group_by_age_exercise.mojo
def main():
    var people: List[Tuple[String, Int]] = [("Ada", 36), ("Bob", 41), ("Cyd", 36)]
    var groups: Dict[Int, List[String]] = {}
    for name, age in people:
        groups.setdefault(age, []).append(name)
    print(groups)
```

```output mojo
{36: [Ada, Cyd], 41: [Bob]}
```

The loop unpacks each tuple into `name` and `age`. For a new age, `setdefault()` adds an empty list. Then, `append()` adds the name to the list of this age.

You can also write `if age not in groups: groups[age] = []` and then `groups[age].append(name)`, as many people do in Python. Then `main()` needs `raises`, because `groups[age]` reads a key.

:::

::: tip Exercise: the most frequent word

Write a function `most_frequent()` that takes a list of words and returns two values: the most frequent word and how often it appears. For the words `the`, `cat`, `and`, `the`, and `dog`, it should return `the` and `2`.

:::

::: details Answer

```mojo
# src/basic/collections/most_frequent_exercise.mojo
def most_frequent(words: List[String]) -> Tuple[String, Int]:
    var counts: Dict[String, Int] = {}
    for word in words:
        counts[word] = counts.get(word, 0) + 1

    var best_word = String("")
    var best_count = 0
    for entry in counts.items():
        if entry.value > best_count:
            best_word = entry.key
            best_count = entry.value
    return best_word, best_count


def main():
    var word, count = most_frequent(["the", "cat", "and", "the", "dog"])
    print(word, "appears", count, "times.")
```

```output mojo
the appears 2 times.
```

`main()` unpacks the tuple that the function returns. If two words appear equally often, the function returns the one that comes first in the list.

:::

::: tip Exercise: words in common

Write a program that prints the words which appear in both of the following texts: `"the cat and the dog"` and `"a dog and a bird"`.

:::

::: details Answer

```mojo
# src/basic/collections/common_words_exercise.mojo
def main():
    var text_a: String = "the cat and the dog"
    var text_b: String = "a dog and a bird"
    var words_a = {String(word) for word in text_a.split()}
    var words_b = {String(word) for word in text_b.split()}
    print(words_a & words_b)
```

```output mojo
{and, dog}
```

We do not write the name `Set` in this program, so we do not need to import it.

In Python, you can write `set(text_a.split()) & set(text_b.split())`. In Mojo, `Set(text_a.split()) & Set(text_b.split())` does not compile. The reason is that `split()` gives views. Here, they are views into two different texts, and Mojo treats them as two different types.

:::
