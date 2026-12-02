---
id: builtins
label: Builtins & keywords
order: 19
blurb: Every function that needs no import, and every keyword, at a glance.
icon: book
---

## What builtins are there
id: builtins-overview
ask: what builtins are there | list of builtin functions | standard functions | built-in functions | what functions does snail have | standard library | builtin list | global functions
tags: builtin, builtins, functions, library, reference, stdlib, caller, fields, retain, swap_remove, hot_point
see: use-builtin, keywords-overview, math-functions, print-text, sort-list, base-library
level: basic

Built-ins are part of the language: they need no `use` line and work everywhere. Type any name, like `parse_int` or `retain`, to see its card. Everything else, such as maps, files and JSON, is in the [base library](#base-library), which you mount and `use`.

| Area | Built-ins |
|---|---|
| Printing and text | `print write format flush parse_int parse_float parse_hex str read_line arg_count arg`, `out += "..."` on a `[..]u8`, `text.split(',')` in a `for` |
| Math | `min max abs clamp sqrt pow floor ceil round trunc sin cos tan asin acos atan atan2 exp log log2 log10 hypot fmod fma erf rsqrt` and more |
| Integers and bits | `x.count x.first x.last x.any x.none x.many x.pop() x.rotl(n) x.swap_bytes wrapping_add checked_add pext pdep mul_high` |
| Lists, slices, arrays | `push pop add remove swap_remove retain resize reserve clear free sort .len .cap .ptr` |
| Memory | `new alloc free copy zero sizeof alignof offsetof prefetch alloc_large free_large` |
| Threads | `spawn join lock unlock atomic_load atomic_store atomic_add atomic_cas atomic_swap atomic_store_release atomic_load_acquire atomic_fence` |
| Control | `assert static_assert panic exit unreachable likely unlikely caller` |
| Compile time | `fields(T)` loops, `T is int` tests, `sizeof`, `static_assert` |
| Time and system | `now_ms now_ns cycles sleep_ms cpu_count pin hot_point hot_message hot_reply` |
| Build | `build_date version cpu_variant embed shader gpu_code gpu_args` |
| Tune builds | `tune_count tune_name tune_get tune_set tune_default tune_integer` |

```snail
fn checked(n: int, at: str = caller()) -> int
    if n < 0: panic("negative at {at}")
    return n

fn main()
    var scores: [..]int
    for s in [42, 7, 19, 3]
        scores.push(s)
    scores.sort()
    scores.retain(|s| s > 5)
    print("kept", scores.len, "best", scores[scores.len - 1])
    print("root {sqrt(scores[0] as f64):.2}, parsed {parse_int("12") + 1}, larger {max(4, 9)}")
    print("written at {caller()}, checked {checked(5)}")
    assert(scores.len == 3)
```

`print(a, b)` prints values with a space between them, and `caller()` is the `file:line:col` where it is written; as a parameter's default, it is where each call is (see [Name the caller's line](#caller-location)). The full list, with every argument and result, is in Snail's [builtins reference](https://github.com/CodeAdopter/Snail/blob/main/docs/builtins.md), and the editor's hover shows each one's row.

## Use a builtin function
id: use-builtin
ask: use a builtin | how do builtins work | call a builtin function | do i need to import print | builtin methods | why can't i name my function print | reserved function names | is a built-in error
tags: builtin, reserved, import, method, call, name, hide
see: builtins-overview, define-function, import-files, methods
level: basic

Call a built-in like any function, with no import. Some are methods on values instead: `list.push(x)`, `bits.count`, `v.sum`.

```snail
fn main()
    var shells: [..]int
    shells.push(3)                       # a list method
    let mask: u8 = 0b1011
    print("{mask.count} bits set")       # a member of unsigned integers
    print(min(4, 2), abs(-3))            # plain calls
```

Built-in names are reserved: a function of your own named `print`, `min`, `max`, `abs`, `clamp`, `copy`, `free`, `sqrt` and so on is an error, because it would hide the built-in everywhere.

```snail error
fn min(a: int, b: int) -> int
    return a < b ? a : b

fn main()
    print(min(3, 4))
```

A method of a type may share a built-in's name, and a few compile-time words, such as `fields`, are not reserved at all:

```snail
struct Bucket
    level: int

    fn max(cap: int) -> int              # a method may share a built-in's name
        return level > cap ? level : cap

fn fields(n: int) -> int                 # fields is not reserved
    return n * 2

fn main()
    let rain = Bucket(3)
    print(rain.max(5), max(4, 2), fields(21))
```

> tip: Inside a type's own methods, a bare call such as `max(a, b)` is the built-in when its arguments do not fit the method; `self.max(5)` always reaches the method.

## What keywords are there
id: keywords-overview
ask: keywords | reserved words | list of keywords | what keywords does snail have | syntax overview | language keywords | can i name a variable step
tags: keyword, keywords, reserved, syntax, reference, private, yield, seq, step, reverse, where, is, ref, or, ??, self, undefined
see: builtins-overview, define-variable, if-else, for-range, define-struct, optional-values, generators
level: basic

Snail reserves a small set of words, which nothing else may be called; a few more mean something only in their place and can still name your variables. Type one, like `defer` or `where`, to see what it does.

| Area | Words |
|---|---|
| Names (reserved) | `let var const fn type struct enum packed extend static extern use init` |
| Control flow (reserved) | `if elif else match for in while loop break continue return defer with` |
| Logic and values (reserved) | `and or not true false null ref as new` |
| Meaningful in their place only | `self undefined union private is yield seq step reverse where test fuzz` |
| Operators | `??` (the first value that is not null), `?:`, `..` (a range) |

```snail
enum Mood: u8
    Sleepy
    Hungry

struct Snail
    name: str
    mood: Mood

private fn evens(limit: int) -> seq[int]       # a generator, seen only in this file
    for i in 0..limit step 2
        yield i

fn describe[T](x: T) -> str
    if T is int: return "a number"
    return "something else"

fn find(snails: []Snail, name: str) -> Snail?
    for s in snails
        if s.name == name: return s
    return null

fn main()
    var snails = [Snail("Gus", Hungry), Snail("Shelly", Sleepy)]
    for ref s in snails where s.mood == Hungry      # ref: change the item itself
        s.mood = Sleepy
    for n in evens(10) where n > 2
        write("{n} ")
    for m in Mood reverse
        write("{m} ")
    print("")
    let gus = find(snails, "Gus") or return
    let who = find(snails, "Bob") ?? Snail("nobody", Hungry)
    print(gus.mood, who.name, describe(3), describe("x"))
```

`or` joins conditions, and after a value that may be missing (a `T?`) it gives the fallback: `find(...) or return`. Because `step`, `where`, `test` and the rest of the last group are not reserved, `let step = 2` is fine.
