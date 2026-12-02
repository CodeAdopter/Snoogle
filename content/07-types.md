---
id: types
label: Custom types & data structures
order: 7
blurb: Structs, enums, unions and the data structures you build from them.
icon: type
---

## Define a struct
id: define-struct
ask: define a struct | struct | create a class | make an object | define a record | custom type | make my own type | class with fields | struct syntax | data class | group values together
tags: struct, class, object, record, field, type
see: struct-methods, struct-constructor, field-defaults, struct-print

`struct Name` followed by indented `field: type` lines declares your own type. Build a value with `Name(...)` and read or change its fields with `.`.

```snail
struct Snail
    name: str
    speed: f64
    shells: int

fn main()
    var gus = Snail("Gus", 0.8, 1)
    gus.shells += 1
    print("{gus.name} crawls {gus.speed:.1} cm a minute and owns {gus.shells} shells")
    print(gus)
```

A struct is plain data laid out like a C struct: there are no classes, constructors or inheritance, but methods go inside the struct's body (see [struct-methods](#struct-methods)). `print(gus)` shows every field; see [struct-print](#struct-print).

## Add methods to a struct
id: struct-methods
ask: add a method to a struct | class methods | member function | self in a method | this keyword | struct function | call a method on an object | method that changes a field | cannot be changed declare it with var
tags: method, fn, self, this, struct, member, var, let
see: define-struct, static-methods, methods, extend-type

Write `fn` inside the struct's body. Inside a method, fields and the other methods are used by bare name, without `self.`, and a method with no arguments can be read like a field: `shelly.speed`.

```snail
struct Snail
    name: str
    distance: f64
    hours: f64

    fn crawl(cm: f64)
        distance += cm
        hours += 1.0

    fn speed() -> f64
        return distance / hours

    fn report()
        print("{name}: {speed:.1} cm an hour")

fn main()
    var shelly = Snail("Shelly", 0.0, 0.0)
    shelly.crawl(4.0)
    shelly.crawl(6.0)
    shelly.report()
    print(shelly.speed)
```

`self` points to the value the method was called on, for when you need it whole: pass `*self` for a copy, or `self` to a function that changes it.

> gotcha: A method that changes fields, like `crawl`, cannot be called on a `let`, since a `let` never changes. Declare the variable with `var`:

```snail error
struct Snail
    name: str
    distance: f64

    fn crawl(cm: f64)
        distance += cm

fn main()
    let shelly = Snail("Shelly", 0.0)
    shelly.crawl(4.0)
    print(shelly.distance)
```

The same holds for a `for` loop's copy of an item; loop with `for ref` to change the stored one (see [methods](#methods)).

## Create an object (constructors)
id: struct-constructor
ask: constructor | create an object | new instance of a class | init method | instantiate a class | factory function | __init__ | make a new struct | static factory
tags: constructor, new, init, static, factory, literal, instance
see: named-fields, field-defaults, static-methods, new-alloc

Snail has no constructors: a struct literal such as `Shell("Gus", 3, 2.0)` builds a value directly. For setup work, write a `static fn` and call it on the type, `Shell.make(...)`; one without arguments reads like a constant, `Shell.empty`.

```snail
struct Shell
    owner: str
    rings: int
    weight: f64

    static fn make(owner: str, age: int) -> Shell
        return Shell(owner, age / 2, 1.5 + age as f64 * 0.1)

    static fn empty() -> Shell
        return Shell("nobody", 0, 0.0)

fn main()
    let a = Shell("Gus", 3, 2.0)
    let b = Shell.make("Shelly", 8)
    let c = Shell.empty
    print("{a.owner} {a.rings}, {b.owner} {b.rings} ({b.weight:.1} g), {c.owner}")
```

> gotcha: `new` is not a constructor call. `new Shell` puts a zeroed `Shell` on the heap and gives a pointer, and `new Shell("Gus", 3, 2.0)` is an error. See [new-alloc](#new-alloc).

## Give fields default values
id: field-defaults
ask: default field values | default value for a field | optional fields | field initializer | struct default | leave out a field | default constructor | initial value of a member
tags: default, field, struct, initializer, zero
see: named-fields, struct-constructor, default-values, new-alloc

Write `= value` after a field's type. A struct literal that leaves the field out, a variable declared without a value, `new`, `alloc` and a list's `add()` all start with it.

```snail
struct Snail
    name: str = "unnamed"
    speed: f64 = 1.0
    shells: int

fn main()
    let a = Snail(name: "Gus")
    var b: Snail
    let c = new Snail
    defer free(c)
    print("{a.name} {a.speed} {a.shells}")
    print("{b.name} {b.speed} {b.shells}")
    print("{c.name} {c.speed} {Snail().name}")
```

A default must be a constant. Fields without one start at zero, `false` or `""`.

## Set fields by name
id: named-fields
ask: named fields | set fields by name | struct literal with names | keyword arguments constructor | object literal | designated initializer | fields in any order
tags: named, field, literal, struct, keyword
see: field-defaults, struct-update, named-arguments

Give fields as `name: value`, in any order: `Snail(speed: 2.0, name: "Zip")`. Positional fields may come first, and every field you leave out takes its default or zero.

```snail
struct Snail
    name: str
    speed: f64 = 1.0
    shells: int

fn main()
    let zip = Snail(speed: 2.0, name: "Zip")
    let gus = Snail("Gus", shells: 3)
    print("{zip.name} {zip.speed} {zip.shells}")
    print("{gus.name} {gus.speed} {gus.shells}")
```

## Copy a struct with some fields changed
id: struct-update
ask: copy a struct with changes | struct update syntax | spread operator | clone with changes | copy and modify an object | with expression | ..base | object spread
tags: update, copy, spread, struct, literal, ..
see: named-fields, struct-copy, field-defaults

End a struct literal with `..value` to copy every field you do not name from `value`: `Style(width: 3, ..base)`. The original is not changed.

```snail
struct Style
    width: int = 2
    color: str = "green"
    bold: bool

fn main()
    let base = Style(color: "moss")
    let loud = Style(bold: true, ..base)
    let wide = Style(width: 9, color: "fern", ..loud)
    print(base)
    print(loud)
    print(wide)
```

## Make a constant struct
id: struct-constant
ask: constant struct | const object | static readonly struct | struct constant | predefined values | named presets | const instance | table of structs
tags: const, constant, struct, static, preset, table
see: define-constant, constant-table, define-struct

A struct built entirely from constants can be a `const`: `const Moss = Color(90, 120, 40)`. It becomes initialized data in the executable, and arrays of such structs can be constants too.

```snail
struct Color
    r: u8
    g: u8
    b: u8

const Moss = Color(90, 120, 40)
const Palette = [Color(250, 240, 200), Moss, Color(60, 40, 20)]

fn main()
    print("moss is {Moss.r}, {Moss.g}, {Moss.b}")
    for c in Palette
        print("#{c.r:02x}{c.g:02x}{c.b:02x}")
```

> gotcha: Reading an item of a constant array, as in `const Dark = Palette[2]`, is not a compile-time constant. Name the struct first and use the name in both places, as `Moss` is here.

## Compare two structs
id: compare-structs
ask: compare two structs | struct equality | == on objects | equals method | check if two objects are equal | override equals | operator == for a struct | deep equality | value equality
tags: ==, !=, equal, compare, operator, struct, equals
see: operator-overloading, diff-structs, sort-structs, compare-strings, compare-arrays

`a == b` compares two structs field by field, text by its bytes and nested structs the same way, and `!=` is its opposite. Write `fn ==(a: T, b: T) -> bool` when equal should mean something else.

```snail
struct Point
    x: int
    y: int

struct Snail
    name: str
    home: Point
    naps: int

fn main()
    let home = Point(3, 4)
    print(home == Point(3, 4), home != Point(0, 0))
    let gus = Snail("Gus", home, 2)
    print(gus == Snail("Gus", Point(3, 4), 2), gus == Snail("Gus", home, 5))
```

An operator function of your own replaces the field-by-field test, here to call two snails equal by name alone:

```snail
struct Snail
    name: str
    naps: int

fn ==(a: Snail, b: Snail) -> bool
    return a.name == b.name         # the same snail, however many naps

fn main()
    print(Snail("Gus", 2) == Snail("Gus", 9), Snail("Gus", 2) != Snail("Zip", 2))
```

> gotcha: A struct with a list, slice, array or union field has no `==` of its own, since such a field could mean its handle or its items. Write the `fn ==` that compares what you mean:

```snail error
struct Bag
    name: str
    items: [..]int

fn main()
    var a: Bag
    var b: Bag
    print(a == b)
```

To see which fields differ rather than whether any do, loop over them: see [diff-structs](#diff-structs). For `<` and the other operators see [operator-overloading](#operator-overloading).

## Define an enum
id: define-enum
ask: define an enum | enumeration | enum class | list of named constants | enum type | named values | create an enum | enum syntax
tags: enum, member, constant, type
see: enum-values, enum-methods, loop-enum, enum-to-string, match-statement

`enum Name` with one member per indented line declares an enum; members are numbered from 0. Write `Weather.Rainy`, or just `Rainy` wherever the type is clear.

```snail
enum Weather
    Sunny
    Cloudy
    Rainy

fn main()
    var today = Weather.Sunny
    today = Rainy
    if today == Rainy
        print("{today}: a good day for snails")
```

Enums pair naturally with `match` (see [match-statement](#match-statement)) and can index arrays, one item per member (see [enum-indexed-array](#enum-indexed-array)).

## Give enum members numbers
id: enum-values
ask: enum with values | set enum numbers | enum backing type | enum to int | int to enum | enum u8 | explicit enum values | enum underlying type | cast int to enum
tags: enum, value, as, u8, backing, number, convert
see: define-enum, convert-types, enum-to-string

`Name = number` sets a member's number, and later members count on from it. `enum Name: u8` chooses the integer type it is stored in. `e as int` gives the number, and `n as Name` turns a number back into a member.

```snail
enum Grade: u8
    Low = 1
    Medium = 5
    High                # 6

fn main()
    let g = High
    print("{g} is {g as int}, stored in {sizeof(Grade)} byte")
    let back = 5 as Grade
    print("5 is {back}; 3 is {3 as Grade}")
```

> gotcha: A number that matches no member prints as `?`. An array indexed by the enum (`[Grade]int`) needs members numbered 0, 1, 2... in order.

## Add methods to an enum
id: enum-methods
ask: enum methods | function on an enum | enum with behavior | enum member function | enum property | switch on self | method on enum value
tags: enum, method, self, match
see: define-enum, struct-methods, match-expression

Write methods in the enum's body after the members. `self` is the member, so `match self` gives each member its own answer, and a method without arguments reads like a field: `s.next`.

```snail
enum Season: u8
    Spring
    Summer
    Autumn
    Winter

    fn next() -> Season
        return ((self + 1) % Season.count) as Season

    fn damp() -> bool
        return match self
            Spring, Autumn: true
            else: false

fn main()
    var s = Autumn
    for i in 0..3
        print("{s}: damp {s.damp}, next {s.next}")
        s = s.next
```

## Loop over every enum member
id: loop-enum
ask: loop over an enum | iterate enum values | all enum members | enum count | number of enum values | list all enum values | for each enum member | enum length | enum values array
tags: enum, count, loop, for, reverse
see: define-enum, enum-values, enum-indexed-array, enum-from-string

`for s in Season` visits every member in declaration order, whatever numbers they have. `Season.count` is how many there are.

```snail
enum Season: u8
    Spring
    Summer
    Autumn
    Winter

enum Grade: u8
    Low = 1
    Medium = 5
    High

fn main()
    print("{Season.count} seasons:")
    for i, s in Season
        print("  {i} {s}")
    for g in Grade reverse
        write("{g}={g as int} ")
    print("")
    for s in Season where s != Summer
        write("{s} ")
    print("")
```

An index variable counts members from 0, and `reverse` and `where` work as on any loop. Members with chosen numbers, such as `Medium = 5`, are visited too, which a loop over `0..Grade.count` with `as` would miss.

## Print an enum as text
id: enum-to-string
ask: enum to string | print enum name | enum name as text | toString enum | enum to str | display an enum | stringify enum | enum name
tags: enum, print, name, format, str, toString
see: enum-from-string, display-method, format-numbers

Printing or interpolating an enum shows its member's name; `{e:d}` shows its number. To keep the name as a `str`, `format` it into a buffer.

```snail
enum Mood: u8
    Calm
    Hungry
    Sleepy

fn main()
    let m = Hungry
    print("{m} is number {m:d}")
    var buf: [16]u8
    let name = format(&buf, "{m}")
    print("the name has {name.len} letters")
```

## Turn text into an enum
id: enum-from-string
ask: string to enum | parse an enum | enum from text | convert text to enum | enum valueOf | look up enum by name | enum from string | Enum.Parse
tags: enum, parse, str, format, name, match, optional
see: enum-to-string, loop-enum, string-to-number, string-switch, optional-values

Loop over the members with `for w in Weather`, compare each name, made with `format`, to the text, and return a `Weather?` so that a miss is `null`. For short names or aliases, `match` on the text.

```snail
enum Weather: u8
    Sunny
    Cloudy
    Rainy

fn parse_weather(text: str) -> Weather?
    for w in Weather
        var name: [16]u8
        if format(&name, "{w}") == text: return w
    return null

fn parse_short(text: str) -> Weather?
    return match text
        "sun", "sunny": Sunny
        "cloud": Cloudy
        "rain", "drizzle": Rainy
        else: null

fn main()
    for text in ["Rainy", "Snowy"]
        let w = parse_weather(text) or Sunny
        print("{text}: {w}, found {parse_weather(text) != null}")
    print(parse_short("drizzle") ?? Sunny, parse_short("fog") ?? Cloudy)
```

`or` and `??` give a fallback when the text names no member; see [optional-values](#optional-values).

## Make a tagged union
id: union
ask: tagged union | variant type | sum type | union | discriminated union | algebraic data type | enum with data | rust enum with values | one of several types
tags: union, enum, tag, variant, match, sum
see: define-enum, match-statement, interfaces

A `union` holds one of its fields at a time, in space as big as its largest. Pair it with an enum in a struct that records which field is live, and `match` on that enum to read the right one.

```snail
enum Kind: u8
    Number
    Text
    Flag

union Payload
    number: f64
    text: str
    flag: bool

struct Value
    kind: Kind
    data: Payload

fn show(v: Value)
    match v.kind
        Number: print("number {v.data.number}")
        Text: print("text {v.data.text}")
        Flag: print("flag {v.data.flag}")

fn main()
    show(Value(Number, Payload(number: 2.5)))
    show(Value(Text, Payload(text: "moss")))
    show(Value(Flag, Payload(flag: true)))
    print("a Payload takes {sizeof(Payload)} bytes")
```

> gotcha: Nothing checks the tag. Reading a field that is not live reinterprets its bytes, as in C. For the same reason a union cannot be printed or compared whole: print the live field, as `show` does.

## Pack fields into bits
id: packed-type
ask: bit fields | pack fields into an integer | bitfield struct | packed struct | compact struct | store flags in bits | packed | fit values in a byte
tags: packed, bits, bitfield, compact, sizeof
see: bit-set, bitwise-operators, sizeof

`packed Name: u8` with fields such as `energy: u8 : 4` stores the fields in the bits of one integer. Reading and writing a field does the shifting and masking for you.

```snail
enum Mood: u8
    Calm
    Hungry
    Sleepy

packed Status: u8
    energy: u8 : 4      # bits 0-3
    mood: Mood : 2      # bits 4-5
    hidden: bool : 1    # bit 6

    fn tired() -> bool
        return self.energy < 3

fn main()
    var s = Status(energy: 9, mood: Hungry, hidden: false)
    print("{s.energy} {s.mood} {s.tired}, {sizeof(Status)} byte, raw {s as u8}")
    s.energy = 2
    print("{s.energy} {s.mood} {s.tired}")
```

> gotcha: Inside a packed type's methods, fields are reached through `self.`, unlike a struct's. A value too big for its bits is cut silently: 20 stored in this 4-bit field reads back as 4.

## Make a distinct type
id: distinct-type
ask: type alias | newtype | distinct type | typedef | units of measure | strong typedef | type Meters | wrap an int in a type | give a number its own methods | float newtype
tags: type, distinct, alias, newtype, typedef, static, method, f64
see: ordinal-type, bit-set, display-method, static-methods

`type Meters = i32` makes a new type stored as an `i32` that can have its own methods, static methods and `@display`. A float type works the same: `type Meters = f64`.

```snail
type Meters = i32
    fn centimeters() -> int
        return self * 100

    static fn from_km(km: int) -> Meters
        return km * 1000

type Seconds = i32

fn main()
    let trail = Meters.from_km(2)
    print("{trail} m is {trail.centimeters} cm")
    let wait: Seconds = 30
    let oops: Meters = wait
    print("this compiles: {oops} m")
```

Over `f64`, arithmetic between two values of the type, or with a constant, keeps the type:

```snail
type Meters = f64
    fn feet() -> f64
        return self * 3.28084

    static fn from_km(km: f64) -> Meters
        return km * 1000.0

fn main()
    let trail = Meters.from_km(0.25)
    let longer = trail * 2.0 + trail        # still Meters
    print(trail, longer, trail.feet)
```

> gotcha: Numbers convert to and from a distinct type implicitly, so a `Seconds` is accepted where `Meters` is expected. A distinct type gives a number a name and methods; it does not check units.

## Positions and distances
id: ordinal-type
ask: ordinal type | position type | index type | offset vs position | typed index | @ordinal | strong index | position minus position
tags: ordinal, @ordinal, type, distinct, position, distance
see: distinct-type, bit-set

`@ordinal` on a distinct integer type makes it a position: a position plus a number is a position, and one position minus another is a plain `int`, the distance between them.

```snail
@ordinal
type Mark = i32

fn ahead(a: Mark, b: Mark) -> int
    return a - b

fn main()
    let start: Mark = 120
    let finish = start + 45
    print("from {start} to {finish}: {ahead(finish, start)} cm")
```

## Make a set of flags
id: bit-set
ask: bit set | set of flags | flags enum | bitmask enum | enumset | bit flags | @bits | options set | enum flags
tags: @bits, bits, set, flags, enum, mask, in
see: packed-type, bitwise-operators, set-of-items, define-enum

`@bits(E)` on an unsigned distinct type makes it a set of `E` members, one bit each. Build it with `1 << A | 1 << B`, test with `in`, and loop over it to get members back.

```snail
enum Topping: u8
    Lettuce
    Clover
    Moss
    Mint

@bits(Topping)
type Toppings = u8

fn main()
    var salad: Toppings = 1 << Lettuce | 1 << Moss
    salad |= 1 << Mint
    salad &= ~(1 << Lettuce)
    write("salad:")
    for t in salad
        write(" {t}")
    print("")
    print("{salad.count} toppings, moss? {Moss in salad}, clover? {Clover in salad}")
```

`.first`, `.last` and `.pop()` give members too. Printing the set itself shows its number.

## Use tuples
id: tuples
ask: tuple | pair of values | return two values | unpack a tuple | tuple type | access tuple element | (int, str) | destructure | anonymous struct | print a tuple
tags: tuple, pair, unpack, destructure, .0
see: multiple-return, array-of-tuples, swap-values, struct-print

`(a, b)` groups values without declaring a struct. Read the parts as `t.0` and `t.1`, or unpack them with `let (x, y) = t`.

```snail
fn divide(a: int, b: int) -> (int, int)
    return a / b, a % b

fn main()
    let (boxes, left) = divide(14, 4)
    print("{boxes} boxes, {left} left over")
    let t = divide(9, 2)
    print("{t.0} and {t.1}")
    var best: (str, int) = ("Gus", 3)
    best.1 += 1
    print(best)
    var a = 1
    var b = 2
    (a, b) = (b, a)
    print(a, b)
```

A tuple prints whole, its items in parentheses. `(a, b) = (b, a)` assigns several variables, fields or items at once, which swaps them (see [swap-values](#swap-values)).

> gotcha: Tuple assignment needs its parentheses: `a, b = b, a` is an error. A tuple cannot hold a function value.

## Create a custom data structure
id: custom-data-structure
ask: create a custom data structure | make my own data structure | build a container class | implement a data structure | wrapper class around a list | custom collection | class that holds a list | write a stack class | generic container
tags: struct, list, method, container, collection, data structure, class, generic
see: struct-methods, make-list, stack, ring-buffer, generic-struct

Put the storage in a struct, usually a `[..]T` list, and the operations in its methods. Give the struct a type parameter, `struct Stack[T]`, and the same code holds any item type. A zeroed list is empty, so a new variable of the struct is ready to use.

```snail
struct Stack[T]
    items: [..]T

    fn push(item: T)
        items.push(item)

    fn pop() -> T
        return items.pop()

    fn peek() -> T
        return items[items.len - 1]

    fn empty() -> bool
        return items.len == 0

    fn free()
        items.free()

fn main()
    var plates: Stack[str]
    plates.push("lettuce")
    plates.push("clover")
    plates.push("moss")
    print("on top: {plates.peek}")
    while not plates.empty
        print("eat the {plates.pop()}")
    plates.free()

    var heights: Stack[int]
    heights.push(4)
    print("tallest + 1 = {heights.peek + 1}")
    heights.free()
```

`Stack[str]` and `Stack[int]` are two struct types, each compiled as if written for its item type (see [generic-struct](#generic-struct)).

> tip: base has generic containers ready: `Map[K, V]` and `Set[T]` in base/maps, `Queue[T]` and `Heap[T]` in base/queue, `Pool[T]` in base/pool.

## Make a ring buffer
id: ring-buffer
ask: ring buffer | circular buffer | fixed size queue | keep the last n items | rolling window | circular queue | overwrite oldest
tags: ring, circular, buffer, queue, array, modulo, generic
see: custom-data-structure, queue, make-array, generic-struct
level: intermediate

Keep a fixed array, the position of the oldest item and a count; `%` wraps positions around, and once the buffer is full each new item replaces the oldest. A type parameter lets one ring hold numbers or words.

```snail
const Size = 4

struct Recent[T]
    items: [Size]T
    start: int
    count: int

    fn add(x: T)
        if count < Size
            items[(start + count) % Size] = x
            count += 1
        else
            items[start] = x
            start = (start + 1) % Size

    fn get(i: int) -> T
        return items[(start + i) % Size]

fn main()
    var trail: Recent[int]
    for step in [3, 1, 4, 1, 5, 9]
        trail.add(step)
    for i in 0..trail.count
        write(" {trail.get(i)}")
    print("")
    var words: Recent[str]
    for w in "the snail ate all the lettuce".split()
        words.add(w)
    for i in 0..words.count
        write(" {words.get(i)}")
    print("")
```

No memory is allocated, so there is nothing to free.

## Build a linked list
id: linked-list
ask: linked list | singly linked list | node with next pointer | make a chain of nodes | linked list implementation | list node struct | traverse a linked list
tags: linked list, node, pointer, new, null, free
see: pointers, new-alloc, null-pointer, binary-tree, tree-children
level: intermediate

A node struct holds its value and a `next: *Node` pointer. Allocate nodes with `new`, end the chain with `null`, and `free` every node when you are done.

```snail
struct Node
    value: str
    next: *Node

fn main()
    var head: *Node = null
    for word in ["moss", "fern", "clover"]
        let fresh = new Node
        fresh.value = word
        fresh.next = head
        head = fresh

    var walk = head
    while walk != null
        write("{walk.value} -> ")
        walk = walk.next
    print("null")

    while head != null
        let rest = head.next
        free(head)
        head = rest
```

New nodes go in front, so the list comes out in reverse. The `next` field must be a pointer: a struct cannot hold a value of its own type, which would make it endlessly big. A pointer or a list of its own type is fine, as in a tree's `kids: [..]Tree` (see [tree-children](#tree-children)), and a generic node points to its own instance: `next: *Node[T]`.

> tip: For most jobs a `[..]T` list is simpler and faster. Reach for linked nodes when you insert and remove in the middle a lot.

## Build a tree with any number of children
id: tree-children
ask: tree with children | n-ary tree | node with a list of children | recursive struct | struct contains a list of itself | folder tree | nested structure | tree of nodes
tags: tree, recursive, struct, list, children, [..]
see: binary-tree, linked-list, recursion, for-ref
level: intermediate
since: 0.1.4

A struct may hold a list of its own type: `kids: [..]Tree`. Each node keeps its children in its own list, so the tree needs no `new` and no pointers, and a recursive function walks it.

```snail
struct Tree
    name: str
    kids: [..]Tree

fn show(t: Tree, depth: int)
    for _ in 0..depth: write("  ")
    print(t.name)
    for k in t.kids
        show(k, depth + 1)

fn count(t: Tree) -> int
    var n = 1
    for k in t.kids
        n += count(k)
    return n

fn free_tree(ref t: Tree)
    for ref k in t.kids
        free_tree(ref k)
    t.kids.free()

fn main()
    var root = Tree(name: "garden")
    var bed = Tree(name: "bed")
    bed.kids.push(Tree(name: "lettuce"))
    bed.kids.push(Tree(name: "clover"))
    root.kids.push(bed)
    root.kids.push(Tree(name: "pond"))
    show(root, 0)
    print("{count(root)} nodes")
    free_tree(ref root)
```

`root.kids.push(bed)` copies `bed`'s handle, so `bed`'s list now belongs to the tree and is freed with it. `free_tree` frees the children's lists first, then the node's own.

## Build a binary tree
id: binary-tree
ask: binary tree | binary search tree | tree data structure | bst insert | tree node left right | recursive tree | tree traversal | in order traversal
tags: tree, binary, node, pointer, recursion, new, null
see: linked-list, recursion, pointers, priority-queue, tree-children
level: intermediate

Give each node `left` and `right` pointers, which are `null` where there is no child. Insert and walk the tree with recursive functions, and free it the same way.

```snail
struct Node
    key: int
    left: *Node
    right: *Node

fn insert(n: *Node, key: int) -> *Node
    if n == null
        let fresh = new Node
        fresh.key = key
        return fresh
    if key < n.key
        n.left = insert(n.left, key)
    else
        n.right = insert(n.right, key)
    return n

fn in_order(n: *Node)
    if n == null: return
    in_order(n.left)
    write("{n.key} ")
    in_order(n.right)

fn free_tree(n: *Node)
    if n == null: return
    free_tree(n.left)
    free_tree(n.right)
    free(n)

fn main()
    var root: *Node = null
    for k in [50, 30, 70, 20, 40, 60]
        root = insert(root, k)
    in_order(root)
    print("")
    free_tree(root)
```

> tip: Nodes can also live in a `[..]Node` list and name their children by position (`left: int = -1`), which needs no `new` or `free`.

## Make a priority queue
id: priority-queue
ask: priority queue | binary heap | min heap | max heap | heapq | get the smallest item first | task queue by priority | heap data structure | PriorityQueue
tags: heap, priority, queue, struct, list, sift, Heap, base/queue
see: custom-data-structure, binary-tree, sort-list, queue, generic-struct, heap-priority
level: advanced

base/queue's `Heap[T]` is a binary heap: `push` items in any order and `pop` gives the smallest by `<`. A struct gets its order from an `fn <`, here by priority.

```snail lib=base
use base/queue

struct Job
    priority: int
    name: str

fn <(a: Job, b: Job) -> bool
    return a.priority < b.priority

fn main()
    var jobs: Heap[Job]
    jobs.push(Job(3, "water the lettuce"))
    jobs.push(Job(1, "feed the snails"))
    jobs.push(Job(2, "clean the shells"))
    while jobs.len > 0
        print(jobs.pop().name)
    jobs.free()
```

For a max-heap, flip the comparison in `fn <`. Underneath, the heap is a list in heap order, where each parent is no larger than its children: `push` adds at the end and swaps upward, and `pop` takes the front, moves the last item there and swaps it down. By hand:

```snail
struct MinHeap
    items: [..]int

    fn push(x: int)
        items.push(x)
        var i = items.len - 1
        while i > 0 and items[(i - 1) / 2] > items[i]
            swap(i, (i - 1) / 2)
            i = (i - 1) / 2

    fn pop() -> int
        let top = items[0]
        items[0] = items[items.len - 1]
        items.pop()
        var i = 0
        loop
            var least = i
            for c in [2 * i + 1, 2 * i + 2]
                if c < items.len and items[c] < items[least]
                    least = c
            if least == i: break
            swap(i, least)
            i = least
        return top

    fn swap(a: int, b: int)
        let t = items[a]
        items[a] = items[b]
        items[b] = t

fn main()
    var h: MinHeap
    for x in [5, 1, 8, 3, 9, 2]
        h.push(x)
    while h.items.len > 0
        write("{h.pop()} ")
    print("")
    h.items.free()
```

## Interfaces and traits
id: interfaces
ask: interface | trait | abstract class | polymorphism | virtual method | protocol | duck typing | dynamic dispatch | implement an interface
tags: interface, trait, polymorphism, enum, match, function, virtual, generic
see: inheritance, union, function-parameter, enum-methods, generic-constraints

Snail has no interfaces or traits. When you know every kind up front, give the struct an enum field and `match` on it; when the behavior should be pluggable, store a function in a field; when each call knows its type at compile time, write a generic function.

```snail
enum Kind: u8
    Snail
    Slug
    Beetle

struct Critter
    name: str
    kind: Kind

    fn sound() -> str
        return match kind
            Snail: "slurp"
            Slug: "squelch"
            Beetle: "click"

fn main()
    for c in [Critter("Gus", Snail), Critter("Bo", Beetle), Critter("Lu", Slug)]
        print("{c.name} the {c.kind} says {c.sound}")
```

A field of a function type works like a one-method interface: any function with the right signature fits.

```snail
fn steady(cm: int) -> int
    return cm

fn turbo(cm: int) -> int
    return cm * 3

struct Racer
    name: str
    pace: fn(int) -> int

    fn run(minutes: int)
        print("{name} covers {pace(minutes)} cm")

fn main()
    for r in [Racer("Gus", steady), Racer("Zip", turbo)]
        r.run(10)
```

A generic function takes any type that has the fields and methods it uses, checked at compile time, with no dispatch at run time (see [generic-constraints](#generic-constraints)):

```snail
struct Snail
    name: str

    fn sound() -> str
        return "slurp"

struct Beetle
    name: str
    legs: int

    fn sound() -> str
        return "click"

fn greet[T](c: T)
    print("{c.name} says {c.sound}")

fn main()
    greet(Snail("Gus"))
    greet(Beetle("Bo", 6))
```

Each type gets its own copy of `greet`, so a single list cannot mix the two; for a mixed list use the enum.

> note: A function stored in a field must capture no variables: a function's name, or a lambda that uses only its parameters.

## Inheritance
id: inheritance
ask: inheritance | extend a class | subclass | base class | derived class | override a method | super | composition over inheritance | is-a relationship
tags: inheritance, composition, extend, struct, subclass, override
see: interfaces, extend-type, struct-methods

Snail has no inheritance. Put the shared part in a field (composition) and write methods that pass calls to it; `extend Type` adds methods to an existing type, usually from another file.

```snail
struct Critter
    name: str
    legs: int

    fn walk()
        print("{name} walks on {legs} legs")

struct Racer
    critter: Critter
    wins: int

    fn walk()
        critter.walk()
        print("  ...and has won {wins} races")

extend Critter
    fn rest()
        print("{name} rests")

fn main()
    let bo = Racer(Critter("Bo the beetle", 6), 3)
    bo.walk()
    bo.critter.rest()
```

> gotcha: The part's fields are not promoted: write `gus.critter.name`, not `gus.name`.

```snail error
struct Critter
    name: str

struct Racer
    critter: Critter
    wins: int

fn main()
    let gus = Racer(Critter("Gus"), 3)
    print(gus.name)
```

## Print a whole struct
id: struct-print
ask: print a struct | print an object | toString | debug print a struct | dump an object | repr | print all fields | println struct | display a tuple | print nested struct
tags: print, struct, tuple, debug, format, toString, @display, repr
see: display-method, print-values, define-struct, fields-loop, tuples

`print(p)` or `"{p}"` shows a struct as its name and fields, `Vec(x: 1.0, y: 2.0)`, with nested structs, enums and tuples written out the same way. Give the type an `@display` method when you want your own text.

```snail
enum Mood: u8
    Calm
    Hungry

struct Vec
    x: f64
    y: f64

struct Snail
    name: str
    at: Vec
    mood: Mood
    trail: [..]int
    best: (int, str)

fn main()
    let p = Vec(1.0, 2.0)
    print(p)
    print("at {p}")
    var s = Snail("Gus", p, Hungry, best: (3, "moss"))
    s.trail.push(4)
    print(s)
    print((3, "moss", 2.5))
    s.trail.free()
```

Text is shown without quotes, a list, slice or array field shows its length, and a pointer its address. A generic struct shows its type arguments: `Pair[int, str](first: 1, second: one)`. To print fields your own way for any struct, loop over them (see [fields-loop](#fields-loop)).

> gotcha: A union cannot be printed whole, and neither can an array by itself: `print(xs)` with `xs: [3]int` is an error ("cannot print a [3]int"). Loop over the items instead (see [print-array](#print-array)).

## Make in work with your own type
id: custom-in
ask: in operator for my type | overload in | contains method | custom membership test | point in rectangle | x in my container | implement contains | __contains__
tags: in, not in, contains, method, operator, membership, struct, Rect, Set, Map
see: find-in-array, contains-substring, operator-overloading, methods
level: intermediate

`x in thing` calls `thing.contains(x)` when the type declares `fn contains(x: T) -> bool`, and `x not in thing` is its opposite. Base's `Map`, `Set` and `Pool` and lib/math's `Rect` join in this way.

```snail
struct Point
    x: int
    y: int

struct Bed
    left: int
    top: int
    width: int
    height: int

    fn contains(p: Point) -> bool
        return left <= p.x < left + width and top <= p.y < top + height

fn main()
    let lettuce_bed = Bed(left: 0, top: 0, width: 4, height: 3)
    for p in [Point(1, 1), Point(4, 2), Point(3, 2)]
        let where = p in lettuce_bed ? "in the bed" : "on the path"
        print("({p.x}, {p.y}) is {where}")
    if Point(9, 9) not in lettuce_bed: print("(9, 9) is out of the garden")
```

`in` works on its own for a list written in place (`mood in [Hungry, Sleepy]`), a range (`x in 0..10`), an array, slice or list, text, and an integer's bits (see [Find an item in an array](#find-in-array)).
