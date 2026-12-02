---
id: functions
label: Functions
order: 6
blurb: Parameters, results, lambdas, methods and operators of your own.
icon: function
---

## Define a function
id: define-function
ask: define a function | function | create a function | declare a function | write a function | function syntax | def function | make a subroutine | call a function | function prototype
tags: fn, function, parameter, call, def
see: return-value, no-return-value, default-parameters, main-function

`fn name(param: type, ...)` declares a function and its indented block is the body. Call it by name with the arguments in parentheses.

```snail
fn greet(name: str, times: int)
    for _ in 0..times
        print("hello, {name}!")

fn main()
    greet("Shelly", 2)
    cheer()

fn cheer()
    print("go, snail, go")
```

Functions may be declared in any order, so there are no forward declarations or prototypes.

> gotcha: A built-in's name, such as `print`, `min`, `max`, `copy` or `log`, cannot be reused for your own function: it would hide the built-in everywhere. A method may use one: `fn min(o: Vec)` inside `struct Vec` is fine, and `a.min(b)` calls it.

## Return a value
id: return-value
ask: return a value | function that returns | return type | give back a result | function result | return statement | returns int
tags: return, ->, result, type
see: multiple-return, early-return, no-return-value, return-function

Write the result type after `->` and give the value with `return`. Every path through the function must return a value.

```snail
fn area(width: int, height: int) -> int
    return width * height

fn is_big(cm: f64) -> bool
    return cm > 3.0

fn main()
    print("{area(4, 5)} square cm of garden")
    print("big snail? {is_big(4.5)}")
```

> gotcha: The last expression is not returned by itself, as it is in Rust or Ruby. A missing `return` is an error:

```snail error
fn area(width: int, height: int) -> int
    let a = width * height

fn main()
    print("{area(4, 5)}")
```

## Return several values
id: multiple-return
ask: return multiple values | return two values | return a tuple | return a pair | multiple results | out parameters | destructure a result | unpack tuple
tags: tuple, return, let, _, unpack
see: tuples, return-value, ref-parameters, struct-print

Return a tuple: write the types in parentheses after `->` and the values after `return`, separated by commas. `let (a, b) = f()` unpacks it, and `_` skips a value.

```snail
fn pack(cakes: int, per_box: int) -> (int, int)
    return cakes / per_box, cakes % per_box

fn main()
    let (boxes, left) = pack(14, 4)
    print("{boxes} full boxes, {left} left over")

    let (_, spare) = pack(9, 4)
    print("{spare} spare")

    let t = pack(7, 2)
    print(t.0, t.1, t)

    var full = 0
    var rest = 0
    (full, rest) = pack(10, 4)      # into variables that already exist
    print(full, rest)
```

A tuple prints whole, as its items in parentheses. `(a, b) = ...` assigns to existing variables, fields or items, which also swaps: `(a, b) = (b, a)` (see [swap-values](#swap-values)).

> gotcha: The parentheses are needed: `a, b = b, a` without them is an error.

## Default parameter values
id: default-parameters
ask: default parameter | optional parameter | default argument | parameter with a default value | optional arguments | omit an argument
tags: default, parameter, optional, argument, =
see: named-arguments, define-function, function-overloading

Give a parameter a default with `= value`. A call may then leave it out.

```snail
fn bake(cakes: int, flavor: str = "lettuce", frosted: bool = false)
    let topping = frosted ? " with frosting" : ""
    print("{cakes} {flavor} cake(s){topping}")

fn main()
    bake(2)
    bake(1, "clover")
    bake(3, "mint", true)
```

To set a later default and keep an earlier one, [name the argument](#named-arguments): `bake(1, frosted: true)`.

## Named arguments
id: named-arguments
ask: named arguments | keyword arguments | name a parameter when calling | kwargs | skip optional arguments | call with parameter names | labeled arguments
tags: named, argument, keyword, default, parameter
see: default-parameters, named-fields

Write `name: value` in a call to set a parameter by name. Named arguments may come in any order and skip defaults in between.

```snail
fn race(name: str, laps: int = 1, speed: int = 2, cheer: bool = false)
    let shout = cheer ? "!" : ""
    print("{name}: {laps} lap(s) at {speed} cm/min{shout}")

fn main()
    race("Shelly")
    race("Zip", speed: 9, cheer: true)
    race(laps: 3, name: "Gus")
```

Arguments are evaluated left to right as written, then passed in parameter order.

## Pass by reference
id: ref-parameters
ask: pass by reference | change a variable in a function | ref parameter | out parameter | modify an argument | inout | swap two variables in a function | reference parameter
tags: ref, reference, parameter, swap, pointer, copy
see: pointers, address-of, struct-copy, swap-values, pass-array-to-function, generics

Mark the parameter `ref` and write `ref` again at the call. The function then changes the caller's variable, which must be a `var`.

```snail
struct Garden
    lettuce: int

fn grow_copy(g: Garden)
    g.lettuce += 10                 # changes only the copy

fn grow(ref g: Garden)
    g.lettuce += 10

fn swap(ref a: int, ref b: int)
    let t = a
    a = b
    b = t

fn main()
    var g = Garden(1)
    grow_copy(g)
    grow(ref g)
    print("lettuce: {g.lettuce}")
    var x = 1
    var y = 9
    swap(ref x, ref y)
    print("{x} {y}")
```

Other parameters are copies: numbers and structs arrive by value. Slices and lists are a pointer and a length, so a function that writes `items[0] = 99` changes the caller's items. A [generic](#generics) `fn swap[T](ref a: T, ref b: T)` swaps values of any type.

> gotcha: Leaving out `ref` at the call is an error that tells you to write it, so every call shows which arguments may change. Passing a `let` by `ref` is an error too.

## Recursion
id: recursion
ask: recursion | recursive function | function calls itself | factorial | fibonacci | mutual recursion | recursive algorithm
tags: recursion, recursive, factorial, fibonacci, return
see: define-function, binary-tree, early-return

A function may call itself. Give it a case that stops without calling itself again.

```snail
fn factorial(n: int) -> i64
    if n <= 1: return 1
    return n * factorial(n - 1)

fn fib(n: int) -> int
    return n < 2 ? n : fib(n - 1) + fib(n - 2)

fn main()
    print("20! = {factorial(20)}")
    for i in 0..10
        write("{fib(i)} ")
    print("")
```

Functions that call each other need no forward declaration either.

> tip: `factorial` returns `i64` because 20! does not fit in an `int`, which is 32 bits.

> note: A [generator](#generators) cannot call itself, as it is written out in place where it is looped over. Walk a tree with a list of nodes left to visit instead.

## Pass a function as a parameter
id: function-parameter
ask: pass a function as an argument | callback | higher order function | function pointer | delegate | function as parameter | func type | pass a method
tags: fn, callback, function, parameter, type, higher-order
see: lambda, closures, function-table, sort-list, return-function

A parameter of type `fn(int) -> int` accepts any function with that shape: a function's name or a [lambda](#lambda). Call it like any other function.

```snail
fn apply_to_all(values: []int, change: fn(int) -> int)
    for v in values
        write("{change(v)} ")
    print("")

fn double(n: int) -> int
    return n * 2

fn main()
    let sizes = [1, 2, 3, 4]
    apply_to_all(sizes, double)
    apply_to_all(sizes, |n| n * n)
```

A function that returns nothing has a type such as `fn(int)`, without the arrow. A function can give one back too: see [return-function](#return-function).

A [generic](#generics) function passes the same way, taking its type from the parameter: with `fn bigger_first[T](a: T, b: T) -> bool`, both `laps.sort(bigger_first)` and `names.sort(bigger_first)` work.

## Lambda: a function without a name
id: lambda
ask: lambda | anonymous function | arrow function | inline function | lambda expression | closure syntax | short function | function literal
tags: lambda, |x|, anonymous, arrow, fn
see: function-parameter, closures, filter-list, map-list, seq-queries

`|a, b| expression` is a lambda: the parameters between bars, then one expression that gives the result. Its parameter types come from where it is passed, or are written out: `|w: int, h: int| w * h`.

```snail
fn count_if(values: []int, test: fn(int) -> bool) -> int
    var count = 0
    for v in values
        if test(v): count += 1
    return count

fn main()
    let weights = [12, 7, 30, 18, 5]
    print("{count_if(weights, |w| w > 10)} heavy snails")
    print("{count_if(weights, |w| w % 2 == 0)} even weights")

    let area = |w: int, h: int| w * h
    print("area {area(3, 4)}")
```

A lambda that returns nothing may be one assignment instead, such as `|w| total += w`.

> gotcha: The body is a single expression: there are no multi-line lambdas and no `return` inside them. Write a named function for anything longer.

## Closures: lambdas that use outside variables
id: closures
ask: closure | capture a variable | lambda uses outer variable | capture by reference | closure counter | lambda in a variable | store a closure | closure lifetime
tags: closure, capture, lambda, reference, fn
see: lambda, function-parameter, function-table, return-function

A lambda may use the variables around it, and it captures them by reference: it sees later changes and may change them itself.

```snail
fn each(values: []int, action: fn(int))
    for v in values
        action(v)

fn main()
    var total = 0
    each([3, 4, 5], |v| total += v)     # changes total
    print("total {total}")

    var limit = 4
    let above = |v: int| v > limit
    print("5 above limit? {above(5)}")
    limit = 10
    print("5 above limit? {above(5)}")  # sees the new limit
```

A capturing lambda may be passed to a function, held in a `let`, or returned from a named function, which gives it copies of what it uses (see [return-function](#return-function)).

> gotcha: A lambda that captures variables cannot be kept in a `var`, a field, a list or a global, because it could outlive the variables it uses. Only a function's name or a lambda that uses nothing but its parameters can be stored:

```snail error
fn main()
    var limit = 4
    var test = |v: int| v > limit
    print(test(5))
```

Here `let test = ...` compiles. To keep state with a function for longer, put the state in a struct and give it a [method](#methods).

## Return a function from a function
id: return-function
ask: return a function | function factory | make adder | return a closure | function that returns a function | closure factory | currying | partial application | compose functions | returns fn
tags: fn, return, closure, lambda, factory, capture, compose
see: closures, lambda, function-parameter, sort-structs, generics

A named function may return a function value: write its type after `->`, such as `-> fn(int) -> int`, and return a lambda. The lambda keeps a copy of each variable it uses, made as it returns, so it still works after the function's own variables are gone.

```snail
fn adder(n: int) -> fn(int) -> int
    return |x| x + n                    # keeps a copy of n

fn twice(f: fn(int) -> int) -> fn(int) -> int
    return |x| f(f(x))

fn pick(fast: bool) -> fn(int) -> int
    return fast ? |x: int| x * 3 : |x: int| x + 1

fn main()
    let add3 = adder(3)
    print(add3(1), adder(10)(5))
    var k = 5
    let add_k = adder(k)
    k = 100                             # add_k has its own copy of 5
    print(add_k(1))
    print(twice(adder(3))(0), pick(true)(5), pick(false)(5))
```

The copies live on the caller's stack, so nothing is allocated. The value a call gives may be called at once, kept in a `let`, passed on or returned again, but not stored in a `var`, field, list or global.

[Generic](#generics) helpers that return functions build sort orders from a key:

```snail
struct Snail
    name: str
    speed: int

fn by_key[T, K](key: fn(T) -> K) -> fn(T, T) -> bool
    return |a, b| key(a) < key(b)

fn descending[T](less: fn(T, T) -> bool) -> fn(T, T) -> bool
    return |a, b| less(b, a)

fn main()
    var racers = [Snail("Gus", 3), Snail("Zip", 9), Snail("Pip", 5)]
    racers.sort(descending(by_key(|s| s.speed)))
    for r in racers: write("{r.name} ")
    print("")
    racers.sort(by_key(|s| s.name))
    for r in racers: write("{r.name} ")
    print("")
```

> gotcha: Return the lambda itself, written in the `return`. A local that holds a capturing lambda cannot be returned, as the lambda would reach the function's variables after they end:

```snail error
fn adder(n: int) -> fn(int) -> int
    let add = |x: int| x + n
    return add

fn main()
    print(adder(1)(2))
```

Only named functions and methods return function values: a function type such as `fn(int) -> fn(int) -> int` is an error ("a function value or lambda cannot give a function value").

## Store functions in a table
id: function-table
ask: store functions in an array | table of functions | dispatch table | function pointer array | list of callbacks | function in a struct field | strategy pattern | map of functions
tags: fn, table, const, struct, field, dispatch
see: constant-table, function-parameter, closures, struct-constant

Functions that capture nothing can be stored: in a struct field, a `const` table of structs, an array or list item or a `var`. Call a stored function like any other.

```snail
fn add(a: int, b: int) -> int
    return a + b

fn times(a: int, b: int) -> int
    return a * b

struct Op
    name: str
    run: fn(int, int) -> int

const Ops = [Op("add", add), Op("times", times)]

fn main()
    for op in Ops
        print("{op.name}: {op.run(6, 7)}")

    var pick: fn(int, int) -> int = add
    pick = |a, b| a - b             # captures nothing, so it may be stored
    print("pick: {pick(6, 7)}")

    let quick: [2]fn(int, int) -> int = [add, times]
    print("quick: {quick[1](2, 3)}")

    var later: [..]fn(int, int) -> int
    later.push(times)
    later.push(|a, b| a % b)
    for f in later: write("{f(9, 4)} ")
    print("")
    later.free()
```

> gotcha: A function's name has no type of its own until something expects one, so write the type: `let f = add` is an error ("this expression has no value"), while `let f: fn(int, int) -> int = add` works. `const Ops = [add, times]` is rejected ("this must be known at compile time"); wrap the functions in a struct constant as above, or use a typed `let` array.

## Methods: functions on a struct
id: methods
ask: methods | member function | function inside a struct | class method | self | this | call a method | instance method | getter | method changes field
tags: method, struct, self, fn, field, class
see: static-methods, extend-type, struct-methods, define-struct, for-ref

A `fn` written inside a struct is a method, called as `value.method()`. Inside it, fields and other methods are used by bare name, without `self.`, and a method without arguments can be read like a field.

```snail
struct Snail
    name: str
    speed: int                      # cm per minute

    fn distance(minutes: int) -> int
        return speed * minutes

    fn fast() -> bool
        return speed > 3

    fn speed_up()
        speed += 1

    fn report()
        print("{name}: {speed} cm/min, fast {fast}, {distance(10)} cm in 10 minutes")

fn main()
    var s = Snail("Shelly", 3)
    s.report()
    s.speed_up()
    s.report()
```

In a struct's method `self` points to the value, for when you need it whole: `*self` passes a copy, `self` passes the pointer, and `self.min(o)` reaches a method whose name a built-in also has.

> gotcha: A method that changes fields, as `speed_up` does, needs a value that may change: a `var`, a list item `xs[i]`, a `for ref` item or a pointer. Called on a loop's copy of an item, or on a `let`, it is an error, since the change would be lost:

```snail error
struct Snail
    name: str
    speed: int

    fn speed_up()
        speed += 1

fn main()
    var racers = [Snail("Gus", 1), Snail("Zip", 2)]
    for r in racers
        r.speed_up()
    print(racers[0].speed)
```

Loop with `for ref r in racers` and each `speed_up()` changes the stored snail (see [for-ref](#for-ref)).

## Static methods
id: static-methods
ask: static method | class method | constructor function | factory method | function on the type | static function | named constructor | Type.new
tags: static, method, constructor, factory, struct
see: methods, struct-constructor, extend-type, generic-struct

`static fn` inside a type makes a function that belongs to the type, not to one value, called as `Type.name(...)`. A static method without arguments can be read like a constant.

```snail
struct Snail
    name: str
    speed: int

    static fn hatch(name: str) -> Snail
        return Snail(name, 1)

    static fn champion() -> Snail
        return Snail("Zip", 9)

fn main()
    let pip = Snail.hatch("Pip")
    let zip = Snail.champion
    print(pip, zip)
```

Static methods are the usual way to write named constructors. On a [generic struct](#generic-struct) they are called on an instance: `Stack[int].of(3)`.

## Add methods to an existing type
id: extend-type
ask: extend a type | extension method | add a method to a struct | partial class | split a type across files | monkey patch | impl block
tags: extend, method, struct, type, extension
see: methods, multi-file-project, distinct-type, extend-seq

`extend Type` adds methods to a type declared elsewhere, often in another file, so a big type can be split by topic. The methods are identical to ones written in the type's body.

```snail
struct Lettuce
    leaves: int

extend Lettuce
    fn eat(n: int)
        leaves -= n

    fn report()
        print("{leaves} leaves left")

type Grams = int

extend Grams
    fn heavy() -> bool
        return self > 100

fn main()
    var l = Lettuce(10)
    l.eat(3)
    l.report()
    let g: Grams = 150
    print("heavy? {g.heavy}")
```

> gotcha: Only types declared in your program can be extended: `extend int` is an error. Make a distinct type, as `Grams` above, to give a number methods. A generic struct takes its methods in its own declaration. To add a method to every array, list and sequence at once, use `extend seq[T]` or `extend []T` (see [extend-seq](#extend-seq)).

## Define operators for a struct
id: operator-overloading
ask: operator overloading | overload plus | define + for a struct | custom operators | overload == | vector math operators | operator function | overload less than
tags: operator, +, ==, <, overload, struct, fn
see: compare-structs, define-struct, methods, generic-operators

A top-level function named after an operator, such as `fn +(a: Vec2, b: Vec2) -> Vec2`, defines that operator for a struct. Either operand may be the struct, and `+=` follows from `+`.

```snail
struct Vec2
    x: int
    y: int

fn +(a: Vec2, b: Vec2) -> Vec2
    return Vec2(a.x + b.x, a.y + b.y)

fn *(k: int, v: Vec2) -> Vec2
    return Vec2(k * v.x, k * v.y)

fn <(a: Vec2, b: Vec2) -> bool
    return a.x * a.x + a.y * a.y < b.x * b.x + b.y * b.y

fn main()
    var pos = Vec2(1, 2)
    pos += Vec2(3, 4)
    let far = 2 * pos
    print(pos, far)
    print(pos == Vec2(4, 6), pos != far, pos < far)
```

`==` works without a function: a struct compares field by field until you write `fn ==` (see [compare-structs](#compare-structs)), and `!=` follows from `==`. A function with one parameter, `fn -(v: Vec2) -> Vec2`, is unary minus.

> gotcha: `>` does not follow from `<`: `pos > far` here is an error that names `fn >` to write. At least one operand must be a struct, so numbers keep their operators.

## Generic functions
id: generics
ask: generics | template function | generic function | type parameter | function for any type | <T> | templates | duck typing | compile time parameter | one function for many types
tags: generic, template, [T], type parameter, type
see: generic-struct, explicit-type-arguments, generic-constraints, type-tests, compile-time-params, function-overloading

Put type parameters in brackets after the name: `fn largest[T](xs: []T) -> T`. Each call works out `T` from its arguments and gets its own copy of the function, compiled as if written for that type, so it costs what a hand-written one does.

```snail
fn largest[T](xs: []T) -> T
    var best = xs[0]
    for x in xs
        if x > best: best = x
    return best

fn swap[T](ref a: T, ref b: T)
    let t = a
    a = b
    b = t

fn main()
    print(largest([3, 9, 4]), largest([2.5, 0.5]), largest(["moss", "fern", "clover"]))
    var speeds: [..]f32
    speeds.push(1.5)
    speeds.push(0.25)
    print(largest(speeds))
    var x = "left"
    var y = "right"
    swap(ref x, ref y)
    print(x, y)
    speeds.free()
```

`[]T` takes the items of an array, slice or list, so one function serves them all. There is nothing to declare about `T`: the body says what it needs, as C++ templates do. A type that lacks it is an error naming the instance and the call that made it:

```snail error
struct Snail
    name: str
    speed: int

fn largest[T](xs: []T) -> T
    var best = xs[0]
    for x in xs
        if x > best: best = x
    return best

fn main()
    print(largest([Snail("Gus", 3), Snail("Zip", 9)]).name)
```

Declaring `fn >(a: Snail, b: Snail) -> bool` makes it compile; see [generic-constraints](#generic-constraints). Brackets also take compile-time values such as `[times: int]`, which copy a function per value rather than per type (see [type-vs-value-params](#type-vs-value-params)).

## Functions that return nothing
id: no-return-value
ask: void function | function with no return value | return nothing | procedure | return none | unit type | function without result
tags: void, return, none, fn, procedure
see: define-function, early-return, return-value

Leave out the `->` part, and the function returns nothing. A bare `return` leaves it early.

```snail
fn report(name: str, leaves: int)
    if leaves == 0
        print("{name} has nothing left")
        return
    print("{name} has {leaves} leaves")

fn main()
    report("Shelly", 4)
    report("Gus", 0)
```

Using such a call as a value, as in `let x = report("Gus", 0)`, is an error: "this expression has no value".

## Overload a function
id: function-overloading
ask: function overloading | same name different parameters | overload a function | two functions with the same name | method overloading | polymorphism | one function for int and string
tags: overload, name, default, declared twice, generic, T is
see: default-parameters, generics, type-tests, operator-overloading

Snail has no overloading: two functions with the same name are an error, even with different parameter types. Give them different names, use [default parameters](#default-parameters), or write one [generic](#generics) function that picks code per type with `T is`.

```snail error
fn show(x: int)
    print("number {x}")

fn show(x: str)
    print("text {x}")

fn main()
    show(1)
    show("one")
```

```snail
struct Vec
    x: int
    y: int

fn show[T](x: T)
    if T is int: print("number {x}")
    elif T is str: print("text {x}")
    else: print("something else: {x}")

fn main()
    show(1)
    show("one")
    show(Vec(1, 2))
    show(2.5)
```

`T is int` is decided at compile time, so each copy keeps only its own branch (see [type-tests](#type-tests)). [Operator functions](#operator-overloading) are the exception to the rule: `fn *(k: int, v: Vec2)` and `fn *(v: Vec2, k: int)` may both exist, and the one whose parameter types match is chosen.

## Take any number of arguments
id: variadic-function
ask: variadic function | varargs | any number of arguments | variable number of arguments | rest parameters | args | pass a list of values | *args
tags: variadic, slice, []T, arguments, array, seq
see: pass-array-to-function, sum-array, make-array, generators

There are no variadic functions. Take a slice, `[]int`, and pass an array literal: `total([1, 2, 3])`.

```snail
fn total(values: []int) -> int
    var sum = 0
    for v in values
        sum += v
    return sum

fn main()
    print("{total([4, 8, 15])}")
    print("{total([])}")
    let more = [16, 23, 42]
    print("{total(more)}")
```

A list `[..]int` or a fixed array passes wherever the slice is expected. A `seq[int]` parameter takes a [generator](#generators) as well.

## Function inside a function
id: local-function
ask: nested function | function inside a function | local function | inner function | helper function inside main | define function in function
tags: nested, local, lambda, fn, helper
see: lambda, define-function, closures

A `fn` cannot be declared inside another function. Declare the helper at the top level, or hold a short [lambda](#lambda) in a `let`.

```snail
fn main()
    let half = |n: int| n / 2
    let base = 10
    let plus_base = |n: int| n + base
    print("{half(9)} {plus_base(5)}")
    print("{shout(3)}")

fn shout(times: int) -> int
    return times * 3
```

A lambda in a `let` may even use local variables such as `base`, as long as it stays in the function that made it. Mark a file's helpers `private fn` to keep them out of other files (see [private-names](#private-names)).

## Keep a function to call later
id: keep-callback
ask: callback | store a function in a struct | register a handler | event listener | on click handler | pass a function to be called later | keep a lambda | function pointer field | observer | subscribe to an event
tags: fn, callback, handler, lambda, function value, field, keep, kept parameter, on_click, event
see: lambda, function-table, define-function, web-routes
level: intermediate

A field or variable of a function type, such as `on_click: fn()`, holds a function to call later. A function that stores a parameter in one keeps it, and every call must then pass a function's name or a lambda that uses only its parameters, since the call would outlive the variables a lambda reached.

```snail
struct Button
    label: str
    on_click: fn(str)

    fn listen(handler: fn(str))
        on_click = handler                    # keeps handler

    fn click()
        on_click(label)

fn beep(who: str)
    print("beep from {who}")

fn main()
    var start = Button(label: "start")
    start.listen(beep)                        # a function's name
    start.click()
    var stop = Button(label: "stop")
    stop.listen(|who| print("{who} was clicked"))    # a lambda that uses only its parameter
    stop.click()
```

```snail error
struct Button
    on_click: fn()

    fn listen(handler: fn())
        on_click = handler

fn main()
    var clicks = 0
    var b: Button
    b.listen(|| print("clicks {clicks}"))
```

What a kept handler needs to see goes in what it is given: here the button passes its `label`, and a web app passes each handler its `Ctx` with the app's state.
