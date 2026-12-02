---
id: start
label: Getting started
order: 1
blurb: Install Snail, start a project, write your first program, run it and build it.
icon: start
---

## Install Snail
id: install-snail
ask: install snail | download snail | set up snail | install snailc | get the compiler | snail requirements | install llvm clang | setup environment | add snailc to path | get started | getting started | get started with snail | first steps
tags: install, snailc, llvm, clang, path, setup, windows, linux, release, archive, start, beginner
see: snailc-setup, hello-world, new-project, editor-setup

Download the archive for Windows or Linux from the [releases page](https://github.com/CodeAdopter/Snail/releases), extract it into a folder of its own, and run its `snailc` once with `setup`. Snail also needs LLVM's clang, version 19 or later. That is all: then write [your first program](#hello-world).

### Three steps

- **clang.** On Windows, `winget install LLVM.LLVM`. On Linux, a clang from [apt.llvm.org](https://apt.llvm.org): Ubuntu 24.04's own clang is 18, too old.
- **snailc.** Extract the release archive into a folder of its own and run its `bin/snailc setup` once.
- **Check.** Open a new terminal and run `snailc version`.

```shell
winget install LLVM.LLVM                                  # Windows: clang
snailc-<version>-x86_64-windows\bin\snailc setup          # Linux: snailc-<version>-x86_64-linux/bin/snailc setup
snailc version                                            # in a new terminal: check that snailc is found
```

```text
snailc 0.1.6 (windows x86-64)
```

### What the archive holds

- `bin/snailc`, the compiler.
- `lib/snail`, the libraries that come with it: `base`, `math`, `game`, `engine`, `sdl3`, `cuda`, and for web apps `web`, `app` and `net`. A program mounts them by name, as in [`libs = ["base"]`]{A line of the project's `snail.toml`. Libraries are never mounted on their own: list each one the program uses.}.
- `share/snail`, with the docs, the example games for `snailc init --example`, and the VS Code extension.

[`snailc setup`](#snailc-setup) puts `bin` on your `PATH`, checks clang, and installs the VS Code extension and the guides for AI agents.

- Windows also needs the Windows SDK (it comes with Visual Studio or the Build Tools).
- Linux needs the C library headers (`libc6-dev`).
- Snail 0.1 runs on and targets Windows and Linux on x86-64.

## Set up snailc after unpacking
id: snailc-setup
ask: snailc setup | add snail to path | check clang is installed | install the vs code extension | install claude code skills | snail setup command | configure snailc | first time setup
tags: snailc, setup, path, clang, vscode, extension, skills, claude, --no-path, --no-editor, --no-skills
see: install-snail, editor-setup, snailc-guide, new-project

`snailc setup` readies the `snailc` it is run from: it adds its folder to your user `PATH`, reports the clang it will build with and the libraries that came with it, installs the VS Code extension, and installs the guides for AI agents as Claude Code skills. Open a new terminal afterward.

```shell
snailc setup
snailc setup --no-path --no-editor --no-skills     # only report what it finds
```

The second line printed this (folders shortened):

```text
snailc   snailc 0.1.6 (windows x86-64) at ...\bin\snailc.exe
clang    C:\Program Files\LLVM\bin\clang.exe (clang version 23.1.3)
libs     app, base, cuda, engine, game, math, net, sdl3, web (...\lib\snail), used by name: libs = ["base"]
ready    start a project with: snailc init hello, then cd hello and snailc run
```

- **PATH.** On Windows it adds the `bin` folder to your user `PATH`. On Linux each shell sets `PATH` itself, so it prints the `export PATH=...` line to add to `~/.profile` or `~/.bashrc`. It also warns when another `snailc` comes first on `PATH`.
- **clang.** Without clang 19 or later it says how to get one and exits with 1, since nothing can be built.
- **VS Code.** When VS Code is installed it copies in the extension that came with this `snailc`, replacing an older one; reload VS Code's window afterward.
- **Skills.** When Claude Code is installed (`~/.claude` exists), it writes the [guides](#snailc-guide) as skills in `~/.claude/skills`.

> tip: Run it again after unpacking a new release: it replaces the extension and the skills with that release's
> copies, and leaves a `PATH` that already lists the folder alone.

## Hello, world
id: hello-world
ask: hello world | write my first program | first snail program | basic program | simple program | start learning snail | my first snail code
tags: print, main, fn, beginner
see: run-program, new-project, main-function, print-text, install-snail

A Snail program starts in `fn main()`. `print` writes a line of text to the console.

```snail
fn main()
    print("hello, world")
```

Save it as `hello.snail` and run it with `snailc run hello.snail`. To start a whole project folder instead, run `snailc init hello` (see [Start a new project](#new-project)). No `snailc` yet? [Install Snail](#install-snail) first.

## Run a program
id: run-program
ask: run the program | run a snail file | run my code | execute a program | compile and run | start a program | snailc run | launch program | pass arguments to my program
tags: snailc, run, compile, execute, command, --, arguments, -q
see: build-executable, check-errors, project-file, command-line-args, build-output

`snailc run file.snail` compiles the file and runs it straight away. Anything after the file name is passed to your program; inside a folder with a `snail.toml`, plain `snailc run` runs the project.

```shell
snailc run hello.snail
snailc run game.snail easy 3        # the program sees "easy" and "3" as arguments
snailc run game.snail -- -c fast    # after --, even words that look like options are the program's
snailc run                          # inside a project folder: runs the project
snailc run -q hello.snail           # no build lines, only the program's own output
```

Before the program's output, `snailc` reports each build step and its time on standard error (see [Build lines](#build-output)):

```text
   Checking  hello: 1 files
  Compiling  debug: runtime header, 2 of 2 parts, linked
    Running  hello
Hello from hello!
```

`snailc run` makes a debug build, which checks every array index and reports the Snail line of a mistake. Running an unchanged program again prints `Fresh` and starts it at once.

> tip: Snail compiles to C and builds it with clang, so you need [LLVM](https://llvm.org) installed. See [Install Snail](#install-snail).

## Check for errors without running
id: check-errors
ask: check for errors | check my code compiles | find compile errors | type check | lint my code | snailc check | validate code | unused function warning
tags: snailc, check, error, compile, typecheck, warning, never called, lint
see: run-program, compile-error-messages, language-server

`snailc check file.snail` reports every error at its Snail line, including problems clang finds in the generated C, without building anything. It is the fastest command, so run it after every edit.

```shell
snailc check hello.snail
snailc check                  # inside a project folder
```

```snail error
fn main()
    let count = 3
    count = 4
```

It also warns about each function of your own files that nothing calls, which is often a sign of a missing call:

```text
main.snail:4:1: warning: 'weed' is never called
ok
```

A library's unused functions are left out of the warnings, and a warning never stops a build.

## Pass values to functions
id: pass-to-functions
ask: pass a variable to a function | pass values to a function | function parameters | function arguments | call a function with a variable | does snail pass by value | change a variable inside a function | pass a list to a function | pass a struct to a function | parameter basics
tags: parameter, argument, pass, value, copy, ref, slice, list, struct, pointer, beginner, fn
see: define-function, ref-parameters, default-parameters, multiple-return, slice-array, check-errors

A function lists its parameters with their types, and a call passes a value for each, in order: `greet("Shelly", 3)`. Each parameter is the function's own copy, so changing it inside the function never changes the caller's variable; to do that, return the new value or pass it `ref`.

### Values go in, results come out

```snail
fn greet(name: str, shells: int)
    print("{name} carries {shells} shells")

fn total_shells(snails: int, each: int) -> int
    return snails * each

fn main()
    let who = "Shelly"
    var count = 3
    greet(who, count)                 # a variable
    greet("Gus", 1)                   # or a value written in place
    print("all together: {total_shells(2, count)}")
```

The result's type follows `->`, and `return` gives it back; a function without `->` returns nothing. Arguments go in the order of the parameters, and each must have its parameter's type: `greet(3, "Gus")` is an error, `expected str, found integer constant`.

### A parameter is a copy

```snail
fn grow(shells: int)
    shells += 1                       # changes this function's copy only
    print("inside: {shells}")

fn main()
    var count = 3
    grow(count)
    print("outside: {count}")
```

To change the caller's variable, return the new value and assign it, or mark the parameter `ref`, and the call too, so both sides say that a change happens:

```snail
fn grown(shells: int) -> int
    return shells + 1

fn grow(ref shells: int)
    shells += 1

fn main()
    var count = 3
    count = grown(count)              # returns the new value
    grow(ref count)                   # changes count itself
    print(count)
```

### Lists, slices and structs

A `[]T` parameter takes an array or a list without copying it, and writes through: the items are the caller's. A struct is copied like an `int`, so pass it `ref` to change it.

```snail
struct Snail
    name: str
    speed: int

fn double_all(xs: []int)
    for i in 0..xs.len
        xs[i] *= 2

fn speed_up(ref s: Snail)
    s.speed += 1

fn main()
    var sizes = [1, 2, 3]
    double_all(sizes)
    var gus = Snail("Gus", 4)
    speed_up(ref gus)
    print(sizes[0], sizes[2], gus.speed)
```

> tip: Arguments can be named and parameters can have defaults: `fn race(laps: int = 3, name: str = "Gus")` takes `race()`, `race(5)` or `race(name: "Turbo")`. See [Default parameter values](#default-parameters).

## Read a compile error
id: compile-error-messages
ask: understand an error message | compile error | what does this error mean | fix a compiler error | error expected end of line | cannot be changed declare it with var | several errors at once | turn off colors
tags: error, compiler, message, debug, color, NO_COLOR, SNAIL_COLOR, gutter, caret
see: check-errors, define-variable, debug-vs-release

An error names the file, line and column, then the problem, then shows the line with carets under the spot. Most messages say what to write instead. Errors in different functions are reported together, one per function, followed by their count.

```snail error
fn speed(cm: int) -> int
    return cm * "fast"

fn main()
    let total = 10
    total += 5
    print("{total} cm, {speed(3)}")
```

Here `let` made `total` unchangeable, so the fix is `var total = 10`, and `*` needs two numbers. Fix the first error first: later ones often follow from it.

- On a terminal the error, the gutter and the carets are colored; sent to a file or a pipe they are plain. `NO_COLOR` set to anything turns colors off, `SNAIL_COLOR=1` forces them on and `SNAIL_COLOR=0` off.
- The first line of an error never changes form, so VS Code's terminal opens the file at the line and column when you click the path.
- A syntax error, or one in a declaration, stops at that error, since what follows depends on it.

## Start a new project
id: new-project
ask: start a new project | create a new project | snailc init | new project template | scaffold a project | cargo new | npm init | dotnet new | start a game project | create a game project | make a game window project | new web app
tags: snailc, init, project, template, scaffold, snail.toml, main.snail, game, window, example, web, api, AGENTS.md, gitignore
see: project-file, toml-layout, run-program, game-window, survivors-example, snailc-setup

`snailc init hello` makes a folder `hello` with a `snail.toml` and a `main.snail` that runs at once. `snailc init --game garden` starts a game with a window instead, and `snailc init --example survivors` copies a whole example game.

### A program that prints

```shell
snailc init hello
cd hello
snailc run
```

```text
created hello: snail.toml and main.snail
run it with: cd hello && snailc run
```

These are the two files it writes, and what the program prints:

```toml file=snail.toml
# The project file. `snailc run` builds main and runs it; `snailc build -c release` makes the
# fast build at output.
main = "main.snail"
version = "0.1.0"
output = "build/hello.exe"
```

```snail file=main.snail
# hello: run it with `snailc run`.

fn main()
    print("Hello from hello!")
```

It also writes a `.gitignore` holding `build/`, and an `AGENTS.md` that points AI agents to `snailc guide`. Without a folder name it sets up the current folder; it refuses a folder that already holds a `snail.toml` or `main.snail`.

### A game window

`snailc init --game garden` writes the same two files with a window to draw in. One line of its `snail.toml` makes the difference: [`libs = ["game"]`]{`libs` in `snail.toml` lists the libraries the project mounts. `"game"` is lib/game, which comes with snailc; once it is listed, every file of the project can say `use game`. Add more names to the list, as in `libs = ["game", "base"]`.} mounts the game library, so `main.snail` can say `use game`. Every key a `snail.toml` takes is on [the snail.toml layout](#toml-layout "The snail.toml layout: main, version, output, libs, platform sections and the rest, each with what it does").

```toml
main = "main.snail"
version = "0.1.0"
output = "build/garden.exe"
libs = ["game"]                 # windows, input, drawing and sound: docs/game.md
```

Its `main.snail` opens a window with a square that the arrow keys, W A S D or a gamepad move:

```snail lib=game check
# garden: run it with `snailc run`. Move with the arrow keys, W A S D or a gamepad;
# Escape quits. docs/game.md lists everything lib/game can do.

use game

fn main()
    var win = window("garden", 1280, 720)
    var player = win.center
    while win.frame()
        player += win.move * 300.0 * win.dt
        win.square(player, 40.0, rgb(250, 200, 60))
        win.text(16.0, 16.0, "Move the square!")
```

> gotcha: To add the game to a project you already have, add `libs = ["game"]` to its `snail.toml` yourself: no library is mounted on its own, and without the line `use game` stops with `cannot find 'game.snail'`. A lone file with no `snail.toml` mounts it on the command line instead: `snailc run garden.snail --lib game`.

[Open a window and draw](#game-window) explains the frame loop, and [A chase game](#chase-game) builds a whole game on it.

### An example game or a web app

`snailc init --example` with no name lists the example games that came with snailc, and `--web`, `--api`, `--service` and `--net` start a web app with pages, a JSON API, a background service or a TCP server:

```shell
snailc init --example
snailc init --example survivors       # copied into a new folder named survivors
snailc init --web site                # snail.toml with libs = ["web"], main.snail and app.toml
```

```text
examples: survivors
start one with: snailc init --example <name> [folder]
```

## Set up a project
id: project-file
ask: set up a project | create a project | snail.toml | project file | project settings | configure the build | multiple files project | where does output go | mount a library
tags: snail.toml, project, toml, config, main, output, version, libs, opt, march, debug_info, link, windows, linux
see: toml-layout, new-project, import-files, use-library, build-executable

A project keeps its settings in a `snail.toml` beside its sources. Inside the folder, `snailc run`, `snailc build` and `snailc check` need no other arguments; `snailc init` writes one for you.

```toml file=snail.toml
main = "main.snail"
version = "1.2.0"
output = "build/garden.exe"
libs = ["base", "math"]           # libraries that come with snailc, by name
```

```snail file=main.snail
use base/text
use math

fn main()
    print("garden version {version()}")
    print("{thousands(12500)} snails, halfway there at {lerp(0.0, 30.0, 0.5)} cm")
```

- `main` is the only key it needs. `version` is what `version()` gives the program.
- `libs` mounts libraries: those that come with snailc by name (`base`, `math`, `game`, `engine`, `sdl3`, `cuda`, `web`, `app`, `net`), and folders of your own by path (`"../shared"`). A game needs `libs = ["game"]`.
- Release builds read `opt`, `march`, `pgo` and `universal`; `debug_info = true` keeps line tables for crash reports; `include`, `libpath`, `link` and `copy` bring in C libraries. [The snail.toml layout](#toml-layout) shows every key with what it does.
- Settings that differ between platforms go in `[windows]` and `[linux]` sections at the end. On Linux an `output` ending in `.exe` is written without the extension.

> gotcha: The file is real TOML: text goes in quotes, and a `\` inside quotes starts an escape. Write paths with `/`, as in `include = ["vendor/include"]`, on Windows too.

## The snail.toml layout
id: toml-layout
ask: toml | toml layout | toml format | snail.toml format | snail.toml layout | snail.toml example | snail toml keys | what goes in snail.toml | project config file | toml settings | example snail.toml | include a library in toml | add the game library to snail.toml | include the game library | lib import in toml
tags: snail.toml, toml, layout, format, keys, config, settings, project, main, version, output, libs, opt, march, pgo, debug_info, include, libpath, link, copy, dxc, gpu_arch, windows, linux, library.toml
see: project-file, new-project, use-library, make-library, c-library, release-tuning

A project's `snail.toml` is a TOML file beside its sources. Only `main` is required; every other key has a default. This is every key, each with what it does:

```toml
# --- The program ---------------------------------------------------------------
main = "src/main.snail"          # required: the file that holds fn main()
version = "1.2.0"                # what version() gives the program
output = "build/app.exe"         # where `snailc build` writes it (build/app on Linux)

# --- Libraries -----------------------------------------------------------------
libs = ["game", "base", "../shared"]   # by name: those that came with snailc; by path: your own

# --- Release builds (snailc build -c release) ---------------------------------
opt = 2                          # clang's optimization level, 2 or 3
march = "native"                 # the CPU to tune for
universal = false                # one copy per CPU level, picked when the program starts
pgo = "bench 1"                  # a profile-guided build, trained with these arguments
pgo_input = ["bench", "quit"]    # and/or these lines on its standard input
debug_info = false               # keep Snail line tables, so a crash report names lines
tune = false                     # @tune constants become per-thread variables

# --- C libraries, shaders and GPU code -----------------------------------------
include = ["vendor/include"]     # folders for headers named by `extern include`
libpath = ["vendor/lib"]         # folders for C libraries
link = ["SDL3"]                  # C libraries to link
copy = ["vendor/lib/SDL3.dll"]   # files copied next to the executable
dxc = "vendor/dxc/dxc.exe"       # the HLSL compiler shader() runs
gpu_arch = "sm_75,sm_80"         # NVIDIA architectures for @kernel code

# --- Per platform, at the end of the file --------------------------------------
[windows]
link = ["advapi32"]              # lists add to the lists above

[linux]
link = ["m"]                     # other values replace theirs
```

### Use a library: libs and use

A library is mounted by listing it in `libs`, and then each file says which parts it reads with `use`. The libraries that come with snailc go by name: `base`, `math`, `game`, `engine`, `sdl3`, `cuda`, `web`, `app` and `net`. A folder of your own goes by its path, and is known by the folder's name.

```toml file=snail.toml
main = "main.snail"
libs = ["base", "math"]           # what the program may use
```

```snail file=main.snail
use base/text                     # one file of a library
use math                          # all of it

fn main()
    print("{thousands(12500)} snails, halfway there at {lerp(0.0, 30.0, 0.5)} cm")
```

A game needs `libs = ["game"]` and `use game`; it mounts `math` and the rest it needs by itself, through its own `library.toml`. Without the `libs` line, `use game` is an error:

```snail error
use game

fn main()
    var win = window("garden", 1280, 720)
```

### Rules of the format

- It is real TOML: text goes in quotes, a key is given once, and lists are in brackets: `libs = ["game"]`, never `libs = game`.
- Paths are relative to the `snail.toml` and written with `/`, on Windows too: inside quotes, `\` starts an escape.
- `[windows]` and `[linux]` sections come last. A section's lists add to the lists above it, and its other values replace theirs.
- On Linux an `output` ending in `.exe` is written without the extension, so one file serves both.
- A library's own `library.toml` may set `libs`, `include`, `libpath`, `link`, `copy` and `dxc`, which then apply to every program that mounts it.
- `snailc help` lists every key; a mistyped key or a value of the wrong kind is an error naming its line.

> tip: A program reads its own TOML files, such as settings, with [`read_config`](#config-file) from `base/config`, or [`TomlReader`](#toml-read) for any shape.

## The main function
id: main-function
ask: main function | entry point | where does the program start | program structure | fn main | structure of a snail program | main with arguments | main return value | argv argc
tags: main, fn, entry, structure, program, args, arg, arg_count, exit code, int
see: hello-world, define-function, exit-code, command-line-args

Every program has one `fn main()`, where it starts. Other functions, types and constants can be declared before or after it, in any order.

```snail
fn main()
    greet("Shelly")
    print("{Speed} cm per hour")

fn greet(name: str)
    print("hello, {name}")

const Speed = 5
```

`main` takes no parameters, or the command line's arguments after the program's name: `fn main(args: []str)`. Declared `-> int`, it returns the exit code.

```snail args="Shelly"
fn main(args: []str) -> int
    if args.len == 0
        print("usage: greet <name>")
        return 2                      # the exit code
    print("hello, {args[0]}")
    return 0
```

Only code reachable from `main` (and `init` blocks) is compiled into the program.

## Build an executable
id: build-executable
ask: build an executable | make an exe | compile to a binary | build a release | compile my program | create an executable file | snailc build | optimized build
tags: snailc, build, release, exe, binary, compile, optimize, -o
see: run-program, debug-vs-release, project-file, release-tuning

`snailc build file.snail` writes a native executable. Add `-c release` for an optimized build and `-o` to choose where it goes.

```shell
snailc build hello.snail                      # debug build in build/debug/
snailc build -c release hello.snail           # optimized, in build/
snailc build -c release -o bin/hello.exe hello.snail
```

```text
   Checking  hello: 1 files
  Compiling  release: clang -O2, native
      Built  build\hello.exe
```

The result is an ordinary program: no runtime, virtual machine or garbage collector to ship with it. A rebuild of unchanged code says `nothing changed in the C` and is done at once. On Linux the executable has no `.exe`.

## Write a comment
id: comments
ask: write a comment | add comments | comment out code | single line comment | multi line comment | block comment | comment syntax
tags: comment, hash
see: indentation

`#` starts a comment that runs to the end of the line. There is no block comment: put `#` on each line.

```snail
# A snail's top speed, measured on a good day.
const TopSpeed = 5       # centimeters per hour

fn main()
    # print("this line is switched off")
    print("{TopSpeed}")
```

> tip: A comment on the line above a function or type is its documentation: the editor shows it on hover, and [`snailc api`](#library-api) prints it for a library.

## Blocks and indentation
id: indentation
ask: indentation | blocks | curly braces | semicolons | how are blocks made | tabs or spaces | indent code | one line if
tags: indent, block, spaces, colon, syntax, braces
see: comments, line-continuation, if-else

Blocks are made by indenting with spaces; there are no braces and no semicolons. A block of one simple statement may follow its header after a colon.

```snail
fn main()
    let shells = 3
    if shells > 2
        print("a collection!")
        print("keep going")
    if shells == 0: print("none yet")
    for i in 0..shells: write("@ ")
    print("")
```

> gotcha: Indent with spaces only. Tabs are not allowed.

## Split a long line
id: line-continuation
ask: split a long line | continue on next line | line continuation | multi line expression | wrap a long line | break a line
tags: line, continuation, backslash, parentheses, newline
see: indentation, multiline-text

Inside parentheses or brackets an expression may simply continue on the next line. Elsewhere, end the line with `\`.

```snail
fn total(a: int, b: int, c: int) -> int
    return a + b + c

fn main()
    let sum = total(100,
        200,
        300)
    let colors = [
        "moss",
        "fern",
    ]
    let long = 1 + 2 + \
        3 + 4
    print("{sum} {colors.len} {long}")
```

## Editor support
id: editor-setup
ask: editor support | vs code extension | syntax highlighting | run button | which editor | ide for snail | vscode snail | autocomplete | intellisense | go to definition
tags: vscode, editor, highlighting, ide, extension, language server, lsp, completion, hover, problems
see: language-server, snailc-setup, install-snail, run-program

Snail comes with a VS Code extension, which [`snailc setup`](#snailc-setup) installs: syntax highlighting, a Run button, and a language server that checks your code as you type.

```shell
snailc setup      # installs the extension when VS Code is present; then reload VS Code's window
```

The language server, `snailc lsp`, which the extension starts itself, gives:

- errors and warnings as you type, before saving, listed in the Problems panel;
- completion of fields, methods, locals and functions, with their types and comments, and parameter hints while you type a call;
- hover with the declaration and its comment, and a struct's size, alignment and offsets;
- go to definition, references, highlights of every use, the outline and workspace symbols (Ctrl+T);
- a quick fix that adds the missing `use` line, and the library to `libs`, for a name a library declares.

The Run button (the spiral in the editor title bar) saves your files and runs `snailc run` in a terminal; Alt+click runs a release build. The `snail.compilerPath` setting picks another `snailc`, `snail.languageServer` turns the server off, and then `snail.checkOnSave` runs `snailc check` on each save instead.

## Debug and release builds
id: debug-vs-release
ask: debug vs release | debug build | release build | bounds checking | make it faster | optimize my program | turn off bounds checks | performance | debugger symbols
tags: debug, release, optimize, bounds, -c, opt, march, --debug, --debug-info
see: build-executable, bounds-checks, run-program, release-tuning, check-sanitizers

`snailc run` and `snailc build` make debug builds: no optimizer, and every index is checked. `-c release` turns on clang's optimizer and drops the checks.

```shell
snailc run game.snail                 # debug: checks every index, reports Snail lines
snailc run -c release game.snail      # release: full speed
snailc build -c release --opt 3 game.snail
snailc build --debug game.snail       # debug, with a PDB (DWARF on Linux) for a debugger
```

| | Debug | Release |
|---|---|---|
| Optimizer | off | clang `-O2` (or `--opt 3`) |
| Bounds checks | every index, naming the Snail line | none |
| C output | split into parts compiled in parallel; only changed parts compile again | one file |
| Output folder | `build/debug/` | `build/` |

Both are cached: an unchanged program starts at once. `--debug-info` (or `debug_info = true` in `snail.toml`) keeps Snail line tables in a release build, so a crash report names its lines (see [Tune a release build](#release-tuning)).

## See the generated C
id: see-generated-c
ask: see the generated c | view c output | what c does snail make | emit c code | inspect compiled code | look at generated code | snailc emit
tags: emit, c, generated, keep-c, compiler
see: build-executable, call-c-function, size-report, snailc-commands

`snailc emit file.snail -o out.c` writes the C that Snail generates, so you can see exactly what your code becomes. `--keep-c` keeps it next to an executable you build.

```shell
snailc emit hello.snail -o hello.c
snailc build -c release --keep-c hello.snail
```

For `print("hello, world")` in `main`, `hello.c` holds this, after the runtime it includes:

```text
static void sn_user_main(void)
{
    sn_print("hello, world\n");
}
```

Snail's generated C is close to what you would write by hand, so this is a good way to see what a feature costs.

## Exit with a status code
id: exit-code
ask: exit the program | exit with a code | return an exit code | stop the program | quit early | exit status | sys exit
tags: exit, status, code, quit, stop, main
see: main-function, panic, assert

`exit(code)` flushes the output and ends the program with that status code. A plain `fn main()` ends with status 0; `fn main() -> int` returns its own (see [The main function](#main-function)).

```snail exit=3
fn main()
    let missing = 3
    if missing > 0
        print("{missing} lettuces are missing!")
        exit(3)
    print("all here")
```

A block that ends in `exit` (or `panic`) needs no `return` after it.
