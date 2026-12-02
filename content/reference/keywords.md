# Keyword cards for Snoogle's quick-reference panel. "## name", then syntax / desc / entry.

## let
syntax: let name = value
desc: Declares a name whose value never changes. Its type comes from the value.
entry: define-variable

## var
syntax: var name: Type = value
desc: Declares a variable that can be assigned again. Without a value it starts zeroed.
entry: define-variable

## const
syntax: const Name = value
desc: A value known at compile time, folded wherever it is used; it can size an array.
entry: define-constant

## fn
syntax: fn name(a: int, b: str = "x") -> int
desc: Declares a function or a method. Parameters may have defaults; `-> T` gives the result type.
entry: define-function

## struct
syntax: struct Name
desc: Declares a type that bundles named fields, with optional defaults and methods.
entry: define-struct

## enum
syntax: enum Name: u8
desc: Declares a type with a fixed list of named members, numbered from 0 unless given values.
entry: define-enum

## union
syntax: union Name
desc: Declares a type whose fields share one storage, as large as its largest field.
entry: union

## packed
syntax: packed Name: u16
desc: Declares a type that stores several small fields in the bits of one integer.
entry: packed-type

## type
syntax: type Name = Base
desc: Declares a distinct type with the representation of `Base` and its own methods.
entry: distinct-type

## extend
syntax: extend Type / extend seq[T] / extend []T
desc: Adds methods to a type declared elsewhere; `extend seq[T]` and `extend []T` add methods every sequence or slice has.
entry: extend-type

## static
syntax: static fn name() -> T
desc: Marks a method that belongs to the type rather than to one value: `Point.origin`.
entry: static-methods

## extern
syntax: extern fn name(x: int) -> int
desc: Declares something that C provides: a function, type, constant or header (`extern include`).
entry: call-c-function

## use
syntax: use folder/file / use game
desc: Loads another file of the program or of a mounted library, once however many files name it; `use game` loads a whole library.
entry: import-files

## init
syntax: init
desc: A block that runs once at startup, before `main`, typically to fill tables.
entry: init-blocks

## if
syntax: if cond / elif cond / else
desc: Runs a block when a condition holds. Conditions accept bools, integers and pointers.
entry: if-else

## elif
syntax: elif cond
desc: Another condition tried when the previous `if` or `elif` was false.
entry: if-else

## else
syntax: else
desc: The block that runs when no `if`/`elif` condition held, or the default arm of a `match`.
entry: if-else

## match
syntax: match value
desc: Chooses an arm by an integer, enum or `str` value, with `a, b:` and ranges `0..10:` as labels; also an expression: `let h = match kind`.
entry: match-statement

## for
syntax: for i, x in items reverse / step 2 / where cond
desc: Loops over a range, an array, slice or list (with an optional index), an enum's members, a `str`'s bytes, `text.split(',')`, a generator or the set bits of an integer.
entry: for-range

## in
syntax: for x in items / i in bits
desc: Names what a `for` loop walks over; as an operator, `i in bits` tests whether bit `i` is set.
entry: for-range

## while
syntax: while cond
desc: Repeats a block as long as the condition holds.
entry: while-loop

## loop
syntax: loop
desc: Repeats a block forever, until a `break` or `return`.
entry: infinite-loop

## break
syntax: break
desc: Leaves the innermost loop at once.
entry: break-continue

## continue
syntax: continue
desc: Skips to the next turn of the innermost loop.
entry: break-continue

## return
syntax: return value
desc: Leaves the function, giving back a value (or several: `return q, r`).
entry: return-value

## defer
syntax: defer stmt
desc: Runs a statement or block however the current block is left; later defers run first.
entry: defer

## with
syntax: with name = value
desc: Opens a block and calls `value.end()` however the block is left.
entry: with-block

## and
syntax: a and b
desc: True when both sides are; the right side is only evaluated when the left is true.
entry: logical-operators

## or
syntax: a or b / f() or fallback / f() or return
desc: True when either side is. After a `T?` it takes the value or the fallback, or runs `return`, `break`, `continue` or `panic(...)` when there is none.
entry: logical-operators

## not
syntax: not a
desc: Flips a condition. `not x == 6` means `not (x == 6)`.
entry: logical-operators

## true
syntax: true
desc: The `bool` value true.
entry: define-bool

## false
syntax: false
desc: The `bool` value false.
entry: define-bool

## null
syntax: null
desc: A pointer (or function value) that points to nothing, and the "no value" of a `T?`.
entry: null-pointer

## undefined
syntax: var buf: [4096]u8 = undefined
desc: Skips the zeroing a variable would get; its contents are unspecified until written.
entry: default-values

## self
syntax: self
desc: Inside a method, the value the method was called on. Fields can be used without it.
entry: struct-methods

## ref
syntax: fn bump(ref x: int) / bump(ref count) / for ref x in xs
desc: Passes a variable by reference, so the function can change the caller's variable; `for ref` changes the stored items, not copies.
entry: ref-parameters

## as
syntax: value as Type
desc: Converts a value to another type: `n as f64`, `i as Color`, `bytes as str`.
entry: convert-types

## new
syntax: new T
desc: Allocates one zeroed `T` on the heap, with field defaults applied, and returns a pointer.
entry: new-alloc

## str
syntax: let s: str = "text"
desc: Text: a pointer and a length in bytes. Slices with `s[a..b]`, compares with `==` and `<`, joins with `+`.
entry: define-string

## int
syntax: let n: int = 5
desc: A 32-bit signed integer, the type of an integer constant that fits.
entry: define-integer

## bool
syntax: let ok: bool = true
desc: `true` or `false`.
entry: define-bool

## f64
syntax: let x: f64 = 1.5
desc: A 64-bit float, the type of a float constant on its own.
entry: define-float

## private
syntax: private fn helper()
desc: A top-level declaration seen only in its own file, so two files may each have a `helper` without a clash.
entry: private-names

## test
syntax: test "adds two numbers"
desc: A top-level block of asserts that only `snailc test` runs, each test in a process of its own.
entry: test-blocks

## fuzz
syntax: fuzz "reads any bytes"
desc: A test given `data: []u8` that must survive any input; `snailc fuzz` runs it under libFuzzer.
entry: fuzz-test

## yield
syntax: yield value
desc: Gives the next item of a generator, a function returning `seq[T]`; the loop over it is written out in place.
entry: generators

## seq
syntax: fn evens() -> seq[int]
desc: A sequence: a generator's result, or a parameter that takes a generator, an array, a list or a `str`.
entry: generators

## is
syntax: if T is int / if T is struct
desc: Tests a type parameter in generic code at compile time, by type or by kind (`struct`, `enum`, `integer`, `list`, `optional`...).
entry: type-tests

## step
syntax: for i in 0..n step 2
desc: Makes a `for` loop take every k-th item or number.
entry: loop-step

## reverse
syntax: for x in items reverse
desc: Makes a `for` loop walk from the last item or number to the first.
entry: loop-backwards

## where
syntax: for x in items where x > 0
desc: Makes a `for` loop skip the items for which the condition is false.
entry: loop-where

## ??
syntax: a ?? b
desc: The first of two pointers that is not null, or a `T?`'s value with `b` as the fallback.
entry: optional-or

## retain
syntax: list.retain(|x| x.hp > 0)
desc: Keeps the items for which the function is true, in order, and drops the rest in one pass.
entry: list-retain
area: Lists

## swap_remove
syntax: list.swap_remove(i)
desc: Removes item `i` in constant time by moving the last item into its place; the order changes.
entry: swap-remove
area: Lists

## fields
syntax: for f in fields(T)
desc: Writes a loop's body out once per field of a struct at compile time: `f.name`, `x.(f)`, `f.tag("json")`.
entry: fields-loop
area: Generics

## main
area: Where a program starts
syntax: fn main(args: []str) -> int
desc: Every program starts in `fn main()`. It may take `args: []str`, the command-line arguments after the program's name, and may return the exit code with `-> int`.
entry: main-function

## args
area: Where a program starts
syntax: fn main(args: []str)
desc: Declare `args` on `main` to get the command-line arguments after the program's name: `args[0]` is the first and `args.len` counts them. Prefer it to the builtins `arg(i)` and `arg_count()`, which count the program's own path as `arg(0)`.
entry: command-line-args
