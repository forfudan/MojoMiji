---
title: "Weiqi (Go) in Mojo"
description: "A first project in Mojo for Python users: write the board game weiqi (Go) for two players in the terminal, with structs, enums, pattern matching, errors, and tests."
---

# Weiqi in Mojo

> Chess Qiu is the best chess-player in all the kingdom. Suppose that he is teaching two men to play. The one gives to the subject his whole mind and bends to it all his will, doing nothing but listening to Chess Qiu. The other, although he seems to be listening to him, has his whole mind running on a swan which he thinks is approaching, and wishes to bend his bow, adjust the string to the arrow, and shoot it. Although he is learning along with the other, he does not come up to him. Why? Because his intelligence is not equal? Not so.  
> 弈秋，通國之善弈者也。使弈秋誨二人弈，其一人專心致志，惟弈秋之爲聽；一人雖聽之，一心以爲有鴻鵠將至，思援弓繳而射之，雖與之俱學，弗若之矣。爲是其智弗若與？曰：非然也。  
> -- *Meng-Zi 孟子 (Mencius)*, translated by James Legge^[Legge wrote "chess", but the game in the Chinese text, 弈, is weiqi.]

Congratulations! You have finished the basic part, and you already know enough Mojo to write a real program. In this chapter, we will write a game: weiqi, <ruby>圍<rt>wéi</rt>棋<rt>qí</rt></ruby>, which is better known in the West as Go, from its Japanese name <ruby>囲<rt>i</rt>碁<rt>go</rt></ruby>. Two players sit in front of one computer, and the program draws the board in the terminal, takes the captured stones off, and refuses the moves that are not allowed.

Weiqi has a long history, and it is popular because of its philosophy: complexity in simplicity. It is also one of the four arts of the Chinese scholars: guqin (<ruby>琴<rt>qín</rt></ruby>), weiqi (<ruby>棋<rt>qí</rt></ruby>), calligraphy (<ruby>書<rt>shū</rt></ruby>), and painting (<ruby>畫<rt>huà</rt></ruby>). I sometimes play it with my wife, but I have never won :D.

::: background Oh, I lost again

<img src="https://raw.githubusercontent.com/forfudan/forfudan.github.io/master/assets/img/weiqi.jpg" alt="The end of a game of weiqi on a board with 19x19 lines" loading="lazy">

:::

Weiqi is a good first project because it has very few rules, and because the program needs no other library. We will use structs, enums, pattern matching, errors, and modules, and we will not need anything from the advanced part. If one of these topics is not clear yet, just go on reading, because you will see how it is used here, and you can always look it up later.

At the end of this chapter, you can play like this:

```console
9 · · · · · · · · ·
8 · · · · · · · · ·
7 · · · · · · · · ·
6 · · · ● ○ · · · ·
5 · · ● ○ · ○ · · ·
4 · · · ● ○ · · · ·
3 · · · · · · · · ·
2 · · · · · · · · ·
1 · · · · · · · · ·
  A B C D E F G H J
White plays D5. Captured stones: 1.
Black (●) to play:
```

This chapter covers the following topics:

- The rules of weiqi, for those who have never played it.
- How to describe the stones with an enum and the board with a struct.
- How to find connected stones, and how to capture them.
- How to use a copy of the board for the rule of ko.
- How to count the score with a method that we have already written.
- How to read the moves of the players, and how to go on after a wrong one.
- How to test the rules.

## The rules of weiqi

If you already play weiqi, you can skip this section. Otherwise, do not worry: the rules take only a few minutes. To play well takes somewhat longer.

The board is a grid of lines. The standard board has 19x19 lines, but beginners often use a small one with 9x9 lines, and so will we. Two players, black and white, take turns. Black plays first. In each turn, you put one stone on a **point**, i.e., a place where two lines cross. Once a stone is on the board, it does not move any more.

The goal is to surround more of the board than the other side.

### Stones and liberties

The empty points directly next to a stone, above, below, left, and right of it, are its **liberties**. In Chinese, a liberty is called <ruby>氣<rt>qì</rt></ruby>, which means "breath" or "air". A stone needs at least one of them to stay on the board.

Stones of the same color that are next to each other form a **group**, and they share their liberties. The diagonal does not count. In the following figure, the red dots are the liberties of the black stones:

```board
title: the liberties of a stone in the middle, of a stone in the corner, and of a group

[four liberties]
. . . . .
. . * . .
. * X * .
. . * . .
. . . . .

[two liberties]
. . . . .
. . . . .
. . . . .
* . . . .
X * . . .

[six liberties]
. . . . .
. * * . .
* X X * .
. * * . .
. . . . .
```

### Capture

When the last liberty of a group is taken by the other side, the whole group is **captured**: all its stones are taken off the board.

```board
title: black takes the last liberty of two white stones
labels: yes

[the white stones have one liberty, D2]
. . . . .
. . X X .
. X O O X
. . X * .
. . . . .
->
[black plays D2]
. . . . .
. . X X .
. X . . X
. . X x .
. . . . .
```

### Moves that are not allowed

You can put a stone on any empty point, with two exceptions.

First, your stone must have a liberty after the move, either its own or one of its group. Note that the stones of the other side are taken off **first**. Thus, you can play on a point without liberties if you capture something there.

Second, your move must not bring back the board as it was before the last move of the other side. Otherwise, the two players could capture the same two stones for the rest of their lives. This rule is called **ko**, <ruby>劫<rt>jié</rt></ruby> in Chinese, and it looks like this:

```board
title: white captures a stone with C3, and black must not take it back at once
labels: yes

[black has just played D3]
. . . . .
. . X O .
. X . x O
. . X O .
. . . . .
->
[white plays C3]
. . . . .
. . X O .
. X o . O
. . X O .
. . . . .
```

If black played D3 now, the white stone on C3 would be captured, and we would see the board on the left again. Therefore, black has to play somewhere else first. After that, the board is a different one, and D3 is allowed.

### End of the game

If you do not want to play, you can pass. When both players pass, one after the other, the game is over. Your score is the number of your stones on the board plus the number of empty points that are surrounded only by your stones. The higher score wins^[In a real game, a small bonus is added to the score of white, because black has the advantage of playing first. On a 9x9 board, this is often 6.5 or 7. The program does not do this, so you have to add it yourself.].

In the picture on the right, each small square shows to whom an empty point belongs. D3 touches stones of both colors, so it belongs to nobody:

```board
title: at the end, black has 15 points and white has 9
labels: yes

[both players have passed]
. . X O .
. . X O .
. . X . O
. . X O .
. . X O .
->
[the empty points are counted, too]
b b X O w
b b X O w
b b X . O
b b X O w
b b X O w
```

::: warning Dead stones

When real players stop, there are often some stones left on the board that could be captured anyway. The players agree that these stones are dead and take them off. Our program does not know which stones are dead, and it counts all of them. Thus, please capture such stones before you pass.

:::

## Files of the game

All the code of this chapter is in the folder `src/apply/weiqi/` of the project `my-first-mojo-project`:

```txt
src/apply/weiqi/
├── board.mojo        # the types Stone and Board
├── game.mojo         # the type Game, with the rule of ko
├── main.mojo         # the program that you play with
└── test_weiqi.mojo   # the tests
```

There are also some small files with the examples and the answers to the exercises. If you want to play first and read later, run the following command:

```bash
pixi run mojo run src/apply/weiqi/main.mojo
```

## The Stone type

Let's start with the smallest thing. A point of the board is either empty, or there is a black stone on it, or a white one. These are three cases without any further data, so we use an enum (see Chapter [Enums and unions](../basic/enums)). It is the first type in `board.mojo`:

```mojo norun
enum Stone(Writable):
    """What is on a point of the board."""

    case empty
    case black
    case white

    def opponent(self) -> Self:
        """Returns the stone of the other side."""
        match self:
            case .black:
                return .white
            case .white:
                return .black
            case .empty:
                return .empty

    def write_to(self, mut writer: Some[Writer]):
        match self:
            case .black:
                writer.write("●")
            case .white:
                writer.write("○")
            case .empty:
                writer.write("·")
```

The enum has two methods. `opponent()` returns the stone of the other side, and `write_to()` tells `print()` how to draw each case. Recall from Chapter [Structs](../basic/structs#basic-methods) that `Some[Writer]` means "some type that we can write text to". An enum can be compared and copied without any help from us, but it can only be printed if we declare `Writable`.

You may ask: why is `empty` a stone? It is not, of course. However, with this third case, we can describe every point of the board with one type, and the rest of the program becomes shorter. The price is that `opponent()` needs an answer for `empty`, too, although nobody will ask for it.

::: tip White looks black

If your terminal has a dark background, `●` is drawn in a light color, and the black stones look white. The program is not confused by this, but you may be. In this case, change the two signs in `write_to()`, e.g., to `X` and `O`.

:::

## The Board type

A board is a grid, but we do not need a list of lists for it. It is easier to keep all points in **one** list, row after row, from the top to the bottom. A 9x9 board has 81 points, and the list has the indices from 0 to 80. The following figure shows the indices on a smaller board:

```board
title: the index of each point on a 5x5 board
labels: yes

[]
.0 .1 .2 .3 .4
.5 .6 .7 .8 .9
.10 .11 .12 .13 .14
.15 .16 .17 .18 .19
.20 .21 .22 .23 .24
```

Each row has `size` points. Thus, the point in row `row` and column `column` has the index `row * size + column`. For example, D2 is in row 3 and column 3 if we count from 0, so its index is `3 * 5 + 3`, i.e., 18. In the other direction, `18 // 5` gives the row and `18 % 5` gives the column.

Here is the first part of the struct:

```mojo norun
struct Board(Copyable, Equatable, Writable):
    """A square board with at most 9 rows and 9 columns."""

    var size: Int
    var stones: List[Stone]  # row after row, from the top

    def __init__(out self, size: Int):
        self.size = size
        self.stones = [Stone.empty for _ in range(size * size)]

    def write_to(self, mut writer: Some[Writer]):
        for row in range(self.size):
            writer.write(self.size - row)
            for column in range(self.size):
                writer.write(" ", self.stones[row * self.size + column])
            writer.write("\n")
        writer.write(" ")
        for column in range(self.size):
            writer.write(" ", LETTERS[byte=column])

    def point(self, name: String) raises -> Int:
        """Returns the index of a point, e.g., 48 for D4 on a 9x9 board."""
        for row in range(self.size):
            for column in range(self.size):
                if name.upper() == String(
                    t"{LETTERS[byte=column]}{self.size - row}"
                ):
                    return row * self.size + column
        raise Error(t"there is no point {name} on the board")
```

In this code:

1. The constructor fills the list with empty points. Note that `size` is at most 9, because we only have nine letters.
1. `write_to()` draws the board. It writes the number of the row, then the stones, and at the end a line with the letters. The rows of a weiqi board are counted from the bottom, so we write `self.size - row`.
1. `point()` turns a name such as `D4` into the index. It goes through all points and compares their names with the given one. This is not the fastest way, but it is short, and everything that is not the name of a point ends in the same error, e.g., `D44`, `hello`, or an empty text.

The constant `LETTERS` stands at the top of the file, after the import of `Set`, which we will need for the liberties:

```mojo norun
from std.collections import Set

comptime LETTERS = "ABCDEFGHJ"
"""The names of the columns. As on a real board, there is no I."""
```

Now we can put some stones on the board:

```mojo norun
# src/apply/weiqi/board_example.mojo
from board import Board


def main() raises:
    var board = Board(9)
    board.stones[board.point("D4")] = .black
    board.stones[board.point("F6")] = .white
    print(board)
    print("D4 has the index", board.point("D4"))
```

```output mojo
9 · · · · · · · · ·
8 · · · · · · · · ·
7 · · · · · · · · ·
6 · · · · · ○ · · ·
5 · · · · · · · · ·
4 · · · ● · · · · ·
3 · · · · · · · · ·
2 · · · · · · · · ·
1 · · · · · · · · ·
  A B C D E F G H J
D4 has the index 48
```

This already looks like weiqi! The board does not know a single rule yet, but the same is true for many people who own one.

## Groups and liberties

To capture stones, the program has to answer two questions: which stones belong to a group, and how many liberties does the group have?

Both questions need the points next to a given point. A point in the middle has four neighbors, a point on the edge has three, and a point in the corner has two. The method `neighbors()` checks the four directions one by one:

```mojo norun
    def neighbors(self, point: Int) -> List[Int]:
        """Returns the points next to a point: above, below, left, right."""
        var row = point // self.size
        var column = point % self.size
        var result: List[Int] = []
        if row > 0:
            result.append(point - self.size)
        if row < self.size - 1:
            result.append(point + self.size)
        if column > 0:
            result.append(point - 1)
        if column < self.size - 1:
            result.append(point + 1)
        return result^
```

Now we can find a group. We start with one stone and put it in a list. Then, we look at its neighbors, and add those with the same color to the end of the list. After that, we go to the next stone in the list and do the same, until we have visited all of them:

```mojo norun
    def group(self, start: Int) -> List[Int]:
        """Returns all points that are connected to `start` and look the same.
        """
        var result: List[Int] = [start]
        var i = 0
        while i < len(result):
            for neighbor in self.neighbors(result[i]):
                if (
                    self.stones[neighbor] == self.stones[start]
                    and neighbor not in result
                ):
                    result.append(neighbor)
            i += 1
        return result^
```

The following figure shows the order in which the stones are found if we start from D4. The first stone leads us to D3 and E4, and D3 leads us to D2 and C3. The black stone on B2 touches the group only at a corner, so it is not found:

```board
title: the order in which `group()` finds the stones, starting from D4
labels: yes

[]
. . . . .
. . . X1 X3
. . X5 X2 .
. X . X4 .
. . . . .
```

::: warning Do not append to a list while you loop over it

In Python, you could write `for point in result:` here, because a `for` loop over a list also visits the elements that you append in the loop. Please do not do this in Mojo. The program compiles, but the loop does not notice that the list has grown. For example, if you start from the corner A1 of an empty 9x9 board, you will get a "group" of 3 points instead of 81. It can be even worse: a list may move to another place in the memory when it grows, and the loop then still reads the old place, where anything can be. Therefore, we use a `while` loop, which checks `len(result)` again in each round.

See the box at the end of Section [Origins of iterators](../advanced/lifetimes#origins-of-iterators) for more details.

:::

Finally, `liberties()` counts the empty points next to a group:

```mojo norun
    def liberties(self, group: List[Int]) -> Int:
        """Returns the number of empty points next to a group."""
        var found = Set[Int]()
        for point in group:
            for neighbor in self.neighbors(point):
                if self.stones[neighbor] == .empty:
                    found.add(neighbor)
        return len(found)
```

You may wonder why we need a set here. Look at the group in the figure again: C4 is next to both D4 and C3. If we simply added up the liberties of each stone, we would count this point twice. A set keeps every value only once.

## Place and capture

With these methods, we can write down the most important rule of the game:

```mojo norun
    def place(mut self, point: Int, stone: Stone) raises -> Int:
        """Places a stone and returns the number of captured stones.

        If it raises an error, the stone may still be on the board.
        """
        if self.stones[point] != .empty:
            raise Error("there is already a stone on this point")
        self.stones[point] = stone

        # First, take the stones of the other side
        var captured = 0
        for neighbor in self.neighbors(point):
            if self.stones[neighbor] == stone.opponent():
                var group = self.group(neighbor)
                if self.liberties(group) == 0:
                    captured += len(group)
                    for member in group:
                        self.stones[member] = .empty

        # Then, look at our own stones
        if self.liberties(self.group(point)) == 0:
            raise Error("the stone would have no liberties")
        return captured
```

The method needs `mut self` because it changes the board, and `raises` because it can refuse a move. Apart from this, it follows the rules step by step:

1. If there is already a stone on the point, we raise an error.
1. We put the stone on the board.
1. We look at the neighbors that belong to the other side. If one of their groups has no liberties any more, we take it off.
1. Only then do we look at the group of our own stone. If it has no liberties, the move is not allowed.

The order of the last two steps matters, and we will come back to it in the exercises.

Let's play the capture from the beginning of this chapter:

```mojo norun
# src/apply/weiqi/capture_example.mojo
from board import Board


def main() raises:
    var board = Board(5)
    for name in ["B3", "C4", "D4", "E3", "C2"]:
        board.stones[board.point(name)] = .black
    for name in ["C3", "D3"]:
        board.stones[board.point(name)] = .white
    print(board)

    var group = board.group(board.point("C3"))
    print("stones:", len(group), "liberties:", board.liberties(group))
    print("captured:", board.place(board.point("D2"), .black))
    print(board)
```

```output mojo
5 · · · · ·
4 · · ● ● ·
3 · ● ○ ○ ●
2 · · ● · ·
1 · · · · ·
  A B C D E
stones: 2 liberties: 1
captured: 2
5 · · · · ·
4 · · ● ● ·
3 · ● · · ●
2 · · ● ● ·
1 · · · · ·
  A B C D E
```

The two white stones are gone. Our program knows how to capture!

However, there is a problem if the move is refused. In the following example, white tries to play in a corner where it has no liberties:

```mojo norun
# src/apply/weiqi/no_liberties_example.mojo
from board import Board


def main() raises:
    var board = Board(5)
    board.stones[board.point("A2")] = .black
    board.stones[board.point("B1")] = .black
    try:
        _ = board.place(board.point("A1"), .white)
    except e:
        print(e)
    print(board)
```

```output mojo
the stone would have no liberties
5 · · · · ·
4 · · · · ·
3 · · · · ·
2 ● · · · ·
1 ○ ● · · ·
  A B C D E
```

The error is raised, but the white stone is still on the board, because an error does not undo the lines that have already run. This is the same in Python. We could remove the stone again before we raise the error. However, in the next section, we will see a way that also helps us with the rule of ko.

## The Game type

A board alone does not know whose turn it is. Therefore, we need a second type that describes the state of the whole game. It is in the file `game.mojo`:

```mojo norun
from board import Board, Stone


struct Game(Copyable):
    """A game between black and white. Black plays first."""

    var board: Board
    var previous: Board  # the board before the last move
    var turn: Stone
    var passes: Int  # how many passes in a row

    def __init__(out self, size: Int = 9):
        self.board = Board(size)
        self.previous = Board(size)
        self.turn = .black
        self.passes = 0
```

Besides the board and the turn, we remember two more things: the board before the last move, which we need for the rule of ko, and the number of passes in a row, which tells us when the game is over.

### The rule of ko

For this rule, we have to compare the new board with the board before the last move. So the program must remember an old board while the current one changes. In Python, this is a place where many people make a mistake. Let's forget weiqi for a moment and use a board with three points:

```python
# src/apply/weiqi/second_name.py
def main():
    board = ["·", "·", "·"]
    previous = board  # not a copy, but a second name
    board[1] = "●"
    print(board == previous)


main()
```

```output python
True
```

Recall that a Python variable is a sticker with a name on an object (see Section [Conceptual model of Python variables](../basic/variables#conceptual-model-of-python-variables)). The line `previous = board` does not copy the list. It only puts a second sticker on the same list. Thus, when we put a stone on `board`, `previous` changes, too, and the two are always equal. In our game, every move after the first one would be refused because of ko.

For this simple list, `board.copy()` would be enough. For an object that contains a list, such as our `Board`, you would need `copy.deepcopy()`.

In Mojo, the same mistake does not even compile:

```mojo fails norun
# src/apply/weiqi/second_name_wrong.mojo
# This code will not compile
from board import Board


def main() raises:
    var board = Board(5)
    var previous = board
    _ = board.place(12, .black)
    print(board == previous)
```

```console
error: value of type 'Board' cannot be implicitly copied, it does not conform to 'ImplicitlyCopyable'
    var previous = board
                   ^~~~~
note: consider transferring the value with '^'
note: you can copy it explicitly with '.copy()'
```

The compiler offers two ways out, as we have seen in Chapter [Copy and move](../basic/copy): we can move the board with `^`, or copy it with `.copy()`. The method `play()` uses both of them:

```mojo norun
    def play(mut self, point: Int) raises -> Int:
        """Plays a move and returns the number of captured stones."""
        var new_board = self.board.copy()
        var captured = new_board.place(point, self.turn)
        if new_board == self.previous:
            raise Error("ko: this would repeat the board before the last move")
        self.previous = self.board^
        self.board = new_board^
        self.turn = self.turn.opponent()
        self.passes = 0
        return captured
```

Let's go through the method:

1. We copy the board, and we place the stone on the **copy**. If `place()` raises an error, we leave the method at once. The copy is thrown away, and the real board has never been touched. So the problem of the last section is solved.
1. If the new board is equal to the previous one, the move breaks the rule of ko. The operator `==` compares the two boards stone by stone, because `Board` is `Equatable`.
1. Otherwise, the move is allowed. The current board becomes the previous one, and the new board becomes the current one. Here, we do not need any more copies. With `^`, we only hand over the boards to their new owners. After the first of the two lines, `self.board` has no value for a moment. This is allowed because the next line gives it a new one. If you forget that line, or swap the two, the program does not compile.

The following figure shows the result of the last step. The stones stay where they are in the memory, and only their owners change. The board that was in `self.previous` before has no owner any more, so Mojo destroys it and frees its memory:

```values
title: after the two lines, `self.previous` owns the old stones and `self.board` the new ones

[stack]
`self.previous` {#prev}
  size: 5 | stones {#p}
`self.board` {#cur}
  size: 5 | stones {#b}
`new_board` {#nb .moved}
  size: 5 | stones {#x}

[heap]
{#old}
  the 25 stones before the move
{#new}
  the 25 stones after the move

p -> old
b -> new
x -> new
```

The other method lets a player pass:

```mojo norun
    def pass_turn(mut self):
        """Lets the other side play."""
        self.previous = self.board.copy()
        self.turn = self.turn.opponent()
        self.passes += 1
```

Here, we write `.copy()` instead of `^`, because after a pass, the current board stays the same and we still need it.

### Replay some moves

It would be tedious to type in every move again when we want to try something. So the last function in `game.mojo` plays a whole list of moves, which are given in one string:

```mojo norun
def replay(size: Int, moves: String) raises -> Game:
    """Plays moves such as "C4 D4 pass" on a new board."""
    var game = Game(size)
    for move in moves.split():
        if move == "pass":
            game.pass_turn()
        else:
            _ = game.play(game.board.point(String(move)))
    return game^
```

With this function, we can try the ko from the beginning of the chapter:

```mojo norun
# src/apply/weiqi/ko_example.mojo
from game import replay


def main() raises:
    var game = replay(5, "C4 D4 B3 E3 C2 D2 D3")
    print(game.board)
    print("captured:", game.play(game.board.point("C3")))
    print(game.board)
    try:
        _ = game.play(game.board.point("D3"))
    except e:
        print(e)
```

```output mojo
5 · · · · ·
4 · · ● ○ ·
3 · ● · ● ○
2 · · ● ○ ·
1 · · · · ·
  A B C D E
captured: 1
5 · · · · ·
4 · · ● ○ ·
3 · ● ○ · ○
2 · · ● ○ ·
1 · · · · ·
  A B C D E
ko: this would repeat the board before the last move
```

White captures the stone, and black must not take it back at once. It works!

## Count the score

When the game is over, we count. To whom does a point belong? If there is a stone on it, the answer is easy. If it is empty, we have to look at the whole empty area around it: it belongs to black if it only touches black stones, and to white if it only touches white stones.

How do we find the whole empty area? We have already written this method. `group()` returns all connected points that look the same, and it does not care whether they are black, white, or empty:

```mojo norun
    def owner(self, point: Int) -> Stone:
        """Returns the side that a point belongs to, or `.empty` if none."""
        if self.stones[point] != .empty:
            return self.stones[point]
        var black = False
        var white = False
        for member in self.group(point):
            for neighbor in self.neighbors(member):
                if self.stones[neighbor] == .black:
                    black = True
                elif self.stones[neighbor] == .white:
                    white = True
        match (black, white):
            case (True, False):
                return .black
            case (False, True):
                return .white
            case _:
                return .empty

    def score(self) -> Tuple[Int, Int]:
        """Returns the score of black and the score of white."""
        var black = 0
        var white = 0
        for point in range(len(self.stones)):
            match self.owner(point):
                case .black:
                    black += 1
                case .white:
                    white += 1
                case .empty:
                    pass
        return black, white
```

The `match` statement in `owner()` looks at two values at the same time. If the area touches both colors, or no stone at all, the last case is used, and the point belongs to nobody.

## Play the game

Everything is ready now. What is left is the program that talks to the players:

```mojo norun
# src/apply/weiqi/main.mojo
from game import Game


def main() raises:
    var game = Game()
    var message: String = "Enter a point, e.g., D4, or `pass`."

    while game.passes < 2:
        print("\x1b[2J\x1b[H", end="")  # clear the screen
        print(game.board)
        print(message)
        var name = "Black" if game.turn == .black else "White"
        var prompt = String(t"{name} ({game.turn}) to play: ")
        var answer = input(prompt).strip().lower()

        if answer == "pass":
            game.pass_turn()
            message = String(t"{name} passes.")
            continue
        try:
            var captured = game.play(game.board.point(answer))
            message = String(t"{name} plays {answer.upper()}.")
            if captured > 0:
                message += String(t" Captured stones: {captured}.")
        except e:
            message = String(t"Not possible: {e}.")

    var black, white = game.board.score()
    print(t"Black has {black}, white has {white}.")
```

Let's look at the details:

1. The loop runs until both players have passed.
1. The strange text in the first `print()` is for the terminal. `\x1b[2J` clears the screen, and `\x1b[H` moves the cursor to the top. In this way, the new board is always drawn at the same place, and we do not need a library for it.
1. `input()` waits for the answer of the player. We remove the spaces around it with `strip()` and turn it into lowercase letters with `lower()`, so that `pass`, `Pass`, and ` PASS ` mean the same.
1. Both `point()` and `play()` can raise an error, so each of them gives us a [blind box](../basic/errors#result-is-a-blind-box), which we open in the `try` block. If there is an error inside, we show its message above the next question, and the same player simply tries again. Thus, a wrong move does not stop the game.

Now, find a friend and play a game! If nobody is there, you can also play against yourself. In this case, you will always win.

## Test the rules

The rules of weiqi are short, but it is easy to make a small mistake in the program. You may not notice it until the tenth game, and then your friend will have an opinion about it. So let's write some tests, as we have learned in Section [Test your packages](../basic/packages#test-your-packages). With `replay()`, each test needs only a few lines:

```mojo norun
# src/apply/weiqi/test_weiqi.mojo
from std.testing import TestSuite, assert_equal, assert_raises

from board import Board, Stone
from game import Game, replay


def test_neighbors() raises:
    var board = Board(5)
    assert_equal(len(board.neighbors(board.point("A1"))), 2)
    assert_equal(len(board.neighbors(board.point("C1"))), 3)
    assert_equal(len(board.neighbors(board.point("C3"))), 4)


def test_shared_liberty_counts_once() raises:
    var game = replay(5, "B1 pass A2")
    var board = game.board.copy()
    _ = board.place(board.point("B2"), .black)
    assert_equal(board.liberties(board.group(board.point("B2"))), 5)


def test_capture_in_the_corner() raises:
    var game = replay(5, "A2 A1 B1")
    assert_equal(game.board.stones[game.board.point("A1")], .empty)


def test_capture_a_large_group() raises:
    var game = replay(5, "A2 A1 B2 B1 C2 C1 D2 D1 E1")
    for name in ["A1", "B1", "C1", "D1"]:
        assert_equal(game.board.stones[game.board.point(name)], .empty)


def test_no_liberties() raises:
    var game = replay(5, "B1 E5 A2")
    with assert_raises(contains="no liberties"):
        _ = game.play(game.board.point("A1"))
    # A move that is refused changes nothing
    assert_equal(game.board.stones[game.board.point("A1")], .empty)
    assert_equal(game.turn, .white)


def test_ko() raises:
    var game = replay(5, "C4 D4 B3 E3 C2 D2 D3 C3")
    with assert_raises(contains="ko"):
        _ = game.play(game.board.point("D3"))
    # After a move somewhere else, black may come back
    _ = game.play(game.board.point("A1"))
    game.pass_turn()
    assert_equal(game.play(game.board.point("D3")), 1)


def test_score() raises:
    var game = replay(5, "C1 D1 C2 D2 C3 D3 C4 D4 C5 D5")
    var black, white = game.board.score()
    assert_equal(black, 15)
    assert_equal(white, 10)


def main() raises:
    TestSuite.discover_tests[__functions_in_module()]().run()
```

We run the tests with `pixi run mojo run src/apply/weiqi/test_weiqi.mojo`:

```console
Running 7 tests for src/apply/weiqi/test_weiqi.mojo
    pass [ 0.011 ] test_neighbors
    pass [ 0.017 ] test_shared_liberty_counts_once
    pass [ 0.007 ] test_capture_in_the_corner
    pass [ 0.009 ] test_capture_a_large_group
    pass [ 0.010 ] test_no_liberties
    pass [ 0.022 ] test_ko
    pass [ 0.063 ] test_score
--------
Summary [ 0.139 ] 7 tests run: 7 passed , 0 failed , 0 skipped
```

All tests pass. If you use the `for` loop from the warning above, `test_capture_a_large_group()` fails. Note that `test_no_liberties()` also checks that a refused move changes nothing, and that it is still white's turn.

## Exercises

Now it is your turn. You can change the files in `src/apply/weiqi/` as you like. If something breaks, the tests will tell you.

::: tip Exercise: the wrong order

In `place()`, move the check of our own liberties to the place directly after `self.stones[point] = stone`, i.e., before we capture the stones of the other side. Then, run the tests. Which of them find the mistake? Why do the others not notice anything?

:::

::: details Answer

Only `test_ko` fails. When white plays C3, the stone has no liberties at first, because there are black stones on B3, C2, C4, and D3. It gets one by capturing the stone on D3. If we check our own liberties too early, this move is refused with the message "the stone would have no liberties".

In the other tests, the stone that captures something already has a liberty of its own, so the order makes no difference. Now, please put the lines back.

:::

::: tip Exercise: one more test

Only one test finds the wrong order. Write another one: black plays in the corner A1, has no liberties there at first, and captures two white groups at once.

:::

::: details Answer

```mojo norun
def test_capture_two_groups() raises:
    var game = replay(5, "A3 A2 B2 B1 C1 pass")
    assert_equal(game.play(game.board.point("A1")), 2)
```

The following boards show the position before and after the last move:

```board
title: black plays A1, and the two white groups have no liberties any more
labels: yes

[A1 is the last liberty of A2 and of B1]
. . . . .
. . . . .
X . . . .
O X . . .
* O X . .
->
[black has captured both]
. . . . .
. . . . .
X . . . .
. X . . .
x . X . .
```

With the correct order, both white groups are captured. With the wrong order, the move is refused, and this test fails, too.

:::

::: tip Exercise: undo

Everybody makes mistakes. Write a main program in which the players can type `undo` to take back the last move. It should be possible to undo several moves, one after the other.

Hint: `Game` is `Copyable`. Keep the old games in a `List[Game]`. Why is it not enough to keep the old boards?

:::

::: details Answer

```mojo norun
# src/apply/weiqi/undo_exercise.mojo
from game import Game


def main() raises:
    var game = Game()
    var history: List[Game] = []

    while game.passes < 2:
        print(game.board)
        var answer = input(String(t"{game.turn} to play: ")).strip().lower()
        if answer == "undo":
            if len(history) > 0:
                game = history.pop()
            continue

        var before = game.copy()
        try:
            if answer == "pass":
                game.pass_turn()
            else:
                _ = game.play(game.board.point(answer))
            history.append(before^)
        except e:
            print(t"Not possible: {e}.")

    var black, white = game.board.score()
    print(t"Black has {black}, white has {white}.")
```

Before each move, we make a copy of the game. If the move is allowed, we move the copy to the end of the list. For `undo`, `pop()` takes the last game out of the list, and it becomes the current one.

If we only kept the boards, the turn and the number of passes would not go back. The rule of ko would also compare with the wrong board.

:::

::: tip Exercise: save the game

A game of weiqi can take a long time. Write each move to a file, so that you can close the program and continue the next day.

Hint: You do not need to save the board. If you save the moves, `replay()` does the rest. For reading and writing, see Chapter [Read and write files](../basic/files).

:::

::: details Answer

```mojo norun
# src/apply/weiqi/save_exercise.mojo
from std.pathlib import Path

from game import Game, replay

comptime FILE = "weiqi.txt"


def main() raises:
    var moves: String = ""
    if Path(FILE).exists():
        moves = Path(FILE).read_text()
    var game = replay(9, moves)

    while game.passes < 2:
        print(game.board)
        var answer = input(String(t"{game.turn} to play: ")).strip().lower()
        try:
            if answer == "pass":
                game.pass_turn()
            else:
                _ = game.play(game.board.point(answer))
            moves += answer + "\n"
            with open(FILE, "w") as file:
                file.write(moves)
        except e:
            print(t"Not possible: {e}.")

    var black, white = game.board.score()
    print(t"Black has {black}, white has {white}.")
```

At the start, the program reads the old moves if the file exists, and replays them. After each move that is allowed, it writes all the moves to the file again. If the saved game is already over, the program only prints the score. To start a new game, delete the file `weiqi.txt`.

:::

## What could be better

Two people can now play our game. However, there are two things that we could do better with what you will learn in the advanced part.

The size of the board is a normal field. If you wrote a function for 9x9 boards only, the compiler could not stop you from calling it with a 5x5 board. In Chapter [Parameterization](../advanced/parameterization), you will learn how to make such a number a part of the type. The board could then also use an `Array` instead of a `List`.

The program also does a lot of small work again and again. `neighbors()` makes a new list each time we call it, and `neighbor not in result` searches the whole group. You will not notice this when two people play, because they need much more time to think. However, it would be slow if the computer played thousands of games against itself to find a good move.

But first, play a few games!
