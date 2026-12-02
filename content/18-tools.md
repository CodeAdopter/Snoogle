---
id: tools
label: Tools & editor
order: 18
blurb: snailc's commands beyond build and run: new projects, hot reload, the language server, library docs, size and crash reports.
icon: tool
---

## Every snailc command at a glance
id: snailc-commands
ask: snailc commands | snailc help | list of commands | what can snailc do | compiler options | cli reference | snailc usage
tags: snailc, help, commands, cli, serve, version, setup, guide, init, build, run, check, test, fuzz, crash, hot, emit, size, uses, names, api, bind, lsp
see: run-program, build-executable, check-errors, build-output, project-file
level: intermediate

`snailc help` prints every command and option. A command without a target uses the `snail.toml` in the current folder or the nearest one above; a target is a `.snail` file or a folder holding a `snail.toml`.

| Command | Does |
|---|---|
| `snailc setup` | Puts this `snailc` on `PATH`, checks clang, installs the editor extension and agent guides ([more](#snailc-setup)) |
| `snailc init [--game] [folder]`, `snailc init --example [name]` | Starts a project that runs at once ([more](#new-project)) |
| `snailc run`, `snailc build` | Builds, and runs; a debug build unless `-c release` ([more](#run-program)) |
| `snailc check` | Errors and warnings only, the fastest ([more](#check-errors)) |
| `snailc test`, `snailc fuzz` | Runs the `test` blocks, or a `fuzz` block under libFuzzer ([more](#test-blocks)) |
| `snailc serve` | A release build, then runs `<exe> serve [args]` from the executable's folder |
| `snailc run --hot`, `snailc hot ...` | Changes a running program as you save ([more](#hot-reload)) |
| `snailc api <library> [name]` | A library's public declarations with their comments ([more](#library-api)) |
| `snailc guide [game \| hot]` | The guides for AI agents ([more](#snailc-guide)) |
| `snailc lsp` | The language server editors talk to ([more](#language-server)) |
| `snailc emit` | Writes the generated C ([more](#see-generated-c)) |
| `snailc size` | Machine-code bytes per function and line ([more](#size-report)) |
| `snailc crash <report>` | A saved crash report's stack at Snail lines ([more](#crash-report)) |
| `snailc uses`, `snailc names` | `use` lines to add or remove, and names declared twice ([more](#duplicate-names)) |
| `snailc bind <header.h>` | Snail declarations for a C library ([more](#c-bindings)) |
| `snailc version` | The compiler's version and platform |

```shell
snailc help
snailc serve 8080       # a server: release build, then build/main.exe serve 8080 from build/
snailc version
```

For `run`, options for `snailc` come before the program's own arguments, and `--` ends them: `snailc run -c release game.snail -- -c fast`.

## Read a library's API from the terminal
id: library-api
ask: library documentation | list a library's functions | what functions does base have | api reference | snailc api | show function signatures | pydoc | godoc | man page for a library
tags: snailc, api, library, docs, signature, comment, base, math, game, reference
see: base-library, use-library, comments, language-server
since: 0.1.4
level: intermediate

`snailc api <library>` prints every public declaration of a library with its signature and the comment above it. A second word narrows it to the files and declarations whose names hold it, so `snailc api math spring` shows just the springs.

```shell
snailc api math spring
snailc api base json            # base/json.snail and base/json_tree.snail
snailc api game                 # all of lib/game
```

```text
math/motion.snail
  # A value x and its velocity v sent toward target.
  fn spring(ref x: f32, ref v: f32, target: f32, halflife: f32, dt: f32)
  fn spring2(ref x: Vec2, ref v: Vec2, target: Vec2, halflife: f32, dt: f32)
  fn spring3(ref x: Vec3, ref v: Vec3, target: Vec3, halflife: f32, dt: f32)
```

`snailc api base json` begins like this, and goes on through `JsonReader` and `base/json_tree.snail`:

```text
base/json.snail
  # The deepest a value may nest, in arrays and objects, before reading stops: a request body of a
  # million [ cannot run the stack out.
  const JsonMaxDepth = 256
  # x as JSON text, a new list the program frees. pretty breaks it into indented lines.
  fn to_json[T](x: T, pretty: bool = false) -> [..]u8
  # Appends x as JSON text to out.
  fn write_json[T](out: *[..]u8, x: T, pretty: bool = false)
  # The T text holds, or none when it is not JSON of that shape. Text with escapes, \n or é, is
  # decoded into memory kept for the rest of the run, which suits configs and saves; a server reads
  # with a JsonReader, which also says what was wrong, and frees it.
  fn from_json[T](text: str) -> T?
```

It works for the libraries that come with snailc by name, and for a library folder of your own. A name it cannot find ends with `snailc api: base has nothing called 'nothing_here'` and exit code 1. `private` declarations are left out.

> tip: Check here before guessing a name: `snailc api base trim` answers "is it `trim` or `strip`?" in one command.

## Use the language server in an editor
id: language-server
ask: language server | lsp | snailc lsp | autocomplete in my editor | neovim snail | code completion | hover documentation | rename symbol | find references
tags: snailc, lsp, language server, completion, hover, definition, references, highlights, symbols, signature help, quick fix, inlay hints, editor
see: editor-setup, check-errors, library-api, snailc-setup
level: intermediate

`snailc lsp` is a language server: it speaks the Language Server Protocol on stdin and stdout, so any editor with an LSP client can use it. The VS Code extension starts it by itself; in another editor, make `snailc lsp` the server command for `.snail` files.

```shell
snailc lsp        # started by the editor, not by hand
```

As you type, before saving, it gives:

- **Errors and warnings**, as `snailc check` reports them without clang's pass, and hints for a struct whose field order wastes padding or a parameter over 64 bytes that `ref` would pass more cheaply.
- **Completion**: after a dot, the fields and methods of the value's type; elsewhere locals, fields, functions, types and built-ins, each with its signature and comment. **Parameter hints** follow the argument you are typing.
- **Hover**: the declaration and its comment, and for types and fields their size, alignment and offset. A built-in shows its row of the builtins reference.
- **Go to definition**, **references** in the program's files, **highlights** of every use in the file, the **outline**, **workspace symbols** and inlay hints with each struct's size.
- **Quick fix** for an unknown name a library declares: it adds the `use` line, and the library to `libs` in `snail.toml` when missing, as `use math/vec2` for `Vec2` (snailc 0.1.4).

Each analysis runs in a fresh child process with the editor's unsaved text, so the server's memory stays flat however long it runs. While a change does not check, hover and go to definition keep working from the last good analysis.

> note: There is no rename yet. A file below a `library.toml` is analyzed as part of that library, and a file the program does not `use` yet is analyzed by itself.

## Change a running program
id: hot-reload
ask: hot reload | live reload | change code while running | hot swap code | edit and continue | live coding a game | snailc run --hot | hot module replacement
tags: snailc, hot, --hot, hot reload, patch, live, Patched, Kept, Paused, Error, reset, game
see: hot-commands, hot-point, game-window, new-project
level: advanced

`snailc run --hot` starts the program and keeps it running while you change its code: each time you save, the changed functions go into the running program at its next frame, about 0.1 s later, with its state and window as they were. It works on Windows and Linux, and a `lib/game` or `lib/engine` game needs nothing more.

```shell
snailc init --game sketch
cd sketch
snailc run --hot
```

A program without a game loop takes changes where it calls `hot_point()` (see [Make your own loop hot](#hot-point)), as this one does:

```snail check
struct Snail
    x: int

fn speed(turn: int) -> int
    return 1

fn main()
    var shelly = Snail(0)
    var turn = 0
    while turn < 4000
        hot_point()                 # a hot build takes saved changes here
        shelly.x += speed(turn)
        turn += 1
        if turn % 500 == 0: print("turn {turn}: x {shelly.x}")
        sleep_ms(10)
```

While it ran, `speed` was changed to return 3, then a field `shells: int = 5` was added to `Snail` and printed, then `speed` returned `"fast"` by mistake, was fixed to return 2, and finally panicked. The session printed this (times removed):

```text
   Checking  main: 1 files
  Compiling  debug: runtime header, 3 of 3 parts, linked
        Hot  main: save a change to its code and the running program takes it
    Patched  speed (main.snail:4)
    Patched  speed (main.snail:5), main (main.snail:8)
       Kept  shelly; Snail: new shells
main.snail:6:12: error: expected int, found str
   |
 6 |     return "fast"
   |            ^
      Error  the program goes on with its last good code
turn 500: x 672, shells 5
    Patched  speed (main.snail:5)
turn 1000: x 1698, shells 5
panic: main.snail:6:25: the snail slipped
     Paused  a panic; save a fix, or run snailc hot resume or snailc hot reset
```

- **Patched**: any function's body, `main`'s loop included, a function's parameters, and new functions, types, globals and constants. `main` goes on at the same loop with its variables.
- **Kept**: a struct's fields or an enum's members changed, and every value moved to the new layout, in globals, `main`'s variables, lists and objects made with `new`.
- **Error**: the change does not compile, and the program goes on with its last good code. **Paused**: the new code crashed; save a fix and it goes on (`Resumed`), with its window and state.
- **Note**: part of a change waits for a reset, such as code before `main`'s loop, which already ran, or a `var`'s new starting value.
- Only a crash outside the frame loop, or a change the program cannot take, starts a new process (`Restarting`).

## Drive a hot session from another terminal
id: hot-commands
ask: snailc hot wait | snailc hot reset | save game state while coding | restore a checkpoint | screenshot a running game | send input to a game | hot reload from a script | hot session commands
tags: snailc, hot, wait, reset, resume, save, restore, loop, status, shot, send, checkpoint, agent
see: hot-reload, hot-point, snailc-guide
level: advanced

`snailc hot wait` waits until the running `snailc run --hot` session has taken every change saved so far and prints what came of the last one; it exits 1 after an error or a crash. `snailc hot reset` starts the program over in the same window, and `snailc hot save` and `snailc hot restore` keep and bring back its whole state.

```shell
snailc hot wait                  # after each save: Patched, Error or Paused
snailc hot save                  # a checkpoint, named 1; or snailc hot save boss
snailc hot restore               # back to the checkpoint, under the newest code
snailc hot reset                 # start over: globals and main's variables at their starting values
snailc hot resume                # go on after a crash without a fix
snailc hot loop                  # start every change from a checkpoint, until snailc hot loop off
snailc hot status                # the session's last lines again
snailc hot shot frame.png        # a picture of the game's next frame
snailc hot send "press Space"    # input the game reads as the player's: "hold Right 30", "click 400 300"
```

Run in the session above, `save`, `restore` and `reset` answered:

```text
      Saved  1: 2 values and 0 blocks, 0.0 MB
   Restored  1
      Reset  the program started over in its window
```

Each command finds the session as `snailc run` finds a program: the current project, or a target named after the command. A checkpoint lasts as long as the program's process. In a `lib/engine` game, `snailc hot loop` also plays the input since the checkpoint again, so a change is seen in the same moment of play.

> tip: This is how an AI agent builds a game in a window that never closes: save, `snailc hot wait`, `snailc hot shot`, look, repeat. `snailc guide hot` is its full guide (see [Print the guides for AI agents](#snailc-guide)).

## Make your own loop hot
id: hot-point
ask: hot_point | hot reload without lib/game | hot reload a server | hot reload a console program | keep a value through a reset | hot_message | close files on reset
tags: hot_point, hot_message, hot_reply, @keep, @on_reset, hot, reset, loop
see: hot-reload, hot-commands, attributes-list
level: advanced

`hot_point()` is where a hot build takes the changes saved while it runs; call it once per pass of your own loop. In any other build it does nothing. `lib/game`'s `win.frame()` and `lib/engine`'s `app.frame()` call it for you.

```snail
@keep
var high_score = 0              # a reset leaves it as it is

@on_reset
fn close_files()                # a reset calls this first
    print("closing the save file")

fn main()
    var turn = 0
    while turn < 300
        hot_point()             # a hot build takes saved changes here; elsewhere nothing
        let message = hot_message()
        if message == "turn": hot_reply("turn {turn}")    # answers: snailc hot send turn
        turn += 1
        high_score = max(high_score, turn)
    print("{turn} turns, high score {high_score}")
```

- `hot_message()` gives the oldest message `snailc hot send` sent that no call took yet, or `""`, and `hot_reply(text)` answers it; `snailc hot send` prints the answer, or reports an error when it starts with `error `.
- `@keep` on a global or a struct keeps its value through `snailc hot reset` and a checkpoint coming back, as `lib/game` keeps its open window.
- `@on_reset` on a function taking nothing runs first in a reset, to close what the old state opened: files, databases, threads.

## Print the guides for AI agents
id: snailc-guide
ask: snailc guide | guide for ai agents | claude code skill for snail | teach an ai snail | agents.md | llm instructions for snail | copilot instructions
tags: snailc, guide, ai, agent, claude, skills, AGENTS.md, game, hot
see: snailc-setup, new-project, library-api, hot-commands
level: intermediate

`snailc guide` prints a guide to writing Snail made for AI agents: one program with most of the syntax, then the traps where a guess costs a compile. `snailc guide game` covers games with `lib/game`, and `snailc guide hot` changing a running program.

```shell
snailc guide            # the language
snailc guide game       # games: lib/game and lib/math
snailc guide hot        # snailc run --hot and snailc hot
```

```text
# Writing Snail

Snail reads like Python and runs like C: `snailc` turns the whole program into C and builds it
with clang. There is no garbage collector; lists and allocations are freed explicitly or live
until the program ends. This guide matches the `snailc` that printed it (`snailc guide`). For
games run `snailc guide game`, and for changing a running game `snailc guide hot`.
```

The guides are built into `snailc`, so they always match the compiler you have. [`snailc setup`](#snailc-setup) installs the same three as Claude Code skills in `~/.claude/skills` (`snail`, `snail-game`, `snail-hot`), and [`snailc init`](#new-project) puts an `AGENTS.md` in each new project that points other agents to them. Any other name ends with `snailc guide: no guide named 'nope'; usage: snailc guide [language | game | hot]`.

## Find names declared twice
id: duplicate-names
ask: duplicate names | name clash | declared twice | namespace collision | check a library for clashes | snailc names | is declared twice error
tags: snailc, names, uses, duplicate, clash, namespace, private, library
see: check-use-lines, private-names, namespaces, make-library
level: advanced

Every public top-level name shares one namespace, so two files declaring the same name clash once a program loads both. `snailc names <library folder> [programs...]` finds such clashes before they happen: across every file of the library, and between each program and the library.

```shell
snailc names garden game        # the library in garden/, the program in game/
```

```text
garden\tools.snail:2:1: function 'rake' is also the function at garden\beds.snail:4:1
game\main.snail:3:1: type 'Shed' is also the type at garden\tools.snail:5:1
```

Here no program loads `beds.snail` and `tools.snail` together yet, so nothing fails to compile, but the first that does will. It exits 1 on a clash and prints `every global name is declared once` otherwise. Enum members may share names, and `private` declarations never clash; marking a file's helpers `private` is the usual fix.

`snailc uses` is its partner: it lists the `use` lines each file should add or remove (see [Check use lines](#check-use-lines)).

> gotcha: Give `names` the library's folder, not its name: for a folder that does not exist it checks nothing and still says `every global name is declared once`.

## Understand the build lines and quiet them
id: build-output
ask: build output | quiet build | hide compiler output | snailc -q | build timing | what does fresh mean | compiling lines | verbose build
tags: snailc, -q, --quiet, Checking, Compiling, Running, Fresh, Built, Serving, stderr, timing
see: run-program, build-executable, debug-vs-release, snailc-commands
level: intermediate

`snailc build`, `run` and `serve` report each step and its time on standard error, so the lines never mix with the program's own output. `-q` (or `--quiet`) turns them off; errors are still reported.

```shell
snailc run           # a first build
snailc run           # nothing changed
snailc run -q        # only the program's output
```

```text
   Checking  hello: 1 files
  Compiling  debug: runtime header, 2 of 2 parts, linked
    Running  hello
Hello from hello!
      Fresh  hello: nothing changed
    Running  hello
Hello from hello!
Hello from hello!
```

- **Checking** names the program and how many files it read, **Compiling** the configuration and how much was compiled again: a debug build compiles only the parts whose C changed.
- **Fresh** means nothing changed, so the program starts at once. A release build whose C is unchanged says `nothing changed in the C` and is done in milliseconds.
- **Built** names the executable a `build` wrote; **Running** and **Serving** start the program.
- On a terminal the step names are colored; `NO_COLOR` turns colors off.

## Fix errors automatically
id: check-fix
ask: fix errors automatically | auto fix | snailc check --fix | quick fix | apply suggested fixes | fix let to var | fix a typo in a name | autocorrect code
tags: snailc, check, --fix, fix, quick fix, typo, var, ref, editor
see: check-errors, compile-error-messages, language-server
level: basic

When an error says exactly what to write, it carries that edit as a fix, shown on a `= fix:` line. `snailc check --fix` applies the first error's fix, checks again, and repeats until the program checks or an error has no fix. The editor offers the same fixes as quick fixes (Ctrl+.).

```snail error
fn main()
    let count = 3
    count += 1
    let shells = 2
    print(shels + count)
```

```shell
snailc check --fix main.snail
```

```text
      Fixed  main.snail: write 'var' for 'let' at 2:5
      Fixed  main.snail: write 'shells' for 'shels' at 5:11
ok
```

The fixes are the edits a person would make without thinking: `var` for a `let` that is changed, `ref` before a loop item or an argument that is changed, `let _ = ` before a call whose `T?` is dropped, and the name meant for a misspelled one. Anything that needs a decision stays an error for you to read.
