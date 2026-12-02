# Writing Snoogle entries

Snoogle answers "how do I ..." questions about Snail with a short explanation and a block of code
that really works. Every entry lives in a markdown file in `content/`, one file per category, and
`node tools/build.mjs` compiles and runs every Snail block with `snailc` before anything reaches the
site. The output you see on the site is the program's real output.

## A content file

```
---
id: strings
label: Strings & text
order: 3
blurb: Making, slicing, searching and changing text.
---

## Reverse a string
id: reverse-string
ask: reverse a string | reverse text | backwards string | flip a string | string reverse
tags: reverse, bytes, str
see: loop-characters, string-builder

Walk the string with `for c in s reverse`, appending each byte to a `[..]u8`, and return the list.

```snail
fn reverse(s: str) -> [..]u8
    var out: [..]u8
    for c in s reverse: out += c
    return out

fn main()
    var r = reverse("snail")
    print(str(r))
    r.free()
```

> gotcha: This reverses bytes. Letters beyond ASCII, such as `é`, take two or more bytes and come
> out scrambled.
```

- The front matter names the category. `order` sets its place in the topic list.
- `## Title` starts an entry. The metadata lines follow it directly, up to the first blank line.

**A topic in several files.** When a topic's file gets long, make it a folder instead:
`content/19-examples/topic.md` holds the front matter (and may hold entries too), and every other
`.md` file in the folder holds entries only, with no front matter. The files are read in name
order, so `01-games.md`, `02-text.md` keep their entries in the order you want. Moving entries
between files of one topic changes nothing on the site.

| Key | Required | What it holds |
|---|---|---|
| `id` | yes | Lowercase words joined by dashes, unique across all files. Pages live at `/e/<id>`. |
| `ask` | yes | Phrases people type, separated by `\|`. See below. |
| `tags` | no | Comma-separated words that should find this entry: builtin and keyword names, synonyms. |
| `see` | no | Comma-separated ids of related entries, in any file. |
| `level` | no | `basic` (default), `intermediate` or `advanced`. |
| `since` | no | The first snailc version the code needs, such as `0.1.4`. The site shows "new in 0.1.4" while that is the release it was built with, "needs 0.1.7" for a version newer than it, and nothing once a newer release is out, so the badges stay true without edits. |

After the metadata, the body is made of:

- **Paragraphs.** The first one is the summary shown in search results, so it must answer the
  question by itself, in one or two sentences.
- **Code fences**, see below.
- **Callouts**: `> tip: ...`, `> gotcha: ...` (a pitfall) or `> note: ...`. Continue a callout on
  following lines that start with `> `.
- **Lists**: lines starting with `- `.
- **Sections**: `### Heading` splits a long entry into parts, each with its own anchor
  (`/e/new-project#a-game-window`). Use them when an entry answers one question in a few distinct
  cases, such as a plain program and a game window.

Inline markup: `` `code` ``, `**bold**`, `*emphasis*`, `[text](#entry-id)` for a link to another
entry, `[text](https://...)` for an outside link.

**Tooltips.** `[text]{tooltip}` underlines `text` and shows the tooltip on hover, focus or a tap,
for a short aside that would interrupt the sentence: what `libs = ["game"]` does, where a file
goes. `[text](#entry-id "tooltip")` is a link with a tooltip. A tooltip may hold inline markup
but no `}`; keep it to one or two sentences. The site also explains on its own every chip ("runs",
"compiles", "new in"), a `--lib` in a "Run with" line, and every builtin and keyword in code.

## Code fences

The first word after the backticks is the language: `snail`, `toml`, `shell` or `text`. Only `snail`
blocks are run. Attributes follow the language:

| Fence | What the build does | What the site shows |
|---|---|---|
| ` ```snail ` | `snailc run`; must exit 0 with nothing on stderr | the output |
| ` ```snail args="Ada \"two words\"" ` | runs with these command-line arguments | the output and the command |
| ` ```snail stdin="3\n4" ` | feeds this text to standard input | the output and the input |
| ` ```snail lib=base ` | mounts the `base` library (`--lib base`) | the output and the command |
| ` ```snail lib=game,base ` | mounts several libraries | the output and the command |
| ` ```snail panics ` | must stop with a `panic:` (bounds check, `assert`, `panic`) | the panic message |
| ` ```snail error ` | must fail to compile | the compiler's message |
| ` ```snail exit=3 ` | must exit with this code | the output and the code |
| ` ```snail check ` | `snailc check` only, for programs that must not run here | a "checked" badge |
| ` ```snail test ` | `snailc test`; the block needs a `test "..."` block and no `fn main()`; must pass | the test summary and the command |
| ` ```snail test exit=1 ` | `snailc test`, where a test must fail | snailc's `FAIL` lines |
| ` ```snail norun ` | nothing: a fragment that is not a whole program | the code only |
| ` ```snail file=geometry.snail ` | part of a program in several files, see below | the file name |

The build runs `snailc` with `-q`, so its build steps never mix with a program's output. It sets
`SNAIL_GAME_FRAMES=30`, so a `lib=game` program runs 30 frames without a screen and its frame loop
ends by itself: print something after the loop to show it ran.

A runnable block is a whole program with `fn main()`. Keep `norun` for the rare fragment that cannot
be a program (and say so in a comment); a reader learns more from a complete program they can paste.

**Programs in several files.** Give every block of the program a `file=` name. All the `file=`
blocks of one entry form one folder: `main.snail` is run, or the folder when a `file=snail.toml`
block exists. Put `args`, `stdin`, `lib`, `panics` or `error` on any one of the blocks. The output
appears after the last file.

## How to write a good entry

- **Answer first.** The summary is the answer. No "In this entry we will...".
- **Short.** One idea per entry; a 5 to 20 line program. If you need to explain three things, write
  three entries and link them with `see`.
- **Real.** Only claim what the Snail docs say or what you checked by running code. When you are not
  sure whether something works, write a probe program and run it with `snailc run`.
- **Deterministic output.** No timings, addresses, random numbers without a fixed seed, or paths.
  The build rejects output containing a local path.
- **Fun but clear.** Names from the garden (snails, shells, lettuce, races) are welcome; clarity
  comes first.
- **Gotchas earn their place.** Snail differs from other languages in places people trip on: `int`
  is 32 bits, a loop's item is a copy, interpolated text is a `str` only until the end of its
  block, there is no `if` expression. Say so where it matters, and show the compiler's message
  with an `error` block when that teaches it best. When the language removes a gotcha, remove it
  here too: the build fails an `error` block that starts compiling, which is the signal.

### Ask phrases

Ask phrases drive the autocomplete and most of the ranking. Write 4 to 10 per entry:

- Write them the way people type, without the "how do I": `reverse a string`, `make an array`,
  `loop through a list`. Snoogle adds "how do I" itself.
- Include the words people bring from other languages: `dictionary`, `hashmap`, `class`, `switch`,
  `import`, `null`, `try catch`, `printf`, `vector`.
- Include the Snail names: `[..]T`, `push`, `parse_int`, `@display`, `T?`, `Map[K, V]`.

`node tools/test-search.mjs` searches for every ask phrase and warns when one does not find its
own entry on the first page of results. That usually means another entry answers the same words:
make the two entries' phrases say what tells them apart.

## Builtin examples

`content/reference/examples.md` holds one program per builtin, which its quick-reference card and
the [Builtins A to Z](/builtins) page show:

````
## atomic_swap                     the builtin, or "## sin, cos, tan" for one program serving several
One optional sentence saying what to notice.

```snail                          one runnable block; args=, stdin=, lib=, panics, check, exit= work
fn main()
    var turn = 1
    let before = atomic_swap(&turn, 2)
    print("was {before}, now {turn}")
```
````

The build runs them like every other program, warns about a builtin card without an example, and
writes them to `public/data/builtins.json`, which the site loads the first time a card needs one.
`node tools/build.mjs --only content/reference/examples.md` checks just these.

## Building

```
node tools/build.mjs --only content/03-text.md      # verify one file or topic folder; writes nothing
node tools/build.mjs                                # verify everything and write public/
node tools/serve.mjs                                # http://localhost:4321
```

Results are cached in `.cache/snippets` by the code's hash and the compiler's version, so only
changed programs run again. `--fresh` ignores the cache.

To check entries against a snailc built from source, before it is released, pass it with
`--snailc path/to/snailc.exe` (or set `SNOOGLE_SNAILC`), and name it for the site with
`--snailc-label "snailc 0.1.3+9585264"`. Mark entries that need it with `since:`.
