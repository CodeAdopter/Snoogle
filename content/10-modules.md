---
id: modules
label: Files, modules & libraries
order: 11
blurb: Splitting a program into files, using and making libraries, private names, and building files into the program.
icon: package
---

## Import another file
id: import-files
ask: import files | import a file | include another file | use another file | split code into files | import module | require a file | #include | use statement | load code from another file
tags: use, import, include, require, module, file, path
see: multi-file-project, namespaces, private-names, use-library, use-parent-folder

`use` and the file's path without `.snail` loads another file: `use geometry/vector` reads `geometry/vector.snail` from the main file's folder, and everything it declares can be used straight away.

```snail file=main.snail
use geometry/vector

fn main()
    let trip = Vec2(3.0, 4.0)
    print("the snail crawled {trip.length()} cm")
```

```snail file=geometry/vector.snail
struct Vec2
    x: f64
    y: f64

    fn length() -> f64
        return sqrt(x * x + y * y)
```

- The path starts at the main file's folder (or the library's root folder) wherever the using file sits, so a file in `geometry/` also writes `use geometry/vector`.
- `use` loads a file; it does not create a module. There are no qualified names like `vector.Vec2`: the public names of every file share one namespace ([Names across files](#namespaces)), and a name marked `private` stays in its own file ([Private names](#private-names)).
- Each file lists the files it depends on, and they are loaded first. A file loaded twice is read once.
- A library's name alone loads the whole library: `use math` ([Use a whole library](#use-whole-library)).

Run it with `snailc run main.snail`.

## Organize a project in several files
id: multi-file-project
ask: multi file project | organize a project | project structure | several source files | src folder | big program in many files | folder layout | split a program into files
tags: snail.toml, project, src, folder, use, main, files, layout
see: project-file, import-files, namespaces, make-library, new-project

Put a `snail.toml` naming the main file beside your sources, and have each file `use` the files it needs. `snailc run` inside the folder builds and runs the whole program.

```toml file=snail.toml
main = "src/main.snail"
version = "0.2.0"
```

```snail file=src/main.snail
use garden
use racers

fn main()
    print("Garden race {version()}")
    for r in Racers
        print("{r.name} crosses {BedCount} beds in {r.minutes_per_bed * BedCount} minutes")
```

```snail file=src/garden.snail
const BedCount = 3
```

```snail file=src/racers.snail
struct Racer
    name: str
    minutes_per_bed: int

const Racers = [Racer("Shelly", 12), Racer("Turbo", 4)]
```

With `main = "src/main.snail"`, `use` paths start in `src/`, so `use garden` reads `src/garden.snail`.

```shell
snailc run                    # in the folder with snail.toml
snailc run games/race         # a project folder from elsewhere
snailc build -c release       # writes the executable named by `output`
```

`snailc init race` makes such a folder, with a `snail.toml` and a `main.snail` that runs at once ([Start a new project](#new-project)).

## Use a library
id: use-library
ask: use a library | add a library | install a package | import a library | dependencies | libs in snail.toml | --lib | mount a library | package manager
tags: libs, lib, library, snail.toml, use, package, dependency, mount, math
see: toml-layout, base-library, use-whole-library, make-library, project-file, c-library, library-api

List the library in `libs` in `snail.toml`, then `use` its files by the library's name: with `libs = ["base", "math"]`, `use base/text` reads `text.snail` from the `base` library, and `use math` reads all of `math`.

```toml file=snail.toml
main = "main.snail"
libs = ["base", "math"]
```

```snail file=main.snail
use base/text
use math

fn main()
    let trip = Vec2(3.0, 4.0)
    for name in split_char("moss, fern ,clover", ',')
        print("[{trim(name)}] crawls {trip.length} cm")
```

```shell
snailc run tool.snail --lib base --lib math     # a single file, no snail.toml
```

- The libraries that come with snailc are mounted by name: `base`, `math`, `game`, `engine`, `sdl3` and `cuda`. No library is mounted on its own, not even `base`.
- A library is a folder of Snail files, known by the folder's name: `libs = ["../engine"]` makes `use engine/gpu/device` read `../engine/gpu/device.snail`. A plain name such as `"base"` means a folder of that name beside `snail.toml` when there is one, and otherwise the library that came with snailc.
- There is no package manager: a library is a folder you keep beside your program, for example as a git submodule.
- `snailc api math` lists a library's public declarations with their comments ([See what a library offers](#library-api)).

## Use a whole library with one line
id: use-whole-library
ask: import a whole library | use math | use game | import everything | import * | one use line for a library | use a library by name | from module import *
tags: use, library, math, game, engine, whole, import, libs
see: use-library, toml-layout, import-files, make-library, vec2-math

A library's name alone in a `use` reads the library's file of the same name, which loads the files most programs need: `use math` reads `math/math.snail`, and `use game` brings in all of `lib/game`.

```snail lib=math
use math

fn main()
    let start = Vec2(1.0, 2.0)
    let step = Vec2(0.5, 0.5)
    print(start + step * 4.0)
    print("distance {start.distance(Vec2(4.0, 6.0))}")
```

`use math`, `use game`, `use engine` and `use sdl3` work this way. In `base` every file is its own `use`, such as `use base/text` and `use base/maps`, so a program loads only what it asks for.

Your own library can offer the same: a file named after the library's folder, `garden/garden.snail`, that `use`s its other files.

```snail norun
# garden/garden.snail: what `use garden` loads (a fragment of a library)
use garden/plants
use garden/soil
```

## The base library
id: base-library
ask: base library | standard library | stdlib | what comes with snail | built in library | base/sys | base/text | std | helper functions | modules list
tags: base, library, stdlib, sys, text, mem, maps, stream, process, paths, json, time, log, args, crypto
see: use-library, read-file, run-command, hash-map, library-api

`base` comes with Snail and is what the compiler itself is built on: files and folders, running programs, text, typed maps and queues, JSON, TOML, command-line flags, logging, dates and times, hashing and more. Mount it with `libs = ["base"]` and `use` each file you need. It is not yet a stable standard library, so its interfaces may change between releases.

```snail lib=base
use base/text
use base/paths
use base/maps

fn main()
    let file = trim("   lettuce.png  ")
    print("{file_name_without_extension(file)} is a {extension_of(file)} file")
    print(replace_text("slow and steady", "slow", "snail"))
    print("[{pad_left("42", 6)}] {thousands(1234567)}")
    var bites: Map[str, int]
    defer bites.free()
    bites.set("Shelly", 3)
    print("Shelly took {bites.get("Shelly")} bites")
```

| `use` | What it has | See |
|---|---|---|
| `base/sys` | `read_file`, `write_text`, `file_exists`, `list_dir`, `file_stat`, `make_dir`, `env_var`, `write_stderr` | [Read a file](#read-file) |
| `base/stream` | `open_file`, `create_file`, `append_file`, `map_file`, `standard_input`, `start_process` | [Write a file line by line](#write-file-lines) |
| `base/process` | `capture`, `run_program`, `run_all` | [Run another program](#run-command) |
| `base/text` | `trim`, `split_char`, `replace_text`, `starts_with`, `index_of_text`, `pad_left`, `thousands` | [Trim a string](#trim-string) |
| `base/paths` | `combine`, `file_name_of`, `extension_of`, `directory_name`, `full_path` | [File paths](#file-paths) |
| `base/maps` | `Map[K, V]` and `Set[T]` | [Hash maps](#hash-map), [More on maps](#typed-map-more) |
| `base/queue` | `Queue[T]` and `Heap[T]` | [Queues](#queue), [Priority queues](#heap-priority) |
| `base/pool` | `Pool[T]` of reusable slots with handles | [Object pools](#object-pool) |
| `base/seq` | `where`, `select`, `sum`, `min_by`, `to_list` and other queries | [Queries on sequences](#seq-queries) |
| `base/json` | `to_json`, `from_json[T]`, `JsonReader` | [Write JSON](#json-write), [Read JSON](#json-read) |
| `base/toml`, `base/config` | `TomlReader`, and `read_config[T]` into a struct | [Read TOML](#toml-read), [Config files](#config-file) |
| `base/args` | `parse_args[T]`: flags into a struct | [Command-line flags](#parse-flags) |
| `base/log` | `log_info`, `log_warn`, `log_error`, `log_debug` | [Logging](#logging) |
| `base/time` | `now`, `Date`, `Duration`, `parse_time` | [Dates and times](#date-time), [Durations](#durations) |
| `base/crypto` | `random_bytes`, `hash_password`, `hmac_sha256`, `to_hex`, `to_base64` | [Random bytes](#random-bytes), [Passwords](#hash-password), [Base64 and hex](#base64-hex) |
| `base/pack` | `to_pack`, `from_pack[T]`: compact binary through fields | [Binary saves](#binary-pack) |
| `base/mem` | `keep`, `cat2` to `cat12`, `join_texts`, the `Text` builder | [Text that lasts](#arena-text) |
| `base/sha256` | SHA-256 digests | [SHA-256](#sha256-hash) |
| `base/sort`, `base/map` | stable sorts, the untyped `Map` from before generics | |

> tip: `snailc api base json` prints a module's public declarations with their signatures and comments: the quickest way to learn one ([See what a library offers](#library-api)).

> gotcha: The older text and file helpers that make new text, such as `replace_text`, `combine` and `keep`, take it from an arena that is never freed ([Text that lasts](#arena-text)). That suits short programs and tools like the compiler; a long-running program that calls them in a loop keeps growing. The typed containers (`Map`, `Queue`, `Pool`) and `to_json` give memory back with `free`.

## Names across files
id: namespaces
ask: namespaces | name clash | same function name in two files | declared twice | module scope | global names | qualified names | package scope | snailc names
tags: namespace, names, clash, duplicate, global, use, snailc, scope, private
see: private-names, duplicate-names, import-files, methods, static-methods

All the files of a program share one namespace for their public names: a top-level name declared in any loaded file can be used in every other, and must be unique across the program.

```snail file=main.snail error
use garden
use kitchen

fn main()
    print("{size()}")
```

```snail file=garden.snail
fn size() -> int
    return 40
```

```snail file=kitchen.snail
fn size() -> int
    return 12
```

Three ways out: mark a helper `private` so only its own file sees it ([Private names](#private-names)), make it a method, or give a library's names a prefix. Methods belong to their type, so two types can each have a `size`; enum members may share names too.

```snail
struct Garden
    beds: int
    fn size() -> int
        return beds * 4

struct Kitchen
    shelves: int
    fn size() -> int
        return shelves

fn main()
    print("garden {Garden(10).size()}, kitchen {Kitchen(3).size()}")
```

```shell
snailc names engine game/main.snail    # every global name declared twice across a library and its programs
```

Public names are visible everywhere, even in files that never `use` the file declaring them.

## Keep a name private to its file
id: private-names
ask: private function | private variable | hide a helper | file scope | static function in c | not exported | internal | module private | private keyword | encapsulation
tags: private, scope, file, helper, namespace, clash, export, internal
see: namespaces, import-files, make-library, test-private-helpers

`private` before a top-level `fn`, `struct`, `enum`, `type`, `const` or `var` keeps it to its own file: no other file sees it, so two files may each have a private helper of the same name.

```snail file=main.snail
use garden
use kitchen

fn main()
    print("garden {garden_size()}, kitchen {kitchen_size()}")
```

```snail file=garden.snail
private const Beds = 10

private fn size() -> int
    return Beds * 4

fn garden_size() -> int
    return size()
```

```snail file=kitchen.snail
private fn size() -> int
    return 12

fn kitchen_size() -> int
    return size()
```

A file that reaches for another file's private name gets an error saying whose it is:

```text
main.snail:4:11: error: unknown name 'size' (it is private to garden.snail)
```

- Everything without `private` stays public, so a library marks its helpers `private` and keeps only its real interface in the shared namespace.
- Inside its file, a private name comes before a public one of the same spelling.
- A file's `test` blocks see its private names, so tests can call the helpers directly ([Test blocks](#test-blocks)).

## Run code at startup
id: init-blocks
ask: run code at startup | init block | initialize globals | static initializer | module initialization | build a table at startup | code before main | init function
tags: init, startup, global, table, initialize, order
see: global-variables, constant-table, import-files

An `init` block runs once when the program starts, before `main`, typically to fill a global table. Any file may have one, and a file's dependencies run theirs first.

```snail file=main.snail
use tables

var greeting: str

init
    greeting = "good morning"
    print("main.snail init")

fn main()
    print("{greeting}: 7 squared is {squares[7]}")
```

```snail file=tables.snail
var squares: [10]int

init
    for i in 0..10
        squares[i] = i * i
    print("tables.snail init")
```

The functions `init` blocks call are compiled even when `main` never uses them. A table made only of constants can be a `const` instead, built into the executable rather than at startup. Tests start after the `init` blocks too, each with fresh globals.

## Embed a file in the program
id: embed-file
ask: embed a file | include a file in the executable | bundle a resource | read a file at compile time | include_bytes | include_str | embed data | resources | go:embed
tags: embed, file, resource, bytes, compile, executable, bundle
see: read-file, constant-table

`embed("path")` builds a file's bytes into the executable and returns them as a `[]u8`, so the program needs no file beside it when it runs. The path is relative to the Snail file that names it.

```snail file=main.snail
fn main()
    let words = embed("words.txt")
    var count = 0
    for b in words
        if b == '\n': count += 1
    print("{words.len} bytes, {count} words:")
    write(str(words))
```

```text file=words.txt
lettuce
clover
dandelion
```

A path whose first part names a mounted library looks inside that library, as `use` does: `embed("engine/ui/font.bin")`.

> gotcha: `embed` cannot make a `const`. Call it inside a function, or give a global its value: `var words: []u8 = embed("words.txt")`.

## Make a library
id: make-library
ask: make a library | create a library | write a reusable module | share code between programs | library.toml | create a package | publish a library
tags: library, library.toml, libs, folder, reuse, package, use, private
see: use-library, use-whole-library, private-names, test-library, c-library

A library is a folder of Snail files. A program mounts it with `libs` and uses its files by the folder's name; inside the library, `use` paths start at its own root folder.

```toml file=snail.toml
main = "main.snail"
libs = ["garden"]
```

```snail file=main.snail
use garden/plants

fn main()
    describe("  lettuce ")
```

```toml file=garden/library.toml
libs = ["base"]
```

```snail file=garden/plants.snail
use soil
use base/text

fn describe(name: str)
    print("{trim(name)} grows in {soil_kind()} soil")
```

```snail file=garden/soil.snail
private const Wetness = 7

fn soil_kind() -> str
    return Wetness > 5 ? "damp" : "dry"
```

`library.toml` holds settings (`libs`, `include`, `libpath`, `link`, `dxc` and `copy`) that apply to every program using the library, so here the program gets `base` without asking for it, and a library that wraps a C library can name it once in `link`.

- Mark the library's helpers `private` so they never clash with its users' names ([Private names](#private-names)).
- `test` blocks inside the library run with `snailc test garden` ([Test a library](#test-library)).
- A `garden/garden.snail` that `use`s the other files lets programs write just `use garden`.

## Use a file from a parent folder
id: use-parent-folder
ask: use a file from a parent folder | import from parent directory | relative import | use ../ | share a file between programs | import from another folder | up one folder
tags: use, relative, parent, folder, path, shared
see: import-files, make-library, multi-file-project

A `use` path that starts with `..` steps above the main file's folder: `use ../shared/config` reads `shared/config.snail` beside it. A file reached that way resolves its own `use` lines from its own folder.

```toml file=snail.toml
main = "app/main.snail"
```

```snail file=app/main.snail
use ../shared/config

fn main()
    print("{GardenName} has {BedCount} beds")
```

```snail file=shared/config.snail
const GardenName = "Moss Corner"
const BedCount = 4
```

When several programs share more than a file or two, make the shared folder a library instead ([Make a library](#make-library)).

## Find unneeded use lines
id: check-use-lines
ask: unused imports | remove unused use lines | missing use line | clean up imports | which use lines do i need | snailc uses | organize imports
tags: snailc, uses, use, import, unused, lint
see: import-files, namespaces, check-errors, language-server

`snailc uses` lists the `use` lines each file should add or remove, judged by what the file refers to, and exits with 1 when one should change.

```shell
snailc uses main.snail       # a program
snailc uses lib/garden       # every file of a library, named by its folder
```

```text
snailc uses: 3 files, checked against what each one refers to

  main.snail
    remove  use kitchen        already reached through use garden

1 use line(s) to change. Moving a 'use' can change the order init blocks run in.
```

> gotcha: A library is named by its folder path, as in `libs`. A name alone, such as `snailc uses base`, is read as a file or option and fails.

A file needs no `use` for a file it already reaches through another one, since every public name is visible everywhere. In an editor running `snailc lsp`, an unknown name that a library declares offers its `use` line as a quick fix, and adds the library to `libs` when it is missing ([Editor support](#language-server)).
