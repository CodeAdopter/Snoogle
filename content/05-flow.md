---
id: flow
label: Control flow
order: 5
blurb: Choices, loops, match, and code that runs on the way out.
icon: flow
---

## If, elif and else
id: if-else
ask: if else | if statement | else if | elif | if elif else | check a condition | conditional | if then else | one line if
tags: if, elif, else, condition, branch
see: ternary, logical-operators, match-statement, indentation

`if`, `elif` and `else` take a condition without parentheses and run the indented block under the first one that is true. A single simple statement may follow the colon on the same line.

```snail
fn main()
    let lettuce = 4
    if lettuce > 5
        print("a feast")
    elif lettuce > 0
        print("a snack")
    else
        print("hungry")

    if lettuce == 4: print("exactly four leaves")
```

`else if` is accepted too, but `elif` is the usual spelling.

> gotcha: An `if` is a statement, not a value: `let x = if a: 1 else: 2` does not compile. Use [the ternary](#ternary) `a ? 1 : 2` or a [match expression](#match-expression).

## Ternary: choose between two values
id: ternary
ask: ternary operator | conditional expression | inline if | if as an expression | question mark colon | choose between two values | one line if else value | iif
tags: ternary, ?, conditional, expression, inline
see: if-else, match-expression, null-coalescing

`c ? a : b` gives `a` when `c` is true and `b` otherwise. Only the chosen side is evaluated.

```snail
fn main()
    for shells in [0, 1, 3]
        let word = shells == 1 ? "shell" : "shells"
        print("{shells} {word}")

    let speed = 4
    let pace = speed > 5 ? "fast" : speed > 2 ? "steady" : "slow"
    print("pace: {pace}")
```

Chains read left to right, as above. For more than two or three choices a [match expression](#match-expression) is clearer.

> gotcha: There is no `if` expression, and the compiler says what to write instead:

```snail error
fn main()
    let lettuce = 4
    let meal = if lettuce > 5: "feast" else: "snack"
    print(meal)
```

## And, or and not
id: logical-operators
ask: and or not | logical operators | boolean operators | && and || | not operator | short circuit | combine conditions | negate a condition | truthy values
tags: and, or, not, bool, short-circuit, logical, truthy
see: if-else, operators, bitwise-operators, null-pointer, null-coalescing

Snail spells the logical operators `and`, `or` and `not`. `and` and `or` stop as soon as the answer is known, so the right side may never run. Conditions also accept integers (non-zero is true) and pointers (non-null is true).

```snail
struct Shell
    size: int

fn has_lettuce(garden: int) -> bool
    print("  (looking in garden {garden})")
    return garden > 1

fn main()
    let raining = true
    let hungry = false
    if raining and not hungry: print("stay in the shell")
    if hungry or has_lettuce(2): print("go eat")
    if hungry and has_lettuce(3): print("never printed, garden 3 is never checked")

    let count = 3
    if count: print("count is not zero")
    var home: *Shell = null
    if not home: print("no shell yet")
```

> gotcha: `&&`, `||` and `!` do not exist. `a && b` is read as `a & (&b)`, so the error looks odd:

```snail error
fn main()
    let raining = true
    let hungry = false
    if raining && hungry
        print("stay in")
```

> note: `a or b` of two pointers is a `bool`, as in a condition. To get the first pointer that is not null, write `a ?? b` ([Pick the first value that is not null](#null-coalescing)).

## While loop
id: while-loop
ask: while loop | loop while a condition | loop until done | loop with a condition | conditional loop | keep looping | while statement
tags: while, loop, condition, repeat
see: do-while, infinite-loop, for-range, break-continue

`while condition` runs its block again and again as long as the condition is true. The condition is checked before each round.

```snail
fn main()
    var distance = 0
    var minutes = 0
    while distance < 20
        distance += 7
        minutes += 1
    print("{minutes} minutes to crawl {distance} cm")

    var n = 1
    while n < 100: n *= 3
    print("{n}")
```

## Do-while: check at the end
id: do-while
ask: do while loop | repeat until | run at least once | loop with check at the end | post test loop | do loop | repeat loop
tags: loop, break, do, while, repeat, until
see: infinite-loop, while-loop, break-continue

There is no `do ... while`. Write `loop` and end the body with `if not condition: break`, so the body always runs at least once.

```snail
fn main()
    var leaves = 10
    loop                            # do
        print("munch: {leaves} leaves")
        leaves += 5
        if leaves >= 10: break      # while leaves < 10
```

The body ran once although the condition was false from the start. A `repeat ... until done` loop is the same shape: `if done: break` at the end.

## Loop over a range of numbers
id: for-range
ask: for loop | loop from 0 to n | count from 1 to 10 | range loop | for i in range | loop n times | numbered loop | inclusive range
tags: for, range, .., loop, count
see: repeat-n-times, loop-step, loop-backwards, for-loop-forms, loop-array

`for i in a..b` counts from `a` up to, but not including, `b`. To include the last number, write `b + 1`.

```snail
fn main()
    for i in 0..5
        write("{i} ")
    print("")

    let n = 3
    for i in 1..n + 1               # 1, 2 and 3
        write("{i} ")
    print("")
```

`reverse` counts down and `step k` skips: `for i in 0..10 step 2 reverse` gives 8, 6, 4, 2, 0 ([Loop with a step](#loop-step), [Count down](#loop-backwards)).

> gotcha: The end of a range is left out: `for day in 1..7` stops at 6. snailc 0.1.6 has no inclusive `..=` form, so write `1..n + 1`; Snail's source adds `lo..=hi` for the release after it.

## Repeat something n times
id: repeat-n-times
ask: repeat n times | do something 5 times | loop a number of times | times loop | repeat code | for underscore
tags: for, range, repeat, times, _
see: for-range, while-loop

Loop over `0..n` and name the counter `_` when you do not need it.

```snail
fn main()
    for _ in 0..3
        print("crawl")
    print("rest")
```

## Loop with a step
id: loop-step
ask: loop by 2 | step in a for loop | every other number | count by fives | range with step | skip numbers in a loop | for i += 2 | every other item | step
tags: step, range, loop, increment, every other
see: for-range, loop-backwards, list-chunks, for-loop-forms

Write `step k` after a range: `for i in 0..10 step 2` visits 0, 2, 4, 6 and 8. It works after an array, list, slice or `str` too, visiting every k-th item from the first.

```snail
fn main()
    for i in 0..10 step 2
        write("{i} ")
    print("")
    for i in 0..10 step 3 reverse           # the same items, last first
        write("{i} ")
    print("")
    let laps = [12, 9, 15, 7, 30]
    for i, t in laps step 2                 # i is still the item's position
        write("{i}:{t} ")
    print("")
    for c in "s.n.a.i.l" step 2
        write("{c:c}")
    print("")
```

> gotcha: `step 3 reverse` gives the stepped items last first, 9, 6, 3, 0, not 10, 7, 4, 1. To count down from 10 in threes, loop over `0..4` and use `10 - 3 * k`.

> note: The step is evaluated once, before the loop. A constant step must be positive (`a step must be positive`), and a variable that is 0 or less stops the program with its line.

## Count down: loop backwards
id: loop-backwards
ask: loop backwards | count down | reverse for loop | decrement loop | from n down to 0 | iterate in reverse | countdown | iterate list backwards | reversed loop
tags: reverse, backwards, decrement, countdown, for
see: loop-step, for-range, reverse-array, remove-while-looping

Write `reverse` after the sequence: `for i in 0..5 reverse` counts 4, 3, 2, 1, 0, and `for x in xs reverse` walks a list from its end. Nothing is copied or reversed in memory.

```snail
fn main()
    for i in 0..5 reverse
        write("{i}... ")
    print("liftoff!")
    let plants = ["moss", "fern", "clover"]
    for i, p in plants reverse              # i is still each item's position
        write("{i}:{p} ")
    print("")
    for c in "snail" reverse
        write("{c:c}")
    print("")
    for k in 5..0
        print("never printed")
```

To start the count at `n` itself, include it in the range: `for i in 0..n + 1 reverse`. `reverse` also works on the bits of a number and on `text.split(',')`, and combines with `step` and `where`.

> gotcha: A range with a larger start, such as `5..0`, is not a countdown: it is empty, so it runs zero times without any error.

## Loop forever
id: infinite-loop
ask: infinite loop | loop forever | endless loop | while true | loop until break | game loop | forever loop
tags: loop, break, forever, while, infinite
see: break-continue, do-while, while-loop

`loop` repeats its block forever, until a `break` or `return` leaves it. `while true` does the same.

```snail
fn main()
    var shell = 1
    loop
        shell *= 2
        if shell > 100
            break
    print("first power of two above 100: {shell}")
```

## Break and continue
id: break-continue
ask: break out of a loop | stop a loop early | continue | skip an iteration | exit a loop | next iteration | skip to next loop
tags: break, continue, loop, skip, exit
see: nested-loop-break, loop-where, infinite-loop, early-return

`break` leaves the loop at once. `continue` skips the rest of this round and starts the next.

```snail
fn main()
    for n in 1..20
        if n % 3 == 0
            continue                # skip multiples of 3
        if n > 10
            break                   # stop the whole loop
        write("{n} ")
    print("")
```

A `continue` at the top of a `for` body can also be written as `where` on the loop: `for n in 1..11 where n % 3 != 0` ([Skip items in a for loop](#loop-where)).

## Break out of nested loops
id: nested-loop-break
ask: break out of nested loops | break outer loop | labeled break | exit two loops | goto | stop both loops | break all loops | loop label
tags: break, nested, label, flag, return, goto
see: break-continue, early-return

`break` leaves only the innermost loop, and Snail has no loop labels or `goto`. Put the loops in a function and `return`, or set a flag and break again in the outer loop.

```snail
fn find_pair(target: int) -> (int, int)
    for a in 1..10
        for b in 1..10
            if a * b == target
                return a, b         # leaves both loops at once
    return -1, -1

fn main()
    let (a, b) = find_pair(42)
    print("{a} x {b} = 42")

    var found = false
    for row in 0..5
        for col in 0..5
            if row + col == 6
                print("row {row}, col {col}")
                found = true
                break               # leaves the inner loop only
        if found
            break                   # so leave the outer one too
```

## Every kind of for loop
id: for-loop-forms
ask: for loop syntax | kinds of for loops | for loop cheat sheet | foreach syntax | loop over anything | what can a for loop iterate | for in | python for loop equivalent | iterate over
tags: for, in, range, reverse, step, where, ref, enum, bits, split, foreach
see: for-range, loop-array, for-ref, loop-where, loop-step, loop-backwards, loop-bits, loop-tuples

`for` walks a range, an array, list or slice, the bytes of a `str`, the pieces of `text.split(...)`, an enum's members, an integer's set bits, or a seq. `reverse`, `step k` and `where cond` may follow the sequence, in any order.

```snail
enum Dir: u8
    North
    East
    South
    West

fn main()
    var laps = [12, 9, 15, 7]
    for i in 0..4: write("{i} ")                       # a range, end left out
    print("")
    for i, lap in laps: write("{i}={lap} ")             # items, with positions
    print("")
    for lap in laps reverse: write("{lap} ")            # last first
    print("")
    for i in 0..10 step 3: write("{i} ")               # every 3rd
    print("")
    for lap in laps where lap > 10: write("{lap} ")     # only some passes
    print("")
    for ref lap in laps: lap -= 1                       # change the items
    print(laps[0])
    for c in "moss": write("{c:c}.")                    # the bytes of text
    print("")
    for word in "lettuce,kale".split(','): write("[{word}] ")
    print("")
    for d in Dir: write("{d} ")                         # every enum member
    print("")
    let mask: u8 = 0b1010
    for bit in mask: write("{bit} ")                    # the set bits
    print("")
    for (name, n) in [("moss", 3), ("fern", 1)]: write("{name}:{n} ")
    print("")
```

A body of one statement may follow the colon, as here. Each form has its own entry: [ranges](#for-range), [arrays and lists](#loop-array), [`for ref`](#for-ref), [`where`](#loop-where), [`step`](#loop-step), [`reverse`](#loop-backwards), [text](#loop-characters), [split](#split-lazy), [enums](#loop-enum), [bits](#loop-bits), [tuples](#loop-tuples) and [generators](#generators).

> note: A loop over a seq (a generator or a `base/seq` query) makes its items one at a time, so `reverse`, `step` and `ref` do not apply there; `where` and an index do.

## Change items while looping: for ref
id: for-ref
ask: change items in a loop | modify list while iterating | for ref | loop by reference | update every element | mutate items in foreach | foreach by reference | edit array in loop | for &x in xs | loop variable cannot be changed
tags: ref, for, loop, change, in place, mutate, copy
see: loop-array, array-of-structs, map-list, fill-array, ref-parameters

`for ref x in xs` names each item where it is stored, so assigning `x` or its fields changes the list itself. A plain `for x in xs` gives a copy, and changing that is an error.

```snail
struct Snail
    name: str
    hp: int

fn main()
    var herd = [Snail("Gus", 3), Snail("Shelly", 1), Snail("Turbo", 5)]
    for ref s in herd
        s.hp -= 1                           # changes the stored snail
    for ref s in herd where s.hp == 0
        s = Snail("egg", 1)                 # replaces the whole item
    for s in herd
        print(s)
    var laps = [12, 9, 15]
    for i, ref t in laps                    # with the position too
        t += i
    print(laps[0], laps[1], laps[2])
```

It works on any list or slice, and on an array declared with `var`. Methods that change fields work on a `ref` item too: `for ref e in enemies: e.hit()`.

```snail error
fn main()
    var laps = [12, 9, 15]
    for t in laps
        t *= 2
```

> gotcha: A list's items move when it grows, so do not push onto the list you are walking while you still use its `ref` item. A `let` array cannot be looped with `ref` (`cannot be changed; declare it with 'var'`).

## Skip items in a for loop: where
id: loop-where
ask: for loop with condition | skip items in a loop | filter in a for loop | loop where | for if | only loop over matching items | continue if | list comprehension if | for each where
tags: where, for, filter, skip, continue, condition
see: break-continue, filter-list, for-loop-forms, list-retain

`for x in xs where cond` runs the body only for the passes where `cond` holds. The condition sees the loop's variables, the index too, and mixes with `reverse`, `step` and `ref`.

```snail
fn main()
    let laps = [12, 40, 9, 55, 15, 31]
    for t in laps where t < 20
        write("{t} ")
    print("")
    for i, t in laps where i % 2 == 0 and t > 10
        write("{i}:{t} ")
    print("")
    for n in 1..30 where n % 7 == 0
        write("{n} ")
    print("")
    for t in laps reverse where t > 30
        write("{t} ")
    print("")
```

`where cond` is the same as `if not cond: continue` at the top of the body, and the index still counts every item, skipped or not. To keep the matching items in a list, see [Filter a list](#filter-list).

## Loop over the set bits of a number
id: loop-bits
ask: loop over set bits | iterate bits | for each bit set | bitmask loop | bitboard loop | which bits are set | enumerate flags | bit iteration | for bit in mask
tags: bits, mask, for, unsigned, pop, first, bitboard
level: intermediate
see: bit-set, set-of-items, bitwise-operators, bit-tricks

`for bit in mask` visits the positions of the set bits of an unsigned integer, lowest first, as `int`; with `reverse`, highest first. On a `@bits` set it gives the members themselves ([Make a set](#set-of-items)).

```snail
fn main()
    let seats: u16 = 0b1001_0110
    for bit in seats
        write("{bit} ")
    print("")
    for bit in seats reverse
        write("{bit} ")
    print("")
    print("{seats.count} set, lowest {seats.first}, highest {seats.last}")
    var left = seats
    while left != 0
        let b = left.pop()                  # takes the lowest set bit out
        write("{b} ")
    print("")
```

The loop needs an unsigned type. A plain `int` is an error that lists what a `for` can walk:

```snail error
fn main()
    let mask = 0b1010
    for bit in mask
        print(bit)
```

## Unpack tuples in a for loop
id: loop-tuples
ask: for key value in pairs | unpack in a for loop | destructure in loop | loop over pairs | for (a, b) in list | tuple unpacking loop | iterate list of tuples | for name, value
tags: tuple, unpack, for, pairs, destructure, _
see: array-of-tuples, map-loop, zip-lists, constant-table

`for (name, count) in pairs` unpacks each tuple into names; `for i, (name, count) in pairs` adds the position. It works on arrays, lists and constants of tuples, and on seqs that give tuples, such as a map's `items()`.

```snail
const Menu = [("lettuce", 15), ("kale", 30), ("moss", 5)]

fn main()
    for (food, cal) in Menu
        print("{food:-8} {cal}")
    for i, (food, _) in Menu where i > 0    # _ skips a part
        print("{i}: {food}")
    var trail: [..](int, int)
    trail.push((0, 0))
    trail.push((3, 4))
    for (x, y) in trail reverse
        print("at {x},{y}")
    trail.free()
```

> gotcha: `for name, count in pairs` without parentheses means an index and an item: `name` would be the position and `count` the whole tuple.

## Pick the first value that is not null: ??
id: null-coalescing
ask: null coalescing | ?? operator | default if null | elvis operator | or else default | value or default | null pointer fallback | nullish coalescing | ifnull
tags: ??, null, pointer, optional, default, fallback, or
see: optional-or, null-pointer, ternary, optional-values

`a ?? b` gives `a` unless it is null, and `b` otherwise; `b` is evaluated only when needed. It works on pointers, `cstr`, function values and optional values `T?`, and chains: `a ?? b ?? c`.

```snail
struct Shell
    name: str

fn digit_in(s: str) -> int?                 # a number, or none
    for c in s
        if '0' <= c <= '9': return c - '0'
    return null

fn main()
    var spare = Shell("spare")
    var home: *Shell = null
    let shelter = home ?? &spare
    print(shelter.name)
    print(digit_in("bed 4") ?? -1, digit_in("roof") ?? -1)
    var borrowed: *Shell = null
    print((borrowed ?? home ?? &spare).name)
```

On a `T?`, `or` reads the same and also takes `or return`, `or break`, `or continue` and `or panic(...)` ([Use a value that may be missing](#optional-or)).

> gotcha: On two pointers, `a or b` is a `bool`, not the first pointer, so `(home or &spare).name` is an error (`bool has no field or method 'name'`). Write `??`.

## Match: switch on a value
id: match-statement
ask: switch statement | switch case | case statement | match | match on enum | select case | pattern matching | when statement | switch on string
tags: match, switch, case, enum, else, str
see: match-expression, match-multiple, match-range, match-exhaustive, define-enum, string-switch

`match value` runs the arm whose value matches, like a `switch`. It works on integers, characters, enums and text; an arm's body may follow its colon or be an indented block.

```snail
enum Weather
    Sunny
    Rainy
    Foggy

fn advise(w: Weather)
    match w
        Sunny: print("{w}: stay in the shade")
        Rainy
            print("{w}: time for a walk")
            print("  the lettuce is fresh")
        Foggy: print("{w}: move slowly")

fn main()
    advise(Rainy)
    advise(Sunny)
```

A match statement may leave values out; then nothing happens for them. Add `else:` to catch the rest. Text labels are written as string literals or string constants:

```snail
const Quit = "quit"

fn main()
    for cmd in ["go", "q", "dance"]
        match cmd
            "go", "crawl": print("{cmd}: off we go")
            Quit, "q": print("{cmd}: back in the shell")
            else: print("{cmd}: unknown command")
```

> gotcha: Arms never fall through, so there is no `break` to write. A `break` inside a match leaves the loop around it.

> note: Floats cannot be matched (`match needs an integer, enum or str value`); compare them with `if` and `elif`.

## Match as an expression
id: match-expression
ask: match expression | switch expression | assign from a switch | match returns a value | when expression | pick a value by case | lookup by case
tags: match, expression, else, enum, value
see: match-statement, match-multiple, match-exhaustive, ternary

`let x = match value` gives the value of the arm that matches. Every possible value needs an arm, so add an `else` unless you name every member of an enum.

```snail
enum Size
    Small
    Medium
    Large

fn main()
    for s in [Small, Medium, Large]
        let grams = match s
            Small: 5
            Medium: 12
            Large: 30
        print("{s}: {grams} g of lettuce")

    let n = 7
    let parity = match n % 2
        0: "even"
        else: "odd"
    print("{n} is {parity}")
```

Only the chosen arm is evaluated. Leaving out the `else` on an integer is an error:

```snail error
fn main()
    let n = 7
    let word = match n
        0: "zero"
        1: "one"
    print(word)
```

## Match several values in one arm
id: match-multiple
ask: multiple values in one case | switch case fallthrough | several cases same code | match or | default case | switch default | case 1, 2, 3 | combine cases
tags: match, case, else, default, comma, range
see: match-statement, match-range, match-expression

List several values separated by commas to share one arm, and write `else` for everything else (the `default` of a switch). Single values, [ranges](#match-range) and text labels may be mixed in one arm.

```snail
fn main()
    for day in [1, 6, 9]
        match day
            1, 2, 3, 4, 5: print("day {day}: race training")
            6, 7: print("day {day}: rest in the shell")
            else: print("day {day}: not a day of the week")

    for key in "wK7?"
        match key
            'w', 'k': print("w or k: up")
            's', 'j': print("s or j: down")
            'A'..'Z' + 1, '0'..'9' + 1: print("{key:c}: a capital or a digit")
            else: print("{key:c}: not a move")
```

> gotcha: A value may appear in only one arm. Naming `'w'` and then `'a'..'z' + 1` is an error (`this range covers a case already covered`): leave `'w'` to the range, or split the range around it.

## Match a range of numbers
id: match-range
ask: switch with ranges | match a range | case 1 to 10 | between two numbers | grade from a score | ranges in match | if between | match characters a to z
tags: match, range, between, grade, characters
see: match-multiple, if-else, char-classify

An arm's label may be a range, `lo..hi`, which like every range leaves out `hi`: `90..101:` matches 90 to 100. Ranges work on integers and characters and may share an arm with single values.

```snail
fn grade(score: int) -> str
    return match score
        90..101: "A"
        80..90: "B"
        70..80: "C"
        else: "keep crawling"

fn kind(c: u8) -> str
    return match c
        '0'..'9' + 1: "digit"
        'a'..'z' + 1, 'A'..'Z' + 1, '_': "letter"
        ' ', '\t': "space"
        else: "other"

fn main()
    print(grade(95), grade(81), grade(100), grade(40))
    for c in "a1 _?"
        write("{kind(c)} ")
    print("")
```

Write `'z' + 1` to include `'z'`. Ranges may not overlap each other or a single value, and may not be empty:

```snail error
fn main()
    let grams = 12
    match grams
        0..10: print("tiny")
        5..50: print("medium")
```

## Make match cover every enum member
id: match-exhaustive
ask: exhaustive switch | match every case | compiler checks all enum cases | missing case in switch | non exhaustive match | forgot a case | no else in match | switch without default
tags: match, enum, exhaustive, else, return
level: intermediate
see: match-expression, match-statement, keyed-array, define-enum

A `match` expression on an enum without `else` must name every member, so adding a member to the enum makes each such match an error until it handles the new one. A match statement that names every member and returns from every arm may end a function without a last `return`.

```snail
enum Weather
    Sunny
    Rainy
    Foggy

fn advice(w: Weather) -> str
    match w                                 # every member returns: no return needed after
        Sunny: return "stay in the shade"
        Rainy: return "time for a walk"
        Foggy: return "move slowly"

fn main()
    for w in Weather
        let pace = match w
            Sunny: 1
            Rainy: 3
            Foggy: 2
        print("{w}: {advice(w)}, pace {pace}")
```

Leave one member out and the compiler stops:

```snail error
enum Weather
    Sunny
    Rainy
    Foggy

fn pace(w: Weather) -> int
    return match w
        Sunny: 1
        Rainy: 3

fn main()
    print(pace(Foggy))
```

> tip: An `else:` arm turns the check off, so leave it out of matches that should grow with the enum. Tables of values per member get the same check from [keyed array literals](#keyed-array).

## Defer: run code on the way out
id: defer
ask: defer | finally | cleanup at the end | run code when function returns | try finally | always run | on exit | clean up resources
tags: defer, finally, cleanup, return, block
see: with-block, defer-free, early-return

`defer stmt` runs `stmt` when the current block ends, however it ends: falling off the end, `return`, `break` or `continue`. Several defers run last-first.

```snail
fn water(plants: int) -> bool
    print("open the tap")
    defer print("close the tap")
    if plants == 0
        return false                # the tap still closes
    print("water {plants} plants")
    return true

fn main()
    water(3)
    water(0)
```

A `defer` followed by an indented block defers the whole block. Deferring costs nothing at run time: the compiler copies the code to each exit.

> gotcha: A defer belongs to its block, not to the function as in Go: a `defer` inside a loop body runs at the end of every round.

## With: close a resource automatically
id: with-block
ask: with statement | using statement | try with resources | context manager | auto close | raii | scoped resource | open and close automatically
tags: with, end, defer, resource, close, raii
see: defer, methods, defer-free

`with value` opens a block and calls `value.end()` when the block ends, however it is left. `with name = value` also names the value inside the block.

```snail
struct Tap
    name: str

    fn end()
        print("close the {name} tap")

fn open_tap(name: str) -> Tap
    print("open the {name} tap")
    return Tap(name)

fn fill(buckets: int)
    with t = open_tap("well")
        if buckets == 0: return     # the tap still closes
        print("fill {buckets} buckets at the {t.name}")

fn main()
    with open_tap("garden")
        print("water the lettuce")
    fill(2)
    fill(0)
```

Any type with an `end()` method works: files, UI rows, timers or tags that must be closed. Like `defer`, it costs nothing at run time: the call to `end()` is written out at each exit.

## FizzBuzz
id: fizzbuzz
ask: fizzbuzz | fizz buzz | classic interview loop | multiples of 3 and 5 | print fizz and buzz | modulo loop example
tags: fizzbuzz, for, elif, %, example, match
see: for-range, if-else, match-multiple

Count with `for i in 1..16`, test the remainder with `%`, and check 15 first, because 15 is also a multiple of 3 and 5.

```snail
fn main()
    for i in 1..16
        if i % 15 == 0
            print("FizzBuzz")
        elif i % 3 == 0
            print("Fizz")
        elif i % 5 == 0
            print("Buzz")
        else
            print("{i}")
```

The pattern repeats every 15 numbers, so a `match` on `i % 15` with several values per arm works too:

```snail
fn main()
    for i in 1..16
        match i % 15
            0: print("FizzBuzz")
            3, 6, 9, 12: print("Fizz")
            5, 10: print("Buzz")
            else: print(i)
```

## Return early from a function
id: early-return
ask: return early | exit a function early | guard clause | stop a function | return from the middle | bail out | leave a function
tags: return, guard, early, exit, or return
see: no-return-value, defer, break-continue, exit-code, optional-or

`return` leaves the function at once, from anywhere, even from inside loops. In a function without a result, a bare `return` does the same.

```snail
fn first_big(leaves: []int) -> int
    for i, n in leaves
        if n > 10
            return i                # found it: stop looking
    return -1

fn eat(leaves: int)
    if leaves <= 0
        print("nothing to eat")
        return
    print("munching {leaves} leaves")

fn main()
    print("{first_big([3, 8, 14, 20])} {first_big([1, 2])}")
    eat(0)
    eat(5)
```

For a value that may be missing, `let v = find(key) or return` returns when there is none ([Use a value that may be missing](#optional-or)). `exit(code)` and `panic(message)` end the whole program instead. See [Exit with a status code](#exit-code).
