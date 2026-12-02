---
id: advanced
label: Threads, SIMD, C & compile time
order: 15
blurb: Use every core, crunch numbers with SIMD, call C libraries, and do work while compiling.
icon: rocket
---

## Run code on several threads
id: threads
ask: run code in parallel | start a thread | spawn a thread | multithreading | use threads | pthread create | std::thread | goroutine | join a thread | parallel for
tags: spawn, join, thread, parallel, concurrency, handle, u64
see: atomics, spin-lock, cpu-count, release-acquire
level: intermediate

`spawn(work, &data)` runs `fn work(data: *T)` on a new thread and returns a handle at once; `join(handle)` waits for that thread to finish. Give each thread its own data through the pointer.

```snail
struct Patch
    first: int
    last: int
    lettuce: int

fn count_lettuce(patch: *Patch)
    for row in patch.first..patch.last
        if row % 7 == 0: patch.lettuce += 1

fn main()
    var patches: [4]Patch
    var handles: [4]u64
    for i in 0..4
        patches[i] = Patch(i * 1000, (i + 1) * 1000, 0)
        handles[i] = spawn(count_lettuce, &patches[i])
    for h in handles
        join(h)
    var total = 0
    for p in patches
        total += p.lettuce
    print("{total} lettuces found by 4 snails")
```

Each thread writes only its own `Patch`, so nothing clashes, and `main` adds the results up after every `join`. When threads must change the same variable, use [atomics](#atomics) or a [lock](#spin-lock).

> gotcha: `spawn` takes a function's name and one pointer: a lambda is an error ("spawn needs a function name
> and a pointer"). To hand a thread several values, put them in a struct. Each thread gets a 16 MB stack.

> tip: On Linux, `snailc run --check thread` stops at the first data race, memory one thread writes while
> another uses it with no atomic or lock between, and names both Snail lines (see [Find memory bugs with
> --check](#check-sanitizers)).

## Share a counter between threads
id: atomics
ask: atomic counter | atomic add | atomic increment | compare and swap | cas | race condition | std::atomic | interlocked increment | thread safe counter | atomic_cas
tags: atomic_add, atomic_cas, atomic_load, atomic_store, atomic_swap, atomic_min, atomic_max, atomic_or, interlocked, race
see: threads, release-acquire, spin-lock
level: advanced

When several threads change one variable, use the atomic built-ins: `atomic_add(&x, n)` adds as one unbreakable step, and `atomic_cas(&x, expected, desired)` stores `desired` only if `x` still holds `expected`, returning whether it did.

```snail
var eaten: int
var winners: int
var first: int = -1

fn munch(id: *int)
    for i in 0..1000
        atomic_add(&eaten, 1)
    if atomic_cas(&first, -1, id[0])      # true only for the first snail to get here
        atomic_add(&winners, 1)

fn main()
    var ids = [0, 1, 2, 3]
    var handles: [4]u64
    for i in 0..4
        handles[i] = spawn(munch, &ids[i])
    for h in handles
        join(h)
    print("leaves eaten: {eaten}")
    print("snails that finished first: {winners}")
```

- `atomic_load`, `atomic_store`, `atomic_add`, `atomic_or`, `atomic_and`, `atomic_xor`, `atomic_min` and `atomic_max` are relaxed: atomic, but they order nothing else. The read-modify-write ones return the previous value.
- `atomic_swap(&x, v)` stores `v` and returns the old value. It and `atomic_cas` are full barriers.
- They work on integers, bools and enums; `atomic_add` also adds `f32` and `f64`, and `atomic_cas` works on pointers.

> gotcha: A plain `eaten += 1` from several threads loses counts: two threads can read the same old value and
> both write back old + 1.

## Hand data to another thread safely
id: release-acquire
ask: publish data to another thread | memory ordering | release acquire | memory barrier | memory fence | signal another thread | std::memory_order | happens before | atomic flag
tags: atomic_store_release, atomic_load_acquire, atomic_fence, ordering, barrier, fence, flag
see: atomics, volatile-stop-flag, wait-and-wake
level: advanced

Write the data first, then set a flag with `atomic_store_release`. A thread that reads the flag with `atomic_load_acquire` and sees it set is guaranteed to see the data as well.

```snail
struct Mailbox
    message: int
    ready: bool

fn deliver(box: *Mailbox)
    box.message = 42                          # the data...
    atomic_store_release(&box.ready, true)    # ...then the flag

fn main()
    var box = Mailbox(0, false)
    let h = spawn(deliver, &box)
    while not atomic_load_acquire(&box.ready)
        continue
    print("the mail says {box.message}")
    join(h)
```

A plain or relaxed store of the flag gives no such promise: the compiler or the CPU may move the data write after it. `atomic_fence()` orders all of a thread's memory accesses around it.

> tip: The loop above keeps a core busy while it waits. To sleep instead, see
> [Sleep until another thread signals](#wait-and-wake).

## Lock shared data
id: spin-lock
ask: lock shared data | mutex | critical section | lock and unlock | spin lock | synchronized block | protect a list from threads | std::mutex | thread safe list
tags: lock, unlock, mutex, spinlock, critical section, int, defer
see: atomics, threads, wait-and-wake, defer
level: advanced

`lock(&flag)` and `unlock(&flag)` turn any `int` into a spin lock: only one thread at a time gets past `lock`, and what it wrote before `unlock` is visible to the next thread that locks.

```snail
var guard: int
var shells: [..]int

fn collect(start: *int)
    for i in 0..100
        lock(&guard)
        shells.push(start[0] + i)      # one thread at a time in here
        unlock(&guard)

fn main()
    var starts = [0, 1000, 2000]
    var handles: [3]u64
    for i in 0..3
        handles[i] = spawn(collect, &starts[i])
    for h in handles
        join(h)
    var sum = 0
    for s in shells
        sum += s
    print("{shells.len} shells collected, adding up to {sum}")
```

> tip: `lock(&guard)` followed by `defer unlock(&guard)` releases the lock however the block is left, even
> through an early `return` or `break`.

> gotcha: A spin lock waits by spinning, which keeps a CPU busy, so keep the locked part short. There is no
> built-in mutex that sleeps; a single counter is cheaper with [`atomic_add`](#atomics).

## Sleep until another thread signals
id: wait-and-wake
ask: wait for a signal | condition variable | wake a sleeping thread | notify another thread | futex | wait without spinning | event between threads | wait_change | wake_all
tags: wait_change, wake_all, base, sys, futex, condition variable, notify, event
see: release-acquire, spin-lock, base-library
level: advanced

The base library's `wait_change(&x, seen, ms)` puts a thread to sleep until `x` no longer holds `seen`, another thread calls `wake_all(&x)`, or `ms` milliseconds pass.

```snail lib=base
use base/sys

var ready: int

fn wake_later(unused: *int)
    sleep_ms(20)
    atomic_store_release(&ready, 1)
    wake_all(&ready)

fn main()
    var nothing = 0
    let h = spawn(wake_later, &nothing)
    while atomic_load_acquire(&ready) == 0
        wait_change(&ready, 0, 1000)      # sleeps; no CPU used while waiting
    join(h)
    print("woken up, ready = {ready}")
```

The operating system puts the waiting thread to sleep rather than spinning. `wait_change` may also return early, so check the value again in a loop, as here. Mount the library with `--lib base` or `libs = ["base"]` in `snail.toml`.

## Use SIMD vectors
id: simd-vectors
ask: simd | vectorize code | sse avx | intrinsics | process many numbers at once | vector types | f32x8 | avx2 intrinsics | compare many bytes at once | float4
tags: f32x8, u16x16, u8x32, i32x8, splat, load, store, sum, bits, min, max, simd, avx, sse, vector
see: bit-tricks, align-data, release-tuning
level: advanced

Vector types such as `f32x8` (8 floats) and `u16x16` (16 `u16` values) hold a row of numbers that one instruction works on. `T.splat(x)` fills every lane, `T.load(p)` and `v.store(p)` move lanes to and from memory, and operators work lane by lane.

```snail
fn main()
    var speeds: [8]f32 = [1.0, 2.0, 3.0, 4.0, 5.0, 6.0, 7.0, 8.0]
    let v = f32x8.load(&speeds[0])            # 8 floats at once
    let faster = v * 2.0 + f32x8.splat(0.5)   # 8 multiplies, then 8 adds
    faster.store(&speeds[0])
    print("speeds[0] = {speeds[0]}, speeds[7] = {speeds[7]}")
    print("sum {faster.sum}, fastest {faster.max}")

    var codes: [16]u16
    for i in 0..16
        codes[i] = i * 3 % 5
    let hits = (u16x16.load(&codes[0]) == u16x16.splat(4)).bits   # a bit per equal lane
    print("lanes holding 4: {hits.count}, the first is lane {hits.first}")
```

A comparison gives a mask of lanes; `.bits` packs it into one bit per lane, so the [bit members](#bit-tricks) `.count` and `.first` count and find matches. `.sum`, `.min` and `.max` reduce the lanes to one value, and `.any` and `.all` test a mask. The same source becomes SSE, AVX2 or AVX-512 instructions, whichever the target CPU has.

> gotcha: `.sum` keeps the lane type, so 32 `u8` lanes of 200 add up to 0. Widen first:
> `(v as u32x32).sum` gives 6400.

> note: A vector can't be printed directly; print a lane (`v[0]`) or a reduction (`v.sum`). There is no
> `f32x4(1.0, 2.0, 3.0, 4.0)`: fill an array and `load` it.

## Call a C function
id: call-c-function
ask: call a c function | ffi | extern c | use c code | foreign function interface | ctypes | call strtol | bind a c function | extern fn | pinvoke
tags: extern, extern fn, c, ffi, cstr, strtol, toupper, abs, interop, null
see: c-library, c-bindings, c-callback, cstr-strings
level: intermediate

Declare the function with `extern fn` and its types, then call it like a Snail function. Functions from `stdio.h`, `stdlib.h` and `string.h` need nothing more; for another header, add `extern include "ctype.h"`.

```snail
extern include "ctype.h"

extern fn strtol(text: cstr, end: *void, base: int) -> i64
extern fn toupper(c: int) -> int
extern "abs" fn c_abs(x: int) -> int     # C's abs, under another name

fn main()
    print("ff in hex is {strtol("ff", null, 16)}")
    print("snail in base 36 is {strtol("snail", null, 36)}")
    print("C's abs(-7) is {c_abs(-7)}")
    for c in "shell"
        write("{toupper(c):c}")
    print("")
```

A string literal passes as a `cstr` (C's `const char *`), and `null` passes for a pointer you don't need. If a declaration doesn't match the header, `snailc check` reports clang's error at the Snail line of the call.

> gotcha: Bound as plain `extern fn abs`, C's function would hide Snail's own `abs` in the whole program, and
> `abs(-2.5)` would stop compiling. `extern "abs" fn c_abs` keeps both.

## Use a C library
id: c-library
ask: use a c library | link a library | include a c header | link sdl | link a dll | link a .lib file | use a .so library | header file | extern include | libpath
tags: extern include, extern struct, extern const, extern type, link, include, libpath, copy, snail.toml, header, dll, so
see: call-c-function, c-bindings, project-file
level: advanced

`extern include "header.h"` puts that `#include` in the generated C. Declare what you use with `extern fn`, `extern struct`, `extern const` and `extern type`, and name the library in `snail.toml` with `link` (plus `include` and `libpath` for its folders).

```snail
extern include "limits.h"

extern struct div_t              # only the fields we use; the header decides the layout
    quot: int
    rem: int

extern fn div(a: int, b: int) -> div_t
extern const INT_MAX: int = 2147483647
extern const CHAR_BIT: int = 8

fn main()
    let d = div(17, 5)
    print("17 leaves for 5 snails: {d.quot} each, {d.rem} left over")
    print("a C int goes up to {INT_MAX}; a byte has {CHAR_BIT} bits")
```

Each value given to an `extern const` is checked against the header when the program builds: declared as 9, `CHAR_BIT` would fail with "CHAR_BIT does not match its header". A library outside the C standard library is set up in the project file:

```toml
main = "main.snail"
include = ["vendor/include"]      # where extern include looks for headers
libpath = ["vendor/lib"]          # where the linker looks for libraries
link = ["SDL3"]                   # the C libraries to link
copy = ["vendor/lib/SDL3.dll"]    # copied next to the executable
```

Settings that differ between Windows and Linux go in `[windows]` and `[linux]` sections at the end of the file. `extern type SDL_Window` declares a C type you only use through pointers.

## Generate bindings for a C library
id: c-bindings
ask: generate c bindings | bindgen | bind a whole c library | convert a c header | generate extern declarations | swig | snailc bind | wrap a c library
tags: snailc bind, bind, prefix, header, extern, generate, bindgen
see: c-library, call-c-function
level: advanced

`snailc bind header.h --prefix P_ -o out.snail` reads a C header with clang and writes the `extern` declarations for every type, enum, struct, function and constant whose name starts with the prefix.

```shell
snailc bind SDL3/SDL.h --prefix SDL_ -I vendor/include -o sdl3.snail
snailc bind garden.h --prefix GD_ -I . -o garden.snail
```

For a header like this one:

```text
#define GD_MAX_SNAILS 16
typedef struct GD_Snail { int32_t id; float speed; } GD_Snail;
typedef enum GD_Weather { GD_SUNNY, GD_RAINY = 4 } GD_Weather;
typedef struct GD_World GD_World;
GD_World *GD_Open(const char *name, uint32_t flags);
int GD_Count(const GD_World *world);
GD_Snail GD_Fastest(GD_World *world, GD_Weather weather);
void GD_Close(GD_World *world);
int GD_Log(const char *fmt, ...);
```

it writes this file, which other files `use`:

```snail norun
# Written by snailc bind from garden.h, so edits here are lost when it runs again.

extern include "garden.h"

extern struct GD_Snail
    id: int
    speed: f32

extern enum GD_Weather
    GD_SUNNY = 0
    GD_RAINY = 4

extern type GD_World

extern fn GD_Open(name: cstr, flags: u32) -> *GD_World
extern fn GD_Count(world: *GD_World) -> int
extern fn GD_Fastest(world: *GD_World, weather: GD_Weather) -> GD_Snail
extern fn GD_Close(world: *GD_World)

extern const GD_MAX_SNAILS: int = 16
```

It lists what it left out, here `GD_Log: takes a variable number of arguments`. Macro constants are compiled into a small C program that prints them, so each value is the one the C compiler computes. A function pointer, as a callback typedef or a struct field, becomes an [`extern fn` type](#c-callback), and a declaration's `/** ... */` or `///` comment is written above it as Snail comments, so the editor's hover shows the library's own documentation.

> gotcha: Names without the prefix are skipped, and so is every function that uses them: with
> `--prefix garden_` and a type named `GardenWorld`, `garden_open` is left out with
> `no Snail type for GardenWorld *`. Pass `-I` for the header's folder, even when it is the current one.

## Pass a Snail function to C as a callback
id: c-callback
ask: pass a callback to c | c function pointer | qsort comparator | callback function | extern fn type | function pointer for c | register a callback | store a function pointer in a struct
tags: extern fn, callback, function pointer, qsort, atexit, extern type, void, null, const
see: call-c-function, function-parameter, lambda
level: advanced

`extern fn(A, B) -> R` is the type of a plain C function pointer. Declare a C function's callback parameter with it, and pass a named Snail function: C's `atexit` here calls `goodbye` when the program ends.

```snail
extern fn atexit(callback: extern fn()) -> int

struct Hooks
    on_tick: extern fn(int) -> int          # a C function pointer kept in a field

fn goodbye()
    print("the snail tucks into its shell")

fn twice(n: int) -> int
    return n * 2

fn main()
    atexit(goodbye)
    var hooks: Hooks
    print("no hook yet: {hooks.on_tick == null}")
    hooks.on_tick = twice
    print("hook says {hooks.on_tick(21)}")
    print("crawling home")
```

A C function pointer captures no variables, so it may be stored anywhere (fields, arrays, globals), and `null` is its empty value. A function also passes where a C typedef of one is wanted, bound as `extern type SDL_EventFilter = extern fn(*void, *SDL_Event) -> bool`, and `snailc bind` writes such types for a header's callbacks (see [Generate bindings](#c-bindings)).

When the C type has `const` in it, as `qsort`'s comparator `int (*)(const void *, const void *)` does, a Snail `extern fn(*void, *void) -> int` is not the same type to clang. Take that parameter as a `*void` and convert:

```snail
extern fn qsort(base: *void, count: u64, size: u64, compare: *void)

fn by_size(a: *void, b: *void) -> int
    let x = (a as *int)[0]
    let y = (b as *int)[0]
    return x < y ? -1 : x > y ? 1 : 0

fn main()
    var shells = [42, 7, 19, 3, 25]
    let compare: extern fn(*void, *void) -> int = by_size
    qsort(&shells, shells.len, sizeof(int), compare as *void)
    for s in shells
        write("{s} ")
    print("")
```

> gotcha: Only plain named functions convert. A lambda is an error (`expected extern fn(*void, *void) -> int,
> found fn(*void, *void) -> int`), and so are methods, functions with compile-time parameters and `@nosave`
> functions.

## Specialize a function at compile time
id: compile-time-params
ask: compile time parameter | template | generic over a value | specialize a function | const generics | template int parameter | monomorphize | constexpr if | one function per enum value
tags: compile-time, brackets, enum, bool, int, template, specialize, copy, emit
see: constant-folding, generics, define-enum, see-generated-c
level: advanced

Parameters in brackets, as in `fn minutes[pace: Pace](cm: int)`, are compile-time parameters: enums, bools or integers. Each value used gets its own copy of the function with that parameter as a constant, so branches on it disappear.

```snail
enum Pace
    Crawl
    Glide
    Zoom

fn minutes[pace: Pace](cm: int) -> int
    return match pace           # in each copy, only one arm is left
        Crawl: cm * 4
        Glide: cm * 2
        Zoom: cm / 2

fn power[n: int](x: int) -> int
    var result = 1
    for i in 0..n
        result *= x
    return result

fn main()
    print("crawling 30 cm takes {minutes[Crawl](30)} minutes")
    print("3 to the 4th is {power[4](3)}")
    for i in 0..Pace.count
        let pace = i as Pace
        print("{pace:-6} {minutes[pace](30)}")     # a run-time value picks the copy
```

The program gets `minutes__Crawl`, `minutes__Glide`, `minutes__Zoom` and `power__4`; `snailc emit` shows them. A `static_assert` on a parameter is checked for each copy.

> gotcha: Only bools and enums can be chosen at run time. An integer parameter needs a constant: `power[k](3)`
> with a variable `k` is an error ("compile-time argument 'n' must be known here").

## Compute values at compile time
id: constant-folding
ask: compute at compile time | constexpr | constant expression | constant folding | compile time function | array size from a function | comptime | precompute a value | const with math
tags: const, compile-time, fold, static_assert, constexpr, array size, acos
see: compile-time-params, define-constant, static-assert, init-blocks
level: advanced

A `const` can use math and built-ins, and a function whose body is a single `return` runs at compile time when its arguments are constants, even recursively. The results can size arrays and be checked with `static_assert`.

```snail
fn kilobytes(n: int) -> int
    return n * 1024

fn factorial(n: int) -> int
    return n <= 1 ? 1 : n * factorial(n - 1)

const Tau = 2.0 * acos(-1.0)          # 6.28318..., worked out by the compiler
const PageSize = kilobytes(4)
var seating: [factorial(5)]u8         # 120 bytes

static_assert(PageSize % 64 == 0, "a page is whole cache lines")

fn main()
    print("tau is {Tau:.5}")
    print("a page is {PageSize} bytes, seating has {seating.len} places")
```

Called with run-time arguments, the same functions run normally. A function with more than a `return` in it doesn't run at compile time:

```snail error
fn triangle(n: int) -> int
    var total = 0
    for i in 1..n + 1
        total += i
    return total

const Seats = triangle(4)

fn main()
    print("{Seats}")
```

> tip: For a table too big for one expression, fill a global in an [`init` block](#init-blocks), which runs
> once at startup.

## Run code on the GPU
id: gpu-kernel
ask: run code on the gpu | cuda kernel | gpu programming | nvidia gpu | write a kernel | gpgpu | compute shader | use the graphics card | @kernel
tags: @kernel, gpu, cuda, nvidia, ptx, kernel, block_index, thread_index, launch, gpu_code, gpu_open, can_load, gpu_arch, sm_75, sm_80
see: simd-vectors, threads, unroll-loop, use-library
since: 0.1.4
level: advanced

Mark a function `@kernel` and it runs on NVIDIA GPUs: every GPU thread runs it once and finds its item with `block_index()`, `block_size()` and `thread_index()`. The `cuda` library that comes with Snail loads the compiled code with `load_module(gpu_code())` and launches it.

```toml file=snail.toml
main = "main.snail"
libs = ["cuda"]
```

```snail file=main.snail check
use cuda/driver

@kernel
fn double_all(n: int, values: *f32)
    let i = block_index().x * block_size().x + thread_index().x
    if i < n
        assert(values[i] >= 0.0)              # a failure names the block and thread
        values[i] = values[i] * 2.0

fn main()
    if gpu_open(0) == null or not can_load(gpu_code())   # gpu_open gives a Gpu?
        print("no usable NVIDIA GPU")
        return
    let n = 1024
    var host: [1024]f32
    for i in 0..n
        host[i] = i
    var code = load_module(gpu_code())
    var memory = device_alloc(n * 4)
    upload(memory, &host, n * 4)
    launch(&code, n / 256, 256, 0, gpu_args(double_all, n, memory))   # 4 blocks of 256 threads
    gpu_sync()
    download(&host, memory, n * 4)
    device_free(&memory)
    print("value 10 doubled on the GPU: {host[10]}")
```

- Building needs only clang; running needs an NVIDIA driver. The CUDA toolkit is not used.
- The code is built for `sm_75` and `sm_80` by default, so a GTX 16 or RTX 20 series GPU or newer runs it; `gpu_arch = "sm_80"` in `snail.toml` (or `--gpu-arch`) changes that, and `if gpu_arch() >= 80` keeps code such as tensor-core calls in the copies that can run it.
- Functions a kernel calls are compiled for the GPU too, so the CPU and the GPU can share code and get the same results.
- GPU code can't print, allocate, or use strings, lists, threads or C functions; each is a compile error at its line. A failed `assert`, a `panic` or a debug build's bounds check prints its message with the block and thread, stops the kernel, and the launch reports an error at the next `gpu_sync()`.

> note: This program is checked rather than run here, because a machine without an NVIDIA GPU would print
> something else. Without one, `gpu_open` gives `null`, so a program can fall back to the CPU.

## Find the number of CPU cores
id: cpu-count
ask: number of cpu cores | how many cores | cpu count | number of processors | hardware concurrency | nproc | std::thread::hardware_concurrency | os.cpu_count | split work across cores
tags: cpu_count, cores, processors, threads, parallel, pin
see: threads, atomics, measure-time
level: intermediate

`cpu_count()` returns the number of logical processors, which is a good number of threads to start for work that keeps every core busy.

```snail
struct Share
    first: int
    last: int
    found: int

fn count_threes(s: *Share)
    for n in s.first..s.last
        if n % 3 == 0
            s.found += 1

fn main()
    let limit = 300000
    let workers = clamp(cpu_count(), 1, 16)
    let size = (limit + workers - 1) / workers
    var shares: [16]Share
    var handles: [16]u64
    for i in 0..workers
        shares[i] = Share(min(i * size, limit), min((i + 1) * size, limit), 0)
        handles[i] = spawn(count_threes, &shares[i])
    var total = 0
    for i in 0..workers
        join(handles[i])
        total += shares[i].found
    print("at least one core: {cpu_count() >= 1}")
    print("multiples of 3 below {limit}: {total}")
```

The answer is the same however many cores the machine has; only the speed changes.

> gotcha: The count differs from machine to machine and includes hyper-threads, so it is not the number of
> physical cores. For benchmarks, `pin(cpus)` keeps the process on chosen CPUs.

## Tune a release build
id: release-tuning
ask: make my program faster | optimization level | o3 | march native | profile guided optimization | pgo | avx2 build | run on any cpu | fat binary | release build with debug symbols
tags: --opt, --march, --pgo, --no-pgo, --universal, --debug-info, --symbols, opt, march, pgo, pgo_input, universal, debug_info, cpu_variant, release, crash
see: debug-vs-release, build-executable, size-report, simd-vectors, tune-build, crash-report
level: advanced

A release build uses clang `-O2` for the CPU it is built on. `--opt 3` raises the level, `--march` picks another target CPU, `--pgo "args"` makes a profile-guided build, and `--universal` packs copies for several CPU generations into one executable.

```shell
snailc build --opt 3 game.snail                         # release, with -O3 instead of -O2
snailc build -c release --march x86-64-v3 game.snail    # any AVX2 CPU, not just this one
snailc build --pgo "bench 1" game.snail                  # train on `game bench 1`, then rebuild
snailc build --universal game.snail                      # SSE4.2 to AVX-512 copies, picked at startup
```

The same settings can live in the project file, where `--no-pgo` skips a `pgo` it asks for:

```toml
main = "main.snail"
opt = 3
march = "native"
pgo = "bench 1"                   # arguments for the training run
pgo_input = ["bench", "quit"]     # and/or lines typed into its stdin
```

- `--pgo`, `--universal` and `--opt` select a release build by themselves.
- The default `--opt 2` measured 4 to 5% faster than 3 on branch-heavy code; 3 can win on tight loops, so measure.
- In a universal build, `cpu_variant()` names the running copy, such as `"v3"`, and the `SNAIL_CPU` environment variable forces one.

A program that crashes saves a report beside its executable, `crash-<date>-<time>-<process>.txt`, and `snailc crash` turns its stack into Snail lines (see [Read a crash report](#crash-report)). A debug build keeps the line tables for that; a release build keeps them with `--debug-info`, or `debug_info = true` in `snail.toml`:

```shell
snailc build -c release --debug-info game.snail    # optimized, with Snail lines for debuggers and crash reports
snailc build --symbols game.snail                  # optimized, with a PDB and the C kept, for a profiler
```

The code matches the plain build, apart from unwind tables that can pad a few calls, so leave `--debug-info` off when you measure speed. Without it, a release build's crash report shows only offsets.

> gotcha: `march = "native"`, the default, builds for your own CPU, so the program may not run on an older
> one. For a program you give to others, use `--universal` or a `--march` all their CPUs have.

## See what makes my program big
id: size-report
ask: executable size | code size per function | binary size | why is my exe so big | bloaty | measure code size | snailc size | cost of inlining | which function is biggest
tags: snailc size, size, bytes, inline, bloat, --top, --all, --save, --diff
see: release-tuning, function-attributes, see-generated-c
level: advanced

`snailc size file.snail` compiles the program as a release build and charges every byte of machine code to the Snail function, compile-time copy, inlined call and source line it came from.

```shell
snailc size garden.snail                     # the largest rows of each table
snailc size garden.snail --top 20            # 20 rows per table; --all shows every row
snailc size garden.snail --opt s             # measure size-optimized code
snailc size garden.snail --save before.txt   # then change something, and:
snailc size garden.snail --diff before.txt
```

The report opens like this, for the program in [Find the number of CPU cores](#cpu-count):

```text
snailc size: garden.snail, compiled with clang -O2 -march=native (no PGO, before linking)

  code        3,408 B   Snail 519 + runtime helpers 2,624 + C library 265
  data          635 B   constant tables and strings

Functions: every byte of each function, out of line and inlined, including what it inlines
  bytes  function                      built         copies
  1,696  sn_crash_report               out of line
    706  sn_crash_base                 inlined once
    688  startup (C main)              out of line
    602  sn_crash_name                 inlined once
    499  main                          inlined once
    192  thread start of count_threes  out of line
    190  count_threes                  inlined once
```

Most of the runtime helpers here are the crash reporter every program carries, which costs nothing until a crash. Tables of inlined calls and of source lines follow, so you can see which `@inline` or compile-time copy costs the most.

## Control inlining and hot paths
id: function-attributes
ask: force inline | inline a function | prevent inlining | noinline | hot and cold functions | __attribute__ | always_inline | forceinline | flatten | preserve_none
tags: @inline, @noinline, @hot, @cold, @flatten, @nosave, attribute, inline, clang
see: attributes-list, branch-hints, size-report, when-attribute, on-panic
level: advanced

Put an attribute before a function: `@inline` always inlines it, `@noinline` never does, `@hot` and `@cold` say it runs often or rarely, `@flatten` inlines every call inside it, and `@nosave` makes deep recursion cheaper.

```snail
@inline
fn square(x: int) -> int
    return x * x

@hot
fn sum_squares(n: int) -> int
    var total = 0
    for i in 0..n
        total += square(i)
    return total

@cold @noinline
fn complain(n: int)
    print("strange input {n}")

@nosave
fn depth(n: int) -> int
    return n == 0 ? 0 : 1 + depth(n - 1)

fn main()
    let n = 10
    if n < 0
        complain(n)
    print("sum of squares below {n}: {sum_squares(n)}")
    print("recursion depth {depth(50)}")
```

These are clang's attributes of the same names: they change speed and size, never results. `@nosave` uses clang's `preserve_none` convention: the function saves no registers on entry, and callers save what they need. It suits deeply recursive searches, where it measured about 2% faster. Several attributes can share a line, and an attribute can also start the declaration's own line: `@inline fn square(x: int) -> int`.

Other function attributes change what happens, not how fast: `@when(cond)` skips a call, arguments and all, while `cond` is false, as a logging function does below its level ([more](#when-attribute)); `@on_panic` names the function that runs at a crash ([more](#on-panic)); `@kernel` runs one on the GPU ([more](#gpu-kernel)). All of them are in the [list of attributes](#attributes-list).

> tip: Check what inlining costs with [`snailc size`](#size-report).

## List of attributes
id: attributes-list
ask: list of attributes | all attributes | what does @ mean | decorators | annotations | attribute syntax | pragma | unknown attribute error | field tags | struct tags
tags: attribute, @, decorator, annotation, @inline, @noinline, @hot, @cold, @flatten, @nosave, @display, @bits, @ordinal, @align, @volatile, @unroll, @hlsl, @tune, @kernel, @shared, @keep, @on_panic, @on_reset, @when, @json, @skip, @help, @since, tag
see: function-attributes, display-method, bit-set, ordinal-type, align-data, volatile-stop-flag, unroll-loop, tune-build, gpu-kernel, on-panic, when-attribute, fields-loop, hot-point
level: intermediate

An attribute is `@name` before a declaration. Snail has exactly these, and any other name is an error, so a misspelled one never goes unnoticed.

| Attribute | Goes on | What it does |
|---|---|---|
| `@inline`, `@noinline` | functions | always, or never, inline |
| `@hot`, `@cold` | functions | the function runs often, or rarely |
| `@flatten` | functions | inline every call inside it |
| `@nosave` | functions | save no registers on entry, for deep recursion |
| `@when(cond)` | functions | a call runs, its arguments evaluated, only while `cond` holds ([more](#when-attribute); snailc 0.1.4) |
| `@on_panic` | functions | runs once at a panic, failed assert or crash: the program's last words ([more](#on-panic)) |
| `@on_reset` | functions | a hot build's reset calls it first, to close files ([more](#hot-point)) |
| `@display` | methods | the method `print` and `format` use for the type |
| `@bits(T)` | distinct unsigned types | a set of bit positions of type `T` |
| `@ordinal` | distinct integer types | position arithmetic |
| `@align(n)` | fields, globals | align to `n` bytes |
| `@volatile` | fields | re-read on every access |
| `@unroll` | `for` loops | unroll fully when the trip count is known |
| `@hlsl("file.hlsli")` | structs, constants | share with HLSL shaders |
| `@tune` | constants, globals | values a tune build changes per thread |
| `@keep` | globals, structs | a hot build's reset leaves the value as it is ([more](#hot-point)) |
| `@kernel` | functions | runs on NVIDIA GPUs |
| `@shared` | globals | GPU memory each block of a kernel launch has its own copy of |

```snail error
@inlined
fn square(x: int) -> int
    return x * x

fn main()
    print("{square(4)}")
```

On a struct's field, any other name is a **tag**: the compiler leaves it alone, and a [fields loop](#fields-loop) reads it with `f.has("skip")` and `f.tag("json")`. The base library reads `@json("name")` and `@skip` in `base/json`, `@since(2)` in `base/pack`, and `@help("...")`, `@short("v")`, `@flag("name")`, `@required` and `@rest` in `base/args`.

```snail
struct Options
    name: str @json("player_name") @help("who is racing")
    laps: int @since(2) @short("l")
    secret: str @skip

fn main()
    let o = Options("Shelly", 3, "lettuce")
    for f in fields(Options)
        if f.has("skip"): continue
        print("{f.name} = {o.(f)}: json '{f.tag("json")}', help '{f.tag("help")}', since '{f.tag("since")}'")
```

## Count and find set bits
id: bit-tricks
ask: count set bits | popcount | find lowest set bit | trailing zeros | ctz clz | loop over set bits | bit scan forward | pext pdep | bit manipulation tricks | high half of a multiply
tags: count, first, last, pop, many, any, none, swap_bytes, rotl, rotr, pext, pdep, has_pext, mul_high, popcount, ctz, bmi2
see: bitwise-operators, bit-set, simd-vectors
level: advanced

Unsigned integers have bit members: `x.count` counts the set bits, `x.first` and `x.last` give the lowest and highest set bit, and `x.pop()` clears the lowest one and returns its position, a fast way to visit every set bit.

```snail
fn main()
    var garden: u64 = 0b1011_0100             # a snail on each 1 bit
    print("{garden.count} snails, lowest at bit {garden.first}, highest at bit {garden.last}")
    while garden
        write("{garden.pop()} ")
    print("")
    print("{pext(0b1101_0110, 0b1111_0000)}")  # the bits under the mask: 1101 = 13
    let bucket = mul_high(0x9E3779B97F4A7C15, 10)
    print("this hash goes in bucket {bucket} of 10")
```

- `pext(x, mask)` gathers the bits of `x` where `mask` has ones into the low bits; `pdep` spreads them back. They use BMI2 instructions where the CPU has them (`has_pext()` says) and a correct loop otherwise.
- `mul_high(a, b)` is the top 64 bits of the 128-bit product, so `mul_high(hash, n)` maps a hash to `0..n` without a division.
- `x.many` is true for two or more set bits, `x.swap_bytes` reverses the byte order, and `x.rotl(n)` and `x.rotr(n)` rotate. `for bit in mask` also loops over the set bits.

> gotcha: These work on unsigned types only: on an `int`, `x.count` is an error ("int has no field or method
> 'count'"). For 0, `x.first` is 64 and `x.last` is -1.

## Stop a thread with a flag
id: volatile-stop-flag
ask: stop a thread | cancel a thread | stop flag | volatile variable | tell a thread to quit | kill a worker thread | interrupt a loop from another thread
tags: @volatile, volatile, stop, flag, cancel, quit, thread
see: threads, release-acquire, atomics
level: advanced

Mark the flag field `@volatile`, so the worker re-reads it every time round its loop instead of keeping a copy in a register. Set it from another thread, then `join` the worker.

```snail
struct Race
    @volatile stop: bool
    laps: int

fn run_laps(race: *Race)
    while not race.stop            # read again on every lap
        race.laps += 1

fn main()
    var race = Race(false, 0)
    let snail = spawn(run_laps, &race)
    sleep_ms(20)
    race.stop = true
    join(snail)
    print("the snail heard the whistle and stopped")
```

There is no way to kill a thread from outside; it has to notice the flag and return.

> gotcha: `@volatile` is not atomic and orders nothing else. If the flag also hands data over, set it with
> `atomic_store_release` and read it with `atomic_load_acquire` (see [Hand data to another thread
> safely](#release-acquire)).

## Unroll a loop
id: unroll-loop
ask: unroll a loop | loop unrolling | pragma unroll | #pragma unroll | unroll a for loop | keep an array in registers
tags: @unroll, unroll, loop, for, gpu, registers
see: gpu-kernel, for-range, function-attributes
level: advanced

`@unroll` on the line before a `for` asks clang to unroll the loop fully when its trip count is known at compile time, so a small array indexed by the loop variable can stay in registers.

```snail
fn dot(a: [4]f32, b: [4]f32) -> f32
    var total: f32 = 0.0
    @unroll
    for i in 0..4
        total += a[i] * b[i]
    return total

fn main()
    let weights: [4]f32 = [0.5, 1.0, 1.5, 2.0]
    let leaves: [4]f32 = [4.0, 3.0, 2.0, 1.0]
    print("{dot(weights, leaves)}")
```

It matters most in [GPU kernels](#gpu-kernel): a thread's local array stays in registers only when every index into it is known, and unrolling the loops of one matrix kernel made it about three times as fast. On the CPU clang unrolls small loops by itself.

## Align data in memory
id: align-data
ask: align memory | alignment | cache line alignment | alignas | false sharing | aligned load | 64 byte aligned | declspec align
tags: @align, alignof, offsetof, alignment, cache line, false sharing, load_aligned, store_aligned, alloc
see: simd-vectors, sizeof, threads
level: advanced

`@align(n)` on a field or a global aligns it to `n` bytes, and `alignof(T)` reports a type's alignment. Counters that different threads update are faster on separate 64-byte cache lines, and SIMD code can use aligned loads.

```snail
struct Counters
    @align(64) hits: int        # each on its own cache line, so two threads
    @align(64) misses: int      # updating them don't slow each other down

@align(32)
var samples: [8]f32

fn main()
    print("Counters is {sizeof(Counters)} bytes, aligned to {alignof(Counters)}")
    print("misses starts at byte {offsetof(Counters, misses)}")
    for i in 0..8: samples[i] = i
    let v = f32x8.load_aligned(&samples[0])    # one aligned 32-byte load
    print("sum of samples: {v.sum}")
```

`alloc` and `new` already return 64-byte-aligned memory, and global arrays of 64 bytes or more are cache-line aligned automatically.

> gotcha: `load_aligned` and `store_aligned` need an address aligned to the vector's size. A misaligned one
> panics in a debug build and is undefined behavior in a release build; plain `load` takes any address.

## Tune constants while the program runs
id: tune-build
ask: tune parameters | tunable constants | parameter tuning | spsa tuning | change a constant at run time | compare two settings | @tune | tune build
tags: @tune, tune, tune_count, tune_name, tune_get, tune_set, tune_default, tune_integer, --tune
see: release-tuning, threads, define-constant
level: advanced

Mark number constants and globals `@tune`. An ordinary build treats them as usual, but a tune build (`--tune`) gives every thread its own copy that `tune_set` can change, so a tuner can play two settings against each other in one process.

```snail
@tune const Margin = 150
@tune const Scale = 0.75

fn main()
    print("tunable values: {tune_count()}")
    for i in 0..tune_count()
        if tune_name(i) == "Margin": tune_set(i, 172)
    print("margin {Margin}, scale {Scale:.2}")
```

The ordinary build above has no tunable values. Run as a tune build, it changes `Margin`:

```shell
snailc run --tune tune.snail
```

```text
tunable values: 2
margin 172, scale 0.75
```

`tune_name(i)`, `tune_default(i)`, `tune_get(i)` and `tune_set(i, value)` list and change the calling thread's copies, in declaration order. A tune build is always a release build; `tune = true` in `snail.toml` asks for one too.

> gotcha: In a tune build a `@tune` constant can't size an array or be folded into another constant, since its
> value is only known while the program runs.

## Tell the compiler which branch is likely
id: branch-hints
ask: likely unlikely | branch prediction hint | __builtin_expect | [[likely]] | mark the error path | branch hint | expect true
tags: likely, unlikely, branch, hint, expect, prediction, @cold
see: function-attributes, unreachable, if-else
level: advanced

Wrap a condition in `likely(c)` or `unlikely(c)` to tell the optimizer which way it usually goes. The value is unchanged, so the program does the same thing, with its code laid out for the common case.

```snail
fn safe_divide(a: int, b: int) -> int
    if unlikely(b == 0)
        return 0
    return a / b

fn main()
    var total = 0
    for i in 0..10
        if likely(i != 7)
            total += safe_divide(100, i)
    print("{total}")
```

> tip: For a whole function that rarely runs, such as error reporting, `@cold` says the same thing (see
> [Control inlining and hot paths](#function-attributes)).

## Find the frequencies in a signal with an FFT
id: fft
ask: fft | fast fourier transform | frequency analysis | spectrum | audio visualizer | find the frequency of a sound | fourier transform | dft
tags: math, fft, FftPlan, forward, inverse, frequency, spectrum, audio, signal, f64
see: math-functions, engine-sound, simd-vectors
level: advanced

`FftPlan` from lib/math transforms a power-of-two number of samples in place: `plan.init(n)` prepares it once, and `plan.forward(&re[0], &im[0])` turns samples into frequencies, the real parts in `re` and the imaginary ones in `im`. `inverse` turns them back.

```snail lib=math
use math

const N = 16

fn main()
    var plan: FftPlan
    plan.init(N)
    defer plan.free_all()
    var re: [N]f64
    var im: [N]f64
    let pi = acos(-1.0)
    for i in 0..N
        re[i] = sin(2.0 * pi * 3.0 * i as f64 / N as f64)       # 3 waves across the samples
    let first = re[1]
    plan.forward(&re[0], &im[0])
    for k in 0..N / 2
        let strength = sqrt(re[k] * re[k] + im[k] * im[k])
        if strength > 0.001: print("frequency {k}: strength {strength:.1}")
    plan.inverse(&re[0], &im[0])
    print("back to the samples: sample 1 is {re[1]:.4}, as it was: {abs(re[1] - first) < 1e-9}")
```

The strength at frequency `k` is the length of `(re[k], im[k])`, here `N / 2` for a wave of height 1; for real samples the upper half mirrors the lower. `inverse` divides by `N` itself, so the samples come back as they were.
