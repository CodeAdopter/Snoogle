---
id: errors
label: Errors & debugging
order: 13
blurb: Optional values, asserts, panics, compile-time checks, handling failure without exceptions, and debugging.
icon: bug
---

## Assert a condition
id: assert
ask: assert | check a condition | assertion | sanity check | debug assert | assert with a message | precondition | make sure a value is valid | assert equal
tags: assert, check, condition, panic, debug, precondition, comparison
see: panic, static-assert, release-checks, bounds-checks, test-blocks

`assert(condition)` stops the program with a panic when the condition is false, naming the file, line and column. When the condition is one comparison, the message also shows the two values it compared. It is checked in every build, release included.

```snail panics
fn average(total: int, count: int) -> int
    assert(count > 0)
    return total / count

fn main()
    print("{average(12, 3)} lettuces each")
    print("{average(5, 0)} lettuces each")
```

A condition joined with `and` or `or` fails with just `assertion failed`, so one comparison per `assert` says the most: `assert(x >= 0)` and `assert(x < w)` rather than one `assert` of both. Text is shown in quotes: `assertion failed: "moss" == "fern"`.

> gotcha: `assert` takes only the condition; `assert(ok, "message")` is a compile error. For a message of your own, write `if not ok: panic("bad count {count}")`.

## Stop the program with an error
id: panic
ask: panic | stop with an error | crash on purpose | throw an error | raise an exception | fatal error | abort | not implemented | todo | die with a message
tags: panic, abort, fatal, error, stop, throw, raise, stderr, exit
see: assert, error-handling, on-panic, caller-location, exit-code, print-to-stderr

`panic(message)` stops the program at once: it flushes standard output, prints `panic:`, the file, line and column of the call, and the message to standard error, and exits with code 1. The message may hold values, like any interpolated string.

```snail panics
fn feed(lettuces: int)
    if lettuces < 0: panic("cannot feed {lettuces} lettuces")
    print("fed {lettuces} lettuces")

fn main()
    feed(3)
    feed(-2)
```

A panic cannot be caught. Use it for mistakes in the program; for failures that can happen, such as bad input or a missing file, return a `T?` or an error ([Handle errors](#error-handling)). A block that ends in `panic` needs no `return` after it, and `x or panic("...")` stops when an optional has no value ([Use an optional value](#optional-or)).

- The place is relative to the main file's folder, or starts with a library's name, such as `base/text.snail:40:9`.
- To name the line that *called* your function instead, take a `caller()` default ([Where a call came from](#caller-location)).
- One function marked `@on_panic` runs after the message, to save or flush before the end ([Run code when the program panics](#on-panic)).

## Check something at compile time
id: static-assert
ask: static assert | compile time assert | check at compile time | static_assert | compile time check | check struct size | assert sizeof
tags: static_assert, compile, const, sizeof, check, assert
see: assert, sizeof, define-constant, compile-time-params

`static_assert(condition, "message")` checks a condition while compiling: when it is false, the program does not build and the error shows your message.

```snail error
const Beds = 12
const Rows = 5

static_assert(Beds % Rows == 0, "the beds must split evenly into rows")

fn main()
    print("{Beds / Rows} beds per row")
```

The condition must be known at compile time: constants, `sizeof`, and calls on constants. It can sit at top level, next to what it checks, or inside a function.

```snail
struct Record
    id: u64
    flags: u32

static_assert(sizeof(Record) == 16, "Record is written to disk as 16 bytes")

fn main()
    print("a Record takes {sizeof(Record)} bytes")
```

## Handle errors
id: error-handling
ask: handle errors | error handling | try catch | exceptions | throw and catch | Result type | return an error | report failure | error codes | try except | propagate an error | question mark operator
tags: error, result, exception, try, catch, throw, optional, or, enum, tuple
see: optional-values, optional-or, validate-input, panic, multiple-return, define-enum

Snail has no exceptions, `try` or `catch`. A function that can fail says so in its return type: `T?` when "no result" is all the caller needs, and the caller decides on the spot with `or`. `or return null` passes the failure up, as `?` does in Rust.

```snail
fn parse_speed(text: str) -> int?
    if text.len == 0 or text.len > 3: return null
    for c in text
        if c < '0' or c > '9': return null
    return parse_int(text)

fn total_speed(texts: []str) -> int?
    var total = 0
    for t in texts
        total += parse_speed(t) or return null      # pass the failure on
    return total

fn main()
    print(parse_speed("42") ?? -1)
    print(total_speed(["3", "4"]) ?? -1)
    print(total_speed(["3", "fast"]) ?? -1)
```

When the caller must know *why*, return the value with an enum saying what went wrong. Printing an enum prints its member's name, so an error enum explains itself.

```snail
enum SpeedError
    NoError
    Empty
    NotANumber
    TooFast

fn check_speed(text: str) -> (int, SpeedError)
    if text.len == 0: return 0, Empty
    for c in text
        if c < '0' or c > '9': return 0, NotANumber
    let speed = parse_int(text)
    if speed > 100: return 0, TooFast
    return speed, NoError

fn main()
    for text in ["42", "", "fast", "500"]
        let (speed, err) = check_speed(text)
        if err == NoError: print("'{text}': {speed} cm/h")
        else: print("'{text}': {err}")
```

- The base library works the first way: `read_file` gives a `[]u8?`, `env_var` a `str?`, and `read_line()` a `str?`.
- `defer` runs cleanup, such as closing a file, however the function returns.
- `exit(code)` ends the program with a status code after a failure; [`panic`](#panic) is for mistakes in the program itself.

## Return "no value"
id: optional-values
ask: null | return nothing | optional value | Option type | Maybe | nil | None | nullable | return null if not found | value or nothing | T? | optional return type
tags: null, option, optional, none, nil, maybe, pointer, return
see: optional-or, optional-null-check, optional-types, error-handling, null-pointer, find-in-array

Give the function a `T?` return type, such as `int?`, and `return null` when there is nothing; a plain value becomes a `T?` where one is wanted. The caller cannot use the result without saying what happens when it is missing.

```snail
struct Snail
    name: str
    speed: int

fn find_speed(snails: []Snail, name: str) -> int?
    for s in snails
        if s.name == name: return s.speed
    return null

fn main()
    let snails = [Snail("Shelly", 3), Snail("Turbo", 9)]
    print("Turbo crawls {find_speed(snails, "Turbo") ?? 0} cm/h")
    let gary = find_speed(snails, "Gary") or -1
    print("Gary: {gary}")
    if find_speed(snails, "Gary") == null: print("no Gary here")
```

`T?` holds a `T` or nothing, and starts as nothing, like every zeroed variable. A pointer can already be `null`, so a function that finds an item to change returns `*Snail` instead and takes no `?`. The ways to read a `T?` are in [Use an optional value](#optional-or).

> gotcha: A pointer into a list is only valid until the list next grows, so look the item up again after pushing.

## Use an optional value
id: optional-or
ask: optional or default | null coalescing | ?? operator | value or default | unwrap or | unwrap optional | or return | or break | or continue | or panic | if let
tags: optional, or, ??, return, break, continue, panic, null, default, unwrap
see: optional-values, optional-null-check, optional-must-use, null-coalescing, error-handling, read-file

`x or fallback` gives an optional's value, or the fallback when there is none; `x ?? fallback` reads the same. After `or` may also come `return`, `break`, `continue` or `panic(...)`, which run only when there is no value.

```snail panics
fn port_of(text: str) -> int?
    if text.len == 0: return null
    return parse_int(text)

fn doubled(text: str) -> int
    let port = port_of(text) or return -1            # leave the function
    return port * 2

fn main()
    print(port_of("") or 8080)                       # a fallback value
    print(port_of("9000") ?? 8080)                   # ?? reads the same
    print(port_of("") or port_of("81") or 80)        # try each in turn
    print(doubled(""), doubled("21"))
    for text in ["1", "", "3"]
        let port = port_of(text) or continue         # skip this one
        print("port {port}")
    let port = port_of("") or panic("no port given")
    print(port)
```

- The fallback may be another `T?`, tried in turn, ending with a plain value.
- Any call that never returns works after `or`, such as `exit(2)` or a helper that calls it ([Print to standard error](#print-to-stderr)). A call that does return there panics, since there is still no value to go on with.
- The same forms work on a pointer, `let node = find(key) or return`, and on a `bool`, where they run when it is false: `write_text(path, text) or return false`.

## Check whether an optional has a value
id: optional-null-check
ask: check for null | is it null | == null | has value | optional is empty | is none | print an optional | test an optional value | isPresent
tags: optional, null, none, compare, print, tuple, ok
see: optional-or, optional-values, optional-types, null-pointer

Compare it with `null`: `x == null` is true when there is no value, `x != null` when there is one. `let (value, ok) = x` takes both parts, the value (zeroed when missing) and whether it is real.

```snail
fn first_word(text: str) -> str?
    for word in text.split()
        return word
    return null

fn main()
    if first_word("   ") == null: print("no words")
    let (word, found) = first_word("moss and fern")
    if found: print("first word: {word}")
    print("as text: {first_word("") ?? "none"}")
```

A `T?` compares with `null` only, has no fields, and does not print by itself, since it may hold nothing. Print its value with a fallback, `{x ?? 0}`:

```snail error
fn first_word(text: str) -> str?
    for word in text.split()
        return word
    return null

fn main()
    print("first: {first_word("moss")}")
```

## Use or drop an optional result
id: optional-must-use
ask: unused result | ignore return value | discard result | let _ | must use | result not used | call gives int? | warn unused optional | nodiscard
tags: optional, discard, unused, let, underscore, result, must-use
see: optional-or, optional-unpack-error, optional-values

A call that gives a `T?` cannot stand alone as a statement, so a failure is never dropped by accident. Use the value, or drop it on purpose with `let _ = call()`.

```snail error
fn plant(bed: int) -> int?
    if bed > 3: return null
    return bed * 10

fn main()
    plant(2)
```

```snail
fn plant(bed: int) -> int?
    if bed > 3: return null
    return bed * 10

fn main()
    let _ = plant(2)                    # dropped on purpose
    let seeds = plant(9) or 0
    print("bed 9 holds {seeds} seeds")
    if plant(7) == null: print("bed 7 is not there")
```

That is why `read_file(path)` alone is an error, while `write_text(path, text)`, which gives a plain `bool`, may stand alone.

> gotcha: `plant(7) or print("failed")` compiles, but after `print` returns the program panics: `the call after or returned, so there is no value to go on with`. After `or`, use only a call that never returns, such as `panic` or `exit`; for anything else, test with `== null`.

## Why let (value, _) = f() is an error
id: optional-unpack-error
ask: let (value, _) error | drops whether this has a value | unpack optional | let (data, _) = read_file | tuple unpack optional | old read_file code | upgrade to 0.1.4 | (str, bool) to str?
tags: optional, tuple, unpack, let, underscore, error, upgrade, read_file
see: optional-or, optional-null-check, optional-must-use, read-file
since: 0.1.4

Unpacking a `T?` and dropping its flag is an error, since the value may not be real: `let (port, _) = port_of(text)` would quietly go on with 0. Take the value with `or` instead.

```snail error
fn port_of(text: str) -> int?
    if text.len == 0: return null
    return parse_int(text)

fn main()
    let (port, _) = port_of("")
    print(port)
```

```snail
fn port_of(text: str) -> int?
    if text.len == 0: return null
    return parse_int(text)

fn main()
    let port = port_of("") or 8080
    print(port)
    let (_, ok) = port_of("")             # keeping only the flag is fine
    print("found: {ok}")
```

Code written before 0.1.4 often reads `let (data, _) = read_file(path)`, `let (name, _) = env_var("HOME")` or `let (line, _) = read_line()`, from when these gave a tuple with a `bool`. Each now gives a `T?`: write `read_file(path) or []`, `env_var("HOME") ?? ""` and `read_line() or break`.

## Optional fields, lists and where the ? goes
id: optional-types
level: intermediate
ask: optional field | nullable field | list of optionals | optional slice | []u8? | where does the question mark go | optional struct member | array of nullable
tags: optional, field, struct, list, slice, null, type, precedence
see: optional-values, optional-null-check, define-struct

`?` applies to the whole type before it: `[]u8?` is an optional slice, while a list whose items may each be missing is `[..](int?)`. A struct field can be a `T?`, and it starts as none.

```snail
struct Racer
    name: str
    best: int?                         # none until a race is run

fn main()
    var racers = [Racer(name: "Shelly"), Racer(name: "Turbo", best: 12)]
    racers[0].best = 15
    for r in racers
        print(r.name, r.best ?? 0)
    var laps: [..](int?)               # each lap may be missing
    laps.push(31)
    laps.push(null)
    laps.push(28)
    var counted = 0
    for lap in laps
        if lap != null: counted += 1
    print("{counted} of {laps.len} laps counted")
```

Without the parentheses, `[..]int?` is an optional list, which has no `push`:

```snail error
fn main()
    var laps: [..]int?
    laps.push(31)
```

A type that can be null already takes no `?`: `*int?` is an error that says to test the pointer with `== null`, `??` or `or`. A `cstr` and a function value are the same.

## Validate user input
id: validate-input
ask: validate user input | check input is a number | reject bad input | parse int with error | ask again until valid | input validation | is numeric | check if string is a number
tags: validate, input, parse_int, read_line, digits, number, check, loop, optional
see: read-number-input, error-handling, read-input, string-to-number, optional-values
since: 0.1.4

`parse_int` never reports bad text, so check the characters yourself, then the range, return an `int?`, and ask again until the answer is good.

```snail stdin="lots\n-3\n250\n12"
fn parse_count(text: str) -> int?
    if text.len == 0 or text.len > 9: return null
    for c in text
        if c < '0' or c > '9': return null
    let n = parse_int(text)
    if n < 1 or n > 100: return null
    return n

fn main()
    loop
        print("How many lettuces? (1 to 100)")
        let line = read_line() or return
        let (count, ok) = parse_count(line)
        if ok
            print("planting {count} lettuces")
            return
        print("'{line}' is not a number from 1 to 100")
```

The length limit keeps a long run of digits from overflowing. The end of input (`or return`) ends the loop, so a program fed from a file cannot ask forever. Unpacking both parts, `let (count, ok)`, suits a branch that needs the value on one side and the bad text on the other.

## Bounds checks
id: bounds-checks
ask: index out of range | array index out of bounds | bounds checking | index out of range panic | out of bounds error | array overflow | segfault on array | list index error
tags: bounds, index, range, panic, debug, release, array, list
see: debug-vs-release, release-checks, array-access, check-sanitizers, crash-report

Debug builds, which `snailc run` makes, check every array, slice and list index, and an index out of range panics with the index, the valid range and the Snail line.

```snail panics
fn main()
    let shells = [3, 1, 4]
    for i in 0..4
        print("shell {i}: {shells[i]} spirals")
```

Release builds (`-c release`) drop the checks to run at full speed, so a wrong index there reads or writes memory it should not, without any message. Fix every panic in the debug build first; `list.remove(i)` checks its index in every build.

- Index checks see arrays, slices and lists. A read past an `alloc` block through a pointer is caught by `--check address`, which `snailc test` turns on ([Memory and overflow checks](#check-sanitizers)).
- If a wrong index crashes a release build, the crash report names the Snail line when the build kept `--debug-info` ([Crash reports](#crash-report)).

> tip: To keep a check in a release build, `assert` it: `assert(i < shells.len)`.

## Mark code as unreachable
id: unreachable
ask: unreachable code | mark unreachable | this should never happen | impossible case | unreachable() | default case that never happens | should not get here
tags: unreachable, panic, optimizer, match, impossible, release
see: panic, assert, match-statement, release-checks

`unreachable()` marks a point the program never reaches. A debug build panics if it is reached anyway; a release build lets the optimizer drop the paths that lead to it.

```snail panics
fn compass(degrees: int) -> str
    if degrees == 0: return "north"
    if degrees == 90: return "east"
    if degrees == 180: return "south"
    if degrees == 270: return "west"
    unreachable()

fn main()
    print(compass(90))
    print(compass(45))
```

A function that ends in `unreachable()` needs no final `return`.

> gotcha: In a release build, reaching `unreachable()` is undefined behavior, not a panic. When bad input could get there, use `panic` or return a `T?` instead.

## What release builds still check
id: release-checks
ask: does assert run in release | checks in release builds | is release mode safe | undefined behavior | release vs debug checks | turn off asserts | what is checked at run time
tags: release, debug, assert, bounds, unreachable, undefined, overflow, checks, sanitizer
see: debug-vs-release, bounds-checks, assert, unreachable, overflow, check-sanitizers, crash-report

`assert`, `panic`, and the checks in `list.remove` and `list.pop` work in every build, and name their Snail line in both. Release builds (`-c release`) drop the index checks, and reaching `unreachable()` there is undefined behavior.

| | Debug (`snailc run`) | Release (`-c release`) |
|---|---|---|
| Array, slice and list indices | checked, panics with the Snail line | not checked |
| `assert` and `panic` | checked, with file, line and column | checked, with file, line and column |
| `list.remove(i)` | checked | checked |
| `list.pop()` on an empty list | panics | panics |
| `unreachable()` reached | panics | undefined behavior |
| `static_assert` | at compile time | at compile time |
| A crash (null pointer, stack overflow) | report with Snail lines | report, with Snail lines under `--debug-info` |
| `@on_panic` function | runs | runs |
| Signed overflow, use after free | not checked | not checked |

An `assert` therefore keeps a check that matters in a release build:

```snail panics
fn shell_at(shells: []int, i: int) -> int
    assert(i < shells.len)
    return shells[i]

fn main()
    let shells = [3, 1, 4]
    print("{shell_at(shells, 2)}")
    print("{shell_at(shells, 5)}")
```

Signed overflow and memory misuse are found by building with `--check address,undefined`, which `snailc test` does by default ([Memory and overflow checks](#check-sanitizers)); `wrapping_add` and `checked_add` give a defined result ([Integer overflow](#overflow)).

## Use a debugger
id: debugger
ask: use a debugger | debug my program | step through code | breakpoints | gdb | lldb | visual studio debugger | debug symbols | pdb | stack trace
tags: debug, debugger, pdb, dwarf, gdb, lldb, symbols, debug-info, breakpoint
see: debug-vs-release, crash-report, bounds-checks, build-executable, release-checks

`snailc build --debug` makes a debug build with debug information, a PDB on Windows and DWARF on Linux. The generated C carries `#line` directives, so the debugger shows and steps through your Snail lines.

```shell
snailc build --debug game.snail                   # build/debug/game.exe, with game.pdb on Windows
snailc build -c release --debug-info game.snail   # optimized, still in Snail lines
```

Open the executable in your debugger: Visual Studio or WinDbg on Windows, gdb or lldb on Linux.

- `--debug-info` (or `debug_info = true` in `snail.toml`) keeps debug information and unwind tables in an optimized build, so debuggers and crash reports can walk the stack, inlined calls included.
- `--symbols` makes an optimized build with debug information and keeps the C, for profilers.
- A crash prints its stack at Snail lines without any debugger ([Crash reports](#crash-report)). A panic names only its own place, so to see the calls that led to one, run the program under a debugger, or pass a `caller()` along ([Where a call came from](#caller-location)).
- A test program can run under the debugger too: its executable takes test numbers as arguments ([Test blocks](#test-blocks)).

## Debug output that costs nothing when off
id: when-attribute
level: intermediate
ask: debug print only when verbose | conditional logging | debug flag | skip a call when disabled | @when | verbose mode | trace logging | lazy log arguments | #ifdef DEBUG
tags: "@when", when, debug, verbose, log, trace, attribute, condition
see: logging, function-attributes, attributes-list, global-variables
since: 0.1.4

`@when(cond)` on a function makes each call run only while `cond` holds, and its arguments are not even evaluated otherwise. A trace line that formats a big state then costs one test while tracing is off.

```snail
var verbose = false
var lookups = 0

fn look_up() -> int
    lookups += 1
    return lookups

@when(verbose)
fn trace(text: str)
    print("trace: {text}")

fn main()
    trace("lookup {look_up()}")         # verbose is off: look_up() never runs
    verbose = true
    trace("lookup {look_up()}")
    print("lookups made: {lookups}")
```

The function gives nothing, and `cond` reads globals and constants, not the function's parameters. `base/log` is built this way: `log_debug("{state}")` costs one test while debug lines are off ([Log messages](#logging)).
