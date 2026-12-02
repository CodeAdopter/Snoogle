# One example program per builtin, shown on its quick-reference card and on the Builtins A to Z
# page. "## a, b" serves the cards of both names. An optional sentence before the block says what
# to notice. The build runs every block, like the programs in the topics.

## print
`print` takes one interpolated string, or several values that it separates with spaces.

```snail
struct Snail
    name: str
    speed: f32

fn main()
    let shelly = Snail("Shelly", 0.5)
    print("hello, {shelly.name}")
    print("lettuce", 3, true, 2.5)
    print(shelly)
```

## write
`write` is `print` without the line break, for building one line in pieces.

```snail
fn main()
    write("counting shells:")
    for i in 1..4
        write(" {i}")
    print("")
```

## format
`format` writes into a buffer you own and gives back the part it wrote.

```snail
fn main()
    var buf: [32]u8
    let label = format(&buf, "snail #{7:03}, {2.5:.1} cm")
    print(label)
    print("{label.len} bytes")
```

## flush
`print` and `write` already flush; `flush` is for output written some other way, such as by C.

```snail
fn main()
    write("watering the garden...")
    flush()
    print(" done")
```

## parse_int

```snail
fn main()
    print(parse_int("42") + 1)
    print(parse_int("  -17 snails"))
    print(parse_int("lettuce"))
```

## parse_hex

```snail
fn main()
    print(parse_hex("ff"))
    print(parse_hex("0x1F"))
    let color = parse_hex("C0FFEE")
    print("red {color >> 16}, green {(color >> 8) & 0xFF}, blue {color & 0xFF}")
```

## parse_float

```snail
fn main()
    let cm = parse_float("2.5")
    print(cm * 2.0)
    print(parse_float("1e3"), parse_float("0.1"))
```

## split
`split` works only as the sequence of a `for` loop; each piece is a view into the text, so nothing is allocated.

```snail
fn main()
    for crop in "moss,fern,clover".split(',')
        print("- {crop}")
    var words = 0
    for w in "  slow   and steady ".split()
        words += 1
    print("{words} words")
```

## read_line
`read_line()` gives a `str?`: no value at the end of input, so `or break` ends the loop.

```snail stdin="Shelly\nGus"
fn main()
    loop
        let name = read_line() or break
        print("hello, {name}!")
    print("no more snails")
```

## arg_count, arg
Prefer `fn main(args: []str)`: `args` holds the arguments after the program's name. `arg(i)` and `arg_count()` read the same command line from any function, counting the program itself as `arg(0)`.

```snail args="easy 3"
fn main(args: []str)
    print("{args.len} arguments: {args[0]} and {args[1]}")
    print("arg_count() also counts the program: {arg_count()}")
    print("arg(1) is args[0]: {arg(1) == args[0]}")
```

## min, max
On numbers they pick one; on float vectors they work lane by lane, and `v.min`, `v.max` reduce a vector to one lane.

```snail
fn main()
    print(min(4, 9), max(4, 9))
    print(min(2.5, -1.0), max(-3, -8))
    let a = f32x4.splat(1.0) * 3.0
    let b = f32x4.splat(2.0)
    print(max(a, b).sum, min(a, b).sum)
```

## abs

```snail
fn main()
    print(abs(-7), abs(7))
    print(abs(-2.5))
    let drift = 3 - 10
    print("drifted {abs(drift)} cm")
```

## clamp

```snail
fn main()
    print(clamp(15, 0, 10))
    print(clamp(-3, 0, 10))
    print(clamp(0.75, 0.0, 0.5))
```

## sqrt

```snail
fn main()
    print(sqrt(16.0))
    let dx = 3.0
    let dy = 4.0
    print("distance {sqrt(dx * dx + dy * dy)}")
```

## sin, cos, tan
Angles are in radians: `acos(-1.0)` is pi.

```snail
const Pi = acos(-1.0)

fn main()
    print("{sin(Pi / 2.0):.3} {cos(Pi):.3} {tan(Pi / 4.0):.3}")
    let angle: f32 = 0.5
    print("an f32 in, an f32 out: {sin(angle):.4}")
```

## asin, acos, atan
The inverse functions give radians back.

```snail
fn main()
    let pi = acos(-1.0)
    print("{asin(1.0):.4} {acos(0.0):.4} {atan(1.0) * 4.0:.4}")
    print("pi = {pi:.6}")
```

## sinh, cosh, tanh

```snail
fn main()
    print("{sinh(1.0):.4} {cosh(1.0):.4} {tanh(1.0):.4}")
    print("tanh squashes into -1..1: {tanh(10.0):.4} {tanh(-10.0):.4}")
```

## exp, exp2

```snail
fn main()
    print("{exp(1.0):.5}")
    print(exp2(10.0))
    print("{exp(0.0)} {exp2(0.5):.4}")
```

## log, log2, log10

```snail
fn main()
    print("{log(exp(2.0)):.3}")
    print(log2(1024.0), log10(1000.0))
    let shells = 255.0
    print("{shells} needs {ceil(log2(shells + 1.0))} bits")
```

## floor, ceil, round, trunc

```snail
fn main()
    for x in [2.5, -2.5, 2.4]
        print("{x}: floor {floor(x)}, ceil {ceil(x)}, round {round(x)}, trunc {trunc(x)}")
```

## erf

```snail
fn main()
    print("{erf(0.0)} {erf(1.0):.4} {erf(3.0):.4}")
```

## rsqrt

```snail
fn main()
    print(rsqrt(4.0))
    let x = 3.0
    let y = 4.0
    let inv = rsqrt(x * x + y * y)
    print("unit vector ({x * inv:.2}, {y * inv:.2})")
```

## atan2
`atan2(y, x)` is the angle of the point (x, y), right for every quarter of the circle.

```snail
fn main()
    let pi = acos(-1.0)
    print("{atan2(1.0, 1.0) * 180.0 / pi:.1} degrees")
    print("{atan2(1.0, -1.0) * 180.0 / pi:.1} degrees")
    print("{atan2(-1.0, 0.0) * 180.0 / pi:.1} degrees")
```

## pow

```snail
fn main()
    print(pow(2.0, 10.0))
    print(pow(9.0, 0.5))
    print("{pow(1.05, 10.0):.4} times as fast after 10 years")
```

## copysign

```snail
fn main()
    print(copysign(3.0, -1.0), copysign(-2.5, 1.0))
```

## hypot

```snail
fn main()
    print(hypot(3.0, 4.0))
    print(hypot(1e200, 1e200))
```

## fmod
The remainder keeps the sign of the first number, like `%` on integers.

```snail
fn main()
    print(fmod(7.5, 2.0), fmod(-7.5, 2.0))
    let angle = fmod(370.0, 360.0)
    print("370 degrees is {angle} degrees")
```

## fma
`fma(a, b, c)` is `a * b + c`, rounded once.

```snail
fn main()
    print(fma(2.0, 3.0, 1.0))
    let speed = 0.5
    print(fma(speed, 10.0, 2.0))
```

## fast_exp, fast_exp2, fast_log, fast_log2
On the CPU these are the accurate functions; in GPU code they become the approximate hardware instructions.

```snail
fn main()
    print("{fast_exp(1.0):.4} {fast_exp2(8.0)}")
    print("{fast_log(exp(3.0)):.3} {fast_log2(64.0)}")
```

## fast_sin, fast_cos, fast_tanh, fast_rsqrt

```snail
fn main()
    let pi = acos(-1.0)
    print("{fast_sin(pi / 2.0):.3} {fast_cos(0.0):.3} {fast_tanh(0.5):.4}")
    print(fast_rsqrt(16.0))
```

## count
The number of set bits of an unsigned integer.

```snail
fn main()
    let garden: u8 = 0b1011_0110
    print("{garden.count} snails")
    let full: u64 = 0xFFFF
    print(full.count)
```

## first, last
The lowest and highest set bit; on 0, `first` is 64 and `last` is -1.

```snail
fn main()
    let garden: u16 = 0b0010_1100
    print("lowest {garden.first}, highest {garden.last}")
    let empty: u64 = 0
    print(empty.first, empty.last)
```

## any, none, many
On integers they test the bits; on a vector, `any` tests whether a lane is nonzero.

```snail
fn main()
    let one: u8 = 0b0100
    let two: u8 = 0b0110
    let zero: u8 = 0
    print(one.any, one.none, one.many)
    print(two.many, zero.none)
    let hits = f32x4.splat(2.0) > f32x4.splat(1.0)
    print(hits.any, hits.all)
```

## pop
On a list, `pop()` removes and gives the last item. On an unsigned integer variable it clears the lowest set bit and gives its position.

```snail
fn main()
    var shells = [3, 5, 8]
    var list: [..]int
    for s in shells: list.push(s)
    print(list.pop(), list.len)
    var mask: u8 = 0b1010_0010
    while mask
        write("{mask.pop()} ")
    print("")
```

## swap_bytes

```snail
fn main()
    let x: u32 = 0x11223344
    print("{x.swap_bytes:08X}")
    let port: u16 = 8080
    print(port.swap_bytes)
```

## rotl, rotr

```snail
fn main()
    let x: u8 = 0x81                 # 1000 0001
    print("{x.rotl(1):02X}")         # 0000 0011: the top bit came round to the bottom
    print("{x.rotr(1):02X}")         # 1100 0000
    let h: u32 = 0x12345678
    print("{h.rotl(8):08X}")
```

## wrapping_add, wrapping_sub, wrapping_mul
Defined results on every input: the answer wraps around at the type's width.

```snail
fn main()
    let a: u8 = 250
    print(wrapping_add(a, 10))
    let b: u8 = 3
    print(wrapping_sub(b, 5))
    let h: u32 = wrapping_mul(2654435761, 7)
    print(h)
```

## checked_add, checked_sub, checked_mul
Each gives the wrapped result and whether the exact one fit.

```snail
fn main()
    let big: int = 2147483647
    let (sum, fits) = checked_add(big, 1)
    print("{sum} fits? {fits}")
    let stock: u32 = 3
    let (diff, ok) = checked_sub(stock, 5)
    print("{diff} fits? {ok}")
    let level: u8 = 100
    let (prod, fit) = checked_mul(level, 3)
    print("{prod} fits? {fit}")
```

## pext, pdep
`pext` gathers the bits under a mask into the low bits; `pdep` spreads low bits out under a mask.

```snail
fn main()
    print(pext(0b1101_0110, 0b1111_0000))    # the 4 bits under the mask, 1101, are 13
    print(pdep(0b1011, 0b1111_0000))         # 1011 moved under the mask, 1011 0000, is 176
```

## has_pext

```snail
fn main()
    let fast = has_pext()
    print("pext works either way: {pext(0xFF00, 0x0FF0)}")
    print("uses the instruction: {fast or not fast}")
```

## mul_high
The upper half of a 128-bit product: maps a hash onto a table of any size.

```snail
fn main()
    let hash: u64 = 0x9E3779B97F4A7C15
    print("bucket {mul_high(hash, 10)} of 10")
    print(mul_high(0xFFFFFFFFFFFFFFFF, 2))
```

## bits
On a float, `.bits` is its IEEE bits. On a vector of comparisons, a bit per lane that is true.

```snail
fn main()
    let half: f32 = 0.5
    print("{half.bits:08X}")
    let one: f64 = 1.0
    print("{one.bits:016X}")
    var speeds = [1.0, 5.0, 2.0, 7.0]
    let fast = f64x4.load(&speeds[0]) > f64x4.splat(3.0)
    print(fast.bits)                         # lanes 1 and 3: 0b1010 is 10
```

## from_bits

```snail
fn main()
    print(f32.from_bits(0x3F000000))
    let x: f64 = 2.5
    print(f64.from_bits(x.bits))
```

## alloc, free
`alloc[T](n)` gives `n` zeroed items; `free` gives them back. `defer` puts the `free` next to the `alloc`.

```snail
fn main()
    let n = 4
    let shells = alloc[int](n)
    defer free(shells)
    for i in 0..n: shells[i] = (i + 1) * 10
    print(shells[0], shells[3])
    var names: [..]str
    names.push("Gus")
    print(names.len)
    names.free()
```

## alloc_large, free_large, large_pages
Memory on 2 MB pages where the system allows it, ordinary pages otherwise.

```snail
fn main()
    let n = 1 << 20
    let table = alloc_large[u32](n)
    defer free_large(table)
    table[n - 1] = 7
    let pages = large_pages() ? "2 MB pages" : "ordinary pages"
    print("{n} slots, the last holds {table[n - 1]}")
    print("got memory either way: {pages.len > 0}")
```

## copy, zero
`copy(dst, src, count)` copies items between pointers, even when the ranges overlap; `zero` clears them.

```snail
fn main()
    var a = [1, 2, 3, 4, 5, 6]
    var b: [6]int
    copy(b.ptr, a.ptr, 6)
    zero(&b[1], 2)
    for x in b: write("{x} ")
    print("")
```

## prefetch
A hint to start loading memory that will be needed soon; it changes nothing else.

```snail
fn main()
    var leaves: [4096]int
    var total = 0
    for i in 0..4096
        if i + 64 < 4096: prefetch(&leaves[i + 64])
        leaves[i] = i % 3
        total += leaves[i]
    print(total)
```

## sizeof, alignof, offsetof

```snail
struct Snail
    alive: bool
    speed: f64
    shells: u16

fn main()
    print("{sizeof(Snail)} bytes, aligned to {alignof(Snail)}")
    print("speed at {offsetof(Snail, speed)}, shells at {offsetof(Snail, shells)}")
    print(sizeof(int), sizeof(str), sizeof(*int))
```

## push

```snail
fn main()
    var crops: [..]str
    crops.push("lettuce")
    crops.push("clover")
    print(crops.len, crops[0], crops[1])
```

## add
`add()` appends a zeroed item and gives a pointer to fill it in place.

```snail
struct Snail
    name: str
    speed: f32 = 1.0

fn main()
    var racers: [..]Snail
    let s = racers.add()
    s.name = "Turbo"
    s.speed *= 2.0
    print(racers[0])
```

## remove
`remove(i)` keeps the order of the rest; `swap_remove(i)` is faster and moves the last item into the gap.

```snail
fn main()
    var line: [..]str
    for n in ["Gus", "Shelly", "Turbo", "Bob"]
        line.push(n)
    let gone = line.remove(1)
    print("{gone} left")
    for n in line: write("{n} ")
    print("")
```

## resize, reserve
`resize` sets the length, zeroing new items; `reserve` only makes room.

```snail
fn main()
    var beds: [..]int
    beds.reserve(100)
    print(beds.len, beds.cap >= 100)
    beds.resize(3)
    beds[2] = 9
    print(beds.len, beds[0], beds[2])
```

## clear
`clear()` empties a list but keeps its memory for reuse; `free()` gives the memory back.

```snail
fn main()
    var trail: [..]int
    for i in 0..5: trail.push(i)
    trail.clear()
    print(trail.len, trail.cap > 0)
    trail.push(42)
    print(trail[0])
    trail.free()
```

## len, ptr
`.len` works on arrays, slices, lists and `str`; `.ptr` points at the first item.

```snail
fn main()
    let name = "Shelly"
    let speeds = [1, 2, 3]
    print(name.len, speeds.len, speeds[1..3].len)
    let p = speeds.ptr
    print(p[2])
```

## sort
`sort()` orders by `<`; `sort(by)` takes a function that is true when its first argument goes first.

```snail
struct Racer
    name: str
    time: int

fn main()
    var times = [42, 7, 19, 3]
    times.sort()
    for t in times: write("{t} ")
    print("")
    var racers = [Racer("Gus", 30), Racer("Turbo", 12), Racer("Shelly", 21)]
    racers.sort(|a, b| a.time < b.time)
    for r in racers: write("{r.name} ")
    print("")
```

## splat, load, store
`T.splat(x)` fills every lane, `T.load(p)` reads lanes from memory, `v.store(p)` writes them back.

```snail
fn main()
    var speeds = [1.0, 2.0, 3.0, 4.0]
    let v = f64x4.load(&speeds[0])
    let faster = v * 2.0 + f64x4.splat(0.5)
    faster.store(&speeds[0])
    for s in speeds: write("{s} ")
    print("")
```

## compress_store
Writes only the lanes whose bit is set, packed together; it may write a whole vector, so leave room.

```snail
fn main()
    var sizes = [4, 9, 1, 7, 3, 8, 2, 6]
    let v = i32x8.load(&sizes[0])
    let big = (v > i32x8.splat(5)).bits
    var kept: [16]i32
    let n = v.compress_store(&kept[0], big)
    print("{n} big ones:", kept[0], kept[1], kept[2])
```

## all, sum

```snail
fn main()
    var leaves = [3.0, 1.0, 4.0, 1.5]
    let v = f64x4.load(&leaves[0])
    print("total {v.sum}")
    print("all positive: {(v > f64x4.splat(0.0)).all}")
```

## dot4
For each `i32` lane, adds the four products of unsigned bytes of `a` and signed bytes of `b`.

```snail
fn main()
    let acc = i32x4.splat(0)
    let a = u8x16.splat(2)
    let b = i8x16.splat(3)
    let r = dot4(acc, a, b)
    print(r.sum)
```

## spawn, join

```snail
fn count_leaves(n: *int)
    n[0] = n[0] * 2

fn main()
    var a = 10
    var b = 21
    let t1 = spawn(count_leaves, &a)
    let t2 = spawn(count_leaves, &b)
    join(t1)
    join(t2)
    print(a + b)
```

## lock, unlock
A spin lock on an `int`: one thread at a time between `lock` and `unlock`.

```snail
var guard: int
var shells: [..]int

fn collect(start: *int)
    for i in 0..100
        lock(&guard)
        shells.push(start[0] + i)
        unlock(&guard)

fn main()
    var starts = [0, 1000]
    let a = spawn(collect, &starts[0])
    let b = spawn(collect, &starts[1])
    join(a)
    join(b)
    print("{shells.len} shells")
```

## atomic_load, atomic_store

```snail
var level: int

fn fill(n: *int)
    atomic_store(&level, n[0])

fn main()
    var n = 7
    let t = spawn(fill, &n)
    join(t)
    print(atomic_load(&level))
```

## atomic_load_acquire, atomic_store_release
Write the data, then store the flag with release; a reader that sees the flag with acquire sees the data.

```snail
struct Mailbox
    message: int
    ready: bool

fn deliver(box: *Mailbox)
    box.message = 42
    atomic_store_release(&box.ready, true)

fn main()
    var box = Mailbox(0, false)
    let h = spawn(deliver, &box)
    while not atomic_load_acquire(&box.ready)
        continue
    print("the mail says {box.message}")
    join(h)
```

## atomic_add
Adds and gives the previous value; also works on `f32` and `f64`.

```snail
var eaten: int

fn munch(times: *int)
    for i in 0..times[0]
        atomic_add(&eaten, 1)

fn main()
    var n = 1000
    var handles: [4]u64
    for i in 0..4: handles[i] = spawn(munch, &n)
    for h in handles: join(h)
    print("leaves eaten: {eaten}")
```

## atomic_or, atomic_and, atomic_xor
Bit operations done atomically; each gives the value from before.

```snail
fn main()
    var flags: u32 = 0b0001
    let before = atomic_or(&flags, 0b0100)   # sets bit 2
    print("{before} -> {flags}")
    atomic_and(&flags, 0b0100)               # keeps only bit 2
    print(flags)
    atomic_xor(&flags, 0b1111)               # flips the low 4 bits
    print(flags)
```

## atomic_min, atomic_max
Keep the smallest or largest value any thread offers.

```snail
var best: int = 1000
var worst: int

fn race(time: *int)
    atomic_min(&best, time[0])
    atomic_max(&worst, time[0])

fn main()
    var times = [42, 17, 63]
    var handles: [3]u64
    for i in 0..3: handles[i] = spawn(race, &times[i])
    for h in handles: join(h)
    print("best {best}, worst {worst}")
```

## atomic_swap

```snail
fn main()
    var turn = 1
    let before = atomic_swap(&turn, 2)
    print("was {before}, now {turn}")
```

## atomic_cas
Stores the new value only if the old one is still there, and says whether it did.

```snail
fn main()
    var winner = -1
    print(atomic_cas(&winner, -1, 3))
    print(atomic_cas(&winner, -1, 5))
    print("the winner is snail {winner}")
```

## atomic_fence

```snail
var data: int
var ready: int

fn publish(n: *int)
    data = n[0]
    atomic_fence()
    atomic_store(&ready, 1)

fn main()
    var n = 99
    let t = spawn(publish, &n)
    while atomic_load(&ready) == 0
        continue
    atomic_fence()
    print(data)
    join(t)
```

## assert
A failed `assert` stops the program in every build, and shows both sides of a comparison.

```snail panics
fn main()
    let shells = 3
    assert(shells > 0)
    print("shells checked")
    assert(shells == 4)
```

## static_assert
Checked while compiling: a false condition is a compile error with your message.

```snail
struct Record
    id: u64
    flags: u32

static_assert(sizeof(Record) == 16, "Record is written to disk as 16 bytes")

fn main()
    static_assert(sizeof(int) == 4)
    print("a Record takes {sizeof(Record)} bytes")
```

## panic
Prints `panic:` with where it was called, and exits with code 1.

```snail panics
fn take(stock: int, n: int) -> int
    if n > stock: panic("only {stock} lettuces left, wanted {n}")
    return stock - n

fn main()
    print(take(5, 2))
    print(take(5, 9))
```

## caller
`caller()` is where it is written; as a parameter's default, it is where each call is.

```snail
fn check(ok: bool, at: str = caller())
    if not ok: print("check failed at {at}")

fn main()
    print("this line is {caller()}")
    check(1 + 1 == 2)
    check(2 + 2 == 5)
```

## exit
`exit(code)` ends the program at once with that status code.

```snail exit=3
fn main()
    let missing = 3
    if missing > 0
        print("{missing} lettuces are missing!")
        exit(3)
    print("all here")
```

## unreachable
Marks a point that is never reached; a debug build panics if it is.

```snail
fn compass(degrees: int) -> str
    if degrees == 0: return "north"
    if degrees == 90: return "east"
    if degrees == 180: return "south"
    if degrees == 270: return "west"
    unreachable()

fn main()
    print(compass(90), compass(270))
```

## likely, unlikely
Hints for the optimizer; the value is the condition's own.

```snail
fn safe_divide(a: int, b: int) -> int
    if unlikely(b == 0): return 0
    return a / b

fn main()
    var total = 0
    for i in 0..10
        if likely(i != 7): total += safe_divide(100, i)
    print(total)
```

## now_ms
Milliseconds from a steady clock, for timing.

```snail
fn main()
    let start = now_ms()
    var sum: i64 = 0
    for i in 0..1000000: sum += i
    let took = now_ms() - start
    print("sum {sum}")
    print("took under a second: {took < 1000.0}")
```

## now_ns

```snail
fn main()
    let start = now_ns()
    sleep_ms(5)
    let took = now_ns() - start
    print("at least 5 ms: {took >= 5000000}")
```

## cycles
The CPU's timestamp counter: cheap enough to time a few instructions.

```snail
fn main()
    let before = cycles()
    var x: u64 = 1
    for i in 0..1000: x = x * 3 + 1
    let after = cycles()
    print("counted forward: {after > before}, x is odd: {x % 2 == 1}")
```

## sleep_ms

```snail
fn main()
    let start = now_ms()
    for lap in 1..4
        sleep_ms(50)
        print("lap {lap}")
    print("at least 150 ms: {now_ms() - start >= 150.0}")
```

## cpu_count

```snail
fn main()
    let cores = cpu_count()
    let workers = clamp(cores, 1, 8)
    print("at least one core: {cores >= 1}")
    print("workers between 1 and 8: {1 <= workers <= 8}")
```

## pin
Keeps the process on the CPUs you name, so a benchmark is not moved between cores.

```snail
fn main()
    pin([0])
    var sum: i64 = 0
    for i in 0..100000: sum += i
    print("summed on CPU 0: {sum}")
```

## hot_point, hot_message, hot_reply
In a hot build (`snailc run --hot`) the loop takes saved changes at `hot_point()`; in any other build all three do nothing.

```snail
fn main()
    var x = 0
    for turn in 0..3
        hot_point()
        let msg = hot_message()
        if msg.len > 0: hot_reply("got {msg}")
        x += 2
    print("x is {x}; message outside a hot build: \"{hot_message()}\"")
```

## build_date
The date the program was compiled, year first.

```snail
fn main()
    let date = build_date()
    print("{date.len} characters, dashes at 4 and 7: {date[4] == '-' and date[7] == '-'}")
```

## version
The `version` from `snail.toml`, or `""` for a lone file.

```snail
fn main()
    let v = version()
    print(v.len == 0 ? "no snail.toml version" : "version {v}")
```

## cpu_variant
In a `--universal` build, the name of the copy that is running; `""` otherwise.

```snail
fn main()
    let v = cpu_variant()
    print(v.len == 0 ? "one copy for this CPU" : "running copy {v}")
```

## embed
The file's bytes, built into the executable; here the program embeds its own source.

```snail
fn main()
    let source = embed("main.snail")
    var lines = 0
    for b in source
        if b == '\n': lines += 1
    print("this program is {lines} lines long")
```

## embed_dir
Every file under a folder, built in: each with its `path` and `data`.

```snail
fn main()
    for f in embed_dir(".")
        print("{f.path}: {f.data.len > 0}")
```

## gpu_arch
In GPU code, the architecture the running copy was built for; 0 on the CPU.

```snail
fn main()
    print("on the CPU, gpu_arch() is {gpu_arch()}")
```

## gpu_code, gpu_args
`gpu_code()` is the program's `@kernel` functions compiled for NVIDIA GPUs, and `gpu_args` one launch's arguments, checked against the kernel. This one is only checked, since it needs a GPU.

```snail check lib=cuda
use cuda/driver

@kernel
fn double_all(n: int, values: *f32)
    let i = block_index().x * block_size().x + thread_index().x
    if i < n: values[i] = values[i] * 2.0

fn main()
    if gpu_open(0) == null or not can_load(gpu_code())
        print("no usable NVIDIA GPU")
        return
    var host: [256]f32
    var code = load_module(gpu_code())
    var memory = device_alloc(256 * 4)
    upload(memory, &host, 256 * 4)
    launch(&code, 1, 256, 0, gpu_args(double_all, 256, memory))
    gpu_sync()
    download(&host, memory, 256 * 4)
    device_free(&memory)
```

## shader
An HLSL shader compiled with DXC during the build, for lib/engine; a path that starts with a library's name is found inside it.

```snail lib=engine
fn main()
    let code = shader("engine/shaders/post.hlsl", vertex: "fullscreen_vs")
    print("entry {code.entry}, stage {code.stage}, compiled: {code.dxil.len > 0}")
```
