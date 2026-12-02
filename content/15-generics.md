---
id: generic-code
label: Generics & sequences
order: 8
blurb: Generic functions and structs, type tests, loops over a struct's fields, generators and LINQ-style queries.
icon: generic
---

## Generic structs
id: generic-struct
ask: generic struct | generic class | template class | struct with a type parameter | Pair<A, B> | Box<T> | generic container | struct Stack[T] | parameterized type
tags: generic, struct, [T], template, type parameter, static, Queue
see: generics, custom-data-structure, generic-methods, generic-operators, priority-queue

Give a struct type parameters in brackets, `struct Pair[A, B]`, and use them as types in its fields and methods. `Pair[int, str]` names one instance, and a literal works the type arguments out from its values.

```snail
struct Pair[A, B]
    first: A
    second: B

struct Range[T]
    lo: T
    hi: T

    fn has(x: T) -> bool
        return lo <= x and x < hi

    fn width() -> T
        return hi - lo

    fn shifted(by: T) -> Range
        return Range(lo + by, hi + by)

    static fn around(mid: T, half: T) -> Range
        return Range(mid - half, mid + half)

fn main()
    let p = Pair(1, "one")
    let q: Pair[f32, bool] = Pair(0.5, true)
    print(p, q)
    let r = Range(2, 5)
    print(r.has(3), r.has(5), r.width, r.shifted(10))
    let f = Range[f64].around(1.0, 0.25)
    print(f, f.has(1.1))
```

Inside its methods, `Range` alone is the instance being compiled, here `Range[int]` or `Range[f64]`. A static method is called on an instance: `Range[f64].around(...)`. Each instance is its own struct type, compiled as if written by hand.

A zeroed variable of a generic struct is ready, as any struct is. base/queue's `Queue[T]` needs no setup:

```snail lib=base
use base/queue

struct Order
    id: int
    what: str

fn main()
    var q: Queue[Order]
    q.push(Order(1, "lettuce"))
    q.push(Order(2, "clover"))
    q.push(Order(3, "moss"))
    print(q.len, q.peek().what)
    while q.len > 0
        let o = q.pop()
        print("serve", o.id, o.what)
    q.free()
```

> gotcha: The bare name, `var r: Range`, is an error ("'Range' is generic: give its type arguments, as in Range[int]"), and so is `extend Range`: a generic struct's methods go in its declaration. A field may point to its own instance, `next: *Node[T]`.

## Give type arguments yourself
id: explicit-type-arguments
ask: explicit type arguments | specify the generic type | call a generic function with a type | turbofish | parse[int] | generic return type only | cannot tell what type | template argument
tags: generic, type argument, [T], infer, inference
see: generics, type-tests, generic-methods, type-vs-value-params

Write the types in brackets at the call, `parse[int]("42")`, when the arguments do not tell what `T` is, as for a type used only in the result. A variable with a type works too: `let n: int = parse("7")`.

```snail
fn parse[T](text: str) -> T
    if T is int: return parse_int(text)
    if T is f64: return parse_float(text)
    if T is bool: return text == "true"
    return text

fn zeroed[T]() -> T
    var v: T
    return v

fn largest[T](xs: []T) -> T
    var best = xs[0]
    for x in xs
        if x > best: best = x
    return best

fn main()
    print(parse[int]("42") + 1, parse[f64]("2.5") * 2.0, parse[bool]("true"), parse[str]("moss"))
    let n: int = parse("7")
    print(n, zeroed[int](), zeroed[f64](), zeroed[str]().len)
    print(largest[i64]([3, 1, 4]))
```

A given type also decides over constants: `largest[i64]` makes an `i64` instance where `largest([3, 1, 4])` would make an `int` one. With nothing to go on, the call is an error that says what to write:

```snail error
fn parse[T](text: str) -> T
    if T is int: return parse_int(text)
    return text

fn main()
    let n = parse("42")
    print(n)
```

Type arguments come before compile-time values in the same brackets: `scaled[f64, 2](0.25)` (see [type-vs-value-params](#type-vs-value-params)).

## What a type parameter needs
id: generic-constraints
ask: generic constraint | where T : IComparable | trait bound | type parameter requirements | interface constraint | T must have less than | concepts | generic needs an operator | no operator for T
tags: generic, constraint, operator, method, duck typing, instance
see: generics, operator-overloading, interfaces, generic-struct

Nothing is declared: a type argument must simply support what the body does with it, as with C++ templates. Give the type the operator or method the body uses, and an instance for a type that lacks one is an error naming the instance and the call.

```snail
struct Snail
    name: str
    speed: int

    fn sound() -> str
        return "slurp"

struct Beetle
    name: str
    legs: int

    fn sound() -> str
        return "click"

fn <(a: Snail, b: Snail) -> bool
    return a.speed < b.speed

fn fastest[T](xs: []T) -> T
    var best = xs[0]
    for x in xs
        if best < x: best = x
    return best

fn greet[T](c: T)
    print("{c.name} says {c.sound}")

fn main()
    print(fastest([Snail("Gus", 3), Snail("Zip", 9), Snail("Pip", 5)]).name)
    greet(Snail("Gus", 3))
    greet(Beetle("Bo", 6))
```

`fastest` works for any type with a `<`, and `greet` for any type with a `name` and a `sound`. A type without them fails in its own instance:

```snail error
struct Rock
    weight: int

fn greet[T](c: T)
    print("{c.sound}")

fn main()
    greet(Rock(3))
```

A generic struct's methods are checked only for the instances that call them, so a `Stack[Enemy]` compiles even though its `total()` would need a `+` for `Enemy`, until something calls `total()`.

## Branch on the type: T is int
id: type-tests
ask: check the type of T | if T is int | type switch | typeof in a generic | specialize a generic | instanceof | is type | compile time type check | static if
tags: generic, is, T is, struct, specialize, compile-time
see: kind-tests, generics, fields-loop, function-overloading, save-any-struct

`if T is int` tests a type parameter at compile time. Each instance keeps only the branch that applies, and the other branches are not even checked, so one generic function can hold code for numbers, text and structs side by side. `T is struct` matches any struct.

```snail
struct Vec
    x: int
    y: int

struct Snail
    name: str
    at: Vec
    fast: bool

fn to_text[T](ref out: [..]u8, x: T)
    if T is str
        out += "\"{x}\""
        return
    if T is struct
        out += "\{"
        for f in fields(T)
            if f.index > 0: out += ", "
            out += "{f.name}: "
            to_text(ref out, x.(f))
        out += "}"
        return
    out += "{x}"

fn main()
    var out: [..]u8
    to_text(ref out, Snail("Gus", Vec(1, 2), true))
    print(str(out))
    out.clear()
    to_text(ref out, 42)
    print(str(out))
    out.free()
```

An `if` decided at compile time that returns ends its block for that instance, so the last line is only for the types that are neither text nor a struct. The function calls itself for each field, making `to_text[str]`, `to_text[Vec]` and so on. `\{` writes a literal brace.

## Test what kind of type T is
id: kind-tests
ask: is T an enum | is T a list | is T an integer type | kind of a type | is T optional | is T a pointer | reflection on type kind | generic for any integer type | is T an array
tags: generic, is, enum, integer, float, list, slice, array, optional, pointer, tuple
see: type-tests, fields-loop, generics, free-memory
since: 0.1.4

`T is enum`, `integer`, `float`, `list`, `slice`, `array`, `optional`, `pointer` and `tuple` test the kind of a type, as `T is struct` does. With `fields(T)` they let one function treat every field by its kind, such as freeing each list a struct holds.

```snail
enum Mood: u8
    Calm
    Hungry

struct Snail
    name: str
    speed: int
    mood: Mood
    trail: [..]int
    shell: f64
    friend: *Snail
    nick: str?

fn kind_of[U](v: U) -> str
    if U is str: return "text"
    if U is enum: return "enum"
    if U is integer: return "integer"
    if U is float: return "float"
    if U is list: return "list"
    if U is pointer: return "pointer"
    if U is optional: return "optional"
    return "other"

fn free_one[U](ref v: U)
    if U is list: v.free()

fn free_lists[T](ref x: T)
    for f in fields(T)
        free_one(ref x.(f))

fn main()
    var s = Snail(name: "Gus", speed: 3)
    s.trail.push(1)
    s.trail.push(2)
    for f in fields(Snail)
        print(f.name, kind_of(s.(f)))
    free_lists(ref s)
    print("trail after free:", s.trail.len)
```

`integer` matches every integer type and distinct types over one; `T is int` still names one type. A kind word is read as a kind only where no type of that name is declared. A helper such as `fn first[U](xs: []U)` takes a list's item type when you need it.

## Loop over a struct's fields
id: fields-loop
ask: loop over struct fields | iterate the fields of an object | reflection | field names | get a field by name | struct field tags | attributes on fields | serialize any struct | fields(T)
tags: fields, reflection, tag, @json, @skip, compile-time, f.name, x.(f), f.index
see: save-any-struct, diff-structs, type-tests, struct-print, json-write

`for f in fields(T)` writes its body out once per field of the struct `T`, at compile time. In each copy `f.name` is the field's name, `f.index` its place, `x.(f)` the field itself with its own type, and `f.has("skip")` and `f.tag("json")` read tags written after the field.

```snail
struct Snail
    name: str @json("snail_name")
    speed: int
    shell: f64 @skip
    alive: bool

fn describe[T](x: T)
    for f in fields(T)
        if f.has("skip"): continue
        print("{f.index} {f.name} = {x.(f)}  json: {f.tag("json")}")

fn bump_speed[T](ref x: T)
    for f in fields(T)
        if f.name == "speed": x.(f) += 1

fn same[T](a: T, b: T) -> bool
    for f in fields(T)
        if a.(f) != b.(f): return false
    return true

fn main()
    var s = Snail("Gus", 3, 1.5, true)
    describe(s)
    bump_speed(ref s)
    print(s.speed, same(s, s), same(s, Snail("Zip", 4, 1.5, true)))
```

`if f.name == "speed": x.(f) += 1` is decided at compile time and checked only in the copy for `speed`, so the `+=` never meets the text field. `f.tag("json")` is `""` on a field without that tag. Any attribute on a field that is not one of the compiler's is a tag, there for code like this to read; base/json reads `@json` and `@skip` this way.

## Save and load any struct
id: save-any-struct
ask: serialize a struct | save any object to text | generic save | write a struct to a file | deserialize | load a struct from text | key value format | marshal | pickle
tags: fields, generic, save, load, serialize, parse, T is
see: fields-loop, type-tests, json-write, json-read, config-file

Combine `fields(T)` with `T is` tests: one field loop writes `name=value` lines for any struct, and another reads them back, choosing a parser by each field's type. base/json, base/pack and base/config are built the same way.

```snail
struct Snail
    name: str
    speed: int
    shell: f64
    hungry: bool

fn save[T](x: T) -> [..]u8
    var out: [..]u8
    for f in fields(T)
        out += "{f.name}={x.(f)}\n"
    return out

fn set_field[U](ref field: U, text: str)
    if U is int: field = parse_int(text)
    elif U is f64: field = parse_float(text)
    elif U is bool: field = text == "true"
    elif U is str: field = text

fn load[T](text: str) -> T
    var x: T
    for line in text.split('\n')
        for f in fields(T)
            let n = f.name.len
            if line.len > n and line[0..n] == f.name and line[n] == '='
                set_field(ref x.(f), line[n + 1..line.len])
    return x

fn main()
    var text = save(Snail("Gus", 3, 1.5, true))
    write(str(text))
    let back = load[Snail](str(text))
    print(back)
    text.free()
```

> gotcha: The loaded `name` is a view into `text`, so it is good only while `text` lives. For real files use [base/json](#json-write), which also handles nesting, lists and escapes.

## See which fields differ
id: diff-structs
ask: diff two structs | which fields changed | compare objects field by field | find differences between two objects | changed fields | dirty fields | generic equals
tags: fields, compare, diff, generic, ==, @skip
see: compare-structs, fields-loop, save-any-struct

A `fields(T)` loop compares two values of any struct and names each field that differs. `==` already compares whole structs field by field and says only yes or no; the loop says which fields, and can skip the ones you tag.

```snail
struct Snail
    name: str
    speed: int
    shell: f64
    seen: int @skip

fn diff[T](a: T, b: T) -> int
    var changed = 0
    for f in fields(T)
        if f.has("skip"): continue
        if a.(f) != b.(f)
            print("  {f.name}: {a.(f)} -> {b.(f)}")
            changed += 1
    return changed

fn main()
    let before = Snail("Gus", 3, 1.5, 10)
    let after = Snail("Gus", 4, 1.75, 99)
    let n = diff(before, after)
    print("{n} fields changed; equal: {before == after}")
```

`seen` differs too, but its `@skip` tag leaves it out of the loop. `==` still sees it.

## Operators on generic structs
id: generic-operators
ask: operator overloading for a generic | generic operator | + for a generic struct | Vec2<T> operator | template operator | operators on Vec2[T]
tags: generic, operator, +, struct, instance
see: operator-overloading, generic-struct, generic-constraints

An operator function cannot take type parameters, so write one per instance you use: `fn +(a: Vec2[int], b: Vec2[int]) -> Vec2[int]`. Put the shared code in a method of the generic struct, and each operator is one line.

```snail
struct Vec2[T]
    x: T
    y: T

    fn len2() -> T
        return x * x + y * y

    fn plus(o: Vec2[T]) -> Vec2[T]
        return Vec2[T](x + o.x, y + o.y)

fn +(a: Vec2[int], b: Vec2[int]) -> Vec2[int]
    return a.plus(b)

fn +(a: Vec2[f64], b: Vec2[f64]) -> Vec2[f64]
    return a.plus(b)

fn main()
    let a = Vec2(1, 2)
    let b = Vec2(3, 4)
    print(a + b, (a + b).len2)
    print(Vec2(0.5, 1.5) + Vec2(1.0, 1.0))
    print(a == Vec2(1, 2))
```

`==` needs no function: a generic struct compares field by field like any other.

```snail error
struct Vec2[T]
    x: T
    y: T

fn +[T](a: Vec2[T], b: Vec2[T]) -> Vec2[T]
    return Vec2[T](a.x + b.x, a.y + b.y)

fn main()
    print(Vec2(1, 2) + Vec2(3, 4))
```

## Type parameters or compile-time values
id: type-vs-value-params
ask: compile time parameter | const generics | template value parameter | generic over a number | int template parameter | enum as a template parameter | specialize on a value | non-type template parameter
tags: compile-time, generic, [T], parameter, enum, int, bool
see: compile-time-params, generics, explicit-type-arguments

Brackets after a function's name take both kinds: a bare name is a type parameter (`[T]`), and `name: type` is a compile-time value (`[times: int]`, `[shape: Shape]`), an integer, bool or enum. Each type or value used gets its own copy of the function, and types come first: `fn scaled[T, k: int]`.

```snail
enum Shape
    Square
    Triangle
    Hexagon

fn corners[shape: Shape]() -> int
    return match shape
        Square: 4
        Triangle: 3
        Hexagon: 6

fn repeat[times: int](text: str)
    for _ in 0..times
        write(text)
    print("")

fn scaled[T, k: int](x: T) -> T
    return x * k

fn main()
    repeat[3]("@")
    print(scaled[int, 3](5), scaled[f64, 2](0.25))
    for s in Shape                  # a run-time value picks the copy
        write("{s} {corners[s]()}, ")
    print("")
```

Inside each copy the value is a constant, so `match shape` and `if` on it keep only the live branch. An integer value must be a constant; a bool or an enum may come from a run-time value, which picks the matching copy as the program runs. Structs take type parameters only.

## Generic methods
id: generic-methods
ask: generic method | method with a type parameter | template member function | map a container to another type | generic getter | method[T] | convert Stack<int> to Stack<float>
tags: generic, method, [U], map, struct
see: generic-struct, explicit-type-arguments, generics

A method may take type parameters of its own, beside those of its struct: `fn map[U](f: fn(T) -> U) -> Stack[U]`. A call works them out from its arguments, or names them: `cfg.get[int]("speed")`.

```snail
struct Stack[T]
    items: [..]T

    fn push(x: T)
        items.push(x)

    fn map[U](f: fn(T) -> U) -> Stack[U]
        var out: Stack[U]
        for x in items
            out.push(f(x))
        return out

    fn free()
        items.free()

struct Settings
    speed: int
    name: str

    fn get[T](key: str) -> T
        var out: T
        if T is int
            if key == "speed": out = speed
        if T is str
            if key == "name": out = name
        return out

fn main()
    var laps: Stack[int]
    for x in [3, 4, 5]: laps.push(x)
    var halves = laps.map(|x| x / 2.0)      # a Stack[f64]
    var long = laps.map(|x| x > 3)          # a Stack[bool]
    print(halves.items[0], long.items[2])
    let cfg = Settings(3, "Gus")
    print(cfg.get[int]("speed"), cfg.get[str]("name"))
    laps.free()
    halves.free()
    long.free()
```

## Write a generator with yield
id: generators
ask: generator | yield | iterator | lazy sequence | yield return | custom iterator | infinite sequence | python generator | IEnumerable | seq[T]
tags: yield, seq, generator, iterator, lazy, for
see: seq-parameters, yield-pointers, seq-queries, extend-seq

A function returning `seq[T]` is a generator: each `yield` hands the next item to the `for` loop over it, and the end of the body or a plain `return` ends the sequence. Nothing is allocated: the generator's body is written out in place where it is looped over.

```snail
fn evens(limit: int) -> seq[int]
    for i in 0..limit step 2
        yield i

fn fib() -> seq[i64]
    var a: i64 = 0
    var b: i64 = 1
    loop                            # endless: the loop over it stops
        yield a
        let t = a + b
        a = b
        b = t

fn countdown(n: int) -> seq[int]
    var i = n
    while i > 0
        yield i
        i -= 1
    print("liftoff")

struct Garden
    rows: [..]int

    fn ripe() -> seq[int]           # a method may be a generator
        for i, r in rows
            if r > 2: yield i

fn main()
    for e in evens(9): write("{e} ")
    print("")
    for i, f in fib()
        if i == 10: break
        write("{f} ")
    print("")
    for x in countdown(3): write("{x} ")
    var g: Garden
    for r in [1, 5, 2, 7]: g.rows.push(r)
    for i in g.ripe(): write("{i} ")
    print("")
    g.rows.free()
```

`break` and `return` in the loop's body leave the generator too, running its deferred statements. A loop over a seq may take an index and `where`; `reverse`, `step` and `ref` need stored items.

> gotcha: A generator cannot call itself, directly or through others, as writing it out in place would never end. Walk a tree with a list of nodes left to visit instead.

## Take any sequence as a parameter
id: seq-parameters
ask: accept any iterable | IEnumerable parameter | function takes a list or an array or a generator | iterable argument | seq parameter | pass a generator to a function | lazy pipeline | chain generators
tags: seq, parameter, iterable, generator, array, list, str
see: generators, seq-queries, extend-seq, pass-array-to-function

A parameter of type `seq[T]` takes a generator, or the items of any array, slice, list or `str` (a `seq[u8]`). A function with one can consume a sequence or give a new one, and a chain of them compiles to one loop.

```snail
fn evens(limit: int) -> seq[int]
    for i in 0..limit step 2
        yield i

fn total(src: seq[int]) -> int
    var t = 0
    for x in src
        t += x
    return t

fn keep[T](src: seq[T], test: fn(T) -> bool) -> seq[T]
    for x in src
        if test(x): yield x

fn vowels(text: seq[u8]) -> int
    var n = 0
    for c in text
        if c == 'a' or c == 'e' or c == 'i' or c == 'o' or c == 'u': n += 1
    return n

fn main()
    var laps: [..]int
    laps.push(7)
    laps.push(12)
    print(total(evens(10)), total([1, 2, 3]), total(laps))
    print(total(keep(evens(100), |x| x % 3 == 0)))
    print(vowels("lettuce and moss"))
    let small = evens(6)            # names the seq; each use runs it again
    print(total(small), total(small))
    laps.free()
```

> gotcha: A seq is not a value at run time: it can be named with `let` but not kept in a `var`, a field or a list. Collect the items with `to_list()` (see [seq-queries](#seq-queries)) to keep them.

```snail error
fn evens(limit: int) -> seq[int]
    for i in 0..limit step 2
        yield i

fn main()
    var s = evens(10)
    for x in s: print(x)
```

## Change items through a generator
id: yield-pointers
ask: yield a reference | modify items from an iterator | generator that changes items | yield a pointer | mutable iterator | iterate and modify | seq of pointers
tags: yield, pointer, seq, *T, ref, modify
see: generators, for-ref, query-refs, list-item-pointer

A loop over a generator gets copies of the items, so to change them, yield pointers: `-> seq[*Snail]`, with `yield &s` from a `for ref` loop. Each item reached through a pointer is the stored one.

```snail
struct Snail
    name: str
    speed: int

fn slow(snails: []Snail) -> seq[*Snail]
    for ref s in snails
        if s.speed < 3: yield &s

fn main()
    var racers = [Snail("Gus", 1), Snail("Zip", 9), Snail("Pip", 2)]
    for s in slow(racers)
        s.speed += 10
    for r in racers: print(r)
```

The pointers are good while the items stay where they are: a list that grows moves them. base/seq's [refs()](#query-refs) does the same for any array or list.

## Query a list, LINQ style
id: seq-queries
ask: linq | query a list | filter map reduce | where select | list comprehension | stream api | functional operations on a list | map filter sum | count where | min by
tags: linq, where, select, take, count_where, any, all, sum, min_by, max_by, to_list, join, with_index, base/seq
see: seq-more-queries, query-refs, filter-list, map-list, lambda, generators

`use base/seq` gives every array, slice, list, `str` and seq query methods that chain: `where`, `select`, `take`, `count_where`, `any`, `sum`, `min_by`, `join`, `to_list` and more. A chain compiles to one plain loop with the lambdas in place, and only the collecting methods, `to_list`, `join` and `sorted`, allocate.

```snail lib=base
use base/seq

struct Snail
    name: str
    speed: int
    hungry: bool

fn main()
    let racers = [Snail("Gus", 3, true), Snail("Zip", 9, false), Snail("Pip", 5, true), Snail("Bo", 1, false)]
    var names = racers.where(|s| s.hungry).select(|s| s.name).join(", ")
    print(str(names))
    print(racers.count_where(|s| s.speed > 2), racers.any(|s| s.speed > 8), racers.all(|s| s.speed > 2))
    print(racers.select(|s| s.speed).sum(), racers.select(|s| s.speed).average())
    print(racers.min_by(|s| s.speed).name, racers.max_by(|s| s.speed).name)
    var fast = racers.where(|s| s.speed >= 3).to_list()
    print(fast.len)
    for s in racers.select(|s| s.speed).take(2): write("{s} ")
    print("")
    for (i, s) in racers.where(|s| s.hungry).with_index()
        print("{i}: {s.name}")
    print([3, 1, 4, 1, 5].select(|x| x * x).sum(), "lettuce".count_where(|c| c == 't'))
    fast.free()
    names.free()
```

A query does nothing until a loop or an answer runs it, and runs again each time, so `let alive = racers.where(...)` sees the items as they are when it is looped over. `break` and `return` in the loop work as usual, and `any` or `take(2)` stop as soon as they know.

> gotcha: `to_list()` and `join()` give a new list that you free, so hold it in a `var`: `names.free()` on a `let` is an error.

## More queries: sort, running totals, zip, fold
id: seq-more-queries
ask: sorted copy | running total | zip two lists | fold | aggregate | reduce | neighbor pairs | remove consecutive duplicates | skip and take while | first or default
tags: sorted, sorted_by, scan, fold, zip, pairs, dedup, skip, take_while, concat, first_or, find_or, index_of, contains, into, base/seq
see: seq-queries, query-refs, sort-list, remove-duplicates, zip-lists

base/seq also shapes sequences (`skip`, `take_while`, `scan`, `zip`, `pairs`, `dedup`, `concat`), answers questions (`fold`, `contains`, `index_of`, `first_or`, `find_or`, `min`, `max`) and collects (`sorted`, `sorted_by`, `into(&list)`).

```snail lib=base
use base/seq

struct Snail
    name: str
    speed: int

fn main()
    let laps = [3, 1, 4, 1, 5, 9, 2, 6]
    var top = laps.sorted()
    for x in top: write("{x} ")
    print("")
    for t in laps.scan(0, |acc, x| acc + x): write("{t} ")
    print("")
    print(laps.fold(1, |acc, x| acc * x), laps.contains(9), laps.index_of(|x| x > 4))
    print(laps.first_or(0), laps.last_or(0), laps.find_or(|x| x > 100, -1))
    for (a, b) in laps.pairs().take(3): write("{a}->{b} ")
    print("")
    for x in [1, 1, 2, 2, 2, 3, 1].dedup(): write("{x} ")
    print("")
    for (s, n) in laps.zip(["Gus", "Zip", "Pip"]): write("{n}:{s} ")
    print("")
    for x in laps.skip(5).concat(laps.take(2)): write("{x} ")
    print("")
    let racers = [Snail("Gus", 3), Snail("Zip", 9), Snail("Pip", 5)]
    var by_speed = racers.sorted_by(|s| s.speed)
    for r in by_speed: write("{r.name} ")
    print("")
    var keep: [..]int
    laps.where(|x| x % 2 == 0).into(&keep)
    print(keep.len, laps.min(), laps.max(), laps.count())
    top.free()
    by_speed.free()
    keep.free()
```

`sorted` and `sorted_by` are stable and leave the original alone. `into(&list)` appends to a list you own, so a list kept from frame to frame stops allocating once it has grown. `zip` pairs a seq with stored items; two generators cannot be stepped in turn.

## Change items with a query: refs()
id: query-refs
ask: modify items in a linq query | update matching items | find and change an item | refs | query by reference | foreach where modify | update where
tags: refs, pointer, where, find_or, base/seq, modify
see: seq-queries, yield-pointers, for-ref

`items.refs()` gives a pointer to each stored item, so the rest of the chain selects items and the loop changes them in place: `for s in racers.refs().where(|s| s.speed < 3): s.speed += 10`. `refs().find_or(test, null)` finds one item to change.

```snail lib=base
use base/seq

struct Snail
    name: str
    speed: int

fn main()
    var racers = [Snail("Gus", 1), Snail("Zip", 9), Snail("Pip", 2)]
    for s in racers.refs().where(|s| s.speed < 3)
        s.speed += 10
    let zip = racers.refs().find_or(|s| s.name == "Zip", null)
    if zip: zip.speed = 0
    for r in racers: print(r)
```

`refs()` needs stored items, an array, slice or list, not a seq. Like any pointer to a list item, its pointers are good until the list grows.

## Chunks, windows and reversed views
id: chunks-windows
ask: split a list into chunks | batch items | sliding window | moving average | iterate in reverse without copying | binary search a sorted list | chunked | groups of n
tags: chunks, windows, reversed, binary_search, slice, base/seq, extend []T
see: seq-queries, slice-array, binary-search, extend-items, list-chunks

On arrays, slices and lists, base/seq's `chunks(n)` gives slices of `n` items (the last may be shorter), `windows(n)` every run of `n` neighbors, and `reversed()` the items last first. They are views of the stored items, so nothing is copied.

```snail lib=base
use base/seq

fn main()
    let samples = [1, 2, 3, 4, 5, 6, 7]
    for c in samples.chunks(3)
        write("{c.len}:{c[0]} ")
    print("")
    for w in samples.windows(3)
        write("{(w[0] + w[1] + w[2]) / 3.0:.1} ")
    print("")
    for x in samples.reversed(): write("{x}")
    print("")
    print(samples.binary_search(5), samples.binary_search(8))
```

`binary_search` needs items sorted by `<` and gives a position, or -1. These methods come from `extend []T` (see [extend-items](#extend-items)), so a seq must be collected with `to_list()` first.

## Add your own query method
id: extend-seq
ask: extension method for all lists | add a method to every list | custom linq operator | extend IEnumerable | extend seq | add a method to arrays | write my own query
tags: extend, seq, yield, self, method, generic
see: generators, seq-queries, extend-items, extend-type

`extend seq[T]` adds methods to every array, slice, list, `str` and seq: `self` is the receiver as a `seq[T]`, and `T` its items' type. A method that yields gives a new seq, so it chains with others, and base/seq is written exactly this way.

```snail
extend seq[T]
    fn every_other() -> seq[T]
        for i, x in self
            if i % 2 == 0: yield x

    fn tally() -> int
        var n = 0
        for x in self
            n += 1
        return n

    fn total_by(f: fn(T) -> int) -> int
        var t = 0
        for x in self
            t += f(x)
        return t

fn main()
    let samples = [1, 2, 3, 4, 5, 6, 7]
    for x in samples.every_other(): write("{x} ")
    print("")
    print(samples.every_other().tally(), "moss".tally())
    print(["lettuce", "fern"].total_by(|w| w.len))
```

A type's own methods and the built-in ones, such as `push` and `sort`, come first. Inside a seq method other seq methods are called through `self`, as `self.every_other().tally()`, so a bare name keeps its usual meaning: `min(a, b)` is still the built-in.

## Add methods to every array and list
id: extend-items
ask: extend the array type | add a method to arrays and lists | extension method on a slice | extend []T | method on any list | method for stored items
tags: extend, []T, slice, list, array, self, method, generic
see: extend-seq, chunks-windows, yield-pointers

`extend []T` adds methods to every array, slice and list, with `self` their items as a `[]T`, so a method can index them, slice them and point into them. One that yields is written out where it is called; any other is compiled once per item type, like a generic function.

```snail
struct Snail
    name: str
    speed: int

extend []T
    fn middle() -> T
        return self[self.len / 2]

    fn ends() -> seq[*T]
        if self.len == 0: return
        yield &self[0]
        if self.len > 1: yield &self[self.len - 1]

fn main()
    let samples = [1, 2, 3, 4, 5, 6, 7]
    print(samples.middle())
    var racers = [Snail("Gus", 1), Snail("Zip", 2), Snail("Pip", 3)]
    for e in racers.ends()
        e.speed = 99
    for r in racers: print(r)
```

These methods come before those of `extend seq[T]` on stored items. A `str` is not a `[]T`: `"snail".middle()` is an error ("str has no method 'middle'"), so text-friendly methods belong in `extend seq[T]`.

## Use a generic function as a value
id: generic-function-value
ask: pass a generic function | generic function pointer | generic callback | sort with a generic comparison | spawn a generic function | instantiate a generic function | describe[int]
tags: generics, generic, function value, sort, spawn, type argument, fn, lambda
see: generics, explicit-type-arguments, lambda, sort-list, threads, keep-callback
level: advanced

A generic function becomes a function value once its type arguments are known: write them, as `describe[int]`, or let them come from where it goes, as `xs.sort(less)` does with `fn less[T](a: T, b: T) -> bool`. `spawn(run_job[Job], &job)` starts that one copy on a thread.

```snail
struct Job
    n: int

fn less[T](a: T, b: T) -> bool
    return a < b

fn describe[T](x: T)
    print("a value: {x}")

fn double_it[T](job: *T)
    job.n *= 2

fn main()
    var sizes = [30, 10, 20]
    sizes.sort(less)                          # T is int, from the list
    for s in sizes: write("{s} ")
    print("")
    let show = describe[str]                  # a function value of type fn(str)
    show("lettuce")
    var job = Job(21)
    let t = spawn(double_it[Job], &job)
    join(t)
    print(job.n)
```
