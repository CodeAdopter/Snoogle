---
id: memory
label: Pointers & memory
order: 9
blurb: Pointers, allocating and freeing memory, and how values are laid out.
icon: memory
---

## Use pointers
id: pointers
ask: pointers | pointer to a struct | dereference a pointer | *T | pointer syntax | arrow operator | -> operator | pass by pointer | pass by reference | reference to an object
tags: pointer, *, &, dereference, ->, reference
see: address-of, null-pointer, new-alloc, struct-copy, ref-parameters

`*T` is a pointer to a `T`: `&x` makes one, and `*p` reads or writes the value it points to. `.` reaches through a pointer by itself, so `p.field` needs no `->`.

```snail
struct Snail
    name: str
    shells: int

fn give_shell(s: *Snail)
    s.shells += 1

fn main()
    var count = 5
    let p = &count
    *p = 7
    print("count is {count}, *p is {*p}")
    var gus = Snail("Gus", 1)
    give_shell(&gus)
    give_shell(&gus)
    print("{gus.name} has {gus.shells} shells")
```

Methods work through pointers the same way: `p.crawl()`, and a method that changes fields changes the value pointed to. A pointer may be `null`; see [null-pointer](#null-pointer) for `p ?? q` and `p or return`.

> tip: To let a function change one argument, a `ref` parameter is often simpler than a pointer. See [ref-parameters](#ref-parameters).

## Get the address of a variable
id: address-of
ask: address of a variable | & operator | get a pointer to a variable | pointer to an array element | pointer to a field | &x | take the address | point at a variable
tags: &, address, pointer, field, element
see: pointers, ref-parameters, pointer-indexing

`&x` gives a pointer to a variable, and works on fields and items too: `&shell.rings`, `&heights[2]`. Changing the value through the pointer changes the original.

```snail
struct Shell
    rings: int

fn double(p: *int)
    *p *= 2

fn main()
    var x = 3
    var shell = Shell(4)
    var heights = [10, 20, 30]
    double(&x)
    double(&shell.rings)
    double(&heights[2])
    print("{x} {shell.rings} {heights[2]}")
```

> gotcha: A pointer to a local variable is valid only until its function returns. Returning `&x` from a function compiles, with only a clang warning ("address of stack memory associated with local variable 'x' returned"); allocate with `new` instead.

## Allocate memory
id: new-alloc
ask: allocate memory | malloc | new object on the heap | heap allocation | dynamic memory | allocate an array | new keyword | calloc | create an object with new
tags: new, alloc, heap, malloc, calloc, pointer, allocate
see: free-memory, defer-free, pointers, field-defaults, make-list

`new T` allocates one zeroed `T` on the heap and returns a `*T`; `alloc[T](n)` allocates `n` of them in a row. Both apply field defaults, and both are given back with `free`.

```snail
struct Leaf
    size: int = 3
    eaten: bool

fn main()
    let one = new Leaf
    *one = Leaf(10, false)
    let n = 4
    let pile = alloc[Leaf](n)
    pile[2].eaten = true
    print("{one.size} {pile[0].size} {pile[2].eaten} {pile[3].eaten}")
    free(one)
    free(pile)
```

> gotcha: `new Leaf(10, false)` is an error: `new` takes only a type. Allocate first, then assign a literal through the pointer, `*one = Leaf(10, false)`.

`alloc` cannot allocate an array type directly; put the array in a struct. For a collection that grows, a `[..]T` list allocates for you (see [make-list](#make-list)).

## Free memory
id: free-memory
ask: free memory | delete an object | release memory | deallocate | memory leak | garbage collection | dispose of an object | free a pointer | destroy an object
tags: free, delete, release, leak, garbage, gc, list
see: new-alloc, defer-free, memory-management, list-clear-free

`free(p)` gives back memory from `new` or `alloc`, and `list.free()` releases a list's buffer. Snail has no garbage collector, so memory you allocate stays until you free it.

```snail
struct Leaf
    size: int

fn main()
    let leaf = new Leaf
    leaf.size = 5
    print("leaf size {leaf.size}")
    free(leaf)

    var crumbs: [..]int
    for i in 0..100: crumbs.push(i)
    print("{crumbs.len} crumbs")
    crumbs.free()
    print("{crumbs.len} after free")
```

> gotcha: As in C, a normal build does not check a pointer after `free`: using it again or freeing it twice is a bug that may not show at once. `snailc run --check address` stops at such a use and names the Snail line, and `snailc test` has the check on (see [check-sanitizers](#check-sanitizers)). `free(null)` is safe and does nothing.

A struct that owns lists frees them in a method of its own; see [struct-free-method](#struct-free-method).

## Check for a null pointer
id: null-pointer
ask: null pointer | nullptr | check for null | nil | none | null check | empty pointer | optional pointer | is pointer null | null reference | null coalescing pointer | pointer or default
tags: null, nil, nullptr, pointer, check, optional, ??, or return
see: pointers, linked-list, optional-values, optional-or, null-coalescing, crash-report

`null` is the pointer to nothing, and a pointer that is not set starts as `null`. Compare with `p == null`, or use the pointer as a condition: `if p` is true when it points somewhere. `p or return` leaves the function when `p` is null, and `p ?? q` gives `p` unless it is null, else `q`.

```snail
struct Snail
    name: str
    friend: *Snail

fn greet(s: *Snail)
    if s == null
        print("nobody there")
        return
    print("hello, {s.name}")

fn friend_name(s: *Snail) -> str
    let f = s.friend or return "no friend"
    return f.name

fn main()
    var gus = Snail(name: "Gus")
    var zip = Snail("Zip", &gus)
    greet(zip.friend)
    greet(gus.friend)
    if zip.friend: print("Zip has a friend")
    if not gus.friend: print("Gus has none")
    print(friend_name(&zip), "/", friend_name(&gus))
    var stranger = Snail(name: "a stranger")
    let pal = gus.friend ?? &stranger
    print("Gus walks with {pal.name}")
```

`or` also takes `break`, `continue` or a call such as `panic("...")`, which runs when the pointer is null: `let s = find(name) or panic("no {name}")`. Between two pointers, plain `a or b` is still the `bool` it always was; use `??` to pick one.

> gotcha: Reading through a null pointer crashes the program. Under `snailc run` the crash report names the Snail line, as in `Crashed at main.snail:6 in friend_name` (see [crash-report](#crash-report)), but it is not a panic you can plan for. Check before you follow a pointer that may be `null`.

## Copying structs and pointers
id: struct-copy
ask: copy a struct | pass by value or by reference | value type vs reference type | are structs copied | clone an object | deep copy | shallow copy | assign a struct to another
tags: copy, value, reference, struct, array, list, pointer, clone
see: struct-update, copy-array-vs-list, pointers

Assigning or passing a struct or a fixed array copies it, so changing the copy leaves the original alone. Pointers and lists are handles: a copy shares what they point to.

```snail
struct Shell
    rings: int
    marks: [3]int
    notes: [..]int

fn main()
    var a = Shell(rings: 1)
    a.marks[0] = 7
    a.notes.push(1)
    var b = a
    b.rings = 2
    b.marks[0] = 8
    b.notes[0] = 42
    print("a: {a.rings} {a.marks[0]} {a.notes[0]}")
    print("b: {b.rings} {b.marks[0]} {b.notes[0]}")
    let p = &a
    p.rings = 50
    print("a.rings is now {a.rings}")
    a.notes.free()
```

`notes` changed in both, because copying a list copies its handle, not its items; free it only once. A struct passed to a function is a copy too, so pass a pointer when the function must change the caller's struct.

## Size of a type
id: sizeof
ask: sizeof | size of a type in bytes | how many bytes is a struct | alignof | offsetof | struct size | memory layout | struct padding | field offset
tags: sizeof, alignof, offsetof, size, layout, padding, bytes
see: packed-type, copy-memory, struct-copy

`sizeof(T)` is a type's size in bytes, `alignof(T)` its alignment and `offsetof(T, field)` where a field starts. They follow C's layout, padding included, and are worked out at compile time.

```snail
struct Loose
    alive: bool
    speed: f64
    shells: u16

struct Tight
    speed: f64
    shells: u16
    alive: bool

fn main()
    print("Loose {sizeof(Loose)} bytes, align {alignof(Loose)}")
    print("speed at {offsetof(Loose, speed)}, shells at {offsetof(Loose, shells)}")
    print("Tight {sizeof(Tight)} bytes")
    print("int {sizeof(int)}, str {sizeof(str)}, *int {sizeof(*int)}")
```

> tip: Ordering fields from largest to smallest leaves less padding, as `Tight` shows.

## Copy or clear memory
id: copy-memory
ask: copy memory | memcpy | memmove | memset | zero memory | clear a buffer | fill with zeros | copy items between buffers | block copy
tags: copy, zero, memcpy, memmove, memset, pointer, buffer
see: pointer-indexing, sizeof, fill-array

`copy(dst, src, count)` copies `count` items between two pointers of the same type, even when the ranges overlap. `zero(p)` clears one item and `zero(p, count)` clears `count` of them.

```snail
fn show(xs: []int)
    for x in xs: write("{x} ")
    print("")

fn main()
    var a = [1, 2, 3, 4, 5, 6]
    var b: [6]int
    copy(b.ptr, a.ptr, 6)
    zero(&b[1], 2)
    show(b)
    copy(&a[1], &a[0], 5)
    show(a)
```

The count is in items, not bytes. For whole fixed arrays and structs, plain assignment `b = a` copies too.

## Free memory automatically with defer
id: defer-free
ask: free memory automatically | defer free | cleanup on return | raii | destructor | using statement | try finally | free at end of scope | scope guard
tags: defer, free, cleanup, raii, destructor, scope
see: defer, free-memory, new-alloc, with-block

Write `defer free(p)` right after allocating. The deferred call runs however the block is left, early `return`s included, so the memory is always given back.

```snail
fn median(values: []int) -> int
    if values.len == 0: return 0
    let scratch = alloc[int](values.len)
    defer free(scratch)
    copy(scratch, values.ptr, values.len)
    let sorted = scratch[0..values.len]
    sorted.sort()
    return sorted[values.len / 2]

fn main()
    print("median {median([9, 2, 7, 4, 5])}")
```

A `return` works out its value before deferred statements run, so `sorted[...]` is read before `scratch` is freed. Several defers run last first.

## Free a struct that owns lists
id: struct-free-method
ask: destructor | free a struct with lists | dispose pattern | clean up an object | free nested lists | struct owns memory | deinit | drop trait | free method
tags: free, destructor, method, defer, list, struct, ownership, var
see: free-memory, defer-free, kind-tests, with-block, tree-children

Give the struct a `free()` method that frees each list it owns, and call it with `defer` right after making the value. Hold the value in a `var`: freeing changes its lists, so `free()` on a `let` is an error.

```snail
struct Garden
    name: str
    rows: [..]int
    signs: [..][..]u8

    fn add_sign(n: int)
        signs.push("bed {n}")       # a new list holding the text

    fn free()
        rows.free()
        for ref s in signs: s.free()
        signs.free()

fn main()
    var g = Garden(name: "back")
    defer g.free()
    for i in 0..3
        g.rows.push(i * 2)
        g.add_sign(i)
    print(g.name, g.rows.len, str(g.signs[2]))
```

A list of lists frees the inner ones first, as `free` does with `signs`. With `let g`, the `defer` line is an error:

```snail error
struct Garden
    name: str
    rows: [..]int

    fn free()
        rows.free()

fn main()
    let g = Garden(name: "back")
    defer g.free()
    print(g.name)
```

> tip: One generic function can free every list field of any struct with `fields(T)` and `T is list`; see [kind-tests](#kind-tests).

## Index a pointer
id: pointer-indexing
ask: pointer arithmetic | index a pointer | p[i] | pointer plus offset | pointer to an array | c style array | pointer difference | walk memory with a pointer
tags: pointer, index, arithmetic, offset, slice, bounds
see: new-alloc, copy-memory, slice-array, bounds-checks
level: intermediate

`p[i]` is the item `i` places after `p`, and `p + i` points at it; one pointer minus another is the distance in items. `p[0..n]` turns a pointer into a slice of `n` items.

```snail
fn main()
    let n = 5
    let p = alloc[int](n)
    defer free(p)
    for i in 0..n: p[i] = (i + 1) * 10
    let third = p + 2
    print("{p[0]} {*third} {third[1]} {third - p}")
    let s = p[0..n]
    print("{s.len} items, last {s[s.len - 1]}")
```

> gotcha: A pointer carries no length, so `p[i]` is never bounds-checked, even in a debug build. Make a slice when you want the checks:

```snail panics
fn main()
    let p = alloc[int](4)
    defer free(p)
    let s = p[0..4]
    print("{s[6]}")
```

## Memory management without a garbage collector
id: memory-management
ask: garbage collector | memory management | does snail have gc | who frees memory | stack vs heap | ownership | manual memory management | automatic memory | reference counting
tags: memory, gc, garbage, heap, stack, free, ownership
see: free-memory, new-alloc, defer-free, list-clear-free

Snail has no garbage collector and no reference counting. Variables, structs, arrays and tuples live in their function or inside their owner and need no cleanup; only memory from `new` and `alloc`, and the buffers of lists, must be freed.

```snail
struct Garden
    rows: [4]int
    snails: [..]str

fn plant()
    var g: Garden               # lives in plant's frame
    g.rows[0] = 3
    g.snails.push("Gus")        # the list's items go on the heap
    g.snails.push("Zip")
    print("{g.rows[0]} rows, {g.snails.len} snails")
    g.snails.free()             # heap memory: give it back

fn main()
    plant()
    let leaf = new Garden       # heap memory: give it back too
    leaf.rows[1] = 7
    print("leaf row {leaf.rows[1]}")
    free(leaf)
```

`g` and its `rows` disappear by themselves when `plant` returns; the list's items and the `new` allocation were on the heap, so they are freed by hand. With nothing to collect, a program never pauses for a collector.

> tip: `snailc run --check address,undefined` stops at a use after free or a read past an `alloc` block and names the Snail line; tests run with it on (see [check-sanitizers](#check-sanitizers)).

## Point at a list item
id: list-item-pointer
ask: pointer to a list item | list add pointer | dangling pointer | pointer invalidated | reference to a list element | pointer after push | add returns a pointer | iterator invalidation | change list items in place
tags: add, list, pointer, dangling, push, invalid, for ref
see: make-list, list-push-pop, pointers, for-ref, query-refs, object-pool
level: intermediate

`list.add()` appends a zeroed item (with field defaults) and returns a pointer to it for filling in. That pointer, like `&list[i]`, is valid only until the list next grows, so fill the item right away and keep positions, not pointers, for later. To change every item, `for ref` names each one where it is stored.

```snail
struct Snail
    name: str
    speed: int = 1

fn main()
    var racers: [..]Snail
    let gus = racers.add()
    gus.name = "Gus"
    gus.speed = 3
    racers.add().name = "Zip"
    let leader = 0
    racers[leader].speed += 1
    for ref r in racers
        r.speed *= 10
    for r in racers: print(r)
    racers.free()
```

> gotcha: After the second `add()` the list may have moved to a bigger buffer, so `gus` must not be used again. Nothing warns you; the index `leader` stays correct. The same holds for a `for ref` item, or a pointer from [refs()](#query-refs), in a loop that pushes onto the list it walks.

For things that come and go, such as enemies or bullets, base/pool's `Pool[T]` gives handles that stay valid and know when their item is gone (see [object-pool](#object-pool)).

## View a value's bytes
id: pointer-cast
ask: cast a pointer | reinterpret cast | view the bytes of a value | type punning | pointer to bytes | void pointer | byte view of a struct | endianness
tags: as, cast, pointer, bytes, u8, reinterpret, endian
see: pointers, union, sizeof
level: advanced

`as` converts one pointer type to another, so `&x as *u8` reads a value's memory byte by byte. The bytes come out in the machine's order, lowest first on x86-64.

```snail
fn main()
    var x: u32 = 0x11223344
    let bytes = &x as *u8
    for i in 0..4: write("{bytes[i]:02x} ")
    print("")
```

> tip: A `union` of the two types reads the same bytes as another type without pointers; see [union](#union).
