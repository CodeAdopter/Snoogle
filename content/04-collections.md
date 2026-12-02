---
id: collections
label: Arrays & lists
order: 4
blurb: Arrays, growing lists and slices: sorting, searching, stacks, queues, maps and sets.
icon: list
---

## Make an array
id: make-array
ask: make an array | create an array | declare an array | array literal | fixed size array | initialize an array | new array | array of strings | [N]T
tags: array, literal, [N]T, fixed, declare, var
see: make-list, array-length, array-access, fill-array

Write the items in brackets, `[2, 3, 5]`, or declare the type `[N]T` to get N zeroed items. An array's size is fixed when it is made.

```snail
fn main()
    let primes = [2, 3, 5, 7]               # a [4]int, typed from its first item
    let weights: [3]f64 = [1.5, 2.0, 0.5]
    var shells: [5]int                      # five zeros
    shells[0] = 9
    print("{primes[3]} {weights[0]} {shells[0]} {shells[4]}")
```

Use `var` for an array whose items you will change. For a row of items that grows, use a list, `[..]T` ([Make a list that grows](#make-list)).

## Get the length of an array
id: array-length
ask: array length | length of a list | size of an array | how many items in a list | count elements | len | .len | list size | array count | len()
tags: len, cap, length, size, count
see: make-array, list-resize-reserve, empty-list-check, last-element

`.len` gives the number of items in an array, list, slice or text, as an `i64`. Lists also have `.cap`, the room they have before they must grow.

```snail
fn main()
    let days = ["mon", "tue", "wed"]
    var trail: [..]int
    for step in [4, 8, 15, 16]
        trail.push(step)
    print("{days.len} days, {trail.len} steps")
    print("last step: {trail[trail.len - 1]}")
```

> gotcha: `.len` is a field, not a function: `len(xs)` is an unknown name and `xs.len()` is an error.

## Get or set an element
id: array-access
ask: get an element | access array element | index an array | set an element | change an item in a list | array index | element at position | first element | update array item | xs[i]
tags: index, element, [], zero-based, bounds
see: last-element, array-length, bounds-checks, multi-dim-array

`xs[i]` reads item `i`, counting from 0, and `xs[i] = v` replaces it. Indexing works the same on arrays, lists, slices and text.

```snail
fn main()
    var lettuces = [10, 20, 30]
    print("first {lettuces[0]}, second {lettuces[1]}")
    lettuces[1] = 25
    lettuces[2] += 5
    print("{lettuces[0]} {lettuces[1]} {lettuces[2]}")
```

Debug builds check every index and stop the program at a bad one:

```snail panics
fn main()
    let lettuces = [10, 20, 30]
    let i = 5
    print("{lettuces[i]}")
```

> note: Release builds (`-c release`) skip the check, so a bad index there reads whatever memory comes next. See [Debug and release builds](#debug-vs-release).

## Make a 2D array (grid)
id: multi-dim-array
ask: 2d array | two dimensional array | grid | matrix | multidimensional array | array of arrays | nested array | game board | [H][W]T
tags: 2d, grid, matrix, nested, rows, columns
see: list-of-lists, make-array, loop-array

`[H][W]T` is H rows of W items each; index it `grid[row][col]`. Literals nest too: `[[1, 2], [3, 4]]`.

```snail
const W = 4
const H = 3

fn main()
    var garden: [H][W]u8
    for row in 0..H
        for col in 0..W
            garden[row][col] = '.'
    garden[1][2] = '@'                      # a snail in row 1, column 2
    for row in garden
        print(row[0..W] as str)
    let matrix = [[1, 2], [3, 4]]
    print("{matrix[1][0]}, {garden.len} rows of {garden[0].len}")
```

A function can take a grid as `[][W]u8`, a slice of rows. When the size is known only at run time, use a [list of lists](#list-of-lists), or one list indexed `row * width + col`.

## Loop through an array
id: loop-array
ask: loop through an array | iterate over a list | for each item | foreach | loop with index | enumerate | for loop over array | iterate list | for x in xs | for i, x in xs
tags: for, in, foreach, enumerate, index, iterate, reverse
see: for-loop-forms, for-ref, loop-where, loop-backwards, print-array, break-continue

`for x in xs` visits every item of an array, list or slice in order; `for i, x in xs` also gives each item's position.

```snail
fn main()
    let racers = ["Gus", "Shelly", "Turbo"]
    for name in racers
        print("go, {name}!")
    for i, name in racers
        print("{i + 1}. {name}")
    for name in racers reverse              # last first
        write("{name} ")
    print("")
```

`reverse`, `step k` and `where cond` may follow the list, in any order: see [Every kind of for loop](#for-loop-forms).

> gotcha: The loop variable is a copy, and changing it is an error that says so (`'name' is a copy of the loop's item`). To change the items, write `for ref x in xs` ([Change items while looping](#for-ref)).

> note: `print("{xs}")` cannot print a whole array (`cannot print a [3]int`): loop and `write` each item, as in [Print an array](#print-array).

## Make a list that grows
id: make-list
ask: make a list | list | dynamic array | growable array | vector | arraylist | resizable array | list that grows | append to an array | [..]T | std vector
tags: list, [..]T, dynamic, vector, ArrayList, push, grow
see: list-push-pop, make-array, list-clear-free, return-list, empty-list-literal

`[..]T` is a list that grows as you `push` items. A new list is empty and needs no setup.

```snail
fn main()
    var garden: [..]str
    garden.push("lettuce")
    garden.push("clover")
    for plant in ["moss", "fern"]
        garden.push(plant)
    print("{garden.len} plants, the third is {garden[2]}")
    garden.free()
```

Lists index, slice and loop like arrays, and pass wherever a slice `[]T` is expected.

> gotcha: There is no list literal with items: `var xs: [..]int = [1, 2, 3]` is an error (`expected [..]int, found [3]int`). Push the items of an array literal in a loop, as above. An empty `[]` does work where a list is wanted ([Write an empty list](#empty-list-literal)).

## Push and pop
id: list-push-pop
ask: add to a list | append | push to a list | pop from a list | remove the last item | push_back | append item to array | list add | push | pop | pop from empty list
tags: push, pop, append, add, last, empty
see: make-list, stack, list-remove, list-insert, array-of-structs

`xs.push(v)` adds `v` at the end of a list; `xs.pop()` removes the last item and returns it.

```snail
fn main()
    var basket: [..]int
    basket.push(3)
    basket.push(7)
    basket.push(11)
    let last = basket.pop()
    print("took {last}, {basket.len} left, the last is now {basket[basket.len - 1]}")
    while basket.len > 0                    # pop only while something is left
        write("{basket.pop()} ")
    print("")
```

`xs.add()` also grows the list by one: it appends a zeroed item and gives a pointer to fill it in ([Array of structs](#array-of-structs)).

> gotcha: `pop()` on an empty list stops the program in every build:

```snail panics
fn main()
    var basket: [..]int
    print(basket.pop())
```

## Remove an item from a list
id: list-remove
ask: remove an item from a list | delete an element | remove at index | remove by value | splice | erase | list remove | delete from array | remove()
tags: remove, delete, splice, erase, index
see: swap-remove, list-retain, list-push-pop, find-in-array, remove-while-looping, list-insert

`xs.remove(i)` takes out item `i`, shifts the later items down to keep their order, and returns it. To remove a value, find its position first.

```snail
fn main()
    var line: [..]str
    for name in ["Gus", "Shelly", "Turbo", "Pip"]
        line.push(name)
    let gone = line.remove(1)
    print("{gone} left the line")
    for i, name in line
        if name == "Turbo"
            line.remove(i)
            break                           # stop: the positions have moved
    for name in line
        write("{name} ")
    print("")
```

- When the order does not matter, `xs.swap_remove(i)` moves the last item into the hole instead, so nothing shifts ([Remove an item fast](#swap-remove)).
- To remove every item equal to a value, or every item that fails a test, `xs.retain(|n| n != "Turbo")` does it in one pass ([Keep only the items that pass a test](#list-retain)).

> note: `remove` checks its index in every build, release too.

## Insert at a position
id: list-insert
ask: insert into a list | insert at index | add at a position | insert at the front | prepend | list insert | splice insert | unshift | insert()
tags: insert, prepend, shift, position, push, ref, generic
see: list-remove, list-push-pop, ref-parameters, generics

Lists have no `insert` method (`[..]int has no method 'insert'`): push to grow the list by one, shift the later items up one place, last first, then store the new item.

```snail
fn insert[T](ref xs: [..]T, at: int, value: T)
    xs.push(value)                          # makes room at the end
    for i in at + 1..xs.len reverse         # shift the later items up, last first
        xs[i] = xs[i - 1]
    xs[at] = value

fn main()
    var heights: [..]int
    for h in [10, 20, 40]
        heights.push(h)
    insert(ref heights, 2, 30)
    insert(ref heights, 0, 5)               # at the front
    for h in heights
        write("{h} ")
    print("")
    var names: [..]str
    names.push("Gus")
    insert(ref names, 0, "Ada")             # the same function, for text
    print(names[0], names[1])
```

`[T]` makes `insert` work for any item type ([Generic functions](#generics)). Inserting at the front of a long list moves every item; a [queue](#queue) takes items from the front without moving any.

> gotcha: The list parameter needs `ref`. Without it the function gets a copy of the list's handle, and the caller's list never learns its new length.

## Empty or free a list
id: list-clear-free
ask: clear a list | empty a list | free a list | delete all items | release list memory | reset a list | list clear | dispose of a list | memory leak list
tags: clear, free, memory, defer, capacity
see: list-resize-reserve, defer-free, free-memory, make-list

`xs.clear()` empties a list but keeps its memory for reuse; `xs.free()` gives the memory back. Both leave an empty list you can push to again.

```snail
fn main()
    var crumbs: [..]int
    for i in 0..20
        crumbs.push(i)
    print("len {crumbs.len}, cap {crumbs.cap}")
    crumbs.clear()
    print("after clear: len {crumbs.len}, cap {crumbs.cap}")
    crumbs.free()
    print("after free:  len {crumbs.len}, cap {crumbs.cap}")
```

Snail has no garbage collector: a list's memory stays until you free it. `defer xs.free()` right after the declaration frees it however the function ends.

## Resize and reserve
id: list-resize-reserve
ask: resize a list | set the length of a list | reserve capacity | preallocate | list capacity | shrink a list | truncate a list | grow a list to a size | resize | reserve
tags: resize, reserve, cap, capacity, truncate
see: list-clear-free, fill-array, make-list

`xs.resize(n)` sets the length, adding zeroed items or dropping items from the end. `xs.reserve(n)` makes room for `n` items without changing the length, so later pushes need not move the list.

```snail
fn main()
    var scores: [..]int
    scores.reserve(100)
    print("len {scores.len}, cap {scores.cap}")
    scores.resize(3)                        # three zeros
    scores[2] = 7
    print("len {scores.len}: {scores[0]} {scores[1]} {scores[2]}")
    scores.resize(1)                        # keeps only the first
    print("len {scores.len}, cap {scores.cap}")
```

## Slice an array
id: slice-array
ask: slice an array | subarray | part of an array | sublist | array range | first n items | xs[a..b] | slice of a list | view into an array | subrange
tags: slice, [], range, view, subarray, []T
see: pass-array-to-function, substring, array-access, list-chunks

`xs[a..b]` is a slice, `[]T`, of items `a` up to but not including `b`. A slice is a window onto the same items, not a copy, so changing it changes the original.

```snail
fn main()
    var row = [1, 2, 3, 4, 5, 6]
    let middle = row[2..5]                  # items 2, 3 and 4
    print("{middle.len} items, starting with {middle[0]}")
    middle[0] = 30
    print("row[2] is now {row[2]}")
    let tail = row[4..row.len]              # from item 4 to the end
    for x in tail
        write("{x} ")
    print("")
```

> gotcha: Both ends are required: `xs[2..]` is an error. Write `xs[2..xs.len]` or `xs[0..3]`.

> note: A slice of a list points into the list's storage, which moves when the list grows. Take slices after the last push.

## Pass an array to a function
id: pass-array-to-function
ask: pass an array to a function | array parameter | function takes a list | pass a list | slice parameter | []T parameter | array argument | pass array by reference
tags: slice, parameter, []T, ref, function, argument
see: slice-array, return-list, ref-parameters, function-parameter, for-ref

Declare the parameter as a slice, `[]T`: it accepts an array, a list, or a slice of either. The function works on the caller's items, so the caller sees any changes.

```snail
fn total(xs: []int) -> int
    var sum = 0
    for x in xs
        sum += x
    return sum

fn double_all(xs: []int)
    for ref x in xs                         # the caller's items, changed in place
        x *= 2

fn main()
    var shells = [3, 5, 4]
    var more: [..]int
    more.push(10)
    double_all(shells)
    print("{total(shells)} {total(more)} {total(shells[0..2])}")
```

A parameter typed `[3]int` instead takes its own copy of the whole array.

> gotcha: To push to or pop from the caller's list, take it as `ref xs: [..]T` and call `f(ref xs)`. A plain `[..]T` parameter is a copy of the list's handle: what it pushes never shows up in the caller's list.

## Return a list from a function
id: return-list
ask: return a list from a function | return an array | function returns a list | build and return a list | return a vector | -> [..]T | return array from function
tags: return, list, [..]T, free, ownership
see: make-list, pass-array-to-function, multiple-return, list-clear-free, empty-list-literal

Return a `[..]T`: its items live on, and the caller owns them and frees them when done. A function may also return a fixed-size array, such as `-> [3]int`.

```snail
fn evens_below(n: int) -> [..]int
    var out: [..]int
    for i in 0..n step 2
        out.push(i)
    return out

fn main()
    var evens = evens_below(10)
    defer evens.free()
    for x in evens
        write("{x} ")
    print("")
```

To return no items, `return []` gives an empty list ([Write an empty list](#empty-list-literal)).

> gotcha: Never return a slice of a local array (`return buf[0..n]`). It compiles, but the array is gone once the function returns. Return a list, or the array itself.

## Arrays copy, lists share
id: copy-array-vs-list
ask: copy an array | clone a list | copy a list | duplicate an array | deep copy | arrays by value | lists by reference | why did my list change | shallow copy
tags: copy, clone, value, reference, handle, share, to_list
see: make-list, pass-array-to-function, struct-copy, copy-memory

Assigning an array copies its items. Assigning a list copies only its handle, so both names share one set of items. To copy a list's items, push them into a new list.

```snail
fn main()
    var a = [1, 2, 3]
    var b = a                               # a real copy
    b[0] = 100
    print("arrays: {a[0]} {b[0]}")
    var xs: [..]int
    xs.push(1)
    var ys = xs                             # the same items
    ys[0] = 100
    print("lists:  {xs[0]} {ys[0]}")
    var clone: [..]int
    for x in xs
        clone.push(x)
    clone[0] = 7
    print("clone:  {xs[0]} {clone[0]}")
```

For a large list, `clone.resize(xs.len)` followed by `copy(clone.ptr, xs.ptr, xs.len)` copies every item in one call. With base mounted, `xs.to_list()` from `base/seq` makes the copy too.

> gotcha: Free a shared list only once: `xs.free()` also releases the items `ys` sees.

## Sort a list
id: sort-list
ask: sort a list | sort an array | order numbers | sort ascending | sort strings alphabetically | sort() | arrange in order | sort numbers | sorted
tags: sort, order, ascending, stable
see: sort-descending, sort-structs, sort-strings, sort-multiple-keys, binary-search

`xs.sort()` sorts a list, array or slice in place, smallest first. Numbers and enums sort by `<`, text by its bytes.

```snail
fn main()
    var times = [42, 7, 19, 3, 25]
    times.sort()
    for t in times
        write("{t} ")
    print("")
    var names = ["Turbo", "gus", "Shelly", "Pip"]
    names.sort()
    for n in names
        write("{n} ")
    print("")
```

Byte order puts every capital letter before every lowercase one, so `gus` comes last. `xs[2..5].sort()` sorts just part of `xs`. The sort is stable: items that compare equal keep their order.

> gotcha: An array declared with `let` cannot be sorted (`cannot be changed; declare it with 'var'`), since sorting changes it.

## Sort in descending order
id: sort-descending
ask: sort descending | reverse sort | sort largest first | sort high to low | sort in reverse order | biggest first | sort desc | sort with lambda | sort strings z to a
tags: sort, descending, reverse, lambda, comparison
see: sort-list, sort-structs, reverse-array, lambda, top-k

Pass `sort` a comparison that is true when its first argument must come first: `xs.sort(|a, b| a > b)` puts the largest first.

```snail
fn main()
    var scores = [12, 45, 7, 30, 18]
    scores.sort(|a, b| a > b)
    for s in scores
        write("{s} ")
    print("")
    var names = ["moss", "fern", "clover", "kale"]
    names.sort(|a, b| a > b)                # text compares by its bytes, so Z to A
    for n in names
        write("{n} ")
    print("")
```

The same comparison works on any type that has `>`: numbers, enums, text, or a struct that declares its own.

## Sort objects by a field
id: sort-structs
ask: sort an object | sort objects by property | sort by field | sort a list of structs | sort by key | sort by attribute | custom sort | sort with comparator | sort records | sort by name
tags: sort, struct, field, comparator, lambda, key, object, stable
see: sort-list, sort-descending, sort-multiple-keys, define-struct, compare-strings

Give `sort` a comparison of the field: `herd.sort(|a, b| a.speed > b.speed)` orders structs fastest first. The comparison is true when `a` must come before `b`.

```snail
struct Snail
    name: str
    speed: int

fn main()
    var herd = [Snail("Gus", 3), Snail("Turbo", 9), Snail("Shelly", 5), Snail("Pip", 3)]
    herd.sort(|a, b| a.speed > b.speed)
    for s in herd
        print("{s.name:-7} {s.speed}")
    herd.sort(|a, b| a.name < b.name)       # a str field sorts the same way
    print(herd[0].name, herd[1].name, herd[2].name, herd[3].name)
```

The sort is stable: Gus and Pip are equally fast, so they keep their order. To break ties with a second field, see [Sort by several keys](#sort-multiple-keys).

## Sort by several keys
id: sort-multiple-keys
ask: sort by two fields | sort by multiple keys | then by | sort by score then name | secondary sort key | tie breaker sort | ThenBy | compound sort | stable sort | is sort stable
tags: sort, stable, key, then, comparator, tie
level: intermediate
see: sort-structs, sort-list, function-parameter

Compare the first key, and the next one only when the first keys are equal. A named function reads best when there are several keys.

```snail
struct Snail
    name: str
    speed: int

fn faster(a: Snail, b: Snail) -> bool
    if a.speed != b.speed: return a.speed > b.speed
    return a.name < b.name                  # the same speed: by name

fn main()
    var herd = [Snail("Turbo", 9), Snail("Pip", 3), Snail("Ada", 9), Snail("Gus", 3), Snail("Shelly", 5)]
    herd.sort(faster)
    for s in herd
        print("{s.name:-7} {s.speed}")
    herd.sort(|a, b| a.name < b.name)       # minor key first,
    herd.sort(|a, b| a.speed < b.speed)     # then the major key
    for s in herd
        write("{s.name} ")
    print("")
```

`sort` is stable, so two sorts work too: sort by the minor key, then by the major one, and items equal in the major key keep the order the first sort gave them.

> gotcha: Tuples do not compare (`cannot compare (int, str) with (int, str)`), so a key such as `(speed, name)` will not sort; compare the fields one by one as `faster` does.

## Reverse an array
id: reverse-array
ask: reverse an array | reverse a list | flip a list | backwards order | reverse in place | reversed | reverse() | invert order
tags: reverse, swap, backwards, while, generic
see: loop-backwards, reverse-string, sort-descending, swap-values

There is no `reverse()` method: swap the first and last items, then walk inwards until the two positions meet. To only visit the items last first, write `reverse` after the loop's sequence instead; nothing moves.

```snail
fn reverse[T](xs: []T)
    var i = 0
    var j = xs.len - 1
    while i < j
        (xs[i], xs[j]) = (xs[j], xs[i])     # swap the two ends
        i += 1
        j -= 1

fn main()
    var trail = [1, 2, 3, 4, 5]
    reverse(trail)
    for x in trail
        write("{x} ")
    print("")
    for x in trail reverse                  # visit backwards: trail stays as it is
        write("{x} ")
    print("")
```

With base mounted, `base/seq`'s `xs.reversed()` gives the items last first, also without copying them.

## Find an item in an array
id: find-in-array
ask: find an item in an array | check if an array contains | contains | index of | in operator on array | search a list | includes | item in list | indexOf | linear search
tags: find, contains, index, search, in, linear, generic
since: 0.1.4
see: binary-search, count-occurrences, hash-map, set-of-items, seq-queries

`x in xs` is whether an array, slice or list holds `x`, comparing items with `==` from the first; `not in` is the opposite. A list written in place, `x in [a, b]`, is the comparisons written out, and `x in lo..hi` is `lo <= x and x < hi`.

```snail
fn main()
    let pantry = ["lettuce", "clover", "moss"]
    print("moss" in pantry, "mint" in pantry, "mint" not in pantry)
    let roll = 4
    if roll in [1, 6]: print("edge")
    if roll in 2..6: print("middle")
```

For the position, loop and compare. Written with a type parameter, one small function finds an item in any array or list and returns its position, or -1 when it is missing.

```snail
fn index_of[T](xs: []T, wanted: T) -> int
    for i, x in xs
        if x == wanted
            return i
    return -1

fn main()
    let pantry = ["lettuce", "clover", "moss"]
    print("clover at {index_of(pantry, "clover")}")
    print("mint at {index_of(pantry, "mint")}")
    print("7 at {index_of([3, 7, 9], 7)}")
```

With base mounted, `base/seq` has these ready: `contains(value)`, `index_of(test)` and `any(test)`.

```snail lib=base
use base/seq

fn main()
    let pantry = ["lettuce", "clover", "moss"]
    print(pantry.contains("moss"), pantry.contains("mint"))
    print(pantry.index_of(|p| p.len == 4), pantry.any(|p| p[0] == 'c'))
```

> gotcha: With an integer on the right, `in` tests a bit instead: `3 in mask` is whether bit 3 of `mask` is set.

For many lookups, a sorted array with [binary search](#binary-search) or a [set](#set-of-items) is faster, and `key in set` works there too.

## Sum and average
id: sum-array
ask: sum an array | add up a list | total of numbers | average of an array | mean | sum() | sum of a list | calculate the average
tags: sum, average, mean, total, f64
see: min-max-array, integer-division, format-numbers, loop-array, seq-queries

Add the items up in a loop. For the average, convert to `f64` before dividing, since integer division drops the fraction.

```snail
fn main()
    let laps = [12, 15, 9, 14]
    var total = 0
    for t in laps
        total += t
    let average = total as f64 / laps.len as f64
    print("total {total}, average {average:.2}")
    print("integer average {total / laps.len}")
```

With base mounted, `base/seq` gives both in one call each:

```snail lib=base
use base/seq

fn main()
    let laps = [12, 15, 9, 14]
    print(laps.sum(), laps.average())
    print(laps.where(|t| t > 10).sum())     # only the laps over 10
```

## Find the smallest and largest
id: min-max-array
ask: find the max in an array | max of a list | largest number in a list | min of an array | smallest item | maximum value | max() | argmax | min and max | index of max
tags: min, max, largest, smallest, argmax, generic, max_by
see: sum-array, min-max-clamp, sort-list, top-k

Start from the first item and keep anything smaller or larger. With a type parameter, one function serves numbers and text alike; to know *where* the largest is, keep its position instead.

```snail
fn lowest_highest[T](xs: []T) -> (T, T)
    var lo = xs[0]
    var hi = xs[0]
    for x in xs
        if x < lo: lo = x
        if x > hi: hi = x
    return lo, hi

fn main()
    let weights = [12, 7, 30, 18, 5]
    let (light, heavy) = lowest_highest(weights)
    print("lightest {light}, heaviest {heavy}")
    let (first, last) = lowest_highest(["moss", "clover", "fern"])
    print("{first} to {last}")
    var at = 0
    for i, w in weights
        if w > weights[at]: at = i
    print("the heaviest is at position {at}")
```

With base mounted, `base/seq` has `xs.min()` and `xs.max()`, and `max_by` for the item whose key is largest:

```snail lib=base
use base/seq

struct Snail
    name: str
    speed: int

fn main()
    let weights = [12, 7, 30, 18, 5]
    print(weights.min(), weights.max())
    let herd = [Snail("Gus", 3), Snail("Turbo", 9), Snail("Shelly", 5)]
    print(herd.max_by(|s| s.speed).name)
```

> note: The built-in `min` and `max` take two values; there is no `max(xs)`. `xs[0]` panics on an empty list, so check `.len` first.

## Filter a list
id: filter-list
ask: filter a list | keep matching items | select items | filter an array | where clause | list comprehension | keep only items that | filter() | lambda filter | generic filter
tags: filter, lambda, select, keep, predicate, generic, where
see: list-retain, map-list, loop-where, seq-queries, lambda, generics

Loop over the items and push the ones you want into a new list. A function with a type parameter and a test, `fn(T) -> bool`, makes it reusable for any item type, with lambdas.

```snail
fn keep[T](xs: []T, test: fn(T) -> bool) -> [..]T
    var out: [..]T
    for x in xs
        if test(x)
            out.push(x)
    return out

fn main()
    let weights = [12, 7, 30, 18, 5, 22]
    let limit = 15
    var heavy = keep(weights, |w| w > limit)
    var short = keep(["moss", "clover", "fern"], |name| name.len == 4)
    print("{heavy.len} heavy, {short.len} short names")
    for w in heavy
        write("{w} ")
    print("")
    heavy.free()
    short.free()
```

A lambda can use the variables around it, like `limit` here.

- To filter a list in place, `xs.retain(test)` drops the rest ([Keep only the items that pass a test](#list-retain)).
- To only skip items in a loop, write `for x in xs where test` ([Skip items in a for loop](#loop-where)).
- With base mounted, `base/seq`'s `where` filters lazily and chains with the other queries:

```snail lib=base
use base/seq

fn main()
    let weights = [12, 7, 30, 18, 5, 22]
    for w in weights.where(|w| w > 15)
        write("{w} ")
    print("")
    var even = weights.where(|w| w % 2 == 0).to_list()     # a new list to free
    print(even.len)
    even.free()
```

## Transform every item
id: map-list
ask: map over a list | transform every item | apply a function to each element | map() | double every number | convert a list | list map | change every element | select
tags: map, transform, apply, loop, generic, select, ref
see: filter-list, for-ref, seq-queries, lambda, generics

Loop with `for ref` to change the items in place, or push each result into a new list to keep the original. A function with two type parameters maps any item type to any other.

```snail
fn map_all[T, U](xs: []T, f: fn(T) -> U) -> [..]U
    var out: [..]U
    for x in xs
        out.push(f(x))
    return out

fn main()
    var sizes = [1, 2, 3, 4]
    for ref s in sizes
        s *= 10                             # in place
    var labels = map_all(sizes, |s| s > 20 ? "big" : "small")
    for i, s in sizes
        print("{s} {labels[i]}")
    labels.free()
```

With base mounted, `base/seq`'s `select` does the same lazily: `sizes.select(|s| s * 2).to_list()` gives a new list ([Query a list](#seq-queries)).

## Binary search
id: binary-search
ask: binary search | search a sorted array | fast search | bisect | find in a sorted list | lower bound | binarySearch | halving search
tags: binary, search, sorted, bisect, binary_search
level: intermediate
see: find-in-array, sort-list, seq-queries

With base mounted, `base/seq`'s `xs.binary_search(value)` gives the position of `value` in items sorted by `<`, or -1.

```snail lib=base
use base/seq

fn main()
    let shells = [2, 5, 8, 12, 16, 23, 38, 56]
    print("23 is at {shells.binary_search(23)}")
    print("7 is at {shells.binary_search(7)}")
```

By hand, look at the middle item and keep the half that can hold the target, until it is found or nothing is left:

```snail
fn find[T](sorted: []T, target: T) -> i64
    var low: i64 = 0
    var high = sorted.len - 1
    while low <= high
        let mid = (low + high) / 2
        if sorted[mid] == target
            return mid
        elif sorted[mid] < target
            low = mid + 1
        else
            high = mid - 1
    return -1

fn main()
    let shells = [2, 5, 8, 12, 16, 23, 38, 56]
    print("23 is at {find(shells, 23)}")
    print("fern is at {find(["clover", "fern", "moss"], "fern")}")
```

## Remove duplicates
id: remove-duplicates
ask: remove duplicates | unique items | distinct values | dedupe a list | deduplicate | unique() | remove repeated items | set from a list | distinct
tags: unique, distinct, dedupe, duplicates, sort, set, dedup
see: set-of-items, sort-list, count-occurrences, hash-map

Keep a `Set[T]` from `base/maps` of the items seen so far: `seen.add(x)` is false when `x` was already there, so push only the items it accepts. The first of each value stays, in the original order.

```snail lib=base
use base/maps

fn main()
    let rolls = [3, 1, 3, 6, 1, 3, 2]
    var seen: Set[int]
    var unique: [..]int
    for x in rolls
        if seen.add(x)                      # true the first time only
            unique.push(x)
    for x in unique
        write("{x} ")
    print("")
    seen.free()
    unique.free()
```

Without base, sort the items so equal ones sit together, then keep each item that differs from the one kept before it:

```snail
fn main()
    var rolls = [3, 1, 3, 6, 1, 3, 2]
    rolls.sort()
    var unique: [..]int
    for x in rolls
        if unique.len == 0 or unique[unique.len - 1] != x
            unique.push(x)
    for x in unique
        write("{x} ")
    print("")
```

`base/seq`'s `dedup()` drops the items equal to the one before, as Unix `uniq` does, so after a sort it gives each value once.

## Count occurrences
id: count-occurrences
ask: count occurrences | how many times does an item appear | count matching items | frequency count | count() | histogram | tally | count each value | Counter | word frequency
tags: count, frequency, histogram, tally, map, Counter
see: hash-map, group-by, find-in-array, count-words, enum-indexed-array

Count into a `Map[T, int]` from `base/maps`: `counts.set(x, counts.get_or(x, 0) + 1)` for each item. Its `items()` come out in the order each value was first seen.

```snail lib=base
use base/maps

fn main()
    let plants = ["moss", "fern", "moss", "clover", "moss", "fern"]
    var counts: Map[str, int]
    for p in plants
        counts.set(p, counts.get_or(p, 0) + 1)
    for (plant, n) in counts.items()
        print("{plant:-7} {n}")
    counts.free()
```

When the values are small numbers, use them as positions in an array of counters, which needs no library:

```snail
fn main()
    let rolls = [3, 1, 6, 3, 2, 3, 6]
    var counts: [7]int                      # counts[1] to counts[6]
    for r in rolls
        counts[r] += 1
    for face in 1..7
        write("{face}:{counts[face]} ")
    print("")
```

To count the items that pass one test, `base/seq`'s `xs.count_where(|r| r == 3)` does it in one call.

## Use a list as a stack
id: stack
ask: stack | use a list as a stack | lifo | push and pop | stack data structure | undo stack | peek at the top of a stack | last in first out
tags: stack, lifo, push, pop, peek
see: list-push-pop, queue, last-element, generic-struct

A list is a stack: `push` puts an item on top, `pop` takes the top one off, and `xs[xs.len - 1]` peeks at it.

```snail
fn main()
    var plates: [..]str
    plates.push("lettuce")
    plates.push("clover")
    plates.push("moss")
    print("on top: {plates[plates.len - 1]}")
    while plates.len > 0
        print("eat the {plates.pop()}")
```

To give the stack its own methods for any item type, wrap the list in a generic struct, `struct Stack[T]` ([Generic structs](#generic-struct)).

## Make a queue
id: queue
ask: queue | fifo | first in first out | queue data structure | dequeue | enqueue | deque | queue for bfs | waiting line | Queue[T]
tags: queue, fifo, enqueue, dequeue, base, Queue, peek
see: stack, heap-priority, priority-queue, top-k, custom-data-structure, list-remove

`Queue[T]` from `base/queue` takes items in at the back with `push` and gives them out from the front with `pop`. It is a ring that grows as needed, so neither end moves the other items.

```snail lib=base
use base/queue

fn main()
    var line: Queue[str]
    line.push("Gus")
    line.push("Shelly")
    line.push("Turbo")
    print("first served: {line.pop()}")
    line.push("Pip")
    print("next up: {line.peek()}, {line.len} waiting")
    while line.len > 0
        print("next: {line.pop()}")
    line.free()
```

A zeroed queue is empty and ready. `pop` and `peek` on an empty queue panic, naming the line that asked. `for x in q.items()` visits the items front to back without removing them.

Without base, a list and a moving front position make a simple queue: items that left are not reused, so `clear()` it and reset `head` once it empties.

```snail
struct Line[T]
    items: [..]T
    head: int                               # the next item to leave

    fn push(item: T)
        items.push(item)

    fn pop() -> T
        let item = items[head]
        head += 1
        return item

    fn empty() -> bool
        return head == items.len

fn main()
    var line: Line[str]
    line.push("Gus")
    line.push("Shelly")
    print("first served: {line.pop()}")
    line.push("Pip")
    while not line.empty()
        print("next: {line.pop()}")
```

To take items smallest first instead of first in, use `Heap[T]` from the same file ([Take the most urgent first](#heap-priority)).

## Use a hash map (dictionary)
id: hash-map
ask: hash map | dictionary | hashmap | map a key to a value | key value store | dict | associative array | look up by name | hashtable | Map | Map[K, V] | HashMap<K, V>
tags: map, dictionary, hash, key, value, base, lib, set, get, find, put, Map
see: map-loop, typed-map-more, count-occurrences, group-by, hash-table-by-hand, base-library

`Map[K, V]` from `base/maps` maps keys to values: `m.set(k, v)` stores, `m.get(k)` reads, `m.get_or(k, fallback)` reads with a default. A zeroed map is empty and ready.

```snail lib=base
use base/maps

fn main()
    var ages: Map[str, int]
    ages.set("Gus", 3)
    ages.set("Shelly", 5)
    ages.set("Turbo", 2)
    print("Gus is {ages.get("Gus")}, Pip is {ages.get_or("Pip", 0)}")
    print("has Pip? {ages.has("Pip")}")
    ages.set("Gus", 4)                      # replaces the value
    ages.remove("Turbo")
    let shelly = ages.find("Shelly")        # a pointer to the value, or null
    if shelly != null
        *shelly += 1
    for (name, age) in ages.items()         # in the order the keys were added
        print("{name}: {age}")
    ages.free()
```

- `get(k)` panics on a missing key, naming the line that asked; `get_or` and `find` do not.
- `put(k)` gives a pointer to the value and whether the key was just added, with a zeroed value: the way to fill a value in place ([Group items by a key](#group-by)).
- Keys may be integers, enums, bools, pointers, `str` or structs of those. A `str` key is kept, not copied, so its text must outlive the map.
- A pointer from `find` or `put` is valid until the next `set`, `put` or `remove`.

> note: `base` is not yet a stable standard library; its interfaces may change between releases. The older `base/map` file has an untyped `Map` keyed by text; prefer `base/maps`.

## Loop over a dictionary's keys and values
id: map-loop
ask: loop over a map | iterate a dictionary | for key value in dict | map entries | dict items | iterate hashmap | keys of a map | sorted keys | foreach key value | map keys
tags: map, items, loop, keys, values, dictionary, sorted
see: hash-map, loop-tuples, group-by, sort-list

`for (key, value) in m.items()` visits a `base/maps` map in the order its keys were added, the same on every run. An index and a `where` work as in any loop.

```snail lib=base
use base/maps

fn main()
    var ages: Map[str, int]
    for (name, age) in [("Turbo", 2), ("Gus", 3), ("Shelly", 5)]
        ages.set(name, age)
    for (name, age) in ages.items()
        print("{name}: {age}")
    for i, (name, age) in ages.items() where age > 2
        print("{i}. {name} is older than 2")
    var names: [..]str                      # the keys, sorted
    for (name, _) in ages.items()
        names.push(name)
    names.sort()
    for n in names
        write("{n}={ages.get(n)} ")
    print("")
    names.free()
    ages.free()
```

The index counts every item, so it is the key's place in the map even when `where` skips some. `_` skips a part you do not need.

> gotcha: `items()` gives copies, and `for ref` does not apply to it. To change a value while looping, reach it through the map: `*ages.find(name) += 1`, or `ages.set(name, age + 1)`.

## Group items by a key
id: group-by
ask: group by | group a list by key | groupBy | bucket items | dictionary of lists | categorize items | partition by key | multimap | map of lists | group items
tags: group, map, list, put, bucket, dictionary
level: intermediate
see: hash-map, map-loop, count-occurrences, list-of-lists

Keep a `Map[K, [..]T]` from `base/maps`. `put(key)` gives a pointer to the key's list, a new empty one the first time, and you push the item onto it.

```snail lib=base
use base/maps

struct Plant
    name: str
    bed: str

fn main()
    let plants = [Plant("lettuce", "north"), Plant("moss", "shade"), Plant("kale", "north"), Plant("fern", "shade"), Plant("mint", "south")]
    var beds: Map[str, [..]str]
    for p in plants
        let (names, _) = beds.put(p.bed)    # the bed's list, empty when new
        names.push(p.name)
    for (bed, names) in beds.items()
        write("{bed}:")
        for n in names
            write(" {n}")
        print("")
    for (bed, _) in beds.items()
        beds.find(bed).free()               # each list, then the map
    beds.free()
```

Groups come out in the order their first item appeared, and each keeps its items in order. To only count each group, a `Map[K, int]` is enough ([Count occurrences](#count-occurrences)).

## Write a small hash table
id: hash-table-by-hand
ask: write a hash table | implement a hashmap | hash table without a library | open addressing | linear probing | custom dictionary | hash function | fnv hash | count words fast
tags: hash, table, probing, fnv, struct, dictionary
level: intermediate
see: hash-map, custom-data-structure, count-words

A fixed array of slots and a hash function make a fast table: the hash picks a slot, and a slot taken by another key sends you on to the next one (linear probing).

```snail
const Slots = 64            # a power of two, larger than the number of keys

struct Counter
    keys: [Slots]str        # an empty key is a free slot
    counts: [Slots]int

    fn slot(key: str) -> int
        var i = hash(key) & (Slots - 1)
        while keys[i].len > 0 and keys[i] != key
            i = (i + 1) & (Slots - 1)
        return i

    fn bump(key: str)
        let i = slot(key)
        keys[i] = key
        counts[i] += 1

    fn get(key: str) -> int
        return counts[slot(key)]

fn hash(s: str) -> u64      # FNV-1a
    var h: u64 = 0xCBF29CE484222325
    for c in s
        h = (h ^ c) * 0x100000001B3
    return h

fn main()
    var seen: Counter
    for word in ["moss", "fern", "moss", "clover", "moss"]
        seen.bump(word)
    print("moss {seen.get("moss")}, fern {seen.get("fern")}, mint {seen.get("mint")}")
```

This is how a hash map works inside. For real programs, `base/maps`'s `Map[K, V]` grows as needed, removes keys and keeps their order ([Use a hash map](#hash-map)).

> gotcha: The table must never fill up, or `slot` loops forever looking for a free slot. Keep the key count well below `Slots`, or grow the table.

## Make a set
id: set-of-items
ask: set | make a set | hashset | collection of unique items | set membership | is it in the set | bitset of flags | set of enums | set of numbers | add to a set | Set[T] | HashSet<T>
tags: set, Set, bits, @bits, bool, membership, flags, in, add, has
see: remove-duplicates, bit-set, hash-map, find-in-array

`Set[T]` from `base/maps` holds each item once: `s.add(x)` (false when `x` was already there), `s.has(x)`, `s.remove(x)`, `s.len`, and `for x in s.items()` in the order they were added.

```snail lib=base
use base/maps

fn main()
    var visited: Set[str]
    for garden in ["north", "pond", "north", "shed"]
        if not visited.add(garden)
            print("{garden} again")
    print("{visited.len} gardens; pond? {visited.has("pond")}, roof? {visited.has("roof")}")
    visited.remove("shed")
    for g in visited.items()
        write("{g} ")
    print("")
    visited.free()
```

For enum members or small numbers, the bits of an integer are a set with no library and no memory: a `@bits(E)` type keeps one bit per member, up to 64, and `x in set` tests one.

```snail
enum Topping: u8
    Lettuce
    Clover
    Moss
    Mint

@bits(Topping)
type Toppings = u8

fn main()
    var liked: Toppings
    liked |= 1 << Clover                    # add
    liked |= 1 << Mint
    print("mint? {Mint in liked}, moss? {Moss in liked}, {liked.count} liked")
    for t in liked
        write("{t} ")
    print("")
    var seen: [100]bool                     # a set of the numbers 0 to 99
    for n in [4, 17, 4, 99]
        seen[n] = true
    print("{seen[17]} {seen[18]}")
```

`liked &= ~(1 << Clover)` removes a member. A `bool` array, as in the last lines, marks which of a small range of numbers are present.

## Index an array by an enum
id: enum-indexed-array
ask: array indexed by enum | enum as array index | [Enum]T | value for each enum member | count per category | map enum to value | enum map | lookup by enum
tags: enum, array, index, [E]T, count
see: keyed-array, define-enum, loop-enum, set-of-items, constant-table

`[E]T`, where `E` is an enum, holds one item per member and is indexed by the members themselves.

```snail
enum Color
    Red
    Green
    Blue

fn main()
    var votes: [Color]int
    for c in [Green, Blue, Green, Red, Green]
        votes[c] += 1
    for c in Color                          # every member, in order
        print("{c}: {votes[c]}")
```

`for c in Color` visits the members in the order they are declared. To fill such a table with values, name the members in its literal: `[Green: 2, else: 0]` ([Make a table with a value per enum member](#keyed-array)).

> note: `for i, n in votes` gives `i` as a plain number, not a `Color`.

## Make a table with a value per enum member
id: keyed-array
ask: keyed array literal | enum table | fill a table per enum member | lookup table by enum | [Green: 2, else: 0] | enum to value map | dictionary literal with enum keys | per type stats table | enum keyed array
tags: enum, array, [E]T, literal, else, table, const, keyed
see: enum-indexed-array, constant-table, define-enum, match-exhaustive

An `[E]T` literal may name each item's member: `[Lettuce: 15, Kale: 30, else: 5]`. A last `else: value` gives every member not named; without it every member must be named.

```snail
enum Plant: u8
    Lettuce
    Kale
    Moss
    Fern

const Calories: [Plant]int = [Lettuce: 15, Kale: 30, else: 5]
const Names: [Plant]str = [Fern: "fern", Moss: "moss", Kale: "kale", Lettuce: "lettuce"]

fn main()
    for p in Plant
        print("{Names[p]:-8} {Calories[p]}")
    var stock: [Plant]int = [Moss: 9, else: 1]  # a var table changes as usual
    stock[Kale] += 2
    print(stock[Lettuce], stock[Kale], stock[Moss])
```

Members may come in any order, each at most once. The `else` value fills several items, so it must be a constant or a plain string.

A table without `else` must name every member, so a member added to the enum is an error until each table gives it a value, where a plain `[15, 30, 5, 5]` by position would silently shift:

```snail error
enum Plant: u8
    Lettuce
    Kale
    Moss

const Calories: [Plant]int = [Lettuce: 15, Kale: 30]

fn main()
    print(Calories[Moss])
```

## Array of tuples
id: array-of-tuples
ask: array of tuples | list of pairs | tuple list | pairs of values | key value pairs | list of (name, value) | array of pairs
tags: tuple, pair, unpack, (T, U)
see: tuples, loop-tuples, constant-table, array-of-structs, multiple-return, zip-lists

Tuples go in arrays and lists like any item. `for (name, count) in pairs` unpacks each one, and `t.0` and `t.1` read the parts.

```snail
fn main()
    var plants: [..](str, int)
    plants.push(("moss", 3))
    plants.push(("fern", 1))
    plants.push(("clover", 7))
    plants.sort(|a, b| a.1 > b.1)           # by count, largest first
    for (name, count) in plants
        print("{name:-7} {count}")
    let first = plants[0]
    print("most: {first.0}")
```

## Make a constant table
id: constant-table
ask: constant array | const table | lookup table | static array | read only array | table of data | const list of structs | global constant array | static data
tags: const, table, lookup, static, tuple, struct
see: define-constant, struct-constant, array-of-tuples, keyed-array, enum-indexed-array

A `const` array of numbers, text, tuples or structs is data built into the executable, not something made at startup. Loop over it, index it, and unpack tuples as you go.

```snail
struct Food
    name: str
    calories: int

const Menu = [Food("lettuce", 15), Food("clover", 25), Food("moss", 5)]
const Ranks = [(100, "champion"), (50, "racer"), (0, "beginner")]

fn rank(points: int) -> str
    for (least, title) in Ranks
        if points >= least
            return title
    return "unranked"

fn main()
    for f in Menu
        print("{f.name:-8} {f.calories}")
    print("{Menu.len} foods; 70 points makes a {rank(70)}")
```

For a table with one value per member of an enum, name the members in the literal: `const Cost: [Tower]int = [Spire: 9, else: 1]` ([Make a table with a value per enum member](#keyed-array)).

## Array of structs
id: array-of-structs
ask: array of structs | list of objects | list of records | collection of objects | array of class instances | vector of structs | add a struct to a list | update an object in a list | add()
tags: struct, list, add, pointer, objects, records, ref
see: define-struct, sort-structs, for-ref, make-list, pointers

Arrays and lists hold structs like any other item. `add()` appends a zeroed struct and returns a pointer to fill in; `&xs[i]` points at an existing one, and `for ref` changes each in place.

```snail
struct Snail
    name: str
    speed: int

fn main()
    var herd: [..]Snail
    herd.push(Snail("Gus", 3))
    let shelly = herd.add()                 # a new zeroed Snail, at the end
    shelly.name = "Shelly"
    shelly.speed = 5
    let gus = &herd[0]
    gus.speed += 1
    herd[1].speed *= 2
    for s in herd
        print("{s.name} {s.speed}")
    for ref s in herd                       # every one, in place
        s.speed = 0
    print(herd[0])
```

`print(s)` shows a whole struct with its field names.

> gotcha: A pointer from `add()` or `&herd[i]` is valid only until the list next grows, since growing can move the items.

## List of lists
id: list-of-lists
ask: list of lists | nested list | jagged array | 2d list | dynamic 2d array | vector of vectors | grid that grows | [..][..]T | list inside a list
tags: nested, list, jagged, 2d, [..][..]T, ref
see: multi-dim-array, make-list, for-ref, group-by, list-clear-free

`[..][..]T` is a list whose items are lists. `resize(n)` makes `n` empty rows, and `for ref row in rows` lets each row grow on its own.

```snail
fn main()
    var rows: [..][..]int
    rows.resize(3)
    for r, ref row in rows
        for c in 0..r + 1
            row.push(c + 1)
    for row in rows
        for x in row
            write("{x} ")
        print("")
    for ref row in rows
        row.free()                          # each row, then the outer list
    rows.free()
```

> gotcha: Without `ref`, `row` is a copy of the row's handle, and `row.push(...)` is an error. Do not push to `rows` itself while holding a `ref` row: growing the outer list moves the rows.

## Get the last element
id: last-element
ask: last element of an array | last item in a list | end of a list | negative index | xs[-1] | final element | peek at the last item | back of a vector | last n items
tags: last, index, len, negative, end
see: array-access, stack, list-push-pop

`xs[xs.len - 1]` is the last item. Snail has no negative indices: `xs[-1]` is out of range.

```snail
fn main()
    let trail = [4, 8, 15, 16, 23]
    print("last {trail[trail.len - 1]}, second to last {trail[trail.len - 2]}")
    let tail = trail[trail.len - 2..trail.len]  # the last two, as a slice
    print("{tail[0]} {tail[1]}")
```

```snail panics
fn main()
    let trail = [4, 8, 15]
    print("{trail[-1]}")
```

## Check if a list is empty
id: empty-list-check
ask: check if a list is empty | is an array empty | empty list | does the list have items | null list | is empty | isEmpty | len == 0
tags: empty, len, zero, null
see: array-length, list-push-pop, make-list, empty-list-literal

Compare `.len` with 0. A list is never null: a new or freed list is simply empty.

```snail
fn describe(xs: []int)
    if xs.len == 0
        print("nothing yet")
    else
        print("{xs.len} finds, the first is {xs[0]}")

fn main()
    var finds: [..]int
    describe(finds)
    finds.push(7)
    describe(finds)
```

## Write an empty list: []
id: empty-list-literal
ask: empty list literal | pass an empty list | return an empty list | [] | empty array argument | default to an empty list | new empty list | list_dir(path) or [] | fallback to an empty list | no items
tags: [], empty, list, literal, return, or
since: 0.1.4
see: make-list, return-list, empty-list-check, optional-or

`[]` is an empty list wherever a list or slice is wanted: as an argument, a return value, a field of a struct literal, or the fallback after `or`.

```snail
struct Basket
    name: str
    items: [..]str

fn evens_below(n: int) -> [..]int
    if n <= 0: return []
    var out: [..]int
    for i in 0..n step 2
        out.push(i)
    return out

fn total(xs: []int) -> int
    var sum = 0
    for x in xs: sum += x
    return sum

fn main()
    var none = evens_below(0)
    var some = evens_below(7)
    print(none.len, some.len, total(some), total([]))
    let basket = Basket(name: "lunch", items: [])
    print(basket.name, basket.items.len)
    some.free()
```

After an optional list, `or []` gives an empty list when there is none, so the code after it needs no test: `var files = list_dir(path) or []` ([Use a value that may be missing](#optional-or)).

> gotcha: `[]` holds nothing, and a literal with items is still an array: `var xs: [..]int = [1, 2]` is an error. And `xs = []` only gives `xs` a new empty handle: the old items are not freed, so call `xs.free()` first, or `xs.clear()` to keep the memory.

## Fill an array
id: fill-array
ask: fill an array | initialize an array with a value | array of zeros | set all elements | fill a list with a value | repeat a value | memset | array full of | list of n items
tags: fill, zero, initialize, resize, default, ref
see: make-array, list-resize-reserve, default-values, for-ref

New arrays, and the items `resize` adds to a list, start at zero. For any other value, set each item with a `for ref` loop.

```snail
fn main()
    var zeros: [5]int                       # already all 0
    var sevens: [5]int
    for ref x in sevens
        x = 7
    var stars: [..]u8
    stars.resize(3)
    for ref c in stars
        c = '*'
    print("{zeros[4]} {sevens[4]} {str(stars)}")
```

> gotcha: There is no repeat literal such as `[7; 5]` or `[0] * 5`.

## Remove items while looping
id: remove-while-looping
ask: remove items while looping | delete while iterating | remove during iteration | remove from list in for loop | erase in a loop | remove all occurrences | concurrent modification | remove and report each item
tags: remove, loop, reverse, retain, swap_remove, in place
level: intermediate
see: list-retain, swap-remove, list-remove, loop-backwards

To drop every item that fails a test, `xs.retain(test)` does it in one pass ([Keep only the items that pass a test](#list-retain)). When the loop must also do something with each removed item, walk the positions backwards with `reverse`: a removal then moves only items already visited.

```snail
fn main()
    var hp: [..]int
    for h in [4, 0, 10, 0, 16, 3]
        hp.push(h)
    for i in 0..hp.len reverse              # from the end
        if hp[i] == 0
            print("snail {i} is out")
            hp.remove(i)                    # or swap_remove(i) when order does not matter
    for h in hp
        write("{h} ")
    print("")
```

The range `0..hp.len` is evaluated once, before the loop, so removing items does not change how many passes it makes.

> gotcha: Removing while counting forwards skips the item that slides into position `i`, and the end of the list moves under the loop. Count backwards, or use `retain`.

## Compare two arrays
id: compare-arrays
ask: compare two arrays | are two lists equal | array equality | check if arrays are the same | lists equal | == on arrays | deep equals | arrays match | sequence equal
tags: compare, equal, ==, arrays, equality, generic
see: find-in-array, compare-structs, compare-strings

`==` does not compare arrays or lists: check the lengths, then the items one by one. A type parameter makes one function serve every item type.

```snail
fn same[T](a: []T, b: []T) -> bool
    if a.len != b.len
        return false
    for i in 0..a.len
        if a[i] != b[i]
            return false
    return true

fn main()
    let monday = [3, 5, 4]
    let tuesday = [3, 5, 4]
    let wednesday = [3, 6, 4]
    print(same(monday, tuesday), same(monday, wednesday))
    print(same(["moss", "fern"], ["moss", "fern"]))
```

```snail error
fn main()
    let monday = [3, 5, 4]
    let tuesday = [3, 5, 4]
    print(monday == tuesday)
```

Structs do compare with `==`, field by field, but not through a list or array field ([Compare two structs](#compare-structs)).

## Keep only the items that pass a test
id: list-retain
ask: retain | filter a list in place | remove all matching items | remove if | removeIf | keep only some items | delete items that match | RemoveAll | erase remove idiom | retain()
tags: retain, filter, remove, lambda, in place, list
see: remove-while-looping, filter-list, swap-remove, list-remove, lambda

`xs.retain(test)` keeps, in their order, the items for which `test` is true and drops the rest, in one pass over the list.

```snail
struct Snail
    name: str
    hp: int

fn main()
    var herd: [..]Snail
    herd.push(Snail("Gus", 3))
    herd.push(Snail("Shelly", 0))
    herd.push(Snail("Turbo", 5))
    herd.push(Snail("Pip", 0))
    herd.retain(|s| s.hp > 0)
    for s in herd
        write("{s.name} ")
    print("")
    var laps: [..]int
    for t in [12, 40, 9, 55, 15]
        laps.push(t)
    let limit = 20
    laps.retain(|t| t < limit)              # the lambda may use variables around it
    print(laps.len, laps[0], laps[1], laps[2])
```

The list keeps its memory for later pushes. To keep the original and get the kept items in a new list, see [Filter a list](#filter-list).

> gotcha: `retain` is a list method: an array cannot shrink, so `[3]int has no method 'retain'`. Filter an array into a new list instead.

## Remove an item fast when order does not matter
id: swap-remove
ask: swap remove | remove without shifting | fast remove from a list | remove in constant time | swap and pop | unordered remove | remove enemy from list | swap_remove
tags: swap_remove, remove, fast, unordered, list, constant time
see: list-remove, list-retain, remove-while-looping

`xs.swap_remove(i)` moves the last item into position `i` and returns the removed item. Nothing shifts, so it costs the same on any list, but the order changes.

```snail
fn main()
    var bugs: [..]str
    for b in ["ant", "beetle", "moth", "slug", "snail", "wasp"]
        bugs.push(b)
    let gone = bugs.swap_remove(1)          # wasp moves into beetle's place
    print("{gone} is gone")
    for b in bugs
        write("{b} ")
    print("")
    for i in 0..bugs.len reverse            # several: walk from the end
        if bugs[i][0] == 's'
            bugs.swap_remove(i)
    for b in bugs
        write("{b} ")
    print("")
```

Walking from the end matters: the item that moves into place `i` comes from the end, which the loop has already visited. Lists of game objects, such as bullets and enemies, are where this shines.

> note: Use `remove(i)` when the order counts ([Remove an item from a list](#list-remove)).

## Loop over two lists at once (zip)
id: zip-lists
ask: zip two lists | loop over two arrays together | iterate two lists in parallel | zip() | pair up two lists | parallel arrays | for two lists at the same time | combine two lists
tags: zip, parallel, index, tuple, pairs
see: loop-array, array-of-tuples, loop-tuples, seq-more-queries

Loop over one with its index and read the other at the same position: `for i, name in names` with `laps[i]`. With base mounted, `base/seq`'s `names.zip(laps)` gives the pairs as tuples.

```snail
fn main()
    let names = ["Gus", "Shelly", "Turbo"]
    let laps = [12, 9, 15]
    for i, name in names
        print("{name:-7} {laps[i]}")
```

```snail lib=base
use base/seq

fn main()
    let names = ["Gus", "Shelly", "Turbo"]
    let laps = [12, 9]
    for (name, lap) in names.zip(laps)      # stops at the shorter one
        print("{name:-7} {lap}")
```

> gotcha: With the index form, a shorter second list is read past its end at `laps[i]`, which a debug build stops with a panic; check the lengths first. `zip` stops at the end of the shorter one.

## Split a list into chunks
id: list-chunks
ask: split a list into chunks | batches of n | chunk an array | groups of three | sliding window | pairwise | chunked | windows | consecutive pairs | split array into parts
tags: chunks, windows, pairs, slice, step, batch
level: intermediate
see: slice-array, loop-step, chunks-windows, seq-queries

Step through the positions `n` at a time and slice each piece: `for at in 0..xs.len step n` with `xs[at..min(at + n, xs.len)]`. The pieces are views of the list, not copies.

```snail
fn main()
    let eggs = [1, 2, 3, 4, 5, 6, 7]
    for at in 0..eggs.len step 3
        let batch = eggs[at..min(at + 3, eggs.len)]   # the last batch is shorter
        for e in batch
            write("{e} ")
        print("| a batch of {batch.len}")
```

With base mounted, `base/seq` has `chunks(n)`, `windows(n)` for every run of `n` items in a row, and `pairs()` for each item with the next:

```snail lib=base
use base/seq

fn main()
    let eggs = [1, 2, 3, 4, 5, 6, 7]
    for batch in eggs.chunks(3)
        write("{batch.len} ")
    print("")
    for w in [3, 7, 12, 20].windows(2)
        write("{w[0]}-{w[1]} ")
    print("")
    for (a, b) in [3, 7, 12, 20].pairs()
        write("+{b - a} ")
    print("")
```

## Find the k largest or smallest items
id: top-k
ask: top k | top 3 scores | k largest elements | n smallest items | best three | leaderboard top 10 | nlargest | heap top k | largest n items
tags: top, heap, Heap, sort, largest, smallest, leaderboard
level: intermediate
see: sort-descending, heap-priority, priority-queue, min-max-array, queue

For a list you have, sort it largest first and take the first `k`. For many items, or ones that arrive one by one, keep a `Heap[T]` from `base/queue` of at most `k`: push each item and pop when it holds more, which drops the smallest, so the `k` largest stay.

```snail
fn main()
    var scores = [42, 7, 19, 3, 25, 11, 30]
    scores.sort(|a, b| a > b)
    for s in scores[0..3]
        write("{s} ")
    print("")
```

```snail lib=base
use base/queue

fn main()
    var best: Heap[int]                     # the 3 largest so far, the smallest on top
    for s in [42, 7, 19, 3, 25, 11, 30]
        best.push(s)
        if best.len > 3: best.pop()         # drop the smallest
    while best.len > 0
        write("{best.pop()} ")              # smallest first
    print("")
    best.free()
```

The heap never holds more than `k + 1` items, however many arrive. For the `k` smallest, flip the order: push `-s`, or give a struct an `<` that compares the other way ([Take the most urgent first](#heap-priority)).
