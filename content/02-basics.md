---
id: basics
label: Variables & numbers
order: 2
blurb: Variables, constants, number types, conversions and arithmetic.
icon: variable
---

## Define a variable
id: define-variable
ask: define a variable | declare a variable | create a variable | let vs var | make a variable | assign a value | mutable variable | change a variable
tags: let, var, variable, declare, mutable, immutable, assign
see: define-constant, type-annotation, default-values, compound-assignment

`let` makes a name that never changes; `var` makes a variable you can assign again. The type comes from the value unless you write one.

```snail
fn main()
    let name = "Shelly"        # a str, fixed
    var distance = 0           # an int, can change
    distance = 12
    distance += 3
    print("{name} crawled {distance} cm")
```

> gotcha: Assigning to a `let` name is an error: `'x' cannot be changed; declare it with 'var'`. Declaring the same name twice in one block is an error too.

## Define a constant
id: define-constant
ask: define a constant | make a constant | const | compile time constant | final variable | readonly value | immutable global | constant value
tags: const, constant, compile-time, final, readonly
see: define-variable, constant-folding, constant-table, global-variables

`const` names a value known while compiling. It is folded into every place it is used, and it can size an array.

```snail
const MaxSnails = 4
const Tau = 2.0 * acos(-1.0)       # worked out by the compiler
const Greeting = "hello"

var racers: [MaxSnails]int

fn main()
    print("{Greeting}: room for {racers.len} racers, tau is {Tau:.4}")
```

Constants may hold numbers, text, structs built from constants, and arrays and tuples of those. Use `let` for a value computed while the program runs. A constant with a type must fit it: `const Small: u8 = 300` is an [error](#constant-fit).

## Define an integer
id: define-integer
ask: define an integer | make an int | declare a number | integer variable | whole number | int type | create a number variable
tags: int, integer, i32, i64, number, whole
see: integer-types, define-float, convert-types, integer-division

A whole number without a type becomes an `int`, which is 32 bits. Write the type to choose another size, such as `i64` or `u8`.

```snail
fn main()
    let shells = 42                  # int (i32)
    let big: i64 = 9000000000        # needs 64 bits
    var steps: u8 = 200              # 0 to 255
    steps += 50
    print(shells, big, steps)
```

> tip: A constant too large for `int`, like `0x123456789A`, becomes `i64` by itself (or `u64` above that range). With a type written, the constant must fit it: `var steps: u8 = 300` is an [error](#constant-fit).

## Integer types and sizes
id: integer-types
ask: integer types | what number types are there | int sizes | i8 i16 i32 i64 | u8 u16 u32 u64 | unsigned integer | signed vs unsigned | byte type | long type
tags: i8, i16, int, i32, i64, u8, u16, u32, u64, unsigned, signed, byte, types, primitive
see: define-integer, number-limits, overflow, constant-fit

Snail has signed `i8 i16 int i64` and unsigned `u8 u16 u32 u64`. `int` is the same as `i32`. Integer variables convert to each other implicitly, truncating as in C, but a constant must fit the type it takes.

| Type | Bits | Range |
|---|---|---|
| `i8` / `u8` | 8 | -128 to 127 / 0 to 255 |
| `i16` / `u16` | 16 | -32,768 to 32,767 / 0 to 65,535 |
| `int` (`i32`) / `u32` | 32 | about ±2.1 billion / 0 to about 4.3 billion |
| `i64` / `u64` | 64 | about ±9.2 × 10¹⁸ / 0 to about 1.8 × 10¹⁹ |

```snail
fn main()
    let tiny: i8 = -100
    let byte: u8 = 255
    let count: u32 = 4000000000
    let huge: u64 = 18446744073709551615
    print(tiny, byte, count, huge)
    print("an int takes {sizeof(int)} bytes, an i64 {sizeof(i64)}")
    let wide = 1000
    let low: u8 = wide                   # a variable truncates silently: 1000 % 256
    print(low)
```

> gotcha: `len` is an `i64`, so `var n: int = xs.len` keeps only the low 32 bits. Use `i64` for lengths and `u64` for hashes.

## Floating-point numbers
id: define-float
ask: define a float | decimal number | floating point | double | f64 | f32 | real number | number with a decimal point
tags: f64, f32, float, double, decimal, f16, bf16
see: float-printing, round-number, convert-types, format-numbers

A number with a decimal point is an `f64`; write `f32` for single precision. A float prints as the shortest text that reads back as the same value, so `2.5` prints `2.5` and `100.0` prints `100.0`.

```snail
fn main()
    let speed = 0.03                 # f64
    let weight: f32 = 2.5
    let hours = 7.0
    print("{speed * hours} meters")
    print("{weight} grams, {weight * 2.0} for two")
    print(1.0 / 3.0, 0.1 + 0.2)
    print("{1.0 / 3.0:.2}")          # a fixed number of decimals
```

> tip: A float constant takes the type of the float it meets, so `weight * 2.0` stays `f32`. Mixed with an integer, it is `f64`.

`0.1 + 0.2` is not exactly 0.3 in binary, and printing shows it: see [why floats print that way](#float-printing).

## Booleans
id: define-bool
ask: boolean | true or false | bool variable | define a boolean | true false values | flag variable
tags: bool, true, false, and, or, not, boolean
see: logical-operators, if-else, convert-types

`bool` holds `true` or `false`. Combine them with `and`, `or` and `not`.

```snail
fn main()
    let hungry = true
    let raining = false
    let go_out = hungry and not raining
    print("go out? {go_out}")
    print("as a number: {go_out as int}")
```

Conditions also accept integers (non-zero is true) and pointers (non-null is true).

## Characters
id: char-literal
ask: character | char type | single character | char literal | letter variable | byte value of a character | ascii code
tags: char, character, u8, byte, ascii, quote
see: char-codes, string-index, loop-characters

A character in single quotes, like `'a'`, is just a number: its code. Store it in a `u8` and print it as a letter with `{c:c}`.

```snail
fn main()
    let letter: u8 = 'S'
    let next = letter + 1
    print("{letter} is {letter:c}, and {next} is {next:c}")
    print("newline is {'\n' as int}")
```

Character escapes are `'\n'`, `'\t'`, `'\r'`, `'\0'`, `'\\'`, `'\''` and `'\"'`.

## Give a variable a type
id: type-annotation
ask: give a variable a type | type annotation | declare the type | specify type | explicit type | typed variable | variable with type
tags: type, annotation, colon, declare
see: define-variable, default-values, convert-types

Write `: Type` after the name. Without a value, the variable starts zeroed.

```snail
fn main()
    var total: i64 = 0
    let ratio: f32 = 0.75
    var label: str              # starts as ""
    var ready: bool             # starts as false
    total += 5000000000
    label = "done"
    print(total, ratio, label, ready)
```

## Default values
id: default-values
ask: default value | uninitialized variable | initial value | zero value | variable without a value | undefined | is a variable zero by default
tags: zero, default, undefined, initialize, uninitialized
see: type-annotation, field-defaults, make-array

Every variable starts zeroed: numbers are 0, bools false, text `""`, and arrays and structs all zero (or their field defaults). `= undefined` skips that for a buffer you fill before reading.

```snail
fn main()
    var count: int
    var name: str
    var scores: [3]int
    var buffer: [4096]u8 = undefined      # contents unspecified until written
    buffer[0] = 1
    print("{count} [{name}] {scores[0]}{scores[1]}{scores[2]} {buffer[0]}")
```

## Convert between types
id: convert-types
ask: convert types | cast a value | int to float | float to int | type conversion | change the type | typecast | as keyword
tags: as, cast, convert, conversion, int, float, truncate
see: string-to-number, number-to-string, constant-fit, round-number

`value as Type` converts. Float to integer drops the fraction; integer variables convert among themselves implicitly, truncating as in C.

```snail
fn main()
    let n = 7
    let half = n as f64 / 2.0            # as binds tighter than /
    let dropped = 3.99 as int            # the fraction is dropped
    print(half, dropped, round(3.99) as int)
    let wide = 300
    let small: u8 = wide                 # a variable truncates: 300 - 256
    print(small, 300 as u8, -1 as u8)    # as keeps the low bits on purpose
```

A constant is checked instead: `let small: u8 = 300` is a compile error, since 300 does not fit. Write `300 as u8` when you want the low bits ([more](#constant-fit)).

> gotcha: `as` binds tighter than arithmetic, so `a * b as u64` converts only `b`. With two `u32` values that is what you want: `a as u64 * b` multiplies in 64 bits. `(a * b) as u64` multiplies in 32 bits first and converts the overflowed result.

## Integer division and remainder
id: integer-division
ask: integer division | divide numbers | remainder | modulo | mod operator | check if a number is even | odd or even | is divisible by | percent operator | floor division
tags: division, modulo, remainder, "/", "%", divide
see: define-integer, operators, math-functions

`/` on two integers gives a whole number, rounded toward zero; `%` gives the remainder. Make one side a float for a fractional result.

```snail
fn main()
    print("{17 / 5} remainder {17 % 5}")
    print("{-7 / 2} and {-7 % 2}")         # rounds toward zero
    print("{17 / 5.0}")
    let even = 10 % 2 == 0
    print("10 is even? {even}")
```

## Overflow
id: overflow
ask: integer overflow | number too big | wrap around | check for overflow | safe addition | wrapping arithmetic | overflow detection
tags: overflow, wrapping_add, checked_add, wrapping_mul, checked_mul, wrap
see: integer-types, number-limits, constant-fit, check-sanitizers

Signed overflow with `+` is undefined, as in C. `wrapping_add` and friends wrap at the type's width; `checked_add` and friends also report whether the exact answer fit.

```snail
fn main()
    let big: int = 2147483647
    let (sum, fits) = checked_add(big, 1)
    print("{sum} fits? {fits}")
    let level: u8 = 250
    print(wrapping_add(level, 10))
    let h: u32 = wrapping_mul(2654435761, 7)
    print(h)
```

The family is `wrapping_add`, `wrapping_sub`, `wrapping_mul` and `checked_add`, `checked_sub`, `checked_mul`. Two `u8` values given to `wrapping_add` wrap at 8 bits, where `+` would promote them to `int`.

> note: A constant that does not fit its type is caught while compiling ([constant-fit](#constant-fit)). Overflow at run time is not, unless you run with `snailc run --check undefined`, which stops at a signed overflow and names its line.

## Biggest and smallest numbers
id: number-limits
ask: max int value | largest integer | min value | int max | biggest number | integer limits | maximum value of u64 | infinity
tags: max, min, limit, range, int, u64, infinity
see: integer-types, overflow, min-max-clamp

Snail has no named limit constants, so write them as constants yourself. Each type's range follows from its size.

```snail
const IntMax: int = 2147483647
const IntMin: int = -2147483648
const U64Max: u64 = 0xFFFFFFFFFFFFFFFF

fn main()
    print("int: {IntMin} to {IntMax}")
    print("u64 up to {U64Max}")
    let inf = 1.0 / 0.0
    print("float infinity: {inf}, below it {-inf}")
```

A limit written one too big, `const IntMax: int = 2147483648`, is a compile error rather than a wrong value.

## Hex, binary and big number literals
id: number-literals
ask: hex number | binary literal | hexadecimal | 0x | 0b | underscores in numbers | number separators | scientific notation
tags: hex, binary, 0x, 0b, literal, underscore, exponent
see: format-numbers, bitwise-operators, define-integer, constant-fit

Write `0x` for hexadecimal and `0b` for binary. Underscores may separate digits, and floats accept an exponent.

```snail
fn main()
    let mask = 0xFF
    let flags = 0b1010
    let million = 1_000_000
    let tiny = 2.5e-3
    print("{mask} {flags} {million} {tiny} {tiny:e}")
    print("{mask:x} {million:X}")
    let all: i32 = 0xFFFF_FFFF            # a bit pattern may fill every bit
    print(all)
```

A decimal constant must fit its type, but a hex or binary constant is a pattern of bits and may use all of them: `0xFFFFFFFF` in an `i32` is -1.

## Operators and precedence
id: operators
ask: operators | operator precedence | order of operations | math operators | comparison operators | what operators are there | equals not equals
tags: operators, precedence, "+", "-", "*", "/", comparison, "==", "!=", as
see: chained-comparisons, integer-division, bitwise-operators, logical-operators

Arithmetic is `+ - * / %`, comparison is `== != < <= > >=`, and logic is `and or not`. Precedence follows Python: bitwise operators bind tighter than comparisons, and comparisons chain.

```snail
fn main()
    print("{2 + 3 * 4} {(2 + 3) * 4}")
    print("{7 & 3 == 3}")                 # (7 & 3) == 3
    print("{1 + 2 << 1}")                 # (1 + 2) << 1
    let x = 5
    print(0 <= x < 10)                    # 0 <= x and x < 10
    let ok = 3 > 2 and not (1 == 2)
    print(ok)
```

From tightest to loosest:

| Operators | Notes |
|---|---|
| `f(x)` `a[i]` `a.b` | calls, indexing, members |
| `-x` `~x` `&x` | unary |
| `x as T` | `a * b as u64` converts only `b` |
| `*` `/` `%`, then `+` `-`, then `<<` `>>` | |
| `&`, then `^`, then bitwise or | above comparisons, unlike C |
| `==` `!=` `<` `<=` `>` `>=` `in` | [they chain](#chained-comparisons): `a < b < c` |
| `not`, then `and`, then `or` | |
| `a ?? b`, then `c ? a : b` | |

## Check if a number is in a range: chained comparisons
id: chained-comparisons
ask: chained comparisons | check if a number is between two values | a < b < c | number in range | between two numbers | range check | 0 <= x < 10 | python chained comparison | is x between | bounds check a coordinate
tags: chain, comparison, range, between, "<", "<=", "=="
see: operators, logical-operators, match-range, char-classify

Comparisons chain as in Python: `0 <= x < 10` means `0 <= x and x < 10`, and the middle value is evaluated only once.

```snail
fn on_board(x: int, y: int) -> bool
    return 0 <= x < 8 and 0 <= y < 8

fn next_id() -> int
    print("next_id runs")
    return 5

fn main()
    print(on_board(3, 7), on_board(8, 0), on_board(-1, 2))
    let c: u8 = 'q'
    print('a' <= c <= 'z', '0' <= c <= '9')
    print(1 < 2 < 3 < 4, 3 == 3 == 3)
    print(0 < next_id() <= 5)                # next_id runs once
```

A chain stops at the first link that fails, so in `a < b < c`, `c` is evaluated only when `a < b` holds.

> gotcha: Coming from C, `a == b == c` is not `(a == b) == c`: it is `a == b and b == c`, true when all three are equal.

## Bitwise operators
id: bitwise-operators
ask: bitwise operators | bit manipulation | and or xor | shift left | shift right | set a bit | clear a bit | toggle a bit | check a bit
tags: bitwise, "&", "|", "^", "~", "<<", ">>", bits, mask, shift
see: number-literals, bit-set, operators

`&` (and), `|` (or), `^` (xor), `~` (not), `<<` and `>>` work on integers. `i in bits` tests whether bit `i` is set.

```snail
fn main()
    var flags: u8 = 0
    flags |= 1 << 3                  # set bit 3
    flags |= 1 << 0                  # set bit 0
    flags &= ~(1 << 0)               # clear bit 0
    flags ^= 1 << 5                  # toggle bit 5
    print("{flags} = 0x{flags:02x}")
    print("bit 3 set? {3 in flags}; bits set: {flags.count}")
    for bit in flags: write("{bit} ")
    print("")
```

Unsigned integers also have `x.count`, `x.first`, `x.last` and `x.pop()`, and `for bit in x` visits the set bits, lowest first. `~` constants may use every bit, so `flags &= ~(1 << 0)` needs no conversion.

## Math functions
id: math-functions
ask: math functions | square root | power of a number | raise to a power | exponent | round a number | floor and ceiling | trigonometry | sin cos | logarithm | pi
tags: sqrt, pow, floor, ceil, round, trunc, sin, cos, tan, atan2, log, exp, hypot, fmod, math
see: round-number, min-max-clamp, define-float, integer-division

Math built-ins need no import: `sqrt`, `pow`, `floor`, `ceil`, `round`, `trunc`, `sin`, `cos`, `atan2`, `log`, `exp`, `hypot`, `fmod` and more. They compute in the type of their arguments.

```snail
const Pi = acos(-1.0)

fn main()
    print("{sqrt(2.0):.4} {pow(2.0, 10.0)}")
    print(floor(2.7), ceil(2.1), round(2.5), trunc(-2.7))
    print(sin(Pi / 2.0), hypot(3.0, 4.0))
    print(log(exp(1.0)), log10(1000.0), fmod(7.5, 2.0))
```

Snail has no `Pi` constant; `acos(-1.0)` folds to it at compile time. `lib/math` has `Pi` and `Tau` ready-made for games.

## min, max, abs and clamp
id: min-max-clamp
ask: min of two numbers | max of two numbers | absolute value | clamp a value | limit a number to a range | bigger of two | smaller of two | abs
tags: min, max, abs, clamp, range, limit
see: math-functions, min-max-array, number-limits, chained-comparisons

`min(a, b)`, `max(a, b)`, `abs(x)` and `clamp(x, lo, hi)` work on integers, floats and vectors.

```snail
fn main()
    print(min(3, 9), max(3, 9), abs(-4), abs(-2.5))
    let speed = 140
    print("clamped: {clamp(speed, 0, 100)}")
    let mood = clamp(-0.4, 0.0, 1.0)
    print(mood)
```

> gotcha: These names are reserved: a function of your own cannot be called `min`, `max`, `abs` or `clamp`.

## Random numbers
id: random-numbers
ask: random number | generate a random number | random int | random between | rand | shuffle | random seed | dice roll | random float
tags: random, rand, seed, Rng, pcg, shuffle, math
see: global-variables, struct-methods, random-bytes, measure-time

There is no random built-in: `lib/math` has `Rng`, a small seeded generator. The same seed gives the same numbers on every machine, so a run can be repeated.

```snail lib=math
use math

fn main()
    var rng = Rng.seeded(42)
    for i in 0..5
        write("{rng.int_range(1, 6)} ")       # dice: 1 to 6, both included
    print("")
    print("{rng.float():.3} {rng.below(100)} {rng.chance(0.5)}")
    var deck = [1, 2, 3, 4, 5, 6]
    for i in 1..deck.len reverse              # shuffle: swap each item with one before it
        let j = rng.below((i + 1) as u32)
        let t = deck[i]
        deck[i] = deck[j]
        deck[j] = t
    print(deck[0], deck[1], deck[2], deck[3], deck[4], deck[5])
```

`float()` is from 0 up to 1, `range(a, b)` a float from `a` up to `b`, and `below(n)` from 0 up to `n`. Without a library, a xorshift generator is a few lines:

```snail
struct Xorshift
    state: u64 = 0x9E3779B97F4A7C15

    fn next() -> u64
        state ^= state << 13
        state ^= state >> 7
        state ^= state << 17
        return state

fn main()
    var rng = Xorshift(state: 42)
    for i in 0..5
        write("{rng.next() % 6 + 1} ")
    print("")
```

> tip: For a different sequence each run, seed it from `now_ns()`. For keys and tokens, use the operating system's random bytes instead: see [random bytes](#random-bytes).

## Global variables
id: global-variables
ask: global variable | variable outside a function | shared variable | module level variable | top level variable | static variable
tags: global, var, top-level, static, shared
see: define-constant, init-blocks, define-variable

A `var` at the top level of a file is a global: every function can read and change it. Like all variables it starts zeroed.

```snail
var visits = 0
var log: [..]str

fn visit(place: str)
    visits += 1
    log.push(place)

fn main()
    visit("pond")
    visit("shed")
    print("{visits} visits, last one: {log[log.len - 1]}")
```

All files of a program share one namespace, so a public global's name must be unique across them. Mark it `private var` to keep it to its file.

## Swap two variables
id: swap-values
ask: swap two variables | swap values | exchange variables | swap a and b | switch two values | std::swap | tuple assignment | a, b = b, a | destructuring assignment
tags: swap, temp, ref, exchange, generic
see: ref-parameters, generics, define-variable

Assign a tuple to a tuple: `(a, b) = (b, a)` reads both values before it stores either, so nothing is lost. It works on list items too.

```snail
fn main()
    var left = 1
    var right = 2
    (left, right) = (right, left)
    print(left, right)
    var xs = [10, 20, 30]
    (xs[0], xs[2]) = (xs[2], xs[0])
    print(xs[0], xs[1], xs[2])
    var a = 0
    var b = 1
    for _ in 0..8
        (a, b) = (b, a + b)
    print("fibonacci:", a)
```

To swap through a function, pass both with `ref`; a type parameter `[T]` makes one `swap` for every type.

```snail
fn swap[T](ref a: T, ref b: T)
    let t = a
    a = b
    b = t

fn main()
    var left = 1
    var right = 2
    swap(ref left, ref right)
    var first = "moss"
    var second = "fern"
    swap(ref first, ref second)
    print(left, right, first, second)
    var xs = [10, 20, 30]
    swap(ref xs[0], ref xs[2])
    print(xs[0], xs[1], xs[2])
```

> gotcha: The parentheses are needed: `a, b = b, a` without them is an error.

## Shorthand assignment
id: compound-assignment
ask: plus equals | increment a variable | add to a variable | decrement | += operator | ++ operator | shorthand assignment | count up
tags: "+=", "-=", "*=", "/=", increment, decrement, compound
see: define-variable, operators, string-builder

`x += 1` adds to `x`; the same works for `-= *= /= %= &= |= ^= <<= >>=`. There is no `++` or `--`.

```snail
fn main()
    var shells = 10
    shells += 5
    shells -= 3
    shells *= 2
    shells /= 4
    print(shells)
    var bits: u8 = 1
    bits <<= 4
    bits |= 1
    print(bits)
    var text: [..]u8
    text += "slow"                   # on a [..]u8, += appends text
    text += " and steady"
    print(str(text))
    text.free()
```

## Why floats print 0.30000000000000004
id: float-printing
ask: 0.1 + 0.2 | float precision | floating point error | why is my float wrong | print a float exactly | float prints too many digits | 0.30000000000000004 | shortest float text | print a double
tags: float, print, precision, round-trip, shortest, f64, f32, nan, inf
see: define-float, round-number, float-equality, format-numbers

A float prints as the shortest text that reads back as exactly the same value, as in Python. `0.1 + 0.2` is not exactly 0.3 in binary, so it prints `0.30000000000000004`; write `{x:.2}` for a fixed number of decimals.

```snail
fn main()
    print(0.1 + 0.2, 0.3, 100.0, 1.0 / 3.0)
    print(1e-05, 1e20, 123456789.0)
    let third: f32 = 1.0 / 3.0
    print(third, third as f64)             # an f32 prints the digits an f32 holds
    print("{0.1 + 0.2:.2} {1.0 / 3.0:.4}")
    print(1.0 / 0.0, -1.0 / 0.0, 0.0 / 0.0)
```

- A whole float keeps its `.0`, so it never looks like an integer.
- Very small and very large values switch to an exponent: `1e-05`, `1e+20`.
- Infinity and NaN print as `inf`, `-inf` and `nan`.

> gotcha: A `0`, `+` or space flag, or the `e` or `g` kind, gives 3 decimals instead of the shortest text: `{0.5:08}` prints `0000.500`. Add a precision to choose: `{0.5:08.1}`.

## Round a number to decimal places
id: round-number
ask: round to 2 decimal places | round a float | round half up | round to nearest integer | Math.round | round() | truncate decimals | round up | round down | toFixed
tags: round, floor, ceil, trunc, decimals, precision, pow
see: math-functions, float-printing, format-numbers, convert-types

`{x:.2}` rounds only the printed text. To round the value itself, `round(x)` goes to the nearest whole number (halves away from zero), `floor` rounds down, `ceil` up, and `round(x * 100.0) / 100.0` keeps two decimals.

```snail
fn round_to(x: f64, places: int) -> f64
    let scale = pow(10.0, places as f64)
    return round(x * scale) / scale

fn main()
    let price = 3.14159
    print("{price:.2} {price:.0}")              # price itself is unchanged
    print(round_to(price, 2), round_to(price, 3))
    print(round(2.5), round(-2.5), floor(-2.5), ceil(-2.5), trunc(-2.5))
    print(round(7.6) as int, 7.6 as int)        # round before converting
```

> gotcha: Decimals are stored in binary, so some halves are a hair below: `2.675` is really 2.67499999..., and `{2.675:.2}` prints `2.67`.

## A number does not fit its type
id: constant-fit
ask: does not fit in u8 | constant too large for type | number too big for the type | integer literal out of range | value out of range | 300 as u8 | constant does not fit | integer constant overflow
tags: constant, fit, range, u8, as, overflow, literal, error
see: integer-types, convert-types, overflow, number-literals

A number written in the code must fit the integer type it takes, so `let small: u8 = 300` is a compile error rather than a silent 44. Write `300 as u8` when you want the low bits.

```snail error
fn main()
    let small: u8 = 300
    print(small)
```

A constant next to a typed value takes that value's type, so with `b: u8`, `1980 + b` is an error too: 1980 would be a `u8`. Convert the variable first.

```snail
fn main()
    let b: u8 = 46
    let year = b as int + 1980           # not 1980 + b
    print(year)
    print(300 as u8, 0xFFFF as i16)      # keep the low bits on purpose
    let mask: u32 = 0xFFFFFFFF           # hex and binary may fill every bit
    let all: i32 = 0xFFFFFFFF
    print(mask, all)
```

Only constants are checked. A variable still converts silently, so `let low: u8 = wide` keeps the low 8 bits of `wide`. Types of 64 bits take every constant.

## Compare floats
id: float-equality
ask: compare floats | float equality | floating point comparison | almost equal | epsilon compare | float == not working | isclose | approximately equal | check for nan
tags: float, compare, epsilon, abs, equality, nan, tolerance
see: float-printing, min-max-clamp, define-float

Float arithmetic rounds, so `==` on computed floats often fails. Compare the difference with a small tolerance instead: `abs(a - b) < 1e-9`, scaled by the size of the numbers for large values.

```snail
fn nearly_equal(a: f64, b: f64, tolerance: f64 = 1e-9) -> bool
    return abs(a - b) <= tolerance * max(1.0, max(abs(a), abs(b)))

fn main()
    var total = 0.0
    for i in 0..10: total += 0.1
    print(total, total == 1.0, nearly_equal(total, 1.0))
    print(nearly_equal(1e20, 1e20 + 1e5), nearly_equal(0.1, 0.2))
    let nan = 0.0 / 0.0
    print(nan == nan, nan != nan)        # NaN equals nothing, itself included
```

> tip: `x != x` is true only for NaN, so it tests for one.

## Reuse a name in a nested block
id: shadowing
ask: shadowing | reuse a variable name | variable already declared | redeclare a variable | same name in an inner block | is already declared in this block | hide an outer variable | declare a variable twice
tags: let, var, block, scope, shadow, name, declare, redeclare, already declared
see: define-variable, indentation, define-constant
level: basic

A name is declared once per block: a second `let x` in the same block is an error. A nested block, such as an `if` or a loop's body, may declare the name again; the new one hides the outer one until that block ends.

```snail
fn main()
    let shells = 3
    if shells > 0
        let shells = "plenty"         # a new name, only inside this block
        print(shells)
    print(shells)                     # the outer one again
```

```snail error
fn main()
    let shells = 3
    print(shells)
    let shells = 4
```

To change a value, declare it with `var` and assign it; to reuse a name for something new, give the new thing its own block or, better, its own name. A function's parameters count as its top block's names, so a local there takes another name too.
