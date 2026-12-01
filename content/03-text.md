---
id: text
label: Strings & printing
order: 3
blurb: Print and format output, and make, slice, search and change text.
icon: text
---

## Print to the console
id: print-text
ask: print to the console | print | print text | output a message | print a variable | console.log | println | printf | echo | System.out.println | display output
tags: print, output, console, stdout, println, printf
see: print-values, print-no-newline, string-interpolation, format-numbers, print-to-stderr

`print` writes one line to standard output: a string, with `{value}` slots filled in, or one or more values with a space between them.

```snail
fn main()
    let name = "Shelly"
    let shells = 3
    print("hello from the garden")
    print("{name} has {shells} shells")
    print(name, shells, 2.5, true)       # several values, spaced
    print(shells)
```

`print` ends the line; [write](#print-no-newline) does not. Both flush after every call, so output appears at once.

## Print several values at once
id: print-values
ask: print several values | print multiple variables | print(a, b) | print two things at once | print with spaces between | console.log multiple arguments | print a tuple | print a struct | debug print a value
tags: print, write, values, tuple, struct, enum, spaces, debug
see: print-text, struct-print, display-method, print-array

`print(a, b, c)` prints its values with a space between them and ends the line, like Python's `print`. Numbers, text, bools, enums, structs and tuples all print; a struct shows its name and its fields.

```snail
enum Mood: u8
    Sleepy
    Hungry

struct Snail
    name: str
    mood: Mood
    speed: f64

fn main()
    let name = "Shelly"
    print(name, 3, 2.5, true, Hungry)
    print(Snail("Turbo", Sleepy, 0.03))
    print(("moss", 3))
    write("no line break:", 42)
    print("")
```

`print(a, b)` is the same as `print("{a} {b}")`; use the string form when you want other separators or [widths](#format-numbers).

> gotcha: A list or array does not print whole: `print(xs)` is an error (`cannot print a [..]int`), and a list field inside a struct shows only its length, `items: [2 items]`. Loop over it, as in [print an array](#print-array). An optional `T?` prints through its value: `{port ?? 0}`.

## Print without a newline: write
id: print-no-newline
ask: print without a newline | print on the same line | no line break | write | stay on the same line | print end="" | printf without newline | process.stdout.write
tags: write, print, newline, same line, stdout
see: print-text, print-array, flush-output

`write` prints exactly like `print` but does not end the line, so several calls build up one line. `print("")` ends it.

```snail
fn main()
    write("progress: ")
    for step in 0..5
        write("@")
    print(" done")
    write("no line break here, ")
    write("so this joins it\n")
    write("values too:", 1, 2)
    print("")
```

## Put values in a string
id: string-interpolation
ask: string interpolation | put a variable in a string | f-string | template string | insert a value into text | variable inside a string | ${} in a string | embed a variable in text | string format
tags: interpolation, print, format, braces, f-string, template
see: format-numbers, text-lifetime, literal-braces, format-string

Write `{expression}` inside any string literal: variables, fields, calls, arithmetic, even `?:`. The result is text you can print, pass to a function or keep in a `let`.

```snail
fn per_hour(cm: int, hours: int) -> int
    return cm / hours

fn main()
    let name = "Turbo"
    let cm = 120
    print("{name} crawled {cm} cm")
    print("that is {per_hour(cm, 4)} cm per hour, or {cm * 10} mm")
    print("{name.len} letters, fast: {cm > 100 ? "yes" : "no"}")
    let report = "{name}: {cm} cm"            # interpolated text is a value
    print(report, report.len)
    print("literal braces: {{name}}")
```

A string inside the braces is written plainly, quotes and all: `{cm > 100 ? "yes" : "no"}`.

> note: Interpolated text lasts until the end of the block that makes it. Inside that block it prints, passes and sits in a `let`; to return it or push it onto a list, make it a `[..]u8`. See [how long text lasts](#text-lifetime).

## Format numbers: width, decimals, zero padding, hex
id: format-numbers
ask: format numbers | decimal places | round to 2 decimals | printf format | zero pad a number | leading zeros | hex format | toFixed | format a float | number width | %.2f | %08x
tags: format, spec, decimals, precision, width, hex, zero, padding, printf, sign, exponent
see: align-columns, float-printing, print-binary, thousands-separator

A spec after a colon controls how a value prints: `{x:.2}` sets decimals, `{x:8}` a width, `{x:08}` zero padding, `{x:x}` hexadecimal and `{x:+}` always shows the sign.

```snail
fn main()
    let pi = 3.14159
    let n = 255
    print("default {pi}, two places {pi:.2}, none {pi:.0}")
    print("[{n:6}] [{n:-6}] [{n:06}] [{pi:8.2}]")
    print("hex {n:x} {n:X} {n:08X}, with a prefix 0x{n:x}")
    print("sign {n:+} {-n:+}, exponent {123456.0:e}, short {0.25:g}")
```

- `.N`: digits after the point. Without it a float prints the [shortest text](#float-printing) that reads back as its value; a `0`, `+` or space flag, or `e` or `g`, gives 3 digits.
- A number: the minimum width. `-` left-aligns, `0` pads with zeros, `+` always shows the sign.
- `x`, `X`: hexadecimal. `c`: the character with that code. `e`, `g`: exponent forms for floats.

> gotcha: There is no binary or octal kind, and no `#` flag: an unknown kind such as `{n:b}` just
> prints decimal. Write `0x{n:x}` for a prefix, and see [print in binary](#print-binary).

## Pad and line up text in columns
id: align-columns
ask: align columns | print a table | left align text | right align | fixed width columns | ljust rjust | format table output | tabular output | column width for strings
tags: align, pad, width, table, columns, left, right, enum
see: format-numbers, pad-string, print-array, string-length

Give each slot a width: `{x:10}` right-aligns in 10 characters, `{x:-10}` left-aligns. Numbers, text and enums all take widths, and the same widths on every row make columns.

```snail
enum Shell: u8
    Spiral
    Cone

struct Racer
    name: str
    shell: Shell
    laps: int
    minutes: f64

fn main()
    let racers = [
        Racer("Shelly", Spiral, 12, 341.5),
        Racer("Turbo", Cone, 9, 77.4),
        Racer("Gary", Spiral, 103, 1204.0),
    ]
    print("{"name":-8} {"shell":-7} {"laps":5} {"minutes":9}")
    for r in racers
        print("{r.name:-8} {r.shell:-7} {r.laps:5} {r.minutes:9.1}")
```

A header is a string literal in the slot, `{"name":-8}`, so it takes the same width as the values below it.

> gotcha: Widths count bytes, so a name with letters such as `é` comes out one column short.

## Make a string
id: define-string
ask: define a string | create a string | string variable | string type | str | declare text | string literal | text variable
tags: str, string, literal, let, var, text
see: string-length, escape-characters, empty-string, cstr-strings

A string literal in double quotes is a `str`: a pointer and a length to read-only bytes. Bind it with `let`, or with `var` to point the name at other text later.

```snail
fn main()
    let garden = "Moss Garden"
    var mood: str = "sleepy"
    print("{garden}: {mood}")
    mood = "hungry"
    print("{garden}: {mood}")
    var nothing: str
    print("a str that was never set is empty: {nothing.len}")
    var name: [..]u8 = "snail"         # a list of bytes you can change
    name[0] = 'S'
    print(str(name))
    name.free()
```

> gotcha: The bytes of a literal cannot be changed. `s[0] = 'S'` compiles, but crashes the program
> when `s` is a literal. Put the text in a `[..]u8`, as above, to change it.

## Get the length of a string
id: string-length
ask: string length | length of a string | count characters | how long is a string | size of a string | strlen | string.length | len()
tags: len, length, bytes, size, strlen
see: utf8-text, empty-string, define-string

`s.len` is the number of bytes in the string, an `i64`. For plain ASCII text that is the number of characters.

```snail
fn main()
    let name = "snail"
    let word = "café"
    print("{name} has {name.len} bytes")
    print("{word} has {word.len} bytes")
    print("the empty string has {"".len}")
```

> gotcha: `.len` counts bytes, not letters: `é` takes two bytes in UTF-8. See
> [count characters in UTF-8 text](#utf8-text).

## Escape characters
id: escape-characters
ask: escape characters | newline in a string | new line in text | tab character | escape quotes | backslash in a string | special characters | \n | escape sequence | print quotes
tags: escape, newline, tab, quote, backslash, braces, \n, \t
see: literal-braces, string-interpolation, multiline-text, char-codes

A backslash starts an escape: `\n` new line, `\t` tab, `\"` quote, `\\` backslash and `\{` a brace. Inside interpolated text, `{{` and `}}` also write braces.

```snail
fn main()
    print("line one\nline two")
    print("name\tspeed")
    print("she said \"slow down\"")
    print("one backslash: \\")
    print("braces: \{shell} and {{shell}}")
    let quote = '\''
    print("a single quote: {quote:c}")
```

The full set is `\n \t \r \0 \\ \" \' \{ \}`.

> gotcha: There are no `\x` or `\u` escapes (`unknown escape '\x'`). Type the character itself
> (source files are UTF-8), or print a code with `{code:c}`. A `\0` byte also ends the text when
> it is printed.

## Join two strings together
id: concatenate-strings
ask: concatenate strings | join two strings | string concatenation | add strings together | combine strings | append a string | concat | + operator on strings | strcat | string plus
tags: concatenate, concat, join, append, plus, "+", interpolation
see: string-plus, string-builder, join-strings, repeat-string

`a + b` joins two strings. Interpolation, `"{a}{b}"`, does the same and also takes numbers. The result lasts until the end of the block; to keep it longer, give it the type `[..]u8`.

```snail
fn main()
    let first = "slow"
    let second = "poke"
    let joined = first + second
    print(joined, joined.len)
    let name = first + " " + second + "!"
    print(name)
    let laps = 3
    print("{first}{second} ran {laps} laps")    # numbers go in braces
    var kept: [..]u8 = first + second           # a list of its own, to keep
    kept += " forever"
    print(str(kept))
    kept.free()
```

`+` joins two `str` values only, so a number goes in braces instead:

```snail error
fn main()
    let laps = 3
    print("laps: " + laps)
```

> tip: To add to text again and again, as in a loop, append to a `[..]u8` with `+=`: see
> [build a string piece by piece](#string-builder).

## The + operator on strings: what it makes and how long it lasts
id: string-plus
ask: + on strings | string plus operator | a + b strings | string + number | += on a string | concatenate in a loop | operator + cannot combine str and str | append to a str variable | return a + b
tags: plus, "+", "+=", concatenate, lifetime, str, [..]u8
level: intermediate
see: concatenate-strings, text-lifetime, string-builder, return-string

`a + b` on two `str` is the interpolated text `"{a}{b}"`: a `str` that lasts until the end of the block that makes it. Where a `[..]u8` is wanted, such as a function's return type, it is a new list you own instead.

```snail
fn shout(word: str) -> [..]u8
    return word + "!"                       # a new list, for the caller to free

fn main()
    let a = "moss"
    let b = "fern"
    print(a + b, (a + " & " + b).len)
    var loud = shout("lettuce")
    print(str(loud))
    loud.free()
    var trail: [..]u8                       # growing text lives in a list
    for i in 0..3
        trail += a + "{i} "
    print(str(trail))
    trail.free()
```

Text made inside a loop's pass is released when the pass ends, so it cannot be kept in a variable from outside the loop:

```snail error
fn main()
    var path = "garden"
    for step in ["shed", "pond"]
        path = path + "/" + step
    print(path)
```

> gotcha: `s += "x"` on a `str` variable is an error too, with the message `operator '+' cannot
> combine str and str`. A `str` does not grow; append to a `[..]u8` with `+=`.

## Build a string piece by piece
id: string-builder
ask: string builder | build a string | append to a string in a loop | StringBuilder | accumulate a string | string buffer | strings.Builder | add text to a string | StringBuffer | append text
tags: builder, append, "+=", list, u8, buffer, Text
see: concatenate-strings, join-strings, text-lifetime, copy-string

Append to a `[..]u8` list with `+=`: a `str`, interpolated text or a single byte. `str(out)` reads the list as text, and `out.free()` releases it.

```snail
fn main()
    var out: [..]u8
    defer out.free()
    for i in 1..4
        if i > 1: out += ", "
        out += "snail {i}"                 # formatted straight into the list
    out += '!'
    print(str(out), out.len)
    out.clear()                            # empty again, keeping the memory
    out += "again"
    print(str(out))
```

The list owns its bytes and grows as needed, so nothing is allocated behind your back: `clear()` keeps the buffer for reuse and `free()` releases it.

> gotcha: `str(out)` is a view of the list's bytes, valid until the list next grows or is freed.
> Print or copy it before adding more.

## Get part of a string
id: substring
ask: substring | slice a string | substr | get part of a string | first n characters | last n characters | string slice | cut a string | s[a..b] | mid
tags: slice, substring, substr, range, view
see: string-index, trim-string, starts-with, slice-array

`s[a..b]` is the text from byte `a` up to, but not including, byte `b`. It is a view into the same bytes, so slicing copies nothing.

```snail
fn main()
    let s = "lettuce leaf"
    print(s[0..7])
    print(s[8..s.len])
    print(s[3..5])
    let n = 4
    print("last {n}: {s[s.len - n..s.len]}")
```

> gotcha: Both ends are required: write `s[8..s.len]`, not `s[8..]`. They count bytes, and must stay
> within `0..s.len`.

## Compare strings
id: compare-strings
ask: compare strings | check if two strings are equal | string equality | strcmp | string equals | compare alphabetically | which string comes first | == on strings | compareTo | string less than
tags: compare, equal, "==", "!=", "<", strcmp, order, alphabetical
see: sort-strings, compare-ignore-case, string-switch, starts-with

`==` and `!=` compare two strings byte by byte, and `<`, `<=`, `>`, `>=` put them in byte order: capitals before lower case, and a word before a longer word it starts.

```snail
fn main()
    let a = "moss"
    print(a == "moss", a != "fern", a == "Moss")
    print("fern" < "moss", "mossy" < "moss", "Moss" < "moss")
    let first = "kale" < "basil" ? "kale" : "basil"
    print("first in the dictionary: {first}")
```

Since `<` works, a list of `str` [sorts](#sort-strings) with `.sort()`.

> tip: The base library's `use base/text` has `compare_ordinal(a, b)`, which gives -1, 0 or 1, and
> [case-blind comparisons](#compare-ignore-case) such as `equals_ignore_case`.

## Get the character at a position
id: string-index
ask: character at an index | get a character from a string | charAt | string index | nth character | first character | last character | s[i] | access a char in a string
tags: index, char, byte, u8, charAt
see: substring, loop-characters, char-codes

`s[i]` is the byte at position `i`, counting from 0. It is a `u8` number: print it with `{c:c}` to see the character, or slice `s[i..i + 1]` to get it as a one-letter `str`.

```snail
fn main()
    let s = "snail"
    print("first {s[0]:c}, last {s[s.len - 1]:c}")
    print("s[1] is the number {s[1]}")
    print("as text: {s[2..3]}")
    if s[0] == 's': print("it starts with s")
```

> gotcha: Keep `i` below `s.len` yourself: indexing a `str` past its end is not caught, even in a
> debug build, while indexing `s as []u8` is checked like any slice.

## Loop over the characters of a string
id: loop-characters
ask: loop through characters | iterate over a string | for each character | loop over a string | go through each letter | for char in string | iterate chars | string iteration | loop backwards over a string
tags: for, loop, chars, bytes, iterate, u8, reverse, step, where
see: string-index, utf8-text, char-classify, loop-backwards

`for c in s` visits each byte of a string as a `u8`, and `for i, c in s` adds its position. `reverse`, `step k` and `where cond` work as on any loop.

```snail
fn main()
    let s = "shell"
    for c in s
        write("[{c:c}]")
    print("")
    for i, c in s
        if c == 'l': print("an l at {i}")
    for c in s reverse: write("{c:c}")
    print("")
    for c in "a1b2c3" where '0' <= c <= '9': write("{c:c}")
    print("")
    for c in "abcdefg" step 2: write("{c:c}")
    print("")
```

> note: The loop gives bytes, not letters: text beyond ASCII yields its UTF-8 bytes one at a time.
> See [UTF-8 text](#utf8-text).

## Reverse a string
id: reverse-string
ask: reverse a string | reverse text | backwards string | flip a string | string reverse | reverse the characters | strrev | reversed string
tags: reverse, bytes, str, list
see: loop-characters, string-builder, palindrome, reverse-array

Walk the string with `for c in s reverse`, appending each byte to a `[..]u8`, and return the list. When you only need to print it, write the bytes as you go.

```snail
fn reverse(s: str) -> [..]u8
    var out: [..]u8
    for c in s reverse: out += c
    return out

fn main()
    var r = reverse("snail")
    print(str(r))
    r.free()
    for c in "stressed" reverse: write("{c:c}")     # just printing
    print("")
```

> gotcha: This reverses bytes. Letters beyond ASCII, such as `é`, take two or more bytes and come
> out scrambled.

## Make text upper or lower case
id: uppercase-lowercase
ask: uppercase a string | lowercase a string | to upper case | toUpperCase | toLowerCase | upper() lower() | convert case | make text uppercase | strtoupper | capital letters
tags: upper, lower, case, ascii, toupper, tolower, upper_ascii, lower_ascii
see: capitalize-word, compare-ignore-case, char-codes, string-builder

There is no built-in `upper` or `lower`. Copy the bytes into a `[..]u8`, moving `a` to `z` down by 32 (or `A` to `Z` up by 32), since `'a' - 'A'` is 32.

```snail
fn upper(s: str) -> [..]u8
    var out: [..]u8
    for c in s
        out += 'a' <= c <= 'z' ? (c - 32) as u8 : c
    return out

fn lower(s: str) -> [..]u8
    var out: [..]u8
    for c in s
        out += 'A' <= c <= 'Z' ? (c + 32) as u8 : c
    return out

fn main()
    var up = upper("Slow and Steady")
    var down = lower("Slow and Steady")
    print(str(up), "/", str(down))
    up.free()
    down.free()
```

> note: This changes ASCII letters only; `é` and other letters pass through unchanged. The base
> library's `use base/text` has `upper_ascii(c)` and `lower_ascii(c)` for single bytes.

## Capitalize the first letter
id: capitalize-word
ask: capitalize the first letter | title case | capitalize a word | ucfirst | capitalize each word | make the first letter uppercase | str.title | str.capitalize
tags: capitalize, title, upper, case, words, upper_ascii
see: uppercase-lowercase, split-whitespace, string-builder

Copy the text into a `[..]u8`, raising each byte that starts a word with `upper_ascii` from `base/text`. A byte starts a word when it comes first or follows a space.

```snail lib=base
use base/text

fn title(s: str) -> [..]u8
    var out: [..]u8
    var start = true
    for c in s
        out += start ? upper_ascii(c) : c
        start = c == ' '
    return out

fn main()
    var t = title("slow and steady wins")
    print(str(t))
    t.free()
    let name = "shelly"
    print("{upper_ascii(name[0]):c}{name[1..name.len]}")   # just the first letter
```

> note: `upper_ascii` changes `a` to `z` only, so a word starting with `é` keeps it.

## Split a string
id: split-string
ask: split a string | split by comma | string split | tokenize | explode a string | strtok | split on a delimiter | str.split | split into a list | split into an array
tags: split, separator, delimiter, comma, tokens, parts, split_char
see: split-lazy, split-whitespace, join-strings, trim-string

`for piece in text.split(',')` walks the pieces between the commas, each a view into the text. To keep them as a list, push each piece into a `[..]str`, or use base's `split_char`.

```snail
fn main()
    let text = "moss,fern,,clover"
    for piece in text.split(',')
        write("[{piece}]")
    print("")
    var parts: [..]str                       # views into text: nothing is copied
    for piece in text.split(','): parts.push(piece)
    print("{parts.len} parts, the last is {parts[parts.len - 1]}")
    parts.free()
```

Empty parts are kept, so two separators in a row give an empty string. With the base library, `split_char` returns the list in one call:

```snail lib=base
use base/text

fn main()
    let words = split_char("slow and steady", ' ')
    print(words.len, words[2])
```

To split on any run of spaces, see [split on whitespace](#split-whitespace).

## Split text in a for loop without allocating
id: split-lazy
ask: lazy split | split without allocating | iterate over split | for each part of a string | split in a loop | split iterator | text.split | split by a string | split on "::" | strings.Split
tags: split, lazy, iterator, for, separator, views, reverse, where
level: intermediate
see: split-string, split-whitespace, loop-characters, read-file-lines

`text.split(sep)` finds its pieces as the `for` loop runs, so nothing is allocated: each piece is a `str` viewing the original text. The separator is a byte such as `','` or a `str` such as `"::"`.

```snail
fn main()
    let path = "garden::shed::pots"
    for i, part in path.split("::")
        print(i, part)
    for field in "a,,b,".split(',')            # empty pieces are kept
        write("[{field}]")
    print("")
    for part in "x,y,z".split(',') reverse
        write(part)
    print("")
    var long = 0
    for word in "slow,and,steady".split(',') where word.len > 3
        long += 1
    print("{long} long words")
```

An index counts pieces, and `where` skips some. `reverse` works with a byte separator and with `split()`, not with a `str` separator. An empty separator stops the program with its line.

> gotcha: `split` exists only as a loop's sequence, so `let parts = text.split(',')` is an error:
> `split finds its pieces as a for loop runs`. Push the pieces into a `[..]str` to keep them, as in
> [split a string](#split-string).

## Split on spaces and whitespace
id: split-whitespace
ask: split on whitespace | split by spaces | split into words | str.split() | split on multiple spaces | words in a line | tokenize by whitespace | strings.Fields | split on tabs and newlines
tags: split, whitespace, words, spaces, tabs, fields
see: split-lazy, count-words, split-string, string-to-number

`text.split()` with no separator splits at runs of spaces, tabs and line breaks, and never gives an empty piece, like Python's `str.split()`.

```snail
fn main()
    let line = "  3 lettuce\t 12   kale \n"
    for word in line.split()
        write("[{word}]")
    print("")
    var total: i64 = 0
    for word in "4 8  15 16".split()
        total += parse_int(word)
    print("total {total}")
    for word in "a  b".split(' '): write("[{word}]")      # one space: empty pieces
    print("")
```

## Join a list of strings with a separator
id: join-strings
ask: join strings | join a list with commas | join an array into a string | implode | string join | combine a list into a string | ", ".join | Array.join | join with a separator
tags: join, separator, list, comma, seq, "+="
see: split-string, string-builder, print-array, seq-queries

Append each part to a `[..]u8` with `+=`, putting the separator before every part but the first. With the base library, `.join(", ")` from `base/seq` does it in one call.

```snail
fn join_with(parts: []str, sep: str) -> [..]u8
    var out: [..]u8
    for i, p in parts
        if i > 0: out += sep
        out += p
    return out

fn main()
    var line = join_with(["moss", "fern", "clover"], ", ")
    print(str(line))
    line.free()
```

Arrays and lists both pass as a `[]str`. `base/seq` adds `join` to every list, array and sequence of `str`:

```snail lib=base
use base/seq

fn main()
    var names: [..]str
    names.push("Shelly")
    names.push("Turbo")
    var line = names.join(" & ")
    print(str(line))
    line.free()
```

> gotcha: `join` is a built-in (it waits for a thread), so a function of your own cannot be called
> `join`. A method may: that is how `base/seq` has one.

## Trim spaces from a string
id: trim-string
ask: trim whitespace | strip spaces | remove leading spaces | remove trailing whitespace | trim a string | strip() | trimStart trimEnd | lstrip rstrip | remove newline from end
tags: trim, strip, whitespace, spaces, slice, is_space
see: substring, split-whitespace, empty-string

The base library's `trim(s)` drops spaces, tabs and line breaks from both ends. It returns a slice of the original text, so nothing is copied.

```snail lib=base
use base/text

fn main()
    print("[{trim("   lettuce\t \n")}]")
    print("[{trim("   ")}]")
```

To trim one end only, move a position past the spaces and slice:

```snail
fn is_space(c: u8) -> bool
    return c == ' ' or c == '\t' or c == '\n' or c == '\r'

fn trim_start(s: str) -> str
    var a = 0
    while a < s.len and is_space(s[a]): a += 1
    return s[a..s.len]

fn trim_end(s: str) -> str
    var b = s.len
    while b > 0 and is_space(s[b - 1]): b -= 1
    return s[0..b]

fn main()
    let s = "  lettuce  "
    print("[{trim_start(s)}] [{trim_end(s)}]")
```

> gotcha: With `use base/text`, base already has `is_space` and `trim`, and a public function of
> your own with the same name is an error (`'is_space' is declared twice`). Drop your copy, or
> mark it `private fn`, which keeps it to its file.

## Check how a string starts or ends
id: starts-with
ask: starts with | ends with | check a prefix | check a suffix | startsWith | endsWith | hasPrefix | check the file extension | string begins with
tags: prefix, suffix, starts_with, ends_with, slice, compare
see: substring, contains-substring, compare-strings

Slice off the right number of bytes and compare: `s[0..p.len] == p` for a prefix, `s[s.len - p.len..s.len] == p` for a suffix. Check the length first.

```snail
fn starts_with(s: str, prefix: str) -> bool
    return s.len >= prefix.len and s[0..prefix.len] == prefix

fn ends_with(s: str, suffix: str) -> bool
    return s.len >= suffix.len and s[s.len - suffix.len..s.len] == suffix

fn main()
    let file = "garden_map.txt"
    print(starts_with(file, "garden"), starts_with(file, "map"))
    print(ends_with(file, ".txt"), ends_with(file, ".png"))
```

> tip: The base library's `use base/text` defines `starts_with` and `ends_with` with these names, so
> drop your own copies when you use it. `ends_with_ignore_case(file, ".PNG")` ignores case.

## Find text in a string
id: contains-substring
ask: check if a string contains | find a substring | indexOf | string contains | search in a string | position of a word | strstr | includes | in operator on a string | find a character in a string
tags: contains, find, index_of, search, substring, position, index_of_text, contains_text, in
since: 0.1.4
see: starts-with, replace-text, count-occurrences

`piece in s` is whether the text holds a piece, and `c in s` whether it holds a byte, which makes `c in " \t\n"` a quick test for a set of characters.

```snail
fn main()
    let s = "the snail ate the lettuce"
    print("snail" in s, "carrot" in s, "carrot" not in s, 'z' in s)
    var vowels = 0
    for c in s
        if c in "aeiou": vowels += 1
    print("vowels: {vowels}")
```

For the position, slide a window along the text and compare each slice `s[i..i + w.len]` with the word. The first match gives its position; -1 means it is not there.

```snail
fn find(s: str, word: str) -> i64
    var i: i64 = 0
    while i + word.len <= s.len
        if s[i..i + word.len] == word: return i
        i += 1
    return -1

fn main()
    let s = "the snail ate the lettuce"
    print(find(s, "snail"), find(s, "lettuce"), find(s, "carrot"))
    print("has ate: {find(s, "ate") >= 0}")
```

The base library has these ready-made: `index_of_text`, `contains_text`, `last_index_of_text`, `contains_ignore_case`, and `index_of(s, c)` for a single byte.

```snail lib=base
use base/text

fn main()
    let s = "slow and steady"
    print(index_of_text(s, "and"), contains_text(s, "fast"), index_of(s, 'y'))
    print(last_index_of_text("a-b-c", "-"), contains_ignore_case(s, "STEADY"))
```

## Replace text in a string
id: replace-text
ask: replace text in a string | string replace | replace all | substitute a word | replace a character | str.replace | replaceAll | find and replace | remove characters from a string
tags: replace, substitute, replace_text, replace_char, builder
see: contains-substring, string-builder, split-string

Build a new `[..]u8`: copy the bytes across, and wherever the old text starts, append the new text instead and skip past the old.

```snail
fn replace(s: str, from: str, to: str) -> [..]u8
    var out: [..]u8
    var i: i64 = 0
    while i < s.len
        if i + from.len <= s.len and s[i..i + from.len] == from
            out += to
            i += from.len
        else
            out += s[i]
            i += 1
    return out

fn main()
    var a = replace("slow and slow and slow", "slow", "fast")
    var b = replace("a-b-c", "-", "")
    print(str(a), str(b))
    a.free()
    b.free()
```

> gotcha: `from` must not be empty, or this loop never moves forward.

With the base library, `replace_text` does the same, and `replace_char` swaps one byte for another:

```snail lib=base
use base/text

fn main()
    print(replace_text("moss, moss, fern", "moss", "clover"))
    print(replace_char("2026-12-01", '-', '/'))
```

## Convert a string to a number
id: string-to-number
ask: convert a string to a number | string to int | parse an integer | atoi | parseInt | parse a float | string to double | read a number from text | int() | hex string to number
tags: parse_int, parse_float, parse_hex, convert, atoi, number
see: parse-int-checked, number-to-string, read-number-input, validate-input

`parse_int(s)` reads an integer (an `i64`), `parse_float(s)` a float and `parse_hex(s)` hexadecimal. Each reads as far as it can, skipping leading spaces for `parse_int`, and gives 0 when there are no digits.

```snail
fn main()
    print(parse_int("42") + 1)
    print(parse_int("  -17 snails"))
    print(parse_float("2.5e3"), parse_float("0.1"))
    print(parse_hex("ff"), parse_hex("0x1F"))
    print(parse_int("lettuce"), parse_int("0"))
```

> gotcha: `parse_int("lettuce")` is 0, the same as `parse_int("0")`, and overflow is not detected.
> When bad input matters, use a parser that can say no: see [parse a number safely](#parse-int-checked).

## Parse a number safely
id: parse-int-checked
ask: parse an int safely | tryParse | check if a string is a number | parse a number with errors | Integer.parseInt exception | strconv.Atoi error | validate a number string | is numeric | int.TryParse | parse int or default
tags: parse_int, optional, "T?", validate, number, tryparse, or, checked_mul
level: intermediate
see: string-to-number, optional-values, validate-input, char-classify

`parse_int` gives 0 for text that is not a number, so write a parser that returns an `i64?`: the value, or `null` when the text is not a whole number. The caller picks a fallback with `or`.

```snail
fn to_int(s: str) -> i64?
    if s.len == 0 or s == "-": return null
    var n: i64 = 0
    for i, c in s
        if i == 0 and c == '-': continue
        if not ('0' <= c <= '9'): return null
        let (times, ok) = checked_mul(n, 10)
        let (next, fits) = checked_add(times, (c - '0') as i64)
        if not ok or not fits: return null       # too many digits
        n = next
    return s[0] == '-' ? -n : n

fn main()
    for s in ["12", "-7", "12a", "", "99999999999999999999"]
        let n = to_int(s) or -1
        print("{s:-22} -> {n}")
    let laps = to_int("40") or 0
    print(laps + 2)
```

`to_int(s) or return`, `or continue` and `== null` work as on any [optional value](#optional-values).

## Convert a number to a string
id: number-to-string
ask: convert a number to a string | int to string | itoa | toString | str(n) | number to text | float to string | integer to str | String.valueOf
tags: interpolation, format, buffer, convert, tostring, itoa, "[..]u8"
see: format-string, string-to-number, text-lifetime, format-numbers

Interpolate it: `"{n}"` is the number as text, a `str` that lasts until the end of the block. Any spec works, as in `"{x:.2}"`. Give it the type `[..]u8` to keep it longer, or `format` it into a buffer you own.

```snail
fn main()
    let n = 1234
    let text = "{n}"
    print("'{text}' has {text.len} digits, the first is {text[0]:c}")
    let price = "{3.5:.2}"
    print("price: {price}")
    var kept: [..]u8 = "{n * 2}"             # a list of its own, freed by you
    print(str(kept))
    kept.free()
    var buf: [32]u8
    let fixed = format(&buf, "{n:08}")       # into a buffer you own
    print(fixed)
```

> gotcha: The `str` from `"{n}"` cannot be returned or pushed onto a list: it would outlive its
> block. Use a `[..]u8` there, as in [return a string](#return-string).

## Store formatted text in a variable
id: format-string
ask: sprintf | format a string into a variable | String.format | save formatted text | store an f-string | snprintf | format to a string | build a message string | format into a buffer | an interpolated string can only be printed
tags: format, sprintf, snprintf, buffer, interpolation, variable
see: string-interpolation, text-lifetime, number-to-string, return-string

Interpolated text is a value: `let line = "{name} finished {laps} laps"` keeps it for the rest of the block. `format(&buf, "...")` writes the same text into a byte buffer you own, like C's `snprintf`, and returns the part written as a `str`.

```snail
fn main()
    let name = "Turbo"
    let laps = 7
    let line = "{name} finished {laps} laps in {12.5:.1} min"
    print(line)
    print("that is {line.len} bytes")
    var buf: [64]u8
    let same = format(&buf, "{name}: {laps}")
    print(same)
    var small: [8]u8
    let cut = format(&small, "{name} the snail")
    print("cut to fit: \"{cut}\"")
```

With `format`, text that does not fit is cut off, and the buffer always ends with a zero byte, so `text.ptr as cstr` hands it to C. The text lives as long as the buffer, and nothing is allocated.

> tip: To hand formatted text back from a function, return it as a `[..]u8`: see
> [return a string](#return-string).

## Keep a copy of a string
id: copy-string
ask: copy a string | duplicate a string | strdup | clone a string | keep a copy of text | string copy | save text from a buffer | deep copy a string
tags: copy, keep, strdup, clone, list, view, "+="
see: text-lifetime, bytes-to-string, string-builder, read-input

A `str` is only a view of bytes stored somewhere else. To keep text whose buffer will be reused, such as a `format` result or a line from `read_line`, append it to a `[..]u8` of its own.

```snail
fn main()
    var buf: [32]u8
    var lap = 1
    let view = format(&buf, "lap {lap}")
    var kept: [..]u8
    kept += view                           # copies the bytes
    lap = 2
    format(&buf, "lap {lap}")              # writes over buf, and so over view
    print("view: {view}, copy: {str(kept)}")
    kept.free()
```

`var kept: [..]u8 = "{view}"` copies in one line too. A plain `str` cannot be assigned to a `[..]u8` (`expected [..]u8, found str`): interpolate it or append it.

> tip: The base library's `use base/mem` has `keep(s)`, which copies text into memory that is never
> freed, with a zero byte after it.

## How long interpolated text lasts
id: text-lifetime
ask: interpolated string lifetime | cannot be returned | interpolated text lasts until the end of the block | string disappears | why can't I return a string | keep a formatted string | store strings in a list | push a string onto a list | dangling string
tags: lifetime, str, "[..]u8", interpolation, block, scratch, free
level: intermediate
see: return-string, string-builder, copy-string, string-plus

Interpolated text such as `"lap {n}"`, and `a + b`, is a `str` that lasts until the end of the block that makes it. Inside that block it prints, passes and sits in a `let`. To return it, push it or keep it longer, give it the type `[..]u8`: it becomes a new list you own and free.

```snail
fn main()
    var names: [..][..]u8                  # a list of texts that last
    for i in 0..3
        let label = "snail {i}"            # a str until this pass ends
        print(label)
        names.push("racer {i}")            # a [..]u8 is wanted: a new list
    print(str(names[0]), str(names[2]))
    for ref n in names: n.free()
    names.free()
```

Each pass of a loop is a block of its own, and its text is released when the pass ends, so a loop that makes text on every pass reuses the same memory. The compiler rejects the uses that would keep the text longer:

```snail error
fn main()
    var names: [..]str
    for i in 0..3
        names.push("snail {i}")
    print(names.len)
```

- A plain literal such as `"low"` lasts for the whole program, so it can be returned or pushed as a `str`.
- `str(list)` views a list's bytes until the list grows or is freed.
- A `str` you are given views memory you do not own: copy it before keeping it in a global.

## Return a string built in a function
id: return-string
ask: return a string from a function | return formatted text | function that builds a string | return an f-string | return interpolated text | return a new string | toString function | return a string with a number in it
tags: return, "[..]u8", str, interpolation, free, function
see: text-lifetime, string-builder, string-plus, display-method

Give the function the return type `[..]u8` and return the interpolated text: it becomes a new list holding the text, which the caller reads with `str(...)` and frees. A plain literal can be returned as a `str`.

```snail
fn label(n: int) -> [..]u8
    return "snail {n}"

fn mood(hunger: int) -> str
    return hunger > 5 ? "hungry" : "fine"   # literals last for the whole program

fn main()
    var a = label(7)
    defer a.free()
    print(str(a), a.len)
    print(mood(9), mood(1))
```

Returning the text as a `str` is an error, and the message says what to write:

```snail error
fn label(n: int) -> str
    return "snail {n}"

fn main()
    print(label(7))
```

## Print curly braces
id: literal-braces
ask: print curly braces | literal brace in a string | escape { in a string | braces in an f-string | print json braces | {{ and }} | escape curly brackets | print a set with braces
tags: braces, "{", "}", escape, interpolation, json
see: escape-characters, string-interpolation, json-write

`{` starts interpolation in every string, so write a literal brace as `\{` or `{{`. A closing brace on its own prints as it is; `\}` and `}}` work too.

```snail
fn main()
    let name = "Shelly"
    print("\{\"name\": \"{name}\"}")
    print("{{name}} is written {name}")
    print("set = \{1, 2, 3}")
```

> tip: To write real JSON, the base library's `base/json` turns a struct into text: see
> [write JSON](#json-write).

## Pad a string to a width
id: pad-string
ask: pad a string | pad left with spaces | left pad | padStart | padEnd | rjust ljust | fixed width text | str.pad | pad_left | right pad a string
tags: pad_left, pad_right, pad, width, align, spaces
see: align-columns, format-numbers, thousands-separator

To pad text you keep, base/text's `pad_left(s, width)` and `pad_right(s, width)` add spaces up to `width` bytes. When you only print it, a width in the slot does the same: `{s:8}` right-aligns and `{s:-8}` left-aligns.

```snail lib=base
use base/text

fn main()
    let id = pad_left("42", 6)
    print("[{id}] [{pad_right("moss", 6)}] [{pad_left("toolong", 3)}]")
    print("[{"42":6}] [{"moss":-6}]")           # in print, a width does it
    let n = 7
    print("[{n:03}]")                             # zero padding for numbers
```

Text longer than the width comes back unchanged.

## Format a number with thousands separators
id: thousands-separator
ask: thousands separator | format a number with commas | 1,000,000 | digit grouping | toLocaleString | number with commas | add commas to a number | group digits
tags: thousands, commas, format, number, group, base/text
see: format-numbers, number-to-string, pad-string

base/text's `thousands(n)` writes an integer with a comma between groups of three digits, the same in every locale.

```snail lib=base
use base/text

fn main()
    print(thousands(1234567), thousands(-9876543210), thousands(999))
    let snails: i64 = 8100000000
    print("[{thousands(snails):16}]")              # it is text, so widths work
```

For another separator, such as a space or a dot, append the digits to a `[..]u8` yourself:

```snail
fn grouped(n: i64, sep: u8) -> [..]u8
    let digits = "{n}"
    var out: [..]u8
    for i, c in digits
        if i > 0 and (digits.len - i) % 3 == 0: out += sep
        out += c
    return out

fn main()
    var a = grouped(1234567, '.')
    print(str(a))
    a.free()
```

## Compare strings ignoring case
id: compare-ignore-case
ask: compare ignoring case | case insensitive compare | equalsIgnoreCase | strcasecmp | case insensitive equals | casefold | stricmp | case insensitive contains | case insensitive sort
tags: equals_ignore_case, compare_ignore_case, contains_ignore_case, sort_ignore_case, case, insensitive
see: compare-strings, uppercase-lowercase, sort-strings

base/text's `equals_ignore_case(a, b)` compares two strings with ASCII letters folded, and `compare_ignore_case(a, b)` gives -1, 0 or 1 for ordering. `contains_ignore_case` and `ends_with_ignore_case` search the same way.

```snail lib=base
use base/text
use base/sort

fn main()
    print(equals_ignore_case("Moss", "MOSS"), equals_ignore_case("moss", "fern"))
    print(compare_ignore_case("fern", "Moss"), compare_ordinal("fern", "Moss"))
    print(contains_ignore_case("Snail Race", "RACE"), ends_with_ignore_case("photo.PNG", ".png"))
    var names: [..]str
    for n in ["moss", "Fern", "basil"]: names.push(n)
    sort_ignore_case(&names)
    print(names[0], names[1], names[2])
```

> note: Only ASCII letters fold: `É` and `é` still differ.

## Read bytes as a string
id: bytes-to-string
ask: bytes to string | convert a byte array to a string | []u8 to str | char array to string | buffer to string | decode bytes | String(bytes) | byte slice as text | str(bytes)
tags: str, bytes, u8, convert, buffer, array, slice
since: 0.1.4
see: copy-string, string-builder, read-file, cstr-strings

`str(bytes)` reads a `[]u8` slice, a `[..]u8` list or a `[N]u8` array as text without copying, and `text as []u8` goes the other way. The text is a view, valid as long as the bytes are.

```snail
fn main()
    var tag: [4]u8
    tag[0] = 'S'
    tag[1] = 'N'
    tag[2] = 'A'
    tag[3] = 'L'
    print(str(tag))                          # a [N]u8
    var list: [..]u8 = "lettuce"
    print(str(list), str(list[0..3]))        # a list, and a slice of it
    list.free()
    let bytes = "moss" as []u8
    print(bytes.len, bytes[0])
```

> gotcha: An array that a call gives, such as a digest, must be kept in a `let` before `str()` reads
> it, since the text would outlive it.

## Character codes
id: char-codes
ask: character code | ascii value of a char | ord | chr | char to int | int to char | fromCharCode | charCodeAt | character literal | ascii code
tags: char, ascii, code, ord, chr, u8, c, character
see: string-index, uppercase-lowercase, char-classify, char-literal

A character literal such as `'A'` is just its number, 65, so you can do arithmetic with it. `{c:c}` prints a number as its character.

```snail
fn main()
    let a = 'A'
    print("'A' is {a}, and {a + 2} is {a + 2:c}")
    print("'0' is {'0'}, so '7' - '0' = {'7' - '0'}")
    for c in "Hi!"
        write("{c} ")
    print("")
    let next: u8 = 'a' + 1
    print("after a comes {next:c}")
```

> gotcha: `'é'` is 233, its Unicode code point, which is neither one byte nor the two UTF-8 bytes
> that `"é"` holds. See [UTF-8 text](#utf8-text).

## Count characters in UTF-8 text
id: utf8-text
ask: unicode string | utf-8 text | count unicode characters | non ascii characters | emoji in a string | accented letters | multibyte characters | rune | code points
tags: utf8, unicode, bytes, emoji, characters, len
level: intermediate
see: string-length, char-codes, loop-characters

Text is stored as UTF-8: ASCII takes one byte and other characters two to four, so `.len` and `s[i]` work on bytes. The first byte of each character says how long it is.

```snail
fn char_len(lead: u8) -> int
    if lead < 0x80: return 1      # 0xxxxxxx: plain ASCII
    if lead < 0xE0: return 2      # 110xxxxx
    if lead < 0xF0: return 3      # 1110xxxx
    return 4                      # 11110xxx

fn main()
    let s = "café 🐌"
    var count = 0
    var i = 0
    while i < s.len
        let n = char_len(s[i])
        write("[{s[i..i + n]}]")
        i += n
        count += 1
    print("")
    print("{count} characters in {s.len} bytes")
```

> tip: To only count characters, count the bytes that do not start with the bits `10`:
> `for c in s where c & 0xC0 != 0x80: count += 1`.

## Count the words in a string
id: count-words
ask: count words | word count | number of words in a string | count words in a sentence | wc | how many words | count tokens
tags: words, count, split, space, whitespace
see: split-whitespace, hash-map, char-classify

`text.split()` gives the words between runs of whitespace, so counting the passes of the loop counts the words.

```snail
fn count_words(s: str) -> int
    var count = 0
    for word in s.split(): count += 1
    return count

fn main()
    print(count_words("slow and steady wins the race"))
    print(count_words("   lots   of    space  "))
    print(count_words(""))
```

To count how often each word appears, see [hash map](#hash-map).

## Check for a palindrome
id: palindrome
ask: check for a palindrome | is it a palindrome | palindrome string | reads the same backwards | palindrome check | detect a palindrome
tags: palindrome, reverse, compare, two pointers
see: reverse-string, string-index, uppercase-lowercase

Compare bytes from both ends, moving toward the middle. If every pair matches, the text is a palindrome.

```snail
fn is_palindrome(s: str) -> bool
    var a = 0
    var b = s.len - 1
    while a < b
        if s[a] != s[b]: return false
        a += 1
        b -= 1
    return true

fn main()
    for word in ["racecar", "snail", "level", "noon", ""]
        print("\"{word}\" {is_palindrome(word)}")
```

> tip: For sentences such as "Step on no pets!", skip bytes that are not letters and compare in
> lower case.

## Choose by a string value
id: string-switch
ask: switch on a string | match a string | switch case on a string | string switch statement | compare a string against many values | case statement on text | when string | match several strings in one case
tags: match, switch, string, case, else, str
see: match-statement, match-multiple, compare-strings, hash-map

`match` works on strings: each arm names one or more texts, as in `"quit", "q":`, and `else` catches the rest. As an expression it gives a value.

```snail
fn price(item: str) -> int
    return match item
        "lettuce": 3
        "kale", "chard": 5
        else: -1

fn main()
    for cmd in ["go", "q", "dance"]
        match cmd
            "go": print("crawl")
            "quit", "q": print("halt")
            else: print("unknown command {cmd}")
    print("kale costs {price("kale")}, carrot {price("carrot")}")
    let word = "garden"
    match word[0]
        'a'..'m' + 1: print("{word} is in the first half of the alphabet")
        else: print("{word} is in the second half")
```

The labels must be known while compiling: string literals or string constants. They are tested in turn, so for hundreds of keys a [hash map](#hash-map) is faster. A single byte, `word[0]`, matches like any number, ranges included.

## Text over several lines
id: multiline-text
ask: multiline string | multi line text | string over several lines | heredoc | triple quotes | text block | raw string | long string literal | print several lines
tags: multiline, newline, heredoc, lines, const, embed
see: escape-characters, line-continuation, embed-file

A string literal must end on the line it starts. Put `\n` inside one string for several lines, or keep the lines in a constant array and print each one.

```snail
const Poem = [
    "The snail went up the wall,",
    "the wall was tall,",
    "the snail was small.",
]

fn main()
    print("line one\nline two\nline three")
    print("")
    for line in Poem
        print(line)
```

```snail error
fn main()
    print("first line
second line")
```

> tip: For a long text, keep it in a file and build it into the program with
> [embed](#embed-file).

## C strings: cstr
id: cstr-strings
ask: c string | cstr | char pointer | null terminated string | convert cstr to str | pass a string to c | const char* | zero terminated text | str(c)
tags: cstr, c, strlen, ptr, extern, char*
level: intermediate
see: call-c-function, c-bindings, format-string, define-string

`cstr` is C's zero-terminated `char*`. A string literal can be a `cstr`, a `cstr` passes wherever a `str` is expected, and `str(c)` turns it into a `str`, measured with `strlen`.

```snail
extern fn strlen(s: cstr) -> u64

fn main()
    let c: cstr = "hello from C"
    print(c)
    print("strlen says {strlen(c)}")
    let s = str(c)
    print("as a str: {s.len} bytes, starting {s[0..5]}")
    let rings = 7
    print(strlen("shell {rings}"))          # interpolated text passes as a cstr
```

Interpolated text ends with a zero byte, so it passes straight to a `cstr` parameter.

> gotcha: `s.ptr as cstr` is safe only when a zero byte follows the text. Literals, interpolated
> text and `format` results have one; a slice from the middle of a string usually does not.

## Custom printing with @display
id: display-method
ask: custom print for a struct | toString | __str__ | print a struct my way | display trait | override print | string representation of an object | @display | print my own type
tags: "@display", display, tostring, struct, print, attribute
level: intermediate
see: struct-print, define-struct, struct-methods, enum-to-string

A struct prints its fields by itself, `Point(x: 1, y: 2)`. For another look, mark a method that takes no arguments and returns `str` with `@display`: `print`, `write`, `format` and `{value}` then show the type through it.

```snail
struct Point
    x: int
    y: int

    @display
    fn text() -> str
        return format(next_buffer(), "({x}, {y})")

# A few buffers taken in turn, so several values can print in one line.
var buffers: [8][32]u8
var next = 0

fn next_buffer() -> *[32]u8
    next = (next + 1) % 8
    return &buffers[next]

fn main()
    let a = Point(1, 2)
    print("from {a} to {Point(3, 4)}")
    print(a)
```

> gotcha: The method must return a `str`, and interpolated text made inside it cannot be returned,
> as it would outlive the call. Format into memory that lasts, as above; one shared buffer goes
> wrong when two values print in one line.

A method that picks among literals needs no buffer: `return self < 0 ? "freezing" : "mild"` on a `type Celsius = i32`. It works on enums and distinct types too.

## Print an array or list
id: print-array
ask: print an array | print a list | display array contents | print all elements | console.log an array | print a vector | show list items | array to string
tags: print, array, list, write, loop, separator, generic
see: loop-array, join-strings, print-values, print-no-newline

`print` cannot take a whole array or list. Loop over it with `write`, putting a separator before every item but the first; a type parameter makes one helper for every item type.

```snail
fn show[T](xs: []T)
    write("[")
    for i, x in xs
        if i > 0: write(", ")
        write(x)
    print("]")

fn main()
    show([3, 5, 1, 4])
    var laps: [..]f64
    laps.push(12.5)
    laps.push(9.0)
    show(laps)
    show(["moss", "fern"])
    let grid = [[1, 2], [3, 4]]
    for row in grid: show(row)
```

```snail error
fn main()
    let speeds = [3, 5, 1]
    print("{speeds}")
```

## Check if a string is empty
id: empty-string
ask: check if a string is empty | empty string | string is blank | isEmpty | null or empty string | len == 0 | string has no text | is the string empty
tags: empty, len, blank, null
see: string-length, trim-string, define-string

A string is empty when its `.len` is 0; `s == ""` says the same. A `str` that was never set starts out empty.

```snail
fn describe(s: str)
    if s.len == 0
        print("(empty)")
    else
        print("\"{s}\"")

fn main()
    var name: str
    describe(name)
    describe("")
    describe("Shelly")
    print(name == "", "x" == "")
```

> tip: For text that holds only spaces, [trim](#trim-string) it first and then test the length.

## Repeat a string
id: repeat-string
ask: repeat a string | repeat text n times | string multiply | "-" * 20 | str_repeat | string.repeat | print a line of dashes | duplicate a string n times
tags: repeat, multiply, loop, builder, "+="
see: string-builder, concatenate-strings, print-no-newline

Append the text to a `[..]u8` that many times. If you only need to print it, `write` it that many times.

```snail
fn repeat(s: str, times: int) -> [..]u8
    var out: [..]u8
    for i in 0..times: out += s
    return out

fn main()
    var a = repeat("ab", 3)
    var line = repeat("-", 20)
    print(str(a))
    print(str(line))
    a.free()
    line.free()
    for i in 0..5: write("@")
    print("")
```

> gotcha: `"-" * 20` is an error: `operator '*' cannot combine str and integer constant`.

## Sort strings
id: sort-strings
ask: sort strings | sort alphabetically | sort a list of names | alphabetical order | sort words | sort case insensitive | sort by length | sorted strings
tags: sort, alphabetical, strings, compare, order, sort_ignore_case
see: sort-list, compare-strings, compare-ignore-case, sort-descending

`.sort()` on a list or array of `str` puts them in byte order, as `<` compares them, so capitals come before lower case. Pass a comparison for any other order.

```snail
fn main()
    var names = ["moss", "Fern", "clover", "basil"]
    names.sort()
    print(names[0], names[1], names[2], names[3])
    names.sort(|a, b| a.len < b.len)
    print(names[0], names[1], names[2], names[3])
    names.sort(|a, b| a > b)                   # reverse order
    print(names[0], names[1], names[2], names[3])
```

The sort is stable, so names of the same length keep their order. To ignore case, the base library's `compare_ignore_case` helps, or `sort_ignore_case(&names)` from `base/sort` for a `[..]str`:

```snail lib=base
use base/text

fn main()
    var names = ["moss", "Fern", "clover", "Basil"]
    names.sort(|a, b| compare_ignore_case(a, b) < 0)
    print(names[0], names[1], names[2], names[3])
```

## Print a number in binary
id: print-binary
ask: print in binary | binary representation | format as binary | bin() | toString(2) | show the bits | number to binary string | %b
tags: binary, bits, format, shift, base 2
see: format-numbers, bitwise-operators

There is no binary format spec, so print the bits yourself, from the highest down: `n >> i & 1` is bit `i`.

```snail
fn print_bits(n: u64, width: int)
    for i in 0..width reverse
        write("{n >> i & 1}")
    print("")

fn main()
    print_bits(5, 8)
    print_bits(255, 8)
    print_bits(0xA5, 8)
```

> gotcha: `{n:b}` is not an error, but it prints decimal, as any unknown kind does.

## Check what kind of character it is
id: char-classify
ask: check if a character is a digit | isdigit | is it a letter | isalpha | is whitespace | character type | isalnum | check if a char is a number | is uppercase
tags: digit, letter, char, isdigit, isalpha, ascii, classify, is_digit, match, range
see: char-codes, chained-comparisons, loop-characters, validate-input

Characters are numbers, so test their range: `'0' <= c <= '9'` is a digit, and `'a' <= c <= 'z'` a lower-case letter. A `match` with ranges sorts many bytes at once.

```snail
fn is_letter(c: u8) -> bool
    return 'a' <= c <= 'z' or 'A' <= c <= 'Z'

fn main()
    var letters = 0
    var digits = 0
    var other = 0
    for c in "Snail #7 is 42 cm!"
        match c
            'a'..'z' + 1, 'A'..'Z' + 1: letters += 1
            '0'..'9' + 1: digits += 1
            else: other += 1
    print("{letters} letters, {digits} digits, {other} other")
    print(is_letter('q'), is_letter('7'))
```

A range in a `match` excludes its end, so `'0'..'9' + 1` includes `'9'`.

> tip: The base library's `use base/text` has `is_digit`, `is_ascii_letter`, `is_hex_digit` and
> `is_space`. These test ASCII only.
