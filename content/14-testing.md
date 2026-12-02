---
id: testing
label: Testing & safety
order: 14
blurb: Test blocks and snailc test, fuzzing, memory and overflow checks, crash reports and where a call came from.
icon: test
---

## Write a unit test
id: test-blocks
ask: unit test | write a test | test block | snailc test | run tests | testing framework | pytest | cargo test | test my function | assert in tests
tags: test, snailc, assert, unit, testing, check, ci
see: test-failing, test-filter, assert, check-sanitizers, fuzz-test

Write a top-level `test "what it checks"` block beside the code, with `assert`s in its body, and run `snailc test`. A test fails on a failed `assert`, a `panic` or a crash; passing tests print nothing but the summary.

```snail test
fn total(points: []int) -> int
    var sum = 0
    for p in points
        sum += p
    return sum

fn main()
    print("{total([3, 4])} points")

test "points add up"
    assert(total([1, 2, 3]) == 6)

test "an empty list adds to zero"
    var none: [..]int
    assert(total(none) == 0)
```

```shell
snailc test                  # the project in this folder
snailc test main.snail       # a lone file
```

- Each test runs in a process of its own, as many at once as the machine has cores, starting from fresh globals after the program's `init` blocks. A failure ends only that test.
- Other commands check test blocks for errors but leave them out of the program, so they cost a normal build nothing. `test` is not a keyword, so a function may still be called `test`.
- Tests are a debug build with bounds checks and `--check address,undefined`, so each one also looks for memory errors and signed overflow ([Memory and overflow checks](#check-sanitizers)). `-c release` runs them optimized, and `--check none` about twice as fast.
- `snailc test` exits 0 when every test passed and 1 otherwise, which is what a CI job wants.

## See what a failing test shows
id: test-failing
ask: test failed | failing test output | why did my test fail | test failure message | FAIL line | assertion failed in test | expected vs actual
tags: test, fail, assert, output, snailc, exit
see: test-blocks, assert, test-filter

A failed test shows its file, line and title, everything it printed, and how it ended; an `assert` of one comparison shows both values. The summary counts passes and failures, and `snailc test` exits with 1.

```snail test exit=1
fn combo_points(hits: int) -> int
    return hits * 2              # meant to double only from the third hit

test "a combo starts at three hits"
    print("hits: 2")
    assert(combo_points(2) == 2)

test "no hits, no points"
    assert(combo_points(0) == 0)
```

A passing test's output is never shown, so print freely the state that would explain a failure. In the same place a crash shows its stack at Snail lines ([Crash reports](#crash-report)), and a bug the checks find shows their report ([Memory and overflow checks](#check-sanitizers)).

## Run only some tests
id: test-filter
ask: run one test | run a single test | filter tests by name | test only matching | pytest -k | cargo test name | run tests with a word in the title | skip other tests
tags: test, filter, title, word, snailc, select
see: test-blocks, test-failing, debugger

A word after the target runs only the tests whose titles contain it, ignoring case: `snailc test main.snail empty`. The summary says how many it left out.

```shell
snailc test main.snail empty     # a lone file: tests with "empty" in the title
snailc test combo                # in a project folder
```

```text
    Testing  main: 1 test
     Tested  main: 1 passed, 2 left out by 'empty'
```

Write titles that say what they check, such as `"an empty list adds to zero"`, and the words in them double as groups. The test program itself is kept in the build folder; run with test numbers as its arguments, it runs just those tests, which is the way to step through one under a debugger ([Use a debugger](#debugger)).

## Test a library
id: test-library
level: intermediate
ask: test a library | run a library's tests | snailc test lib | tests in a library folder | library unit tests | test package
tags: test, library, library.toml, folder, snailc, libs
see: test-blocks, make-library, test-private-helpers

Run `snailc test` with the library's folder as the target: `snailc test garden`. A program's own `snailc test` runs only the tests in its own files, so a library it mounts is not tested again by every program that uses it.

```toml file=snail.toml
main = "main.snail"
libs = ["garden"]
```

```snail test file=main.snail
use garden/plants

fn main()
    print("{rows_for(12)} rows")

test "twelve plants fill three rows"
    assert(rows_for(12) == 3)
```

```toml file=garden/library.toml
# the garden library
```

```snail file=garden/plants.snail
fn rows_for(plants: int) -> int
    return (plants + 3) / 4

test "a partly filled row counts"
    assert(rows_for(5) == 2)

test "no plants need no rows"
    assert(rows_for(0) == 0)
```

That ran the program's one test. The library's two run from its own folder:

```shell
snailc test garden          # Tested  garden: 2 passed
snailc test lib/base        # the base library's tests, in a Snail checkout
```

> gotcha: The folder needs a `library.toml`, even an empty one, to be a test target. Without it, `snailc test garden` takes `garden` as a word to look for in the program's test titles.

## Share helpers between tests
id: test-private-helpers
level: intermediate
ask: test helper function | test fixtures | setup function for tests | helper name clash in tests | shared test data | tests in two files | test namespace
tags: test, private, helper, fixture, namespace, clash, setup
see: private-names, test-blocks, namespaces

Tests share the program's one namespace, so a helper used by the tests of one file should be `private`: two files may then each have their own `sample()` without a clash. A test sees its own file's private names.

```snail test file=main.snail
use beds
use pond

fn main()
    print("{lettuce_count(3)} lettuces, {frog_count(2)} frogs")
```

```snail file=beds.snail
fn lettuce_count(beds: int) -> int
    return beds * 6

private fn sample() -> int
    return 4

test "every bed holds six lettuces"
    assert(lettuce_count(sample()) == 24)
```

```snail file=pond.snail
fn frog_count(ponds: int) -> int
    return ponds * 3

private fn sample() -> int
    return 2

test "every pond holds three frogs"
    assert(frog_count(sample()) == 6)
```

Each test starts from fresh globals, so there is no setup or teardown to undo: a helper that builds what a test needs is enough. A title must be unique within its file, but two files may use the same one.

## Fuzz a parser with random input
id: fuzz-test
level: intermediate
ask: fuzz testing | fuzzer | libfuzzer | test with random input | fuzz a parser | property based testing | find crashes with random data | snailc fuzz | go test -fuzz
tags: fuzz, libfuzzer, test, random, parser, corpus, crash, snailc
see: test-blocks, check-sanitizers, test-failing, json-read
since: 0.1.4

A `fuzz "what it reads"` block is a test given `data: []u8` that must survive any bytes. `snailc fuzz` runs it under libFuzzer on made-up inputs until one crashes it, panics or fails an `assert`, and saves that input; `snailc test` replays it from then on.

```snail test
fn parse_speed(text: str) -> int?
    if text.len == 0 or text.len > 9: return null
    for c in text
        if c < '0' or c > '9': return null
    return parse_int(text)

fuzz "parse_speed takes any bytes"
    let speed = parse_speed(str(data)) or return
    assert(speed >= 0)

test "a plain speed reads"
    let speed = parse_speed("42") or panic("42 did not read")
    assert(speed == 42)
```

Without the `text.len > 9` limit, fuzzing found in seconds that ten digits overflow the `int`:

```shell
snailc fuzz main.snail                      # the only fuzz block, until a crash or Ctrl+C
snailc fuzz main.snail speed --seconds 60   # the block with "speed" in its title, for a minute
```

```text
    Fuzzing  parse_speed takes any bytes (fuzz\main-parse-speed-takes-any-bytes); stop it with Ctrl+C
panic: main.snail:9:11: assertion failed: -1742411741 >= 0
    Crashed  the input is saved as fuzz\main-parse-speed-takes-any-bytes\crash-f06efcb9...; snailc test replays it
```

```text
     FAIL  main.snail:7: parse_speed takes any bytes
           input fuzz\main-parse-speed-takes-any-bytes\crash-f06efcb9...
           panic: main.snail:9:11: assertion failed: -1742411741 >= 0
     Failed  main: 1 passed, 1 failed
```

- `snailc test` runs every fuzz block on the empty input and on each file in its folder, `fuzz/<file>-<title>` beside the source, so a crash once found fails the tests until it is fixed. Keep the `crash-` files; the rest is made again by fuzzing. Real inputs you put there seed the fuzzer.
- Check what must hold for any input, not only that nothing crashes: what a reader reads, its writer should write back the same.
- Fuzzing builds with the address and undefined checks, and works on Windows and Linux with the clang snailc uses.

## Find memory and overflow bugs
id: check-sanitizers
level: intermediate
ask: sanitizer | address sanitizer | asan | ubsan | undefined behavior sanitizer | find memory bugs | detect integer overflow | --check | valgrind | memory checker
tags: check, sanitizer, address, undefined, asan, ubsan, overflow, memory, thread
see: use-after-free, test-blocks, overflow, release-checks, bounds-checks

`--check address,undefined` builds clang's sanitizers in, which stop the program at the first bug they find and name its Snail line: memory read after it is freed or past the end of an `alloc` block, and signed integer overflow. `snailc test` turns both on by default, so this test fails on an overflow its `assert` would never see:

```snail test exit=1
fn crawl_um(cm: int) -> int
    return cm * 10000            # micrometers, kept in an int

test "a long trip in micrometers"
    var trip = 0
    for leg in [90000, 150000]
        trip += leg
    assert(crawl_um(trip) > 0)
```

```shell
snailc run --check address,undefined main.snail    # a checked run
snailc test --check none                           # tests without the checks, about twice as fast
```

| Check | Finds | Cost |
|---|---|---|
| `address` | reads and writes of freed memory, and past the end of an `alloc` block, a list's storage or a C buffer | about 2x slower, 2-3x the memory |
| `undefined` | signed overflow, null pointer use, out-of-range shifts, misaligned access | small |
| `thread` | data races between threads (Linux only) | 5-15x slower |

The checks work in debug and release builds, but they are for finding bugs, never for a build you ship. `address` and `thread` cannot be combined, and on Windows `undefined` brings `address` with it. To keep an `int` from overflowing on purpose, see [Integer overflow](#overflow).

## Find a use after free
id: use-after-free
level: intermediate
ask: use after free | dangling pointer | read freed memory | heap buffer overflow | write past the end of an array | memory corruption | double free | segfault after free
tags: free, alloc, address, sanitizer, asan, dangling, pointer, memory, check
see: check-sanitizers, free-memory, new-alloc, pointers

Run the program with `--check address`: a read or write of freed memory, or past the end of an `alloc` block, stops it with a report naming the Snail line. Without the check this program prints a stale value as if nothing were wrong.

```snail check
fn main()
    let shells = alloc[int](4)
    shells[0] = 7
    free(shells)
    print("shell 0 holds {shells[0]}")
```

```shell
snailc run --check address main.snail
```

```text
==27644==ERROR: AddressSanitizer: heap-use-after-free on address 0x11d820ca0480 ...
READ of size 4 at 0x11d820ca0480 thread T0
    #0 0x7ff618142b85 in sn_user_main C:\garden\main.snail:5
...
freed by thread T0 here:
    #5 0x7ff618142b21 in sn_user_main C:\garden\main.snail:4
...
previously allocated by thread T0 here:
    #5 0x7ff618142aa6 in sn_user_main C:\garden\main.snail:2
```

The report names three lines: where the memory was read (5), freed (4) and allocated (2). Writing `shells[4]` past the 4 items is caught the same way, while the plain build writes over whatever lies there, and a second `free(shells)` is reported as `attempting double-free` with both lines. Index checks cover arrays, slices and lists, not pointers, which is why the sanitizer matters for `alloc` blocks.

> tip: Put the code in a `test` block and `snailc test` runs it with this check every time.

## Where a call came from
id: caller-location
level: intermediate
ask: caller location | which line called this function | file and line of the caller | __FILE__ __LINE__ | caller() | std::source_location | current line number | report the caller's line in a panic
tags: caller, line, file, location, panic, default, debug, source
see: panic, default-parameters, assert, crash-report

`caller()` is the `"file:line:col"` where it is written. As a parameter's default, `at: str = caller()`, it is where each call is, so a function's panic can name the line that called it with bad arguments.

```snail panics
struct Shelf
    names: [3]str
    counts: [3]int

fn count_of(shelf: Shelf, name: str, at: str = caller()) -> int
    for i in 0..3
        if shelf.names[i] == name: return shelf.counts[i]
    panic("no '{name}' on the shelf, asked at {at}")

fn main()
    let shelf = Shelf(["lettuce", "clover", "moss"], [3, 5, 1])
    print("this line is {caller()}")
    print("clover: {count_of(shelf, "clover")}")
    print("cabbage: {count_of(shelf, "cabbage")}")
```

The panic names its own line in `count_of`, and the message adds the caller's. Each place is text built into the program, so it costs nothing at run time. A function may pass its own `at` on to the next, `count_of(shelf, name, at)`, so the line reported is the one in your code, not in a library.

## Run code when the program panics
id: on-panic
level: intermediate
ask: on panic handler | run code before crash | save on crash | cleanup on panic | atexit | panic hook | last words | flush log on crash | set_hook
tags: "@on_panic", panic, crash, save, flush, hook, attribute, cleanup
see: panic, crash-report, assert, function-attributes

Mark one free function, taking and giving nothing, `@on_panic`: it runs once when the program panics, fails an `assert`, fails a bounds check or crashes, after the message and before the program ends.

```snail panics lib=base
use base/sys

var lettuces = 0

@on_panic
fn save_before_exit()
    write_text("autosave.txt", "{lettuces}")
    write_stderr("saved {lettuces} lettuces to autosave.txt\n")

fn main()
    for day in 1..5
        lettuces += day
        print("day {day}: {lettuces} lettuces")
        if day == 3: panic("a hungry snail on day {day}")
```

- It runs in debug and release builds, on the thread that panicked or crashed, and then the program ends as it would have.
- A panic inside it, or in another thread while it runs, ends the program at once, so keep it short: save, flush a log, close a connection.
- It does not run in `snailc test`, nor in a hot build, which pauses instead.

## Read a crash report
id: crash-report
level: intermediate
ask: crash report | segfault | access violation | stack trace on crash | where did my program crash | null pointer crash | snailc crash | minidump | backtrace | core dump
tags: crash, stack, trace, segfault, report, debug-info, snailc, release, minidump
see: on-panic, debugger, check-sanitizers, release-checks, null-pointer

A Snail program that crashes (a null pointer, a stack overflow, an integer division by zero) prints what happened and its stack to standard error, and `snailc run` and `snailc test` place each frame at its Snail line. This program follows a null pointer in its list:

```snail check
struct Snail
    name: str
    hp: int

fn hurt(s: *Snail)
    s.hp -= 1

fn update(snails: []*Snail)
    for s in snails
        hurt(s)

fn main()
    var shelly = Snail("Shelly", 3)
    var list: [..]*Snail
    list.push(&shelly)
    list.push(null)
    update(list)
    print("done")
```

```text
crash: access violation reading address 0x10 (exception 0xC0000005)
    0x1ec9 ...\main.exe
    ...
report: ...\crash-20261201-050816-25748.txt
    Crashed  at main.snail:6 in hurt
             from main.snail:10 in update
             from main.snail:17 in main
```

The report is also saved beside the executable as `crash-<date>-<time>-<process>.txt`, with a minidump on Windows, and the program exits with the code the crash gives. `snailc crash` reads a saved report, such as one a player sends, against the build that crashed:

```shell
snailc build -c release --debug-info game.snail   # keep Snail lines in an optimized build
snailc crash build\crash-20261201-051140-15912.txt
```

Debug builds always keep the line tables; a release build keeps them with `--debug-info` (or `debug_info = true` in `snail.toml`), and without it the report shows only offsets. The program holds no symbols, so the report costs nothing until a crash. To save the game first, see [Run code when the program panics](#on-panic).

## Find memory leaks
id: memory-leaks
ask: memory leak | find memory leaks | leak detection | memory not freed | leaksanitizer | detect_leaks | check for leaks | does my program leak memory
tags: memory, leak, free, check, address, asan, lsan, detect_leaks, linux, sanitizer, arena
see: check-sanitizers, free-memory, list-clear-free, arena-text
level: advanced

On Linux, run with the address checks and ask them for a leak report: `ASAN_OPTIONS=detect_leaks=1 snailc run --check address`. When the program ends it lists every block still allocated, with the Snail line that allocated it.

```shell
ASAN_OPTIONS=detect_leaks=1 snailc run --check address main.snail     # Linux
ASAN_OPTIONS=detect_leaks=1 snailc test                                # tests have the address checks on already
```

- The report is off unless asked for, because some memory is meant to stay: [`keep`'s arena](#arena-text) and globals live until the program ends by design.
- Windows' address checks find use after free and overflows but report no leaks. There, count what you allocate and free in a test, or free in a `defer` right after each allocation so a leak cannot hide.
- A list that is never freed is a leak only if the program runs long: a tool that ends after its work loses nothing by leaving its last lists to the system.
