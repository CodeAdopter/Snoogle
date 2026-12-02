---
id: examples
label: Example programs
order: 19
blurb: Whole programs that teach Snail step by step, from FizzBuzz to a regex engine.
icon: book
---

## FizzBuzz
id: example-fizzbuzz
ask: fizzbuzz | fizzbuzz example | the classic warm-up, solved two ways
tags: example, example program
level: basic

The classic warm-up, solved two ways. Along the way it uses `for` ranges, `if`/`elif`, `match` as a value and `assert`.

```snail
# FizzBuzz
#
# The classic warm-up. Count from 1 to 20, but:
#   - for multiples of 3, say "Fizz"
#   - for multiples of 5, say "Buzz"
#   - for multiples of both, say "FizzBuzz"
#   - otherwise, just say the number
#
# We solve it twice: once with if/elif/else, once with a `match`.
#
# You'll see:
#   - `for i in 1..21` counts 1, 2, ... 20 (the end of a range is left out)
#   - `if` / `elif` / `else`
#   - `%`, the remainder: 9 % 3 is 0, so 9 is a multiple of 3
#   - a `match` used as an expression, which picks one value

# Way 1: ask the questions in order. FizzBuzz has to be checked first,
# because 15 is also a multiple of 3 and we'd say "Fizz" too early.
fn fizzbuzz_with_if(n: int) -> str
    if n % 15 == 0
        return "FizzBuzz"
    elif n % 3 == 0
        return "Fizz"
    elif n % 5 == 0
        return "Buzz"
    return ""

# Way 2: the pattern repeats every 15 numbers, so look at n % 15 and
# list which remainders get which word. Anything else gets "".
fn fizzbuzz_with_match(n: int) -> str
    return match n % 15
        0: "FizzBuzz"
        3, 6, 9, 12: "Fizz"
        5, 10: "Buzz"
        else: ""

fn main()
    for i in 1..21
        let word = fizzbuzz_with_if(i)

        # Both ways should always agree. `assert` stops the program
        # with an error if they ever don't.
        assert(word == fizzbuzz_with_match(i))

        # An empty word means "just print the number".
        if word.len == 0
            print("{i}")
        else
            print("{word}")
```

## Two Sum
id: example-two-sum
ask: two sum | two sum example | two snacks that cost exactly your coins
tags: example, example program
level: basic

Two snacks that cost exactly your coins. Along the way it uses slices, returning two values and `while`.

```snail
# Two Sum
#
# The snail snack shop sells snacks at these prices:
#
#     [3, 8, 12, 6, 9, 15]
#
# You have exactly 17 coins and want two different snacks that use up every
# coin. Which two? (Answer: 8 + 9, the snacks at positions 1 and 4.)
#
# We solve it two ways:
#   1. Try every pair. Simple, but slow for long lists: n * n steps.
#   2. If the prices are sorted, walk in from both ends at once: only n steps.
#
# You'll see:
#   - slices: `[]int` is a view onto some numbers, like a window onto an array
#   - returning two values at once (a "tuple"): `-> (int, int)`
#   - `let` (a name that never changes) and `var` (a variable you can change)
#   - `while` loops

# Way 1: try every pair (i, j) where i comes before j.
# Returns the two positions, or (-1, -1) if no pair adds up.
fn two_sum_slow(prices: []int, target: int) -> (int, int)
    for i in 0..prices.len
        for j in i + 1..prices.len
            if prices[i] + prices[j] == target
                return i, j
    return -1, -1

# Way 2, for sorted prices: start with the cheapest and the priciest snack.
#   - Sum too small? The cheap one has to get pricier, so move `low` right.
#   - Sum too big? The pricey one has to get cheaper, so move `high` left.
# Each step throws away one snack for good, so we finish after at most n steps.
fn two_sum_sorted(prices: []int, target: int) -> (int, int)
    var low = 0
    var high = prices.len - 1
    while low < high
        let sum = prices[low] + prices[high]
        if sum == target
            return low, high
        elif sum < target
            low += 1
        else
            high -= 1
    return -1, -1

fn main()
    let prices = [3, 8, 12, 6, 9, 15]

    # Unpack the two returned values into two names at once.
    let (a, b) = two_sum_slow(prices, 17)
    print("17 coins: snacks {a} and {b}, costing {prices[a]} + {prices[b]}")

    let (c, d) = two_sum_slow(prices, 100)
    print("100 coins: {c}, {d} (no pair costs that much)")

    # The same shop with its prices sorted, cheapest first.
    let sorted = [3, 6, 8, 9, 12, 15]
    for target in [17, 20, 4]
        let (low, high) = two_sum_sorted(sorted, target)
        if low < 0
            print("{target} coins: no pair")
        else
            print("{target} coins: {sorted[low]} + {sorted[high]}")
```

## Palindromes
id: example-palindromes
ask: palindromes | palindromes example | "step on no pets!" reads the same backwards
tags: example, example program
level: basic

"Step on no pets!" reads the same backwards. Along the way it uses text, bytes, character literals and `continue`.

```snail
# Palindromes
#
# A palindrome reads the same forwards and backwards, like "racecar".
# For whole sentences we only look at letters and digits, and we don't care
# about upper or lower case, so "Step on no pets!" counts too.
#
# The trick: put one finger at the start and one at the end. Skip anything
# that isn't a letter or digit, compare, then move both fingers inward.
#
# You'll see:
#   - `str` text, `.len`, and indexing: `s[i]` is one byte (a `u8`)
#   - character literals like 'a', which are just numbers (97 for 'a')
#   - `continue`, which jumps to the next turn of the loop

fn is_letter_or_digit(c: u8) -> bool
    return (c >= 'a' and c <= 'z') or (c >= 'A' and c <= 'Z') or (c >= '0' and c <= '9')

# In ASCII, 'A' is 65 and 'a' is 97, so lower case is always 32 higher.
fn to_lower(c: u8) -> u8
    if c >= 'A' and c <= 'Z'
        return c + 32
    return c

fn is_palindrome(s: str) -> bool
    var left = 0
    var right = s.len - 1
    while left < right
        if not is_letter_or_digit(s[left])
            left += 1
            continue
        if not is_letter_or_digit(s[right])
            right -= 1
            continue
        if to_lower(s[left]) != to_lower(s[right])
            return false
        left += 1
        right -= 1
    return true

fn main()
    let tests = [
        "racecar",
        "snail",
        "Step on no pets!",
        "A man, a plan, a canal: Panama",
        "Was it a car or a cat I saw?",
        "Never odd or even",
        "slow and steady",
        "12321",
        "",
    ]
    for t in tests
        let answer = is_palindrome(t) ? "yes" : "no "
        print("{answer}  \"{t}\"")
```

## Balanced brackets
id: example-balanced-brackets
ask: balanced brackets | balanced brackets example | are the brackets properly matched
tags: example, example program
level: basic

Are the brackets properly matched?. Along the way it uses a list as a stack, `match` on characters and `defer`.

```snail
# Balanced brackets
#
# Are the brackets in a piece of text properly matched? Every opening bracket
# needs a closing one of the same kind, and they have to nest: "([])" is fine,
# "([)]" is not.
#
# The trick is a stack, like a pile of plates:
#   - see an opening bracket? Put it on top of the pile.
#   - see a closing bracket? The top of the pile must be its partner. Take it off.
#   - at the end, the pile must be empty.
#
# You'll see:
#   - a list, `[..]u8`, that grows as you `push` and shrinks as you `pop`
#   - `match` on characters, with several characters sharing one arm
#   - `text as []u8` to look at a string's bytes one at a time
#   - `\{` inside a string: a plain { starts a {value} slot in Snail strings,
#     so a real curly bracket is written \{

# The opening bracket that goes with a closing one.
fn partner(close: u8) -> u8
    return match close
        ')': '('
        ']': '['
        '}': '{'
        else: 0

fn is_balanced(text: str) -> bool
    var pile: [..]u8
    defer pile.free()            # give the list's memory back however we leave

    for c in text as []u8        # a str is bytes; `as []u8` lets us loop over them
        match c
            '(', '[', '{'
                pile.push(c)
            ')', ']', '}'
                if pile.len == 0
                    return false        # a closer with nothing open
                if pile.pop() != partner(c)
                    return false        # a closer of the wrong kind
            else
                continue                # letters and spaces don't matter

    return pile.len == 0                # anything left open?

fn main()
    let tests = [
        "(snail)",
        "([]\{})",
        "([)]",
        "((shell)",
        "shell))",
        "if (a[i] > 0) \{ go(b[j]) }",
        "",
    ]
    for t in tests
        let answer = is_balanced(t) ? "balanced    " : "not balanced"
        let shown = t.len == 0 ? "(empty text)" : t
        print("{answer}  {shown}")
```

## Guess the number (binary search)
id: example-guess-the-number
ask: guess the number | guess the number example | binary search: 1000 numbers in 10 guesses
tags: example, example program
level: basic

Binary search: 1000 numbers in 10 guesses. Along the way it uses `loop`, default and named arguments.

```snail
# Guess the number (binary search)
#
# The snail is thinking of a number from 1 to 1000. You guess, and it
# answers "higher", "lower" or "yes!". How few guesses can you get away with?
#
# Always guess the middle of what's still possible. Every answer throws away
# half of the numbers that are left: 1000, 500, 250, 125, ... 1.
# So 10 guesses are always enough, since 2 * 2 * ... * 2 (ten times) = 1024.
#
# This idea is called "binary search", and it also finds things in a sorted
# list very quickly. We do both.
#
# You'll see:
#   - `loop`, which repeats forever until a `return` or `break`
#   - a parameter with a default value: `talk: bool = true`
#   - calling with a named argument: `play(secret, talk: false)`

# Plays one game and returns how many guesses it took.
fn play(secret: int, talk: bool = true) -> int
    var low = 1
    var high = 1000
    var guesses = 0
    loop
        let guess = (low + high) / 2
        guesses += 1
        if guess == secret
            if talk: print("  {guess}? yes!")
            return guesses
        elif guess < secret
            if talk: print("  {guess}? higher")
            low = guess + 1
        else
            if talk: print("  {guess}? lower")
            high = guess - 1

# Finds `value` in a sorted list. Returns its position, or -1.
fn find(sorted: []int, value: int) -> int
    var low = 0
    var high = sorted.len - 1
    while low <= high
        let middle = (low + high) / 2
        if sorted[middle] == value
            return middle
        elif sorted[middle] < value
            low = middle + 1
        else
            high = middle - 1
    return -1

fn main()
    for secret in [737, 1]
        print("The snail picked {secret}:")
        let n = play(secret)
        print("  found in {n} guesses")

    # Play every possible game quietly and remember the worst one.
    var worst = 0
    var total = 0
    for secret in 1..1001
        let n = play(secret, talk: false)
        total += n
        worst = max(worst, n)
    print("Over all 1000 games: at most {worst} guesses, {total / 1000.0:.2} on average")

    let squares = [1, 4, 9, 16, 25, 36, 49, 64, 81, 100]
    for value in [49, 50, 1, 100]
        print("find {value}: position {find(squares, value)}")
```

## Reverse the words
id: example-reverse-words
ask: reverse words | reverse words example | "slow and steady" into "steady and slow"
tags: example, example program
level: basic

"slow and steady" into "steady and slow". Along the way it uses slicing, lists of text and `ref` parameters.

```snail
# Reverse the words
#
# Turn "slow and steady wins the race" into "race the wins steady and slow".
#
# We do it two ways:
#   1. Cut the sentence into words, then print them last to first.
#   2. A neat trick that needs no list of words at all: reverse every letter
#      of the sentence, then reverse each word back.
#        "slow and steady"  ->  "ydaets dna wols"  ->  "steady and slow"
#      This way also keeps the spaces exactly where they were.
#
# You'll see:
#   - slicing: `s[a..b]` is the part of s from position a up to (not including)
#     position b. It doesn't copy anything; it's a view into the same text.
#   - a list of slices, `[..]str`
#   - `write`, which prints without ending the line (`print` ends the line)
#   - `ref`, which lets a function change the caller's variable

# Way 1, step 1: cut text into words at spaces. Runs of several spaces are
# fine, since empty pieces are skipped.
fn split_words(text: str) -> [..]str
    var words: [..]str
    var start = 0
    for i in 0..text.len + 1
        # Position text.len is "one past the end", which also ends a word.
        # `or` stops early, so text[i] is never read there.
        if i == text.len or text[i] == ' '
            if i > start
                words.push(text[start..i])
            start = i + 1
    return words

# Way 1, step 2: print the words from last to first.
fn print_reversed_words(text: str)
    var words = split_words(text)
    var i = words.len - 1
    while i >= 0
        write("{words[i]}")
        if i > 0
            write(" ")
        i -= 1
    print("")
    words.free()

# Swap the letters of letters[from..to] end for end. `ref` means we work on
# the caller's list itself, not on a copy.
fn reverse_range(ref letters: [..]u8, from: int, to: int)
    var a = from
    var b = to - 1
    while a < b
        let t = letters[a]
        letters[a] = letters[b]
        letters[b] = t
        a += 1
        b -= 1

# Way 2: reverse the whole sentence, then each word back again.
fn reverse_words_in_place(text: str) -> str
    var letters: [..]u8
    for c in text as []u8
        letters.push(c)

    reverse_range(ref letters, 0, letters.len)

    var start = 0
    for i in 0..letters.len + 1
        if i == letters.len or letters[i] == ' '
            reverse_range(ref letters, start, i)
            start = i + 1

    # A [..]u8 list holds bytes, and a str is bytes too, so a slice of the
    # list can be read as text. The list is not freed, since the text we
    # return lives in it.
    return letters[0..letters.len] as str

fn main()
    let sentences = [
        "slow and steady wins the race",
        "hello snail",
        "   extra   spaces   here   ",
        "one",
    ]
    for s in sentences
        print_reversed_words(s)
    print("")
    for s in sentences
        print("\"{reverse_words_in_place(s)}\"")
```

## Roman numerals
id: example-roman-numerals
ask: roman numerals | roman numerals example | 2026 is mmxxvi, and back again
tags: example, example program
level: basic

2026 is MMXXVI, and back again. Along the way it uses constant tables of tuples and building text.

```snail
# Roman numerals
#
# Romans wrote 2026 as MMXXVI: M = 1000, X = 10, V = 5, I = 1, added up.
# When a smaller letter comes before a bigger one, it is taken away instead:
# IV is 5 - 1 = 4, and XC is 100 - 10 = 90.
#
# Number to letters: take the biggest piece that still fits, again and again.
#   2026  ->  M (1026 left)  ->  M (26 left)  ->  X  ->  X  ->  V  ->  I
#
# Letters to number: add each letter's value, but subtract it when the next
# letter is bigger.
#
# You'll see:
#   - a constant table of pairs: `(1000, "M")` is a tuple of a number and text
#   - `for (value, letters) in Numerals`, which unpacks each pair as it goes
#   - building text in a `[..]u8` list of bytes

# Biggest first. The two-letter pieces (CM, XC, IV...) are what make the
# "take the biggest piece" rule produce the subtracting forms.
const Numerals = [
    (1000, "M"), (900, "CM"), (500, "D"), (400, "CD"),
    (100, "C"), (90, "XC"), (50, "L"), (40, "XL"),
    (10, "X"), (9, "IX"), (5, "V"), (4, "IV"),
    (1, "I"),
]

fn to_roman(number: int) -> str
    var left = number
    var out: [..]u8
    for (value, letters) in Numerals
        while left >= value
            for c in letters as []u8
                out.push(c)
            left -= value
    # The bytes in the list are our text. The list is not freed, since the
    # text we return lives in it.
    return out[0..out.len] as str

fn letter_value(c: u8) -> int
    return match c
        'I': 1
        'V': 5
        'X': 10
        'L': 50
        'C': 100
        'D': 500
        'M': 1000
        else: 0

fn from_roman(text: str) -> int
    var total = 0
    for i in 0..text.len
        let value = letter_value(text[i])
        let next = i + 1 < text.len ? letter_value(text[i + 1]) : 0
        if value < next
            total -= value
        else
            total += value
    return total

fn main()
    for year in [4, 9, 14, 40, 90, 400, 1999, 2026, 3888]
        print("{year:5}  {to_roman(year)}")

    print("")
    for text in ["XLII", "MCMLXXXIV", "MMMCMXCIX"]
        print("{text} = {from_roman(text)}")

    # Check every number the Romans could write turns into letters and back.
    for n in 1..4000
        assert(from_roman(to_roman(n)) == n)
    print("")
    print("all 3999 numbers survive the round trip")
```

## Run-length encoding
id: example-run-length
ask: run length | run length example | "wwwwbbb" squeezed into "4w3b"
tags: example, example program
level: basic

"WWWWBBB" squeezed into "4W3B". Along the way it uses `format` into a buffer and digits to numbers.

```snail
# Run-length encoding
#
# A simple way to squeeze text that repeats a lot: write each run of the same
# letter as a count and the letter.
#
#     "WWWWBBBWW"  ->  "4W3B2W"
#
# Decoding goes the other way: read a number, then repeat the next letter that
# many times.
#
# You'll see:
#   - building text byte by byte in a `[..]u8` list
#   - `format(&buffer, "...")`, which writes a {value} message into a byte
#     buffer instead of the screen
#   - turning digit characters into a number: '7' - '0' is 7
#   - `ref` parameters, so a helper can add to the caller's list

fn add_text(ref out: [..]u8, text: str)
    for c in text as []u8
        out.push(c)

fn encode(text: str) -> str
    var out: [..]u8
    var i = 0
    while i < text.len
        # How many times does text[i] repeat, starting here?
        var run = 1
        while i + run < text.len and text[i + run] == text[i]
            run += 1

        var digits: [16]u8
        add_text(ref out, format(&digits, "{run}"))
        out.push(text[i])
        i += run
    return out[0..out.len] as str

fn is_digit(c: u8) -> bool
    return c >= '0' and c <= '9'

fn decode(code: str) -> str
    var out: [..]u8
    var count = 0
    for c in code as []u8
        if is_digit(c)
            # Read numbers one digit at a time: "12" is 1, then 1 * 10 + 2.
            count = count * 10 + (c - '0')
        else
            for k in 0..count
                out.push(c)
            count = 0
    return out[0..out.len] as str

fn main()
    let samples = [
        "WWWWBBBWW",
        "WWWWWWWWWWWWBWWWWWWWWWWWWBBBWWWWWWWWWWWWWWWWWWWWWWWWBWWWWWWWWWWWWWW",
        "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
        "snail",
    ]
    for s in samples
        let code = encode(s)
        assert(decode(code) == s)
        print("{s.len:3} letters -> {code.len:3}:  {code}")

    # The catch: text without runs gets longer, since every letter gains a "1".
    print("")
    print("decode(\"3s1n2a1i5l\") = {decode("3s1n2a1i5l")}")
```

## Best time to buy and sell
id: example-best-time-to-sell
ask: best time to sell | best time to sell example | buy low, sell high, in one pass
tags: example, example program
level: basic

Buy low, sell high, in one pass. Along the way it uses three return values and `min`/`max`.

```snail
# Best time to buy and sell
#
# The price of a fancy snail shell changes every day:
#
#     day:    0   1   2   3   4   5   6   7
#     price:  9  11   4   7   3   8  10   6
#
# You may buy one shell on one day and sell it on a later day. What's the
# most you can earn? (Buy at 3 on day 4, sell at 10 on day 6: earn 7.)
#
# One pass is enough. Walk through the days and remember two things:
#   - the cheapest price seen so far (the best day to have bought)
#   - the best profit seen so far (selling today, after buying at the cheapest)
#
# Bonus: if you may buy and sell as often as you like (one shell at a time),
# just collect every rise from one day to the next.
#
# You'll see:
#   - a function returning three values at once
#   - `min` and `max`, which are built in

# Returns (profit, buy day, sell day). Profit is 0 if prices only fall.
fn best_single_trade(prices: []int) -> (int, int, int)
    var cheapest_day = 0
    var best_profit = 0
    var best_buy = 0
    var best_sell = 0
    for day in 1..prices.len
        if prices[day] < prices[cheapest_day]
            cheapest_day = day
        let profit = prices[day] - prices[cheapest_day]
        if profit > best_profit
            best_profit = profit
            best_buy = cheapest_day
            best_sell = day
    return best_profit, best_buy, best_sell

fn best_many_trades(prices: []int) -> int
    var total = 0
    for day in 1..prices.len
        total += max(0, prices[day] - prices[day - 1])
    return total

fn main()
    let weeks = [
        [9, 11, 4, 7, 3, 8, 10, 6],
        [1, 2, 3, 4, 5, 6, 7, 8],
        [8, 7, 6, 5, 4, 3, 2, 1],
        [5, 1, 5, 1, 5, 1, 5, 1],
    ]
    for prices in weeks
        let (profit, buy, sell) = best_single_trade(prices)
        if profit == 0
            write("never buy (prices only fall)    ")
        else
            write("buy day {buy}, sell day {sell}: +{profit}   ")
        print("many trades: +{best_many_trades(prices)}")
```

## Pascal's triangle
id: example-pascal-triangle
ask: pascal triangle | pascal triangle example | pascal's triangle, hiding a fractal
tags: example, example program
level: basic

Pascal's triangle, hiding a fractal. Along the way it uses fixed-size arrays and printing in columns.

```snail
# Pascal's triangle
#
# Start with a 1 at the top. Every number below is the sum of the two
# numbers above it (a missing number counts as 0):
#
#            1
#          1   1
#        1   2   1
#      1   3   3   1
#
# Then a surprise: draw only the odd numbers, and a famous fractal appears,
# the Sierpinski triangle.
#
# You'll see:
#   - a fixed-size array, `[40]i64`: 40 numbers, all starting at 0
#   - counting downwards with `while`
#   - printing with a width: `{x:4}` fills 4 characters, so columns line up

# Turns row n into row n + 1, in place. Going right to left matters: each
# new number needs the old value to its left, which we haven't changed yet.
fn next_row(ref row: [40]i64, n: int)
    var i = n + 1
    while i > 0
        row[i] += row[i - 1]
        i -= 1

fn main()
    let rows = 12
    var row: [40]i64
    row[0] = 1
    for n in 0..rows
        # Indent each row so the triangle stands up straight.
        for s in 0..(rows - 1 - n) * 2
            write(" ")
        for i in 0..n + 1
            write("{row[i]:4}")
        print("")
        next_row(ref row, n)

    print("")

    # The same triangle with 32 rows, but only showing whether each number
    # is odd (#) or even (space).
    zero(&row)
    row[0] = 1
    for n in 0..32
        for s in 0..32 - n
            write(" ")
        for i in 0..n + 1
            if i > 0
                write(" ")
            write(row[i] % 2 == 1 ? "#" : " ")
        print("")
        next_row(ref row, n)
```

## Word count
id: example-word-count
ask: word count | word count example | the most common words in a poem
tags: example, example program
level: intermediate

The most common words in a poem. Along the way it uses a hand-made hash table, struct methods and sorting.

```snail
# Word count
#
# Which words does a poem use most? Count every word, then list the most
# common ones with a little bar chart.
#
# To count quickly we build a tiny hash table: a fixed row of slots. A word's
# "hash" is a big number mixed from its letters, and it tells us which slot
# to try first. If that slot holds a different word, we try the next slot,
# and so on ("linear probing"). Looking a word up takes about one step, no
# matter how many words we have.
#
# You'll see:
#   - a struct with methods, and fields used inside them without `self.`
#   - `&slots[i]`, a pointer to one slot, so we can change it in place
#   - `u64` math for hashing: unsigned numbers wrap around safely when
#     they overflow, which is exactly what a hash wants
#   - sorting a list of structs with insertion sort

const Poem = [
    "The snail went up the wall,",
    "the wall was tall, the snail was small.",
    "But the snail did not fall:",
    "slow and slow and slow it went,",
    "until the day was spent.",
    "And at the top of the tall, tall wall",
    "the small snail saw it all.",
]

struct Entry
    word: str
    count: int

# Must be a power of two, so `& (Slots - 1)` can stand in for `% Slots`.
const Slots = 128

struct WordTable
    slots: [Slots]Entry         # an empty slot has an empty word
    used: int

    fn add(word: str)
        var i = hash(word) & (Slots - 1)
        loop
            let slot = &slots[i]
            if slot.word.len == 0
                slot.word = word        # a new word: claim the empty slot
                slot.count = 1
                used += 1
                assert(used < Slots)    # keep at least one slot free
                return
            if slot.word == word
                slot.count += 1         # seen before: count it again
                return
            i = (i + 1) & (Slots - 1)  # taken by another word: try the next slot

# FNV-1a, a simple and well-known hash: for each byte, mix it in, then
# multiply by a special prime so every letter affects every bit.
fn hash(word: str) -> u64
    var h: u64 = 0xCBF29CE484222325
    for c in word as []u8
        h = (h ^ c) * 0x100000001B3
    return h

fn is_letter(c: u8) -> bool
    return (c >= 'a' and c <= 'z') or (c >= 'A' and c <= 'Z')

fn to_lower(c: u8) -> u8
    return c >= 'A' and c <= 'Z' ? c + 32 : c

# Is `a` before `b` in the dictionary? Compare letter by letter; if one word
# runs out first ("tall" vs "taller"), the shorter one comes first.
fn alphabetically_before(a: str, b: str) -> bool
    for i in 0..min(a.len, b.len)
        if a[i] != b[i]
            return a[i] < b[i]
    return a.len < b.len

# Most common first; words with the same count go in dictionary order.
fn ranks_higher(a: Entry, b: Entry) -> bool
    if a.count != b.count
        return a.count > b.count
    return alphabetically_before(a.word, b.word)

fn main()
    # Copy the poem in lower case, so "The" and "the" count as one word.
    # Words are then slices of this copy.
    var lower: [..]u8
    for line in Poem
        for c in line as []u8
            lower.push(to_lower(c))
        lower.push(' ')
    let text = lower[0..lower.len] as str

    # Cut the text into words: runs of letters.
    var table: WordTable
    var total = 0
    var start = -1
    for i in 0..text.len + 1
        let letter = i < text.len and is_letter(text[i])
        if letter and start < 0
            start = i                       # a word begins
        elif not letter and start >= 0
            table.add(text[start..i])       # a word ends
            total += 1
            start = -1

    # Gather the used slots into a list and sort it with insertion sort:
    # take each entry and slide it left past every entry it outranks.
    var ranked: [..]Entry
    for slot in table.slots
        if slot.word.len > 0
            ranked.push(slot)
    for i in 1..ranked.len
        let item = ranked[i]
        var j = i - 1
        while j >= 0 and ranks_higher(item, ranked[j])
            ranked[j + 1] = ranked[j]
            j -= 1
        ranked[j + 1] = item

    print("{total} words, {table.used} different ones. The most common:")
    print("")
    for i in 0..8
        let e = ranked[i]
        write("  {e.word:-6} {e.count:2}  ")
        for k in 0..e.count
            write("#")
        print("")
```

## The snail's backpack (an LRU cache)
id: example-lru-backpack
ask: lru backpack | lru backpack example | a backpack that drops what you used least recently
tags: example, example program
level: intermediate

A backpack that drops what you used least recently. Along the way it uses arrays indexed by an enum and field defaults.

```snail
# The snail's backpack (an LRU cache)
#
# The snail's backpack holds only 3 things. When it picks up a 4th, it drops
# whatever it has gone longest without using. This rule is called "least
# recently used", or LRU, and computers use it everywhere to decide what to
# keep in a small, fast memory.
#
# Both "use an item" and "drop the oldest" should take one step, however big
# the backpack. Two tools make that work:
#   - a chain of slots, newest at the front and oldest at the back. Each slot
#     knows the slot before and after it, so any slot can be unhooked and
#     moved to the front in a few steps. (A "doubly linked list".)
#   - a lookup table saying which slot each item is in, if any.
#
# You'll see:
#   - an enum of items, and arrays indexed by it: `[Item]bool`
#   - field defaults: `head: int = -1` means a new backpack starts empty
#   - methods that call each other

enum Item: u8
    Leaf
    Pebble
    Berry
    Dewdrop
    Twig
    Acorn

const Capacity = 3
const None = -1

struct Backpack
    # The chain of slots. head is the newest, tail the oldest.
    item: [Capacity]Item
    before: [Capacity]int
    after: [Capacity]int
    head: int = None
    tail: int = None
    used: int

    # The lookup table: is each item packed, and in which slot?
    packed: [Item]bool
    slot_of: [Item]int

    # Unhook slot s from the chain, joining its neighbors to each other.
    fn unhook(s: int)
        if before[s] != None
            after[before[s]] = after[s]
        else
            head = after[s]
        if after[s] != None
            before[after[s]] = before[s]
        else
            tail = before[s]

    # Hook slot s onto the front of the chain.
    fn hook_front(s: int)
        before[s] = None
        after[s] = head
        if head != None
            before[head] = s
        head = s
        if tail == None
            tail = s

    fn use(thing: Item)
        write("{thing:-9}")
        if packed[thing]
            # Already packed: just move it to the front.
            let s = slot_of[thing]
            unhook(s)
            hook_front(s)
            write("already packed")
            return

        var s = 0
        if used < Capacity
            s = used                # still room: take a fresh slot
            used += 1
            write("new item      ")
        else
            s = tail                # full: reuse the oldest slot
            let dropped = item[s]
            unhook(s)
            packed[dropped] = false
            write("drops {dropped:-8}")
        item[s] = thing
        packed[thing] = true
        slot_of[thing] = s
        hook_front(s)

    # Lists the backpack newest first, by walking the chain.
    fn show()
        write("  [")
        var s = head
        while s != None
            write(" {item[s]}")
            s = after[s]
        print(" ]")

fn main()
    var pack: Backpack
    let trip = [Leaf, Pebble, Berry, Leaf, Dewdrop, Twig, Leaf, Berry, Acorn, Leaf]
    for thing in trip
        pack.use(thing)
        pack.show()
```

## Merging naps (merge intervals)
id: example-merge-naps
ask: merge naps | merge naps example | overlapping naps merged into blocks
tags: example, example program
level: intermediate

Overlapping naps merged into blocks. Along the way it uses lists of structs and struct update `..`.

```snail
# Merging naps (merge intervals)
#
# Three snail friends wrote down when they plan to nap today, as hours on a
# clock: (13, 15) means from 1 pm to 3 pm. Naps overlap all over the place.
# When is *someone* napping, and when is everybody awake?
#
#     naps:     (9, 10) (13, 15) (14, 16) (11, 12) (15, 17) (20, 22) (21, 22)
#     merged:   (9, 10) (11, 12) (13, 17) (20, 22)
#
# The recipe:
#   1. Sort the naps by start time.
#   2. Walk through them. If a nap starts before the current block ends, it
#      joins the block (maybe making it longer). Otherwise it starts a new one.
#
# You'll see:
#   - a small struct, and a list of them: `[..]Nap`
#   - sorting structs by one of their fields
#   - "struct update": `Nap(finish: 17, ..last)` copies the nap `last` but
#     changes one field

struct Nap
    start: int
    finish: int

# Insertion sort by start time: like sorting playing cards in your hand, take
# each nap and slide it left until the one before it starts earlier.
fn sort_by_start(ref naps: [..]Nap)
    for i in 1..naps.len
        let nap = naps[i]
        var j = i - 1
        while j >= 0 and naps[j].start > nap.start
            naps[j + 1] = naps[j]
            j -= 1
        naps[j + 1] = nap

fn merge(naps: []Nap) -> [..]Nap
    var sorted: [..]Nap
    for nap in naps
        sorted.push(nap)
    sort_by_start(ref sorted)

    var merged: [..]Nap
    for nap in sorted
        if merged.len > 0 and nap.start <= merged[merged.len - 1].finish
            # Overlaps (or touches) the current block: stretch the block.
            let last = merged[merged.len - 1]
            merged[merged.len - 1] = Nap(finish: max(last.finish, nap.finish), ..last)
        else
            merged.push(nap)
    sorted.free()
    return merged

fn print_naps(label: str, naps: []Nap)
    write("{label:-9}")
    for nap in naps
        write(" ({nap.start}, {nap.finish})")
    print("")

fn main()
    let naps = [
        Nap(9, 10), Nap(13, 15), Nap(14, 16), Nap(11, 12),
        Nap(15, 17), Nap(20, 22), Nap(21, 22),
    ]
    print_naps("naps:", naps)

    var merged = merge(naps)
    print_naps("merged:", merged)

    # The gaps between merged blocks, inside a day from 8 to 23, are when
    # all three friends are awake.
    print("")
    print("everyone is awake:")
    var awake_from = 8
    for block in merged
        if block.start > awake_from
            print("  {awake_from:2}:00 - {block.start:2}:00")
        awake_from = block.finish
    if awake_from < 23
        print("  {awake_from:2}:00 - 23:00")
    merged.free()
```

## The snail and the hare (linked lists)
id: example-snail-and-hare
ask: snail and hare | snail and hare example | linked lists, and catching a loop
tags: example, example program
level: intermediate

Linked lists, and catching a loop. Along the way it uses `new`, pointers, `null` and recursion.

```snail
# The snail and the hare (linked lists)
#
# A linked list is a chain of little boxes. Each box holds a value and a
# pointer to the next box; the last box points to nothing (`null`).
#
#     [1] -> [2] -> [3] -> [4] -> null
#
# We'll build one, reverse it, and then solve a famous puzzle: does a chain
# loop back on itself somewhere? Send a snail and a hare along it. The snail
# moves one box per turn, the hare two. If the chain ends, the hare reaches
# the end. If it loops, the hare goes round and round and eventually lands
# on the same box as the snail. (This is "Floyd's cycle detection".)
#
# You'll see:
#   - `new Box`, which makes one box in memory, and `free` to give it back
#   - pointers (`*Box`), `null`, and `.` reaching through a pointer
#   - recursion: a function that calls itself

struct Box
    value: int
    next: *Box

# Builds the chain first -> ... -> last.
fn make_chain(first: int, last: int) -> *Box
    var head: *Box = null
    var v = last
    while v >= first
        let b = new Box
        b.value = v
        b.next = head           # new boxes go in front, so build back to front
        head = b
        v -= 1
    return head

fn print_chain(head: *Box)
    var b = head
    while b != null
        write("[{b.value}] -> ")
        b = b.next
    print("null")

# Turn every arrow around, one box at a time:
#   before:  done <- [b]    [b.next] -> ...
#   after:   done <- [b] <- ...
fn reverse(head: *Box) -> *Box
    var done: *Box = null       # the part already reversed
    var b = head
    while b != null
        let rest = b.next
        b.next = done
        done = b
        b = rest
    return done

# Printing backwards without reversing: first print the rest, then this box.
fn print_backwards(b: *Box)
    if b == null
        return
    print_backwards(b.next)
    write(" [{b.value}]")

# The race. Returns true if the chain loops.
fn has_loop(head: *Box) -> bool
    var snail = head
    var hare = head
    while hare != null and hare.next != null
        snail = snail.next
        hare = hare.next.next
        if snail == hare
            return true
    return false

fn free_chain(head: *Box)
    var b = head
    while b != null
        let rest = b.next
        free(b)
        b = rest

fn main()
    var chain = make_chain(1, 6)
    print_chain(chain)
    chain = reverse(chain)
    print_chain(chain)
    write("backwards:")
    print_backwards(chain)
    print("")
    print("does it loop? {has_loop(chain)}")

    # Now bend the end of the chain back to the box holding 4:
    #   [6] -> [5] -> [4] -> [3] -> [2] -> [1] -+
    #                  ^------------------------+
    var last = chain
    while last.next != null
        last = last.next
    var four = chain
    while four.value != 4
        four = four.next
    last.next = four
    print("after bending it: does it loop? {has_loop(chain)}")

    # A looping chain has no end, so straighten it before freeing,
    # or free_chain would go round forever.
    last.next = null
    free_chain(chain)
```

## The morning routine (topological sort)
id: example-morning-routine
ask: morning routine | morning routine example | put tasks in an order that obeys every rule
tags: example, example program
level: intermediate

Put tasks in an order that obeys every rule. Along the way it uses `[Task]int`, `Task.count` and slices of tuples.

```snail
# The morning routine (topological sort)
#
# The snail has a lot to do before leaving the house, and some things must
# happen before others: you can't put on your shell polish before you've
# washed your shell. Given rules like "A before B", find an order that obeys
# every rule.
#
# Kahn's method:
#   1. For each task, count how many tasks must come before it.
#   2. Any task with a count of 0 is ready. Do one (we pick the first ready
#      task in the list, so the answer is always the same).
#   3. Doing it means one less thing blocks each task that waited on it, so
#      lower their counts. Repeat.
# If tasks are left over but none is ready, the rules go in a circle and no
# order can work.
#
# You'll see:
#   - arrays indexed by an enum: `[Task]int` holds one number per task
#   - `Task.count`, the number of tasks, and `i as Task` to turn a number
#     into a task
#   - a slice of tuples, `[](Task, Task)`, as a function parameter

enum Task: u8
    WakeUp
    Stretch
    WashShell
    PolishShell
    EatLeaves
    DrinkDew
    PackBag
    Leave

const Rules = [
    (WakeUp, Stretch),
    (WakeUp, DrinkDew),
    (Stretch, WashShell),
    (WashShell, PolishShell),
    (DrinkDew, EatLeaves),
    (EatLeaves, PackBag),
    (PolishShell, Leave),
    (PackBag, Leave),
]

fn plan(rules: [](Task, Task))
    # Step 1: how many tasks must happen before each task?
    var waiting_on: [Task]int
    for (before, after) in rules
        waiting_on[after] += 1

    var done: [Task]bool
    var finished = 0
    var step = 1
    while finished < Task.count
        # Step 2: find the first task that's ready.
        var found = false
        var task = WakeUp
        for i in 0..Task.count
            let t = i as Task
            if not done[t] and waiting_on[t] == 0
                task = t
                found = true
                break
        if not found
            print("  stuck! the tasks left over wait on each other in a circle")
            return

        print("  {step}. {task}")
        done[task] = true
        finished += 1
        step += 1

        # Step 3: this task no longer blocks anything.
        for (before, after) in rules
            if before == task
                waiting_on[after] -= 1

fn main()
    print("A plan that obeys every rule:")
    plan(Rules)

    # A silly extra rule: no stretching until your shell is polished. But
    # polishing needs washing, and washing needs stretching: a circle.
    print("")
    print("With one impossible rule added:")
    var silly: [..](Task, Task)
    for rule in Rules
        silly.push(rule)
    silly.push((PolishShell, Stretch))
    plan(silly)
    silly.free()
```

## Crossing the garden (Dijkstra's shortest path)
id: example-garden-path
ask: garden path | garden path example | the quickest way across a muddy garden
tags: example, example program
level: intermediate

The quickest way across a muddy garden. Along the way it uses a priority queue and Dijkstra's method.

```snail
# Crossing the garden (Dijkstra's shortest path)
#
# The snail starts at S and wants to reach the juicy lettuce at G.
#   .  grass: 1 minute per step
#   ~  mud:   5 minutes per step (sticky!)
#   #  rocks: can't go there
# What is the quickest route?
#
# Dijkstra's method: keep a "to do" pile of places we can reach, each with
# the time it takes to get there. Always take the quickest one out next.
# The first time a place comes out of the pile, we know its best time for
# sure, because every other way there would have to pass through something
# slower. Then add its neighbors to the pile, and repeat until we reach G.
#
# The pile is a "priority queue", built as a binary heap: a tree stored in a
# list, where every parent is quicker than its two children, so the quickest
# place is always at the front.
#
# You'll see:
#   - a struct holding a list, with methods that keep it in heap order
#   - a constant map made of text rows: `Garden[y][x]` is one character
#   - global arrays sized by constants

const Garden = [
    "S..#~~~~~~#..G",
    "...#~~~~~~#...",
    ".#.#~~~~~~#.#.",
    ".#..~~~~~~..#.",
    ".##.~~~~~~.##.",
    "..#........#..",
    "#...######...#",
]
const W = 14
const H = 7
const Cells = W * H
const Never = 1000000          # "not reached yet"

# A place in the pile: which cell (numbered y * W + x) and how long to get there.
struct Visit
    time: int
    cell: int

struct Pile
    items: [..]Visit

    fn push(v: Visit)
        # Put it at the end, then swap it upward while it beats its parent.
        items.push(v)
        var i = items.len - 1
        while i > 0
            let parent = (i - 1) / 2
            if items[parent].time <= items[i].time
                break
            swap(parent, i)
            i = parent

    fn pop() -> Visit
        # Take the front. Move the last item to the front, then swap it
        # downward while one of its children is quicker.
        let best = items[0]
        items[0] = items[items.len - 1]
        items.pop()
        var i = 0
        loop
            let left = 2 * i + 1
            let right = left + 1
            var quickest = i
            if left < items.len and items[left].time < items[quickest].time
                quickest = left
            if right < items.len and items[right].time < items[quickest].time
                quickest = right
            if quickest == i
                break
            swap(i, quickest)
            i = quickest
        return best

    fn swap(a: int, b: int)
        let t = items[a]
        items[a] = items[b]
        items[b] = t

var best_time: [Cells]int
var came_from: [Cells]int

fn step_cost(ground: u8, mud_cost: int) -> int
    return ground == '~' ? mud_cost : 1

fn find_path(mud_cost: int)
    for c in 0..Cells
        best_time[c] = Never
        came_from[c] = -1

    let start = 0               # top left
    let goal = W - 1            # top right
    var pile: Pile
    best_time[start] = 0
    pile.push(Visit(0, start))

    while pile.items.len > 0
        let here = pile.pop()
        if here.time > best_time[here.cell]
            continue                # an old, slower entry: skip it
        if here.cell == goal
            break
        let x = here.cell % W
        let y = here.cell / W
        for (dx, dy) in [(1, 0), (-1, 0), (0, 1), (0, -1)]
            let nx = x + dx
            let ny = y + dy
            if nx < 0 or nx >= W or ny < 0 or ny >= H
                continue
            if Garden[ny][nx] == '#'
                continue
            let next = ny * W + nx
            let time = here.time + step_cost(Garden[ny][nx], mud_cost)
            if time < best_time[next]
                best_time[next] = time
                came_from[next] = here.cell
                pile.push(Visit(time, next))
    pile.items.free()

    # Follow came_from back from the goal to mark the path with *.
    var map: [H][W]u8
    for y in 0..H
        for x in 0..W
            map[y][x] = Garden[y][x]
    var c = came_from[goal]
    while c != start
        map[c / W][c % W] = '*'
        c = came_from[c]

    print("mud costs {mud_cost}: the trip takes {best_time[goal]} minutes")
    for y in 0..H
        print("    {map[y][0..W] as str}")

fn main()
    find_path(5)
    print("")
    # If the mud were as easy as grass, the snail would go straight through.
    find_path(1)
```

## Counting islands (flood fill)
id: example-islands
ask: islands | islands example | count and name the islands in a pond
tags: example, example program
level: intermediate

Count and name the islands in a pond. Along the way it uses 2D arrays, a queue and breadth-first search.

```snail
# Counting islands (flood fill)
#
# Here is a map of a pond: # is land, . is water. Land squares that touch
# up, down, left or right belong to the same island. How many islands are
# there, and how big is each one?
#
# Scan the map. Whenever we find land that has no island name yet, we have
# found a new island. Give it the next letter and "flood" outwards from
# there: a queue holds the squares still to look at, and every land
# neighbor gets the same letter and joins the queue. When the queue is
# empty, the whole island is named.
#
# You'll see:
#   - a 2D array, `[H][W]u8`: H rows of W characters
#   - a queue made from an array and two positions (read from the front,
#     write at the back): this is "breadth-first search"
#   - tuples in a loop: `for (dx, dy) in [(1, 0), ...]`

const Pond = [
    "..##.......#....",
    ".###...........#",
    "..#....###....##",
    ".......#.#......",
    ".##....###..#...",
    ".##.........##..",
    ".....#.......#..",
    "#...###.........",
]
# Look for the ring-shaped island: it has a little lake in the middle. The
# lake isn't joined to the rest of the pond, but it's still water, not land.
const W = 16
const H = 8

var map: [H][W]u8

# Names the island containing (x, y) with `name` and returns its size.
fn flood(x: int, y: int, name: u8) -> int
    var queue: [W * H](int, int)
    var front = 0
    var back = 0
    queue[back] = (x, y)
    back += 1
    map[y][x] = name
    var size = 0

    while front < back
        let (cx, cy) = queue[front]
        front += 1
        size += 1
        for (dx, dy) in [(1, 0), (-1, 0), (0, 1), (0, -1)]
            let nx = cx + dx
            let ny = cy + dy
            if nx < 0 or nx >= W or ny < 0 or ny >= H
                continue
            if map[ny][nx] == '#'
                map[ny][nx] = name      # name it now, so it joins the queue only once
                queue[back] = (nx, ny)
                back += 1
    return size

fn main()
    for y in 0..H
        for x in 0..W
            map[y][x] = Pond[y][x]

    var sizes: [26]int
    var islands = 0
    for y in 0..H
        for x in 0..W
            if map[y][x] == '#'
                let name = 'A' + islands
                sizes[islands] = flood(x, y, name)
                islands += 1

    print("found {islands} islands:")
    print("")
    for y in 0..H
        print("    {map[y][0..W] as str}")
    print("")
    for i in 0..islands
        let name: u8 = 'A' + i
        let s = sizes[i] == 1 ? "" : "s"
        print("    island {name:c}: {sizes[i]} square{s}")
```

## Autocomplete (a trie)
id: example-autocomplete
ask: autocomplete | autocomplete example | type "sn", get snack, snail, snore
tags: example, example program
level: intermediate

Type "sn", get snack, snail, snore. Along the way it uses a trie stored in one list.

```snail
# Autocomplete (a trie)
#
# Type "sn" and get suggestions: snack, snail, snore, snow... How does a
# phone keyboard find them so fast?
#
# A trie is a tree of letters. The root is "nothing typed yet", and each
# step down adds one letter, so every word is a path from the root:
#
#     (root) - s - n - a - i - l      snail
#                    \   \
#                     o   c - k      snack
#                     ...
#
# Words with the same start share the same path. To autocomplete, walk down
# the letters typed so far, then list every word below that point. Visiting
# children in a-to-z order lists the words in dictionary order for free.
#
# You'll see:
#   - a "node pool": all nodes live in one list and refer to each other by
#     position, which is simple and fast
#   - an array inside a struct: `next: [26]int`, one slot per letter
#   - a recursive function that builds up a word in a buffer as it goes

struct Node
    next: [26]int       # the child for each letter a..z, or 0 for none
    ends_word: bool     # does a word end here?
    words_below: int    # how many words pass through this node

struct Trie
    nodes: [..]Node

    fn add_word(word: str)
        if nodes.len == 0
            nodes.add()     # node 0 is the root. It is nobody's child, so 0 can mean "none".
        var n = 0
        for c in word as []u8
            let letter = c - 'a'
            if nodes[n].next[letter] == 0
                let child = nodes.len
                nodes.add()
                nodes[n].next[letter] = child
            n = nodes[n].next[letter]
            nodes[n].words_below += 1
        nodes[n].ends_word = true

    # The node reached by typing `prefix`, or 0 if no word starts that way.
    fn find(prefix: str) -> int
        var n = 0
        for c in prefix as []u8
            n = nodes[n].next[c - 'a']
            if n == 0
                return 0
        return n

    # Prints every word at or below node n. `word[0..length]` is the path so far.
    fn list_words(n: int, ref word: [32]u8, length: int)
        if nodes[n].ends_word
            write(" {word[0..length] as str}")
        for letter in 0..26
            let child = nodes[n].next[letter]
            if child != 0
                word[length] = 'a' + letter
                list_words(child, ref word, length + 1)

    fn suggest(prefix: str)
        write("{prefix:-6}->")
        let n = find(prefix)
        if n == 0
            print(" (nothing)")
            return
        var word: [32]u8
        for i in 0..prefix.len
            word[i] = prefix[i]
        list_words(n, ref word, prefix.len)
        let count = nodes[n].words_below
        let s = count == 1 ? "" : "s"
        print("   ({count} word{s})")

const Words = [
    "snail", "snack", "snap", "snore", "snow", "snowball", "snooze",
    "slow", "slug", "slime", "sleep", "slide", "shell", "shelter",
    "sheep", "leaf", "lettuce", "leap", "dew", "dewdrop",
]

fn main()
    var trie: Trie
    for w in Words
        trie.add_word(w)
    print("{Words.len} words, {trie.nodes.len} letter nodes")
    print("")
    for typed in ["sn", "sno", "sl", "she", "le", "dew", "snail", "x"]
        trie.suggest(typed)
    trie.nodes.free()
```

## Really big numbers
id: example-big-numbers
ask: big numbers | big numbers example | 100! and 2^1000, digit by digit
tags: example, example program
level: intermediate

100! and 2^1000, digit by digit. Along the way it uses growing lists and carrying.

```snail
# Really big numbers
#
# 100! ("100 factorial") is 1 * 2 * 3 * ... * 100. It has 158 digits, far too
# many for any built-in number type (the biggest, u64, stops at 20 digits).
#
# So we do what you learned in school: keep the number as a list of digits,
# and multiply digit by digit, carrying the overflow to the next digit.
#
#       47
#     *  6
#     ----     7 * 6 = 42: write 2, carry 4
#      282     4 * 6 + 4 = 28: write 8, carry 2, then write the 2
#
# We store the digits backwards (ones digit first), so the number can grow
# at the end of the list when a carry is left over.
#
# You'll see:
#   - a list of digits, `[..]u8`, that grows as the number does
#   - `ref` so a function can change the caller's number
#   - division and remainder doing the carrying: 28 / 10 = 2, 28 % 10 = 8

fn multiply(ref digits: [..]u8, by: int)
    var carry = 0
    for i in 0..digits.len
        let product = digits[i] * by + carry
        digits[i] = product % 10
        carry = product / 10
    while carry > 0
        digits.push(carry % 10)
        carry /= 10

fn factorial(n: int) -> [..]u8
    var digits: [..]u8
    digits.push(1)
    for k in 2..n + 1
        multiply(ref digits, k)
    return digits

fn power_of_two(n: int) -> [..]u8
    var digits: [..]u8
    digits.push(1)
    for k in 0..n
        multiply(ref digits, 2)
    return digits

fn digit_sum(digits: []u8) -> int
    var sum = 0
    for d in digits
        sum += d
    return sum

# Prints the digits biggest first, 60 to a line.
fn show(name: str, digits: []u8)
    print("{name} has {digits.len} digits (they add up to {digit_sum(digits)}):")
    var i = digits.len - 1
    var on_line = 0
    write("    ")
    while i >= 0
        write("{digits[i]}")
        on_line += 1
        if on_line == 60 and i > 0
            write("\n    ")
            on_line = 0
        i -= 1
    print("")
    print("")

fn main()
    # Small ones first, to check we got it right: 20! still fits in a u64.
    var check: u64 = 1
    for k in 2..21
        check *= k
    var twenty = factorial(20)
    show("20!", twenty)
    print("    (a u64 says {check})")
    print("")

    # The number of ways to shuffle a deck of 52 cards.
    var deck = factorial(52)
    show("52!", deck)

    var hundred = factorial(100)
    show("100!", hundred)

    var two = power_of_two(1000)
    show("2^1000", two)

    twenty.free()
    deck.free()
    hundred.free()
    two.free()
```

## The Game of Life
id: example-game-of-life
ask: game of life | game of life example | blinkers, blocks and a glider
tags: example, example program
level: intermediate

Blinkers, blocks and a glider. Along the way it uses arrays copied by value and wrapping edges.

```snail
# The Game of Life
#
# A grid of cells, each alive (#) or dead (.). Every turn, all cells update
# at once by counting their 8 neighbors:
#   - a live cell with 2 or 3 live neighbors stays alive; otherwise it dies
#     (of loneliness or crowding)
#   - a dead cell with exactly 3 live neighbors comes alive
#
# From those two rules come creatures that blink, sit still, or crawl across
# the grid. Below are a "blinker" (top left), a "block" (bottom left) and a
# "glider" (right), which shuffles one square diagonally every 4 turns.
# Snail-paced, just the way we like it.
#
# The edges wrap around: walk off the right side and you come back on the
# left, like an old video game.
#
# You'll see:
#   - arrays are values: `let before = grid` makes a full copy, so we can
#     read the old turn while writing the new one
#   - `%` to wrap around the edges
#   - a constant pattern made of text rows

const W = 14
const H = 10

const Start = [
    "..............",
    "..............",
    "..###.....#...",
    "...........#..",
    ".........###..",
    "..............",
    "..............",
    "..##..........",
    "..##..........",
    "..............",
]

fn live_neighbors(grid: [H][W]bool, x: int, y: int) -> int
    var count = 0
    for dy in -1..2
        for dx in -1..2
            if dx == 0 and dy == 0
                continue                    # don't count the cell itself
            # Adding W (or H) first keeps the numbers positive, so -1 wraps
            # to the far edge instead of staying negative.
            let nx = (x + dx + W) % W
            let ny = (y + dy + H) % H
            if grid[ny][nx]
                count += 1
    return count

fn step(ref grid: [H][W]bool)
    let before = grid                       # a full copy of the old turn
    for y in 0..H
        for x in 0..W
            let n = live_neighbors(before, x, y)
            grid[y][x] = n == 3 or (before[y][x] and n == 2)

fn main()
    var grid: [H][W]bool
    for y in 0..H
        for x in 0..W
            grid[y][x] = Start[y][x] == '#'

    # Collect five turns and print them side by side.
    var turns: [5][H][W]bool
    for t in 0..5
        turns[t] = grid
        step(ref grid)

    for t in 0..5
        write("turn {t}")
        if t < 4
            write("           ")
    print("")
    for y in 0..H
        for t in 0..5
            for x in 0..W
                write(turns[t][y][x] ? "#" : ".")
            if t < 4
                write("   ")
        print("")
```

## Edit distance
id: example-edit-distance
ask: edit distance | edit distance example | how many edits turn snail into nails
tags: example, example program
level: intermediate

How many edits turn snail into nails?. Along the way it uses dynamic programming tables.

```snail
# Edit distance
#
# How many single-letter changes turn one word into another? Each change is
# one of: insert a letter, delete a letter, or replace a letter.
#
#     snail -> nails:  delete s, keep n a i l, insert s.  2 changes.
#
# Spell checkers use this to guess what you meant to type.
#
# This is "dynamic programming": solve all the small versions of the problem
# first, and build the big answer out of them. We fill a table where
#
#     cost[i][j] = changes needed to turn the first i letters of `from`
#                  into the first j letters of `to`
#
# Each square only needs three squares we already filled in: the one above
# (delete), to the left (insert) and up-left (keep or replace).
# Then we walk back from the bottom-right corner to see which changes we made.
#
# You'll see:
#   - a 2D table, `[16][16]int`, filled in row by row
#   - `min` with three values: min(a, min(b, c))
#   - walking a table backwards to rebuild the answer

const MaxLetters = 15

var cost: [MaxLetters + 1][MaxLetters + 1]int

fn fill_table(from: str, to: str) -> int
    # Turning i letters into nothing takes i deletes, and turning nothing
    # into j letters takes j inserts.
    for i in 0..from.len + 1
        cost[i][0] = i
    for j in 0..to.len + 1
        cost[0][j] = j

    for i in 1..from.len + 1
        for j in 1..to.len + 1
            let same = from[i - 1] == to[j - 1]
            let replace = cost[i - 1][j - 1] + (same ? 0 : 1)
            let delete = cost[i - 1][j] + 1
            let insert = cost[i][j - 1] + 1
            cost[i][j] = min(replace, min(delete, insert))
    return cost[from.len][to.len]

fn print_table(from: str, to: str)
    write("      ")
    for j in 0..to.len
        write("  {to[j]:c}")
    print("")
    for i in 0..from.len + 1
        if i == 0
            write("   ")
        else
            write("  {from[i - 1]:c}")
        for j in 0..to.len + 1
            write("{cost[i][j]:3}")
        print("")

# Walk back from the corner. At each square, find which neighbor we came from.
# Steps are found last to first, so collect them and print them reversed.
fn print_steps(from: str, to: str)
    var steps: [..]str
    var i = from.len
    var j = to.len
    while i > 0 or j > 0
        var buffer: [64]u8
        if i > 0 and j > 0 and from[i - 1] == to[j - 1] and cost[i][j] == cost[i - 1][j - 1]
            i -= 1
            j -= 1
            continue                        # a kept letter: not a change
        elif i > 0 and j > 0 and cost[i][j] == cost[i - 1][j - 1] + 1
            steps.push(keep_text(format(&buffer, "replace {from[i - 1]:c} with {to[j - 1]:c}")))
            i -= 1
            j -= 1
        elif i > 0 and cost[i][j] == cost[i - 1][j] + 1
            steps.push(keep_text(format(&buffer, "delete {from[i - 1]:c}")))
            i -= 1
        else
            steps.push(keep_text(format(&buffer, "insert {to[j - 1]:c}")))
            j -= 1
    var k = steps.len - 1
    while k >= 0
        print("    {steps[k]}")
        k -= 1

# `format` writes into a buffer that is reused, so copy the text somewhere
# that lasts. Here: a fresh list of bytes that we never free.
fn keep_text(text: str) -> str
    var bytes: [..]u8
    for c in text as []u8
        bytes.push(c)
    return bytes[0..bytes.len] as str

fn main()
    let changes = fill_table("snail", "nails")
    print("snail -> nails takes {changes} changes:")
    print("")
    print_table("snail", "nails")
    print("")
    print_steps("snail", "nails")

    print("")
    let pairs = [("kitten", "sitting"), ("slow", "flow"), ("shell", "hello"), ("leaf", "lettuce")]
    for (from, to) in pairs
        let n = fill_table(from, to)
        let s = n == 1 ? "" : "s"
        print("{from} -> {to}: {n} change{s}")
        print_steps(from, to)
```

## Sudoku solver
id: example-sudoku
ask: sudoku | sudoku example | solves a famously hard sudoku
tags: example, example program
level: advanced

Solves a famously hard sudoku. Along the way it uses `@bits` digit sets and backtracking.

```snail
# Sudoku solver
#
# Fill the grid so every row, every column and every 3x3 box holds the
# digits 1 to 9 exactly once. The puzzle below is famously hard for people.
# A computer solves it in a blink, as long as it guesses cleverly.
#
# How we do it:
#   - For each row, column and box, keep a set of the digits already used.
#     The digits a cell may still take are the ones in none of its three sets.
#   - Find the empty cell with the FEWEST possible digits. If it has none,
#     an earlier guess was wrong: go back. If it has one, it's forced.
#   - Otherwise try each possible digit in turn, and solve the rest.
#     ("Backtracking": guess, and undo the guess if it leads nowhere.)
# Picking the most constrained cell first is what makes it fast: most
# "guesses" end up being forced moves.
#
# A set of digits fits in one number: bit 1 means "1 is in the set", bit 2
# means "2 is in", and so on. Adding, removing and testing are single steps.
#
# You'll see:
#   - `@bits(int) type Digits = u16`: a set of numbers stored as bits, where
#     `for d in set` visits each digit in the set
#   - `.count` (how many bits are set) and `d in set` (is bit d set?)
#   - recursion with an "undo" step after each guess

@bits(int)
type Digits = u16

const AllDigits: Digits = 0b1111111110      # bits 1 through 9

const Puzzle = [
    "8........",
    "..36.....",
    ".7..9.2..",
    ".5...7...",
    "....457..",
    "...1...3.",
    "..1....68",
    "..85...1.",
    ".9....4..",
]

struct Board
    cell: [9][9]int         # 0 means empty
    in_row: [9]Digits
    in_column: [9]Digits
    in_box: [9]Digits
    guesses: int

    fn box_of(r: int, c: int) -> int
        return (r / 3) * 3 + c / 3

    fn place(r: int, c: int, d: int)
        cell[r][c] = d
        in_row[r] |= 1 << d
        in_column[c] |= 1 << d
        in_box[box_of(r, c)] |= 1 << d

    fn remove(r: int, c: int, d: int)
        cell[r][c] = 0
        in_row[r] &= ~(1 << d)
        in_column[c] &= ~(1 << d)
        in_box[box_of(r, c)] &= ~(1 << d)

    # The digits cell (r, c) may still take.
    fn options(r: int, c: int) -> Digits
        let used = in_row[r] | in_column[c] | in_box[box_of(r, c)]
        return AllDigits & ~used

    fn solve() -> bool
        # Find the empty cell with the fewest options.
        var best_r = -1
        var best_c = -1
        var best_count = 10
        for r in 0..9
            for c in 0..9
                if cell[r][c] == 0
                    let n = options(r, c).count
                    if n < best_count
                        best_r = r
                        best_c = c
                        best_count = n
        if best_r < 0
            return true             # no empty cells left: solved!

        for d in options(best_r, best_c)
            if best_count > 1
                guesses += 1
            place(best_r, best_c, d)
            if solve()
                return true
            remove(best_r, best_c, d)    # that guess failed: undo it
        return false

    fn show()
        for r in 0..9
            if r > 0 and r % 3 == 0
                print("    ------+-------+------")
            write("   ")
            for c in 0..9
                if c > 0 and c % 3 == 0
                    write(" |")
                if cell[r][c] == 0
                    write(" .")
                else
                    write(" {cell[r][c]}")
            print("")

    # Every row, column and box must hold all nine digits.
    fn is_solved() -> bool
        for i in 0..9
            if in_row[i] != AllDigits or in_column[i] != AllDigits or in_box[i] != AllDigits
                return false
        return true

fn main()
    var board: Board
    var givens = 0
    for r in 0..9
        for c in 0..9
            let ch = Puzzle[r][c]
            if ch != '.'
                board.place(r, c, ch - '0')
                givens += 1

    print("The puzzle ({givens} digits given):")
    print("")
    board.show()

    # How many choices does the top-left empty cell have?
    let first = board.options(0, 1)
    write("\nCell (0, 1) could be:")
    for d in first
        write(" {d}")
    print("  ({first.count} options; is 4 one? {4 in first})")

    if board.solve() and board.is_solved()
        print("\nSolved, after {board.guesses} real guesses:")
        print("")
        board.show()
    else
        print("no solution")
```

## N queens
id: example-n-queens
ask: n queens | n queens example | counts queen placements on boards up to 12 x 12
tags: example, example program
level: advanced

Counts queen placements on boards up to 12 x 12. Along the way it uses bit tricks and looping over set bits.

```snail
# N queens
#
# Place N chess queens on an N x N board so that no two attack each other:
# no two in the same row, the same column, or the same diagonal. How many
# ways are there? For the usual 8 x 8 board the answer is 92.
#
# We place one queen per row, top to bottom. For each row we need the
# squares not attacked by the queens above. Three bit masks track that:
#   - columns:  which columns already have a queen
#   - downhill: which squares in THIS row are hit by a \ diagonal
#   - uphill:   which squares in THIS row are hit by a / diagonal
# Going down one row, every \ diagonal moves one square right and every /
# diagonal one square left, so the masks just shift by one: `<< 1`, `>> 1`.
#
#     free squares  =  everything  minus  (columns | downhill | uphill)
#
# One OR and one AND find every safe square in a row at once. That makes
# this one of the fastest ways to count queen placements.
#
# You'll see:
#   - bit tricks on `u32` numbers: `|`, `&`, `~`, `<<`, `>>`
#   - `for bit in free`: visit each set bit of a number, lowest first
#   - recursion that returns a count

fn count(n: int, columns: u32, downhill: u32, uphill: u32) -> int
    let everything: u32 = (1 << n) - 1
    if columns == everything
        return 1                    # a queen in every column: one solution
    let free = everything & ~(columns | downhill | uphill)
    var total = 0
    for bit in free
        let queen: u32 = 1 << bit
        total += count(n, columns | queen, (downhill | queen) << 1, (uphill | queen) >> 1)
    return total

# Finds the first solution and records each row's column in `place`.
fn first_solution(n: int, row: int, columns: u32, downhill: u32, uphill: u32,
        ref place: [16]int) -> bool
    if row == n
        return true
    let everything: u32 = (1 << n) - 1
    let free = everything & ~(columns | downhill | uphill)
    for bit in free
        let queen: u32 = 1 << bit
        place[row] = bit
        if first_solution(n, row + 1, columns | queen, (downhill | queen) << 1,
                (uphill | queen) >> 1, ref place)
            return true
    return false

fn main()
    for n in 1..13
        let ways = count(n, 0, 0, 0)
        let s = ways == 1 ? "" : "s"
        print("{n:2} x {n:-2}  {ways:6} way{s}")

    var place: [16]int
    if first_solution(8, 0, 0, 0, 0, ref place)
        print("")
        print("The first of the 92 for an 8 x 8 board:")
        print("")
        for row in 0..8
            write("    ")
            for col in 0..8
                if col > 0
                    write(" ")
                write(place[row] == col ? "Q" : ".")
            print("")
```

## A tiny regular expression engine
id: example-regex
ask: regex | regex example | a regular expression engine, and why a naive one blows up
tags: example, example program
level: advanced

A regular expression engine, and why a naive one blows up. Along the way it uses 256-bit character sets and two algorithms checked against each other.

```snail
# A tiny regular expression engine
#
# A regular expression ("regex") is a little pattern for searching text:
#
#     sn.il       "sn", any one character, then "il":  snail, snoil
#     colou?r     the u is optional:                   color, colour
#     [a-z]+      one or more lower-case letters
#     ^\d+$       the WHOLE text (^ start, $ end) is digits
#
# Our engine understands:  .  [abc]  [a-z]  [^abc]  \d \w \s  \.  ?  *  +  ^  $
#
# The usual first attempt is "backtracking": try one way, and if it fails,
# back up and try another. It is simple, but some patterns make it try an
# astronomical number of ways. We'll build it, then build the fast way:
#
# Picture the pattern as a row of stepping stones, one per piece, with the
# finish line after the last stone. Instead of trying one route at a time,
# keep track of EVERY stone we could be standing on at once. Read a
# character, and move all of them together. The whole set of stones fits in
# one 64-bit number, one bit per stone. The time is now (text length) x
# (pattern length) at worst, always. This is the idea behind real tools such
# as grep (Ken Thompson's construction).
#
# You'll see:
#   - a 256-bit set of characters, as four u64 numbers
#   - an enum for how often a piece may repeat
#   - `i in states`: is bit i set? and `for i in states`: visit every set bit
#   - two algorithms for the same job, checked against each other

enum Repeat: u8
    Once        # exactly once
    Maybe       # ?  zero or one time
    Many        # *  zero or more times

# One piece of a pattern: a set of characters it accepts, and a repeat.
struct Piece
    accepts: [4]u64         # bit c says whether character c is accepted
    repeat: Repeat

    fn allow(c: u8)
        accepts[c >> 6] |= 1 << (c & 63)

    fn allow_range(low: u8, high: u8)
        for c in low..high + 1
            allow(c)

    fn matches(c: u8) -> bool
        return (accepts[c >> 6] >> (c & 63)) & 1 != 0

const MaxPieces = 63        # stone 63 is the finish line, bit 63 of a u64

struct Pattern
    pieces: [MaxPieces]Piece
    count: int
    from_start: bool        # ^ at the front
    to_end: bool            # $ at the back
    problem: str            # empty if the pattern made sense

# ---- Reading a pattern -------------------------------------------------------

fn add_escape(ref piece: Piece, c: u8)
    match c
        'd'
            piece.allow_range('0', '9')
        'w'
            piece.allow_range('a', 'z')
            piece.allow_range('A', 'Z')
            piece.allow_range('0', '9')
            piece.allow('_')
        's'
            piece.allow(' ')
            piece.allow('\t')
            piece.allow('\n')
        else
            piece.allow(c)          # \. means a real dot, and so on

fn compile(text: str) -> Pattern
    var p: Pattern
    var i = 0
    if text.len > 0 and text[0] == '^'
        p.from_start = true
        i = 1
    while i < text.len
        let c = text[i]
        if c == '$' and i == text.len - 1
            p.to_end = true
            break
        if c == '?' or c == '*' or c == '+'
            p.problem = "a repeat with nothing before it"
            return p

        var piece: Piece
        if c == '.'
            piece.allow_range(0, 255)
            i += 1
        elif c == '\\' and i + 1 < text.len
            add_escape(ref piece, text[i + 1])
            i += 2
        elif c == '['
            # A class like [a-z_] or, with ^, everything except: [^0-9]
            i += 1
            let negate = i < text.len and text[i] == '^'
            if negate
                i += 1
            while i < text.len and text[i] != ']'
                if text[i] == '\\' and i + 1 < text.len
                    add_escape(ref piece, text[i + 1])
                    i += 2
                elif i + 2 < text.len and text[i + 1] == '-' and text[i + 2] != ']'
                    piece.allow_range(text[i], text[i + 2])
                    i += 3
                else
                    piece.allow(text[i])
                    i += 1
            if i >= text.len
                p.problem = "a [ without its ]"
                return p
            i += 1                  # skip the ]
            if negate
                for k in 0..4
                    piece.accepts[k] = ~piece.accepts[k]
        else
            piece.allow(c)
            i += 1

        # A repeat after the piece? x+ is the same as x x*, so it becomes two.
        if i < text.len and (text[i] == '?' or text[i] == '*' or text[i] == '+')
            let r = text[i]
            i += 1
            if r == '+'
                if p.count == MaxPieces
                    p.problem = "too long"
                    return p
                p.pieces[p.count] = piece
                p.count += 1
                piece.repeat = Many
            else
                piece.repeat = r == '?' ? Maybe : Many
        if p.count == MaxPieces
            p.problem = "too long"
            return p
        p.pieces[p.count] = piece
        p.count += 1
    return p

# ---- The fast way: all the stones at once --------------------------------------

# A piece that may be skipped (? or *) lets you hop to the next stone for
# free. Going left to right, every hop is seen, even several in a row.
fn add_hops(p: *Pattern, stones: u64) -> u64
    var s = stones
    for i in 0..p.count
        if i in s and p.pieces[i].repeat != Once
            s |= 1 << (i + 1)
    return s

fn search(p: *Pattern, text: str) -> bool
    let finish: u64 = 1 << p.count
    var stones = add_hops(p, 1)                 # we start on stone 0
    for pos in 0..text.len
        if stones & finish != 0 and not p.to_end
            return true
        let c = text[pos]
        var next: u64 = 0
        for i in stones
            if i < p.count and p.pieces[i].matches(c)
                # A * piece may match again, so we stay on its stone.
                next |= p.pieces[i].repeat == Many ? 1 << i : 1 << (i + 1)
        if not p.from_start
            next |= 1                           # a match may also start here
        stones = add_hops(p, next)
    return stones & finish != 0

# ---- The simple way: one route at a time ---------------------------------------

var steps: i64 = 0

fn try_route(p: *Pattern, piece: int, text: str, pos: int) -> bool
    steps += 1
    if piece == p.count
        return not p.to_end or pos == text.len
    let here = &p.pieces[piece]
    let fits = pos < text.len and here.matches(text[pos])
    match here.repeat
        Once
            return fits and try_route(p, piece + 1, text, pos + 1)
        Maybe
            if fits and try_route(p, piece + 1, text, pos + 1)
                return true
            return try_route(p, piece + 1, text, pos)
        Many
            # Take as many as we can, then give them back one at a time.
            var end = pos
            while end < text.len and here.matches(text[end])
                end += 1
            loop
                if try_route(p, piece + 1, text, end)
                    return true
                if end == pos
                    return false
                end -= 1

fn search_slowly(p: *Pattern, text: str) -> bool
    for start in 0..text.len + 1
        if try_route(p, 0, text, start)
            return true
        if p.from_start
            break
    return false

# ---- Trying it out -------------------------------------------------------------

fn main()
    let tests = [
        ("sn.il", "a snail on a wall"),
        ("sn.il", "a snake on a wall"),
        ("colou?r", "what color?"),
        ("colou?r", "what colour?"),
        ("^[a-z]+@[a-z]+\\.com$", "slow@garden.com"),
        ("^[a-z]+@[a-z]+\\.com$", "slow@garden.org"),
        ("^\\d+$", "2026"),
        ("^\\d+$", "20x6"),
        ("gr[ae]y", "a grey shell"),
        ("^s.*l$", "snail"),
        ("^s.*l$", "snails"),
        ("[^a-z ]", "only lower case here"),
        ("[^a-z ]", "except for THIS"),
        ("\\w+\\s\\w+", "two words"),
        ("ab*c", "ac"),
        ("ab+c", "ac"),
    ]
    for (pattern, text) in tests
        var p = compile(pattern)
        let fast = search(&p, text)
        assert(fast == search_slowly(&p, text))     # both ways must agree
        let answer = fast ? "match   " : "no match"
        print("{answer}  {pattern:-22} \"{text}\"")

    var broken = compile("*oops")
    print("")
    print("compile(\"*oops\") says: {broken.problem}")

    # The trap: n optional a's followed by n a's, against a text of n a's.
    # The slow way tries about 2^n routes. The fast way barely notices.
    print("")
    print("  n    slow way: steps    fast way: steps")
    for n in [5, 10, 15, 20]
        var pattern: [..]u8
        var text: [..]u8
        pattern.push('^')
        for k in 0..n
            pattern.push('a')
            pattern.push('?')
        for k in 0..n
            pattern.push('a')
            text.push('a')
        pattern.push('$')
        var p = compile(pattern[0..pattern.len] as str)
        let t = text[0..text.len] as str
        steps = 0
        let slow = search_slowly(&p, t)
        let fast = search(&p, t)
        assert(slow and fast)
        print("{n:3}    {steps:15}    {t.len * p.count:15}")
        pattern.free()
        text.free()
```

## A tiny compiler and virtual machine
id: example-tiny-compiler
ask: tiny compiler | tiny compiler example | a lexer, a parser and a stack machine for a calculator language
tags: example, example program
level: advanced

A lexer, a parser and a stack machine for a calculator language. Along the way it uses enums, recursive methods and error messages with a `^`.

```snail
# A tiny compiler and virtual machine
#
# Snail itself is a compiler: it reads text and turns it into instructions
# a machine can run. This example builds a very small one for a calculator
# language with variables:
#
#     let width = 7
#     let area = width * (3 + 2)
#     print area - 1
#
# It works in three stages, like real compilers:
#   1. The lexer cuts a line into tokens: `let`, `width`, `=`, `7`.
#   2. The parser reads the tokens following the grammar below, and as it
#      recognizes each part it writes instructions for a "stack machine".
#   3. The virtual machine runs those instructions. It keeps a stack of
#      numbers: `Push 3` puts 3 on top, `Add` takes the top two numbers off
#      and puts their sum back.
#
#     (3 + 2) * 4   becomes   Push 3, Push 2, Add, Push 4, Multiply
#
# Mistakes are reported with a ^ under the place where things went wrong.
#
# You'll see:
#   - enums for token kinds and instructions, printed by name
#   - structs with methods that call each other recursively (the parser)
#   - `match` on an enum to run each instruction
#   - default parameters: `emit(Add)` and `emit(Push, 3)`

const Program = [
    "let width = 7",
    "let height = 3 + 2",
    "let area = width * height",
    "print area",
    "print (area - 5) / 2",
    "print 2 ^ 3 ^ 2",
    "print -width * -(height - 10)",
    "let shells = 12 % 5",
    "print shells * 1000 + area",
    "print lettuce + 1",
    "print (1 + 2",
    "let = 5",
    "print 10 / (width - 7)",
]

# ---- Stage 1: the lexer --------------------------------------------------------

enum Kind: u8
    Number
    Name
    Let
    Print
    Plus
    Minus
    Star
    Slash
    Percent
    Caret
    Open
    Close
    Equals
    End
    Unknown

struct Token
    kind: Kind
    text: str
    at: int             # where it starts in the line, for error messages
    value: i64          # for numbers

fn is_digit(c: u8) -> bool
    return c >= '0' and c <= '9'

fn is_letter(c: u8) -> bool
    return (c >= 'a' and c <= 'z') or (c >= 'A' and c <= 'Z') or c == '_'

struct Lexer
    line: str
    pos: int

    fn next() -> Token
        while pos < line.len and line[pos] == ' '
            pos += 1
        let start = pos
        if pos >= line.len
            return Token(End, "", start, 0)

        let c = line[pos]
        if is_digit(c)
            var value: i64 = 0
            while pos < line.len and is_digit(line[pos])
                value = value * 10 + (line[pos] - '0')
                pos += 1
            return Token(Number, line[start..pos], start, value)

        if is_letter(c)
            while pos < line.len and (is_letter(line[pos]) or is_digit(line[pos]))
                pos += 1
            let word = line[start..pos]
            var kind = Name
            if word == "let"
                kind = Let
            elif word == "print"
                kind = Print
            return Token(kind, word, start, 0)

        pos += 1
        let kind = match c
            '+': Plus
            '-': Minus
            '*': Star
            '/': Slash
            '%': Percent
            '^': Caret
            '(': Open
            ')': Close
            '=': Equals
            else: Unknown
        return Token(kind, line[start..pos], start, 0)

# ---- The instructions ----------------------------------------------------------

enum Op: u8
    Push            # push the number `arg`
    Load            # push the value of variable number `arg`
    Store           # pop the top into variable number `arg`
    Add
    Subtract
    Multiply
    Divide
    Remainder
    Power
    Negate
    Print           # pop the top and print it

struct Instruction
    op: Op
    arg: i64

# The variables: their names, and their values while the program runs.
var names: [..]str
var values: [..]i64

fn find_variable(name: str) -> int
    for i, n in names
        if n == name
            return i
    return -1

# ---- Stage 2: the parser, which writes the instructions -------------------------
#
# The grammar, loosest first. Each rule is one method below.
#
#   statement  =  "let" name "=" sum   |   "print" sum
#   sum        =  product  { ("+" | "-") product }
#   product    =  power    { ("*" | "/" | "%") power }
#   power      =  unary    [ "^" power ]      (right to left: 2^3^2 is 2^9)
#   unary      =  "-" unary   |   atom
#   atom       =  number   |   name   |   "(" sum ")"
#
# Because `sum` is made of `product`s, which are made of `power`s, the
# grammar itself makes * happen before +. No precedence table needed.

struct Compiler
    lexer: Lexer
    token: Token            # the token we're looking at
    code: [..]Instruction
    failed: bool
    error: str
    error_at: int

    fn start(line: str)
        lexer = Lexer(line, 0)
        code.clear()
        failed = false
        advance()

    fn advance()
        token = lexer.next()

    # Only the first mistake is reported; later ones are usually echoes of it.
    fn fail(message: str)
        if not failed
            failed = true
            error = message
            error_at = token.at

    fn emit(op: Op, arg: i64 = 0)
        code.push(Instruction(op, arg))

    fn statement()
        if token.kind == Let
            advance()
            if token.kind != Name
                fail("expected a name for the variable")
                return
            let name = token.text
            advance()
            if token.kind != Equals
                fail("expected '='")
                return
            advance()
            sum()
            var slot = find_variable(name)
            if slot < 0 and not failed
                slot = names.len
                names.push(name)
                values.push(0)
            emit(Store, slot)
        elif token.kind == Print
            advance()
            sum()
            emit(Print)
        else
            fail("a line starts with 'let' or 'print'")
        if token.kind != End
            fail("I didn't expect this here")

    fn sum()
        product()
        while token.kind == Plus or token.kind == Minus
            let op = token.kind == Plus ? Add : Subtract
            advance()
            product()
            emit(op)

    fn product()
        power()
        while token.kind == Star or token.kind == Slash or token.kind == Percent
            let op = match token.kind
                Star: Multiply
                Slash: Divide
                else: Remainder
            advance()
            power()
            emit(op)

    fn power()
        unary()
        if token.kind == Caret
            advance()
            power()             # calling itself makes ^ group right to left
            emit(Power)

    fn unary()
        if token.kind == Minus
            advance()
            unary()
            emit(Negate)
        else
            atom()

    fn atom()
        match token.kind
            Number
                emit(Push, token.value)
                advance()
            Name
                let slot = find_variable(token.text)
                if slot < 0
                    fail("I don't know this name")
                    return
                emit(Load, slot)
                advance()
            Open
                advance()
                sum()
                if token.kind != Close
                    fail("expected ')'")
                    return
                advance()
            else
                fail("expected a number, a name or '('")

# ---- Stage 3: the virtual machine ------------------------------------------------

fn run(code: []Instruction) -> bool
    var stack: [64]i64
    var top = 0                 # how many numbers are on the stack
    for ins in code
        match ins.op
            Push
                stack[top] = ins.arg
                top += 1
            Load
                stack[top] = values[ins.arg]
                top += 1
            Store
                top -= 1
                values[ins.arg] = stack[top]
            Negate
                stack[top - 1] = -stack[top - 1]
            Print
                top -= 1
                print("  {stack[top]}")
            else
                # Every other instruction takes two numbers, a and b,
                # and leaves one answer in their place.
                top -= 1
                let a = stack[top - 1]
                let b = stack[top]
                var answer: i64 = 0
                match ins.op
                    Add: answer = a + b
                    Subtract: answer = a - b
                    Multiply: answer = a * b
                    Divide, Remainder
                        if b == 0
                            print("  runtime error: division by zero")
                            return false
                        answer = ins.op == Divide ? a / b : a % b
                    else
                        answer = 1          # Power: a times itself b times
                        for k in 0..b
                            answer *= a
                stack[top - 1] = answer
    return true

fn show_code(code: []Instruction)
    for i, ins in code
        match ins.op
            Push: print("    {i:2}  Push      {ins.arg}")
            Load, Store: print("    {i:2}  {ins.op:-9} {names[ins.arg]}")
            else: print("    {i:2}  {ins.op}")

fn main()
    var compiler: Compiler
    for line in Program
        print("> {line}")
        compiler.start(line)
        compiler.statement()
        if compiler.failed
            # Point at the problem: 2 spaces for the "> " in front of the line.
            for k in 0..compiler.error_at + 2
                write(" ")
            print("^ {compiler.error}")
            continue
        run(compiler.code)

    print("")
    print("Under the hood, \"print (area - 5) / 2\" became:")
    compiler.start("print (area - 5) / 2")
    compiler.statement()
    show_code(compiler.code)
    compiler.code.free()
```

## Huffman coding (squeezing text)
id: example-huffman
ask: huffman | huffman example | squeezes text to 43% of its size and back
tags: example, example program
level: advanced

Squeezes text to 43% of its size and back. Along the way it uses trees in a list and packing bits into words.

```snail
# Huffman coding (squeezing text)
#
# Normally every character takes 8 bits. But in most text some letters are
# much more common than others. What if common letters got SHORT codes and
# rare ones got long codes? Then the whole message would get shorter.
#
# Huffman's method finds the best such codes:
#   1. Count each letter. Each letter becomes a little tree of its own,
#      weighing as much as its count.
#   2. Take the two lightest trees and join them under a new parent, which
#      weighs as much as both together. Repeat until one tree is left.
#   3. A letter's code is the path from the top down to it: 0 for left,
#      1 for right. Heavy (common) letters were joined last, so they sit
#      near the top and get short codes.
#
# No code is the start of another code, so the bits can be read back
# without any separators: walk down from the top, and every time you hit a
# letter, write it and jump back to the top.
#
# You'll see:
#   - a tree whose nodes live in a list and point at each other by position
#   - a recursive walk that builds up the codes bit by bit
#   - packing bits into `u64` words with shifts, and unpacking them again

const Message = "a slow snail sails silently along a little leaf, as snails do"

struct Node
    weight: int
    letter: u8
    left: int = -1          # children: positions in the list, or -1 for a letter
    right: int = -1
    joined: bool            # already joined under a parent?

var nodes: [..]Node
var code: [256]u64          # each letter's code...
var code_length: [256]int   # ...and how many bits it has

# The lightest tree not yet joined. Ties go to the earliest node, so the
# result is the same every time.
fn lightest() -> int
    var best = -1
    for i, n in nodes
        if not n.joined and (best < 0 or n.weight < nodes[best].weight)
            best = i
    return best

fn build_tree(counts: [256]int) -> int
    for c in 0..256
        if counts[c] > 0
            nodes.push(Node(weight: counts[c], letter: c))
    loop
        let a = lightest()
        nodes[a].joined = true
        let b = lightest()
        if b < 0
            return a                # only one tree left: the whole tree
        nodes[b].joined = true
        nodes.push(Node(weight: nodes[a].weight + nodes[b].weight, left: a, right: b))

# Walk the tree. `bits` holds the path so far, `length` how long it is.
fn assign_codes(n: int, bits: u64, length: int)
    let node = nodes[n]
    if node.left < 0
        code[node.letter] = bits
        code_length[node.letter] = length
        return
    assign_codes(node.left, bits << 1, length + 1)
    assign_codes(node.right, bits << 1 | 1, length + 1)

fn print_code(c: u8)
    var i = code_length[c] - 1
    while i >= 0
        write("{code[c] >> i & 1}")
        i -= 1

# ---- Packing bits into words --------------------------------------------------

struct Bits
    words: [..]u64
    count: int              # how many bits are stored

    fn add(value: u64, length: int)
        var i = length - 1
        while i >= 0
            if count % 64 == 0
                words.push(0)
            let bit = value >> i & 1
            words[count / 64] |= bit << (count % 64)
            count += 1
            i -= 1

    fn get(i: int) -> u64
        return words[i / 64] >> (i % 64) & 1

fn main()
    var counts: [256]int
    for c in Message as []u8
        counts[c] += 1

    let root = build_tree(counts)
    assign_codes(root, 0, 0)

    # The table, most common letters first.
    print("letter  count  code")
    var shown: [256]bool
    loop
        var pick = -1
        for c in 0..256
            if counts[c] > 0 and not shown[c] and (pick < 0 or counts[c] > counts[pick])
                pick = c
        if pick < 0
            break
        shown[pick] = true
        if pick == ' '
            write("space ")
        else
            write("  {pick:c}   ")
        write("  {counts[pick]:4}   ")
        print_code(pick)
        print("")

    # Squeeze the message.
    var packed: Bits
    for c in Message as []u8
        packed.add(code[c], code_length[c])

    let before = Message.len * 8
    print("")
    print("{Message.len} characters: {before} bits normally, {packed.count} bits with these codes")
    print("that's {packed.count * 100 / before}% of the size, in {packed.words.len} u64 words")
    print("")
    write("the first 48 bits: ")
    for i in 0..48
        write("{packed.get(i)}")
    print("")

    # Unsqueeze it: walk down from the top, one bit at a time.
    var decoded: [..]u8
    var n = root
    for i in 0..packed.count
        n = packed.get(i) == 0 ? nodes[n].left : nodes[n].right
        if nodes[n].left < 0
            decoded.push(nodes[n].letter)
            n = root
    let text = decoded[0..decoded.len] as str
    assert(text == Message)
    print("decoded again: \"{text}\"")

    decoded.free()
    packed.words.free()
    nodes.free()
```

## Make a maze, then solve it
id: example-maze
ask: maze | maze example | makes a random maze, then solves it
tags: example, example program
level: advanced

Makes a random maze, then solves it. Along the way it uses a seeded random number generator and a stack.

```snail
# Make a maze, then solve it
#
# Making it ("the recursive backtracker"):
#   Start in a corner with every wall standing. Look at the neighboring
#   rooms you haven't visited yet, pick one at random, knock down the wall
#   between you, and walk in. When you're stuck (every neighbor visited),
#   step back the way you came until you find a room with unvisited
#   neighbors. When you're back at the start, every room has been visited.
#   Since you only ever knock through into NEW rooms, there are no loops:
#   between any two rooms there is exactly one path.
#
# Solving it ("breadth-first search"):
#   Spread out from the entrance one step at a time, like water, remembering
#   where each square was reached from. When the water reaches the exit,
#   follow those notes backwards to trace the path.
#
# The "random" numbers come from a tiny formula (xorshift) that always gives
# the same sequence from the same starting number, so the maze is the same
# every run. Change Seed to get a new maze.
#
# You'll see:
#   - a struct with a method that changes its own field (`state`)
#   - a list used as a stack: push to go forward, pop to step back
#   - a 2D character grid printed as a picture

const Seed: u32 = 2026
const Cols = 17                 # rooms across
const Rows = 8                  # rooms down
const W = Cols * 2 + 1          # characters across: walls between rooms
const H = Rows * 2 + 1

var grid: [H][W]u8

struct Random
    state: u32

    # xorshift: scramble the bits with shifts and XORs. Simple and quick.
    fn next() -> u32
        state ^= state << 13
        state ^= state >> 17
        state ^= state << 5
        return state

    # A random whole number from 0 up to (not including) n.
    fn below(n: int) -> int
        return (next() % n as u32) as int

fn make_maze()
    for y in 0..H
        for x in 0..W
            grid[y][x] = '#'

    var rng = Random(Seed)
    var visited: [Rows][Cols]bool
    var trail: [..](int, int)        # the rooms we walked through, as a stack

    visited[0][0] = true
    grid[1][1] = ' '
    trail.push((0, 0))

    while trail.len > 0
        let (cx, cy) = trail[trail.len - 1]

        # Which neighbors haven't we visited?
        var choices: [4](int, int)
        var n = 0
        for (dx, dy) in [(1, 0), (-1, 0), (0, 1), (0, -1)]
            let nx = cx + dx
            let ny = cy + dy
            if nx >= 0 and nx < Cols and ny >= 0 and ny < Rows and not visited[ny][nx]
                choices[n] = (nx, ny)
                n += 1

        if n == 0
            trail.pop()             # stuck: step back
            continue

        let (nx, ny) = choices[rng.below(n)]
        # Room (x, y) is at character (2x + 1, 2y + 1), so the wall between
        # two neighboring rooms is halfway: (cx + nx + 1, cy + ny + 1).
        grid[cy + ny + 1][cx + nx + 1] = ' '
        grid[ny * 2 + 1][nx * 2 + 1] = ' '
        visited[ny][nx] = true
        trail.push((nx, ny))

    trail.free()
    grid[1][0] = ' '                # the entrance, top left
    grid[H - 2][W - 1] = ' '        # the exit, bottom right

# Returns the path length, and marks the path with dots.
fn solve() -> int
    var came_from: [H][W]int
    var seen: [H][W]bool
    var queue: [W * H](int, int)
    var front = 0
    var back = 0
    queue[back] = (0, 1)
    back += 1
    seen[1][0] = true

    while front < back
        let (x, y) = queue[front]
        front += 1
        if x == W - 1 and y == H - 2
            break
        for (dx, dy) in [(1, 0), (-1, 0), (0, 1), (0, -1)]
            let nx = x + dx
            let ny = y + dy
            if nx < 0 or nx >= W or ny < 0 or ny >= H
                continue
            if grid[ny][nx] == '#' or seen[ny][nx]
                continue
            seen[ny][nx] = true
            came_from[ny][nx] = y * W + x
            queue[back] = (nx, ny)
            back += 1

    # Walk back from the exit to the entrance.
    var steps = 0
    var x = W - 1
    var y = H - 2
    loop
        grid[y][x] = '.'
        steps += 1
        if x == 0 and y == 1
            break
        let from = came_from[y][x]
        x = from % W
        y = from / W
    return steps

fn main()
    make_maze()
    var before: [H][W]u8 = grid      # keep a copy of the unsolved maze
    let steps = solve()

    print("The maze:                                 Solved in {steps} steps:")
    for y in 0..H
        print("{before[y][0..W] as str}       {grid[y][0..W] as str}")
```

## Enums and match: a rock-paper-scissors tournament
id: example-enums-and-match
ask: enums and match example | enums and match example program | enum methods, chosen values, enum-indexed arrays, match, in a rock-paper-scissors tournament
tags: example, example program
level: intermediate

Enum methods, chosen values, enum-indexed arrays, `match`, in a rock-paper-scissors tournament.

```snail
# Enums and match: a rock-paper-scissors tournament
#
# An enum is a type with a fixed list of named values, like the three moves
# of rock-paper-scissors. Snail enums can have methods, can be printed by
# name, and can be used as array positions: `[Move]int` holds one number per
# move.
#
# `match` picks what to do based on a value. It works as a statement (run
# some code) or as an expression (choose a value).
#
# Four players with different habits play each other 30 times:
#   Rocky    always plays rock
#   Cycler   plays rock, paper, scissors, rock, paper, ...
#   Copycat  plays whatever its opponent played last time
#   Sneaky   plays whatever beats its opponent's favorite move so far
#
# You'll see:
#   - enums with methods: `move.beats(other)`, `move.loser`
#   - enum members with chosen numbers: `Win = 3`
#   - `Move.count`, and arrays indexed by an enum: `[Move]int`
#   - `match` as a statement and as an expression, with several values per arm

enum Move: u8
    Rock
    Paper
    Scissors

    # Methods can be read like fields when they take no arguments:
    # `Rock.loser` is Scissors.
    fn loser() -> Move
        return match self
            Rock: Scissors
            Paper: Rock
            Scissors: Paper

    fn beats(other: Move) -> bool
        return self.loser == other

    # Rock + 1 is Paper, which beats Rock, and so on around the circle.
    fn winner() -> Move
        return ((self + 1) % Move.count) as Move

# Each result is worth some points. The numbers are part of the enum.
enum Result: u8
    Loss = 0
    Draw = 1
    Win = 3

enum Player: u8
    Rocky
    Cycler
    Copycat
    Sneaky

# What a player remembers about one opponent during a match.
struct Memory
    round: int
    their_last: Move
    their_counts: [Move]int     # how often they played each move

fn choose(who: Player, memory: Memory) -> Move
    return match who
        Rocky: Rock
        Cycler: (memory.round % Move.count) as Move
        Copycat: memory.round == 0 ? Paper : memory.their_last
        Sneaky: favorite(memory.their_counts).winner

fn favorite(counts: [Move]int) -> Move
    var best = Rock
    for i in 0..Move.count
        let m = i as Move
        if counts[m] > counts[best]
            best = m
    return best

fn result(mine: Move, theirs: Move) -> Result
    if mine == theirs
        return Draw
    return mine.beats(theirs) ? Win : Loss

fn main()
    print("{Rock} beats {Rock.loser}; {Paper} is beaten by {Paper.winner}")
    print("a win is worth {Win as int} points, a draw {Draw as int}")
    print("")

    var points: [Player]int
    var moves_played: [Move]int
    for a in 0..Player.count
        for b in a + 1..Player.count
            let first = a as Player
            let second = b as Player
            var memory_a: Memory        # what `first` knows about `second`
            var memory_b: Memory
            var wins_a = 0
            var wins_b = 0
            for round in 0..30
                memory_a.round = round
                memory_b.round = round
                let move_a = choose(first, memory_a)
                let move_b = choose(second, memory_b)
                moves_played[move_a] += 1
                moves_played[move_b] += 1

                let r = result(move_a, move_b)
                points[first] += r as int
                points[second] += result(move_b, move_a) as int
                # A match statement may leave values out: a draw changes nothing.
                match r
                    Win: wins_a += 1
                    Loss: wins_b += 1

                memory_a.their_last = move_b
                memory_a.their_counts[move_b] += 1
                memory_b.their_last = move_a
                memory_b.their_counts[move_a] += 1
            print("{first:-8} vs {second:-8}  {wins_a:2} - {wins_b}")

    print("")
    print("Final points:")
    for i in 0..Player.count
        let p = i as Player
        print("  {p:-8} {points[p]:3}")
    print("")
    write("Moves played:")
    for i in 0..Move.count
        let m = i as Move
        write("  {m} {moves_played[m]}")
    print("")
```

## Structs and operators: snails on a trampoline
id: example-structs-and-operators
ask: structs and operators example | structs and operators example program | operator functions, struct constants, field defaults, struct update, on a trampoline
tags: example, example program
level: intermediate

Operator functions, struct constants, field defaults, struct update, on a trampoline.

```snail
# Structs and operators: snails on a trampoline
#
# A struct bundles values together. Here a `Vec2` is a pair of numbers (x, y)
# for a position or a speed, and a `Snail` has a name, a position and a
# velocity.
#
# Snail lets you define what `+`, `-` and `*` mean for your own structs, so
# physics reads like the formulas in a textbook:
#
#     velocity = velocity + dt * Gravity
#     position = position + dt * velocity
#
# Three snails bounce off a trampoline, and we draw their paths.
#
# You'll see:
#   - operator functions: `fn +(a: Vec2, b: Vec2) -> Vec2`
#   - a struct constant: `const Gravity = Vec2(0.0, -9.8)`
#   - field defaults: `bounciness: f64 = 0.6` fills in a forgotten field
#   - "struct update": `Snail(name: "Zip", ..base)` copies `base` but
#     changes the fields you name
#   - methods with no arguments read like fields: `v.length`

struct Vec2
    x: f64
    y: f64

    fn length() -> f64
        return sqrt(x * x + y * y)

fn +(a: Vec2, b: Vec2) -> Vec2
    return Vec2(a.x + b.x, a.y + b.y)

fn -(a: Vec2, b: Vec2) -> Vec2
    return Vec2(a.x - b.x, a.y - b.y)

# A number times a Vec2 scales it: 2 * (1, 3) is (2, 6).
fn *(s: f64, v: Vec2) -> Vec2
    return Vec2(s * v.x, s * v.y)

const Gravity = Vec2(0.0, -9.8)     # meters per second, per second
const Step = 0.02                   # simulate 50 small steps per second

struct Snail
    name: str
    position: Vec2
    velocity: Vec2
    bounciness: f64 = 0.6           # keeps 60% of its speed in each bounce
    bounces: int
    highest: f64
    resting: bool                   # done bouncing, just sliding along

    # One small step of time: speed up downward, then move.
    fn step()
        if not resting
            velocity = velocity + Step * Gravity
        position = position + Step * velocity
        highest = max(highest, position.y)
        if position.y < 0.0
            # Hit the trampoline: flip the vertical speed and lose some.
            position = Vec2(position.x, 0.0)
            velocity = Vec2(velocity.x, -velocity.y * bounciness)
            bounces += 1
            if velocity.y < 1.0
                velocity = Vec2(velocity.x, 0.0)
                resting = true

# A picture of the yard: 64 columns for 0 to 16 meters across, 8 rows for
# 0 to 4 meters up.
const Cols = 64
const Rows = 8
var picture: [Rows][Cols]u8

fn draw(s: Snail)
    let col = (s.position.x * 4.0) as int
    let row = Rows - 1 - (s.position.y * 2.0) as int
    if col >= 0 and col < Cols and row >= 0 and row < Rows
        picture[row][col] = s.name[0]

fn main()
    # Fields we don't name, like bounciness, take their defaults.
    let base = Snail(name: "Bob", position: Vec2(0.5, 0.0), velocity: Vec2(0.8, 7.0))
    var snails = [
        base,
        Snail(name: "Zip", position: Vec2(5.0, 0.0), velocity: Vec2(1.6, 5.0), ..base),
        Snail(name: "Mo", position: Vec2(10.5, 0.0), velocity: Vec2(1.2, 8.0),
            bounciness: 0.8, ..base),
    ]

    for y in 0..Rows
        for x in 0..Cols
            picture[y][x] = ' '

    for i in 0..snails.len
        let start_speed = snails[i].velocity.length
        for t in 0..150                 # 3 seconds
            snails[i].step()
            if t % 2 == 0
                draw(snails[i])
        let s = snails[i]
        write("{s.name:-4} launched at {start_speed:.1} m/s: ")
        print("ended at {s.position.x:.1} m, up to {s.highest:.2} m, bounced {s.bounces} times")

    print("")
    for y in 0..Rows
        var end = Cols              # leave off the spaces at the end of the row
        while end > 0 and picture[y][end - 1] == ' '
            end -= 1
        print("|{picture[y][0..end] as str}")
    write("+")
    for x in 0..Cols
        write("=")
    print("  trampoline")
```

## Packed types: several small values in one number
id: example-packed-types
ask: packed types example | packed types example program | a date in 2 bytes and a card in 1, with signed and enum fields
tags: example, example program
level: intermediate

A date in 2 bytes and a card in 1, with signed and enum fields.

```snail
# Packed types: several small values in one number
#
# A date needs a day (1-31), a month (1-12) and a year. As three ints that
# is 12 bytes. But a day fits in 5 bits, a month in 4, and "years since
# 1980" in 7 (up to 2107), so the whole date fits in 16 bits: 2 bytes. Old
# disk formats stored file dates exactly like this.
#
#     bit:   15 ......... 9   8 .... 5   4 ..... 0
#            years since 1980   month       day
#
# A `packed` type does the shifting and masking for you: you just read
# `date.month` as if it were a normal field.
#
# You'll see:
#   - `packed Date: u16` with fields given a bit width: `day: u8 : 5`
#   - an enum stored in a packed field (2 bits are enough for 4 suits)
#   - a signed field: `dx: i8 : 4` holds -8 to 7
#   - `sizeof(T)`, the size of a type in bytes
#   - `as u16` to see the raw number underneath

packed Date: u16
    day: u8 : 5                     # bits 0-4
    month: u8 : 4                   # bits 5-8
    years_since_1980: u8 : 7        # bits 9-15

    # Inside a packed type's methods, its fields are reached through `self.`.
    # The `as int` matters: next to a u8, Snail squeezes the constant 1980
    # into a u8 too (and it doesn't fit), so widen the field first.
    fn year() -> int
        return 1980 + self.years_since_1980 as int

enum Suit: u8
    Clubs
    Diamonds
    Hearts
    Spades

# A playing card in one byte: 4 bits of rank (1-13) and 2 of suit.
packed Card: u8
    rank: u8 : 4
    suit: Suit : 2

# A small step on a grid, each part from -8 to 7, in one byte.
packed Nudge: u8
    dx: i8 : 4
    dy: i8 : 4

struct UnpackedDate
    day: int
    month: int
    year: int

# Prints the lowest `count` bits of n, highest first.
fn print_bits(n: u64, count: int)
    var i = count - 1
    while i >= 0
        write("{n >> i & 1}")
        if i % 4 == 0 and i > 0
            write("_")
        i -= 1

fn main()
    let launch = Date(day: 14, month: 11, years_since_1980: 2026 - 1980)
    print("date:  {launch.day}/{launch.month}/{launch.year}")
    write("bits:  ")
    print_bits(launch as u16, 16)
    print("  = 0x{launch as u16:04x}")

    print("size:  {sizeof(Date)} bytes, instead of {sizeof(UnpackedDate)} for three ints")

    # Changing a field rewrites just its bits.
    var next = launch
    next.month = 12
    print("a month later: {next.day}/{next.month}/{next.year}")

    print("")
    var hand: [5]Card
    hand[0] = Card(1, Spades)
    hand[1] = Card(13, Hearts)
    hand[2] = Card(12, Hearts)
    hand[3] = Card(7, Diamonds)
    hand[4] = Card(2, Clubs)
    write("a hand of cards in {sizeof([5]Card)} bytes:")
    for c in hand
        write("  {c.rank} of {c.suit}")
    print("")

    print("")
    let n = Nudge(dx: -3, dy: 5)
    write("nudge dx {n.dx}, dy {n.dy}, stored as ")
    print_bits(n as u8, 8)
    print("")
    print("(-3 in 4 bits is 1101: the top bit says negative, and reading")
    print(" the field copies it into the rest of the byte to give -3 back)")
```

## Distinct types: numbers with a meaning
id: example-distinct-types
ask: distinct types example | distinct types example program | number types with methods, @display and @ordinal, in a snail race
tags: example, example program
level: intermediate

Number types with methods, `@display` and `@ordinal`, in a snail race.

```snail
# Distinct types: numbers with a meaning
#
# `type Millimeters = i32` makes a new type that is stored exactly like an
# i32, but has its own name and its own methods. It costs nothing at run
# time: underneath it is just a number.
#
# Two attributes add special powers:
#   - `@display` picks a method that `print` uses to show the value
#   - `@ordinal` makes a type a *position*, like a lap marker on a race
#     track. Position + distance is a new position, and position - position
#     is a plain distance.
#
# A snail race: three snails crawl along a track, and we report their speeds
# in words.
#
# You'll see:
#   - `type Name = Base` with methods, including a `static fn`
#   - `@display` on a method, and `{value:d}` to print the plain number
#   - `@ordinal` arithmetic: `start + 300` is a Mark, `finish - start` an int

type Millimeters = i32
    fn centimeters() -> f64
        return self / 10.0

    # A static method belongs to the type, not to one value:
    # `Millimeters.from_cm(12)` makes 120 mm.
    static fn from_cm(cm: int) -> Millimeters
        return cm * 10

# Millimeters per minute. Printing a Pace shows a word for it.
type Pace = i32
    @display
    fn describe() -> str
        if self < 20: return "dawdling"
        if self < 60: return "steady"
        if self < 120: return "brisk"
        return "a blur"

# A mark along the track, counted in millimeters from the start line.
@ordinal
type Mark = i32

struct Racer
    name: str
    at: Mark                    # where the snail is now
    pace: Pace

fn main()
    let track = Millimeters.from_cm(45)
    print("the track is {track:d} mm long ({track.centimeters:.1} cm)")
    print("")

    let start: Mark = 0
    let finish = start + track          # a position plus a distance: a Mark
    var racers = [
        Racer("Shelly", start, 15),
        Racer("Turbo", start, 95),
        Racer("Gus", start, 40),
    ]

    # Run the race minute by minute until somebody crosses the line.
    var minute = 0
    var winner = -1
    while winner < 0
        minute += 1
        for i, ref r in racers            # ref: move the racer itself, not a copy
            r.at += r.pace
            if r.at >= finish and winner < 0
                winner = i

    print("after {minute} minutes {racers[winner].name} crosses the finish line!")
    print("")
    for r in racers
        let left = finish - r.at        # Mark minus Mark: a plain distance
        let shown = left > 0 ? left : 0
        print("  {r.name:-7} pace {r.pace:3d} mm/min, {r.pace:-9}  {shown:3} mm to go")
```

## Bit sets: salad toppings
id: example-bit-sets
ask: bit sets example | bit sets example program | @bits sets of salad toppings: union, intersection, difference
tags: example, example program
level: intermediate

`@bits` sets of salad toppings: union, intersection, difference.

```snail
# Bit sets: salad toppings
#
# Which toppings does each snail like on its salad? A yes/no answer for each
# of 8 toppings fits in the 8 bits of a single byte, one bit per topping.
# Asking about whole groups is then one quick operation:
#
#     a | b      in a OR in b         (either one likes it)
#     a & b      in a AND in b        (both like it)
#     a & ~b     in a but NOT in b
#
# `@bits(Topping)` tells Snail that the bits of the number stand for
# Toppings, so a loop over the set hands you Toppings, not bit numbers.
#
# You'll see:
#   - `@bits(Topping) type Toppings = u8`
#   - building a set with `1 << Clover | 1 << Moss`
#   - `for t in set`, `t in set`, `.count` and `.first`

enum Topping: u8
    Lettuce
    Clover
    Dandelion
    Mushroom
    Strawberry
    Moss
    Cucumber
    Mint

@bits(Topping)
type Toppings = u8

const Everything: Toppings = 0xFF       # all 8 bits set

fn show(label: str, set: Toppings)
    write("{label:-26}")
    if set == 0
        print(" (nothing)")
        return
    for t in set
        write(" {t}")
    print("")

fn main()
    let shelly: Toppings = 1 << Lettuce | 1 << Clover | 1 << Strawberry | 1 << Mint
    let gus: Toppings = 1 << Lettuce | 1 << Mushroom | 1 << Moss | 1 << Strawberry
    let turbo: Toppings = 1 << Cucumber | 1 << Lettuce | 1 << Strawberry | 1 << Clover

    show("Shelly likes:", shelly)
    show("Gus likes:", gus)
    show("Turbo likes:", turbo)
    print("")

    show("all three like:", shelly & gus & turbo)
    show("someone likes:", shelly | gus | turbo)
    show("nobody likes:", Everything & ~(shelly | gus | turbo))
    show("Shelly, but not Gus:", shelly & ~gus)
    show("Gus and Shelly disagree:", shelly ^ gus)
    print("")

    print("Shelly likes {shelly.count} toppings; the first on the list is {shelly.first}")
    print("does Gus like mint? {Mint in gus}. Moss? {Moss in gus}.")

    # A salad everyone can eat: the toppings all three like.
    var salad = shelly & gus & turbo
    salad |= 1 << Dandelion             # the chef adds a surprise
    show("the chef's salad:", salad)
```

## Compile-time code: work done before the program even starts
id: example-compile-time
ask: compile time example | compile-time code example program | folded constants, compile-time parameters, init blocks, crc-32
tags: example, example program
level: intermediate

Folded constants, compile-time parameters, `init` blocks, CRC-32.

```snail
# Compile-time code: work done before the program even starts
#
# Snail can do some work while it compiles your program, so the finished
# program doesn't have to:
#
#   1. Constants are worked out once: `const Tau = 2.0 * acos(-1.0)` is
#      just the number 6.28318... in the program.
#   2. A function that is a single `return` runs at compile time when its
#      arguments are constants, so it can even size an array.
#   3. Compile-time parameters, written in [brackets], make one copy of a
#      function per value. Inside each copy the parameter is a constant, so
#      `if` and `match` on it disappear: only the right branch is left.
#   4. `init` blocks run once at startup. They're the place to fill in
#      tables, like the CRC table below.
#
# To see what the compiler made, try:
#     snailc emit examples/features/compile_time.snail -o out.c
# and look for count_where__Even and count_where__Big in out.c.
#
# You'll see:
#   - `const` with math in it, and a function used inside a constant
#   - `fn count_where[rule: Rule](...)`, called as `count_where[Even](...)`
#   - choosing a copy from a run-time value: `count_where[rule](...)`
#   - an `init` block filling a lookup table

const Tau = 2.0 * acos(-1.0)            # a full circle, in radians

fn kilobytes(n: int) -> int
    return n * 1024

const BufferSize = kilobytes(2)         # 2048, worked out while compiling
var buffer: [BufferSize]u8              # so it can size an array

enum Rule: u8
    Even
    Odd
    Big
    Small

# One copy of this function is made for each Rule we use. In the Even copy,
# the whole `match` turns into just `n % 2 == 0`.
fn count_where[rule: Rule](numbers: []int) -> int
    var count = 0
    for n in numbers
        let ok = match rule
            Even: n % 2 == 0
            Odd: n % 2 != 0
            Big: n >= 100
            Small: n < 10
        if ok
            count += 1
    return count

# Compile-time parameters can also be numbers: here, which base to count in.
fn digit_count[base: int](n: int) -> int
    var left = n
    var digits = 1
    while left >= base
        left /= base
        digits += 1
    return digits

# ---- A table built at startup -------------------------------------------------
#
# CRC-32 is a checksum: a number that changes if even one bit of some data
# changes. Zip files use it. The fast way needs a table of 256 numbers,
# which the `init` block fills in before main runs.

var crc_table: [256]u32

init
    for i in 0..256
        var c: u32 = i
        for k in 0..8
            c = c & 1 != 0 ? 0xEDB88320 ^ (c >> 1) : c >> 1
        crc_table[i] = c

fn crc32(text: str) -> u32
    var crc: u32 = 0xFFFFFFFF
    for b in text as []u8
        crc = crc_table[(crc ^ b) & 0xFF] ^ (crc >> 8)
    return ~crc

fn main()
    print("Tau is {Tau:.5}, and the buffer holds {buffer.len} bytes")
    print("")

    let numbers = [3, 250, 8, 42, 7, 1000, 15, 64, 9, 101]
    print("even {count_where[Even](numbers)}, odd {count_where[Odd](numbers)}")

    # The rule can also come from a variable. Snail then picks the right
    # copy while the program runs.
    for i in 0..Rule.count
        let rule = i as Rule
        print("  {rule:-6} {count_where[rule](numbers)}")
    print("")

    for n in [42, 255, 1000000]
        write("{n} has {digit_count[10](n)} digits in base 10, ")
        print("{digit_count[2](n)} in base 2, {digit_count[16](n)} in base 16")
    print("")

    for text in ["snail", "The quick brown fox jumps over the lazy dog"]
        print("crc32(\"{text}\") = {crc32(text):08X}")
```

## defer and with: cleaning up automatically
id: example-defer-and-with
ask: defer and with example | defer and with example program | clean-up that runs however a block ends
tags: example, example program
level: intermediate

Clean-up that runs however a block ends.

```snail
# defer and with: cleaning up automatically
#
# Some things come in pairs: open and close, start and stop, < and />.
# Forgetting the second half is a classic bug, especially when a function
# can leave early from the middle.
#
#   `defer something` runs `something` when the current block ends, however
#   it ends: falling off the bottom, `return`, `break` or `continue`.
#   Several defers run last-first, like a stack of plates.
#
#   `with value` opens a block and calls `value.end()` when the block ends.
#   It suits things that must be closed, like the tags below.
#
# Neither costs anything while the program runs: the compiler simply copies
# the clean-up code to every place the block can end.
#
# You'll see:
#   - `defer` with one statement, and with a whole indented block
#   - `with tag("garden")`, which closes the tag automatically
#   - `with name = value`, which also gives the value a name inside
#   - an early `return` from deep inside, which still closes every tag

var depth = 0

fn indent()
    for i in 0..depth
        write("  ")

# An open tag. Its `end` method prints the closing tag.
struct Tag
    name: str

    fn end()
        depth -= 1
        indent()
        print("</{name}>")

fn tag(name: str) -> Tag
    indent()
    print("<{name}>")
    depth += 1
    return Tag(name)

fn item(text: str)
    indent()
    print("{text}")

# Plants rows of lettuce, but the bed only has room for `room` plants.
# Returns early when it runs out of room, and the tags still close.
fn plant(rows: int, per_row: int, room: int) -> int
    var planted = 0
    with tag("bed")
        for r in 0..rows
            with row = tag("row")
                for p in 0..per_row
                    if planted == room
                        indent()
                        print("(no room left in this {row.name}!)")
                        return planted          # closes </row> and </bed>
                    item("lettuce")
                    planted += 1
    return planted

fn countdown()
    defer print("liftoff!")
    defer
        print("1...")
        print("(defers run last-first, so this block runs before liftoff)")
    print("3...")
    print("2...")

fn main()
    countdown()
    print("")

    with tag("garden")
        with tag("shed")
            item("watering can")
            item("trowel")
        let planted = plant(2, 3, 4)
        indent()
        print("({planted} planted)")
    print("")
    print("depth is back to {depth}")
```

## Functions as values, and lambdas
id: example-lambdas
ask: lambdas example | functions as values, and lambdas example program | functions as values, lambdas that capture, tables of functions
tags: example, example program
level: intermediate

Functions as values, lambdas that capture, tables of functions.

```snail
# Functions as values, and lambdas
#
# A function can be handed to another function, like any other value. The
# receiving function decides when to call it. That lets one sorting
# function sort in any order you like, or one counting function count
# anything you like.
#
# A lambda is a small function written right where it's needed:
#
#     |a, b| a < b          takes a and b, gives back a < b
#
# Lambdas can use the variables around them ("capture" them). Here
# `|w| w > limit` uses `limit` from the code around it.
#
# You'll see:
#   - parameter types like `fn(int) -> bool`
#   - passing a named function (`is_even`) or a lambda (`|w| w > limit`)
#   - a lambda that changes a captured variable: `|w| total += w`
#   - a constant table that holds functions

fn count_if(values: []int, test: fn(int) -> bool) -> int
    var count = 0
    for v in values
        if test(v)
            count += 1
    return count

fn each(values: []int, action: fn(int))
    for v in values
        action(v)

# Insertion sort where `before(a, b)` decides whether a goes before b.
fn sort(ref values: [..]int, before: fn(int, int) -> bool)
    for i in 1..values.len
        let v = values[i]
        var j = i - 1
        while j >= 0 and before(v, values[j])
            values[j + 1] = values[j]
            j -= 1
        values[j + 1] = v

fn show(label: str, values: []int)
    write("{label:-22}")
    for v in values
        write(" {v}")
    print("")

fn is_even(n: int) -> bool
    return n % 2 == 0

# ---- A table of functions -----------------------------------------------------

fn add(a: int, b: int) -> int
    return a + b

fn biggest(a: int, b: int) -> int
    return max(a, b)

fn smallest(a: int, b: int) -> int
    return min(a, b)

fn product_mod_97(a: int, b: int) -> int
    return a * b % 97

struct Combiner
    name: str
    start: int
    combine: fn(int, int) -> int

# A constant can hold functions by name. (A variable or field could also hold
# a lambda, as long as it doesn't capture anything.)
const Combiners = [
    Combiner("total", 0, add),
    Combiner("heaviest", 0, biggest),
    Combiner("lightest", 1000000, smallest),
    Combiner("product mod 97", 1, product_mod_97),
]

fn main()
    # The weights of the contestants in the Great Snail Weigh-In, in grams.
    var weights: [..]int
    for w in [12, 7, 30, 18, 5, 22, 9, 16]
        weights.push(w)
    show("weights:", weights)

    sort(ref weights, |a, b| a < b)
    show("lightest first:", weights)
    sort(ref weights, |a, b| a > b)
    show("heaviest first:", weights)
    sort(ref weights, |a, b| a % 10 < b % 10)
    show("by last digit:", weights)
    print("")

    let limit = 15
    print("even weights: {count_if(weights, is_even)}")
    print("heavier than {limit}: {count_if(weights, |w| w > limit)}")

    var total = 0
    each(weights, |w| total += w)       # the lambda adds to our `total`
    print("all together: {total} grams")
    print("")

    for c in Combiners
        var result = c.start
        for w in weights
            result = c.combine(result, w)
        print("{c.name:-15} {result}")
    weights.free()
```

## Generics: one function or struct for every type
id: example-generics
ask: generics example | generics example program | one largest[t] and one shelf[t] for every type, and functions that return functions
tags: example, example program
level: intermediate

One `largest[T]` and one `Shelf[T]` for every type, and functions that return functions.

```snail
# Generics: one function or struct for every type
#
# The snail garden keeps lists of all sorts of things: lettuce weights,
# snail names, shells. Instead of writing `largest_f32`, `largest_str` and
# `largest_shell`, we write `largest[T]` once. `T` stands for "any type",
# and Snail works out what `T` is from what you pass in.
#
# Behind the scenes Snail writes a copy of the function for each type you
# use, so generic code runs exactly as fast as code written by hand.
#
# You'll see:
#   - a generic function: `fn largest[T](xs: []T) -> T`
#   - a generic struct with methods: `struct Shelf[T]`
#   - a generic method with a type of its own: `fn labels[U](...)`
#   - giving the type yourself when Snail can't guess: `zero_of[int]()`
#   - functions that return functions: `by_weight()` and `heaviest_first`

struct Shell
    name: str
    weight: f32

# `<` on two shells, so `largest` works on shells too. The heavier shell
# counts as the larger one.
fn <(a: Shell, b: Shell) -> bool
    return a.weight < b.weight

# Works for any T that can be compared with `<`.
fn largest[T](xs: []T) -> T
    var best = xs[0]
    for x in xs
        if best < x: best = x
    return best

# Nothing to guess T from here, so callers write the type: zero_of[int]().
fn zero_of[T]() -> T
    var nothing: T
    return nothing

# A shelf of anything. Shelf[str] holds names, Shelf[Shell] holds shells.
struct Shelf[T]
    items: [..]T

    fn put(x: T)
        items.push(x)

    fn count() -> int
        return items.len as int

    # A method with a type of its own: turn each item into a label of type U.
    fn labels[U](label: fn(T) -> U) -> Shelf[U]
        var out: Shelf[U]
        for x in items
            out.put(label(x))
        return out

# A function that makes a comparison and hands it back. The lambda keeps
# a copy of `reverse`, so it still knows it after `by_weight` returns.
fn by_weight(reverse: bool) -> fn(Shell, Shell) -> bool
    return |a, b| reverse ? a.weight > b.weight : a.weight < b.weight

fn main()
    print(largest([3, 9, 4]))
    print(largest([2.5, 0.5]))
    var shells = [Shell("spiral", 1.5), Shell("conch", 4.0), Shell("tiny", 0.25)]
    print(largest(shells).name)
    print(zero_of[int]())

    var shelf: Shelf[Shell]
    for s in shells
        shelf.put(s)
    let names = shelf.labels(|s| s.name)
    print("{names.count()} names, the first is {names.items[0]}")

    let heaviest_first = by_weight(true)
    shells.sort(heaviest_first)
    print("heaviest: {shells[0].name}, lightest: {shells[2].name}")
```

## Generators: functions that hand out values one at a time
id: example-generators
ask: generators example | generators example program | yield: endless fibonacci numbers, a climbing snail, and chains of sequences
tags: example, example program
level: intermediate

`yield`: endless Fibonacci numbers, a climbing snail, and chains of sequences.

```snail
# Generators: functions that hand out values one at a time
#
# A generator is a function that returns `seq[T]`, a sequence of T. Instead
# of building a whole list, it gives each value with `yield` the moment
# it is ready, and a `for` loop takes them as they come.
#
# Snail doesn't keep anything running in the background for this: it pastes
# the generator's body right into the loop that uses it. Each `yield` runs
# the loop's body there and then. So a chain of generators turns into one
# ordinary loop, as fast as if you had written it all out yourself.
#
# You'll see:
#   - `yield` and a `-> seq[int]` result
#   - a generator that never ends, stopped by `break`
#   - functions that take a `seq` and give a new one, chained
#   - `continue` and `break` inside a loop over a chain

# The Fibonacci numbers, forever. Only the loop using them decides when to stop.
fn fibonacci() -> seq[int]
    var a = 0
    var b = 1
    loop
        yield a
        let next = a + b
        a = b
        b = next

# A snail climbs a wall: up 3 each day, down 1 each night. Where is it each
# morning, until it reaches the top?
fn climb(wall: int) -> seq[int]
    var height = 0
    while height < wall
        height += 3
        yield height
        height -= 1

# Takes any sequence and gives only its even numbers.
fn evens(numbers: seq[int]) -> seq[int]
    for n in numbers
        if n % 2 == 0: yield n

# Takes any sequence and gives the first `count` of it.
fn first(numbers: seq[int], count: int) -> seq[int]
    var left = count
    for n in numbers
        if left == 0: return
        yield n
        left -= 1

fn main()
    for n in fibonacci()
        if n > 50: break
        print(n)

    for day, height in climb(10)
        print("day {day + 1}: {height} cm")

    # Chains read inside out: the first 4 even Fibonacci numbers.
    for n in first(evens(fibonacci()), 4)
        print("even: {n}")

    # A list works anywhere a seq is wanted.
    let lettuce = [3, 8, 5, 12, 7]
    for n in evens(lettuce)
        if n > 10: continue
        print("even lettuce: {n}")
```

## Queries: asking questions about a list, one step at a time
id: example-queries
ask: queries example | queries example program | a snail race leaderboard with where, select, min_by and sorted_by from base/seq
tags: example, example program
level: intermediate

A snail race leaderboard with `where`, `select`, `min_by` and `sorted_by` from `base/seq`.

```snail lib=base
# Queries: asking questions about a list, one step at a time
#
# The great snail race is over, and everyone wants to know something
# different: who finished, who won, the average time, the fastest snail
# of each color. Each question is a little chain of steps:
#
#     racers.where(|r| r.finished).count()
#
# reads as "of the racers, the ones that finished, how many?". These steps
# come from `base/seq`, which this example's snail.toml makes available.
# If you know C#'s LINQ, they will look familiar.
#
# Each chain turns into one plain loop when Snail compiles it, with the
# little `|r| ...` functions pasted right into it. Nothing is set up behind
# the scenes and no memory is used, except by `to_list` and `sorted_by`,
# whose names say they make a new list.
#
# You'll see:
#   - `where` to keep some items and `select` to change each one
#   - answers: `count`, `any`, `all`, `min_by`, `average`, `first_or`
#   - `take`, `skip` and `with_index` for leaderboards
#   - `sorted_by` and `to_list`, which build new lists
#   - a query given a name with `let`, which runs again each time it's used

use base/seq

enum Color
    Green
    Brown
    Spotted

struct Racer
    name: str
    color: Color
    seconds: f64
    finished: bool

fn main()
    var racers: [..]Racer
    racers.push(Racer("Turbo", Green, 41.5, true))
    racers.push(Racer("Pebble", Brown, 58.0, true))
    racers.push(Racer("Slick", Spotted, 39.25, true))
    racers.push(Racer("Napper", Green, 0.0, false))
    racers.push(Racer("Comet", Brown, 47.5, true))

    # How many finished? Did anyone fall asleep on the way?
    print("finished: {racers.count_where(|r| r.finished)} of {racers.count()}")
    print("anyone napping: {racers.any(|r| not r.finished)}")

    # `finishers` names the question. It doesn't run yet: each use below
    # runs it again from the start.
    let finishers = racers.where(|r| r.finished)
    print("winner: {finishers.min_by(|r| r.seconds).name}")
    print("slowest: {finishers.max_by(|r| r.seconds).name}")
    print("average time: {finishers.select(|r| r.seconds).average():.2} s")
    print("all under a minute: {finishers.all(|r| r.seconds < 60.0)}")

    # The podium: sort the finishers by time into a new list, then take
    # the first three, numbered from 1.
    var podium = finishers.sorted_by(|r| r.seconds)
    for (place, r) in podium.take(3).with_index()
        print("{place + 1}. {r.name} ({r.seconds:.2} s)")
    for r in podium.skip(3)
        print("also ran: {r.name}")
    podium.free()

    # The fastest snail of each color, or "nobody" when none finished.
    for color in [Green, Brown, Spotted]
        let fastest = finishers.where(|r| r.color == color).min_by_or_name()
        print("fastest {color}: {fastest}")

    # A query can even read changing data: the same `finishers` sees the
    # disqualification.
    racers[2].finished = false
    print("after the protest, the winner is {finishers.min_by(|r| r.seconds).name}")

# Our own step, added to every sequence of racers: the name of the fastest,
# or "nobody" for an empty one. `self` is the sequence before the dot.
extend seq[T]
    fn min_by_or_name() -> str
        var best = "nobody"
        var best_time = 0.0
        for r in self
            if best == "nobody" or r.seconds < best_time
                best = r.name
                best_time = r.seconds
        return best
```

## Unions: one space, several possible shapes
id: example-unions
ask: unions example | unions example program | tagged unions, and the bits inside a float
tags: example, example program
level: intermediate

Tagged unions, and the bits inside a float.

```snail
# Unions: one space, several possible shapes
#
# A garden plan has circles (ponds), rectangles (beds) and triangles
# (corners). Each kind needs different numbers: a circle needs a radius, a
# rectangle a width and a height. We could give every shape all the fields,
# but that wastes space.
#
# A `union` is as big as its biggest field, and all its fields share that
# same space: it holds ONE of them at a time. An enum next to it remembers
# which one, so we know how to read it. (This pairing is called a "tagged
# union".)
#
# Unions can also look at the same bytes two ways at once. Below, a union of
# an f32 and a u32 shows the raw bits that make up a floating-point number.
#
# You'll see:
#   - `union ShapeData` and making one: `ShapeData(circle: Circle(2.0))`
#   - an enum "tag" saying which field is in use, and `match` on it
#   - `sizeof` showing the union is only as big as its biggest field
#   - reading the same bytes as two different types

struct Circle
    radius: f64

struct Rect
    width: f64
    height: f64

struct Triangle
    base: f64
    height: f64

union ShapeData
    circle: Circle
    rect: Rect
    triangle: Triangle

enum Kind: u8
    Round
    Box
    Corner

struct Shape
    name: str
    kind: Kind              # which field of `data` is in use
    data: ShapeData

const Pi = acos(-1.0)

fn area(s: Shape) -> f64
    return match s.kind
        Round: Pi * s.data.circle.radius * s.data.circle.radius
        Box: s.data.rect.width * s.data.rect.height
        Corner: s.data.triangle.base * s.data.triangle.height / 2.0

union FloatBits
    number: f32
    bits: u32

fn show_bits(x: f32)
    let view = FloatBits(number: x)
    let b = view.bits
    let sign = b >> 31
    let exponent = (b >> 23) & 0xFF
    let fraction = b & 0x7FFFFF
    write("{x:8.3} is bits {b:08X}:  sign {sign}, exponent {exponent:3}, fraction {fraction:06X}")
    assert(b == x.bits)         # Snail's built-in `.bits` gives the same answer
    print("")

fn main()
    let plan = [
        Shape("lily pond", Round, ShapeData(circle: Circle(2.0))),
        Shape("lettuce bed", Box, ShapeData(rect: Rect(3.0, 1.5))),
        Shape("herb corner", Corner, ShapeData(triangle: Triangle(2.0, 2.0))),
        Shape("puddle", Round, ShapeData(circle: Circle(0.5))),
    ]
    var total = 0.0
    for s in plan
        let a = area(s)
        total += a
        print("{s.name:-12} {s.kind:-7} {a:6.2} square meters")
    print("{"":-12} {"":-7} {total:6.2} in all")
    print("")
    write("sizes: Circle {sizeof(Circle)}, Rect {sizeof(Rect)}, Triangle {sizeof(Triangle)}, ")
    print("ShapeData {sizeof(ShapeData)} bytes")
    print("")

    # A float is stored as a sign, an exponent (a power of two) and a fraction.
    for x in [1.0, -2.5, 0.1, 1000.0]
        show_bits(x)
```

## Arrays, lists and slices
id: example-lists-and-slices
ask: lists and slices example | arrays, lists and slices example program | arrays, lists and slices, and how copying differs between them
tags: example, example program
level: intermediate

Arrays, lists and slices, and how copying differs between them.

```snail
# Arrays, lists and slices
#
# Snail has three ways to hold a row of values:
#
#   [5]int     an ARRAY: exactly 5 ints, always. Copying it copies all 5.
#   [..]int    a LIST: grows and shrinks as you push and pop.
#   []int      a SLICE: a window onto values that live somewhere else.
#              It has a start and a length, and doesn't own anything.
#
# The surprise for many people: copying a list copies only the "handle"
# (where the values are), not the values. Both copies then see the same
# values. Arrays really copy.
#
# You'll see:
#   - list methods: push, pop, remove, add, resize, clear, free
#   - `xs[2..5]`, a slice of positions 2, 3 and 4
#   - changing values through a slice changes the original
#   - `for i, x in list` to get each position and value
#   - `for ref x in list` to change each value in place

fn show(label: str, values: []int)
    write("{label:-28}[")
    for i, v in values
        if i > 0
            write(", ")
        write("{v}")
    print("]")

# Takes a slice, so it accepts an array, a list or part of either.
fn total(values: []int) -> int
    var sum = 0
    for v in values
        sum += v
    return sum

# `for ref v` hands you each value where it lives, not a copy, so changing v changes the original.
fn double_all(values: []int)
    for ref v in values
        v *= 2

struct Shell
    name: str
    spirals: int

fn main()
    # ---- Lists -------------------------------------------------------------------
    var shells: [..]int
    for spirals in [3, 5, 4, 7, 2]
        shells.push(spirals)
    show("pushed five:", shells)

    let last = shells.pop()
    show("popped the last one:", shells)
    print("(it was {last})")

    let gone = shells.remove(1)           # remove position 1, keep the order
    show("removed position 1:", shells)
    print("(it was {gone})")

    shells.resize(6)                      # new spots start at 0
    show("resized to 6:", shells)
    print("len {shells.len}, room for {shells.cap} before it must grow")

    # `add` makes a new zeroed item and hands back a pointer to fill it in.
    var collection: [..]Shell
    let s = collection.add()
    s.name = "spiral"
    s.spirals = 9
    collection.push(Shell("pearl", 1))
    for i, shell in collection
        print("shell {i}: {shell.name} with {shell.spirals} spirals")
    print("")

    # ---- Slices ------------------------------------------------------------------
    var row = [1, 2, 3, 4, 5, 6, 7, 8]
    let middle = row[2..5]                # a window onto positions 2, 3, 4
    show("the array:", row)
    show("its middle:", middle)
    print("total of all {total(row)}, of the middle {total(middle)}")

    double_all(middle)                    # changes the array through the window
    show("after doubling the middle:", row)
    print("")

    # ---- Copies --------------------------------------------------------------------
    var a = [1, 2, 3]
    var b = a                             # an array: a real copy
    b[0] = 100
    show("array a:", a)
    show("array b (changed):", b)

    var list_a: [..]int
    list_a.push(1)
    list_a.push(2)
    var list_b = list_a                   # a list: the SAME values, shared
    list_b[0] = 100
    show("list a:", list_a)
    show("list b (changed):", list_b)
    print("(both lists changed: they share one set of values)")

    shells.clear()                        # empty, but keeps its memory
    print("")
    print("after clear: len {shells.len}, cap {shells.cap}")
    shells.free()                         # give the memory back
    collection.free()
    list_a.free()                         # frees list_b's values too: they're the same
```

## Functions: defaults, names, ref, tuples and methods
id: example-functions
ask: functions example | functions example program | defaults, named arguments, ref, tuples, methods, extend
tags: example, example program
level: intermediate

Defaults, named arguments, `ref`, tuples, methods, `extend`.

```snail
# Functions: defaults, names, ref, tuples and methods
#
# The Slow Bakery takes orders. Along the way we meet the different ways a
# function can take and give back values.
#
# You'll see:
#   - default values for parameters: `frosting: bool = false`
#   - naming arguments when you call: `bake(2, frosting: true)`
#   - `ref` parameters, which change the caller's variable
#   - returning several values at once (a tuple), and unpacking them
#   - methods, methods read like fields (`order.price`), and static methods
#   - `extend`, which adds methods to a type from somewhere else

# Parameters with a default may be left out when calling.
fn bake(cakes: int, flavor: str = "lettuce", frosting: bool = false)
    let topping = frosting ? " with frosting" : ""
    print("baking {cakes} {flavor} cake(s){topping}")

# `ref` lets the function change the caller's variables.
fn swap(ref a: int, ref b: int)
    let t = a
    a = b
    b = t

# Two answers at once: how many full boxes, and how many cakes are left over.
fn pack(cakes: int, per_box: int) -> (int, int)
    return cakes / per_box, cakes % per_box

struct Order
    customer: str
    cakes: int
    frosted: bool

    # A method with no arguments can be read like a field: `order.price`.
    fn price() -> int
        return cakes * 3 + (frosted ? cakes : 0)

    # A static method belongs to the type rather than to one order.
    static fn sample() -> Order
        return Order("a passing beetle", 1, false)

# `extend` adds more methods to Order. Here it sits right below, but in a big
# program it would usually live in another file.
extend Order
    fn describe()
        let box_word = cakes == 1 ? "cake" : "cakes"
        print("{customer} wants {cakes} {box_word}: {self.price} coins")

fn main()
    bake(3)                                 # flavor and frosting use defaults
    bake(2, "clover")
    bake(1, frosting: true)                 # skip flavor, name frosting
    bake(flavor: "mint", cakes: 4)          # any order, when named
    print("")

    var morning = 12
    var evening = 5
    swap(ref morning, ref evening)
    print("after swap: morning {morning}, evening {evening}")

    let (boxes, left) = pack(14, 4)
    print("14 cakes in boxes of 4: {boxes} full boxes and {left} left over")
    let (_, spare) = pack(9, 4)             # `_` ignores a value we don't need
    print("9 cakes leave {spare} spare")
    print("")

    let orders = [Order("Shelly", 4, true), Order("Gus", 2, false), Order.sample]
    var takings = 0
    for o in orders
        o.describe()
        takings += o.price
    print("takings today: {takings} coins")
```

## Strings and formatting: the Slow Cafe's receipt printer
id: example-strings-and-format
ask: strings and format example | strings and formatting example program | a cafe receipt: format slots, slicing, parsing, utf-8
tags: example, example program
level: intermediate

A cafe receipt: format slots, slicing, parsing, UTF-8.

```snail
# Strings and formatting: the Slow Cafe's receipt printer
#
# A `str` in Snail is a pointer to some bytes plus a length. Slicing it is
# free (no copying), and comparing two strings compares their bytes.
#
# `print` fills in {slots} with values, and a slot can say how to show the
# value after a colon:
#
#     {x:6}      at least 6 wide, lined up on the right
#     {x:-6}     at least 6 wide, lined up on the left
#     {x:.2}     2 digits after the point
#     {x:06}     pad with zeros
#     {x:x}      hexadecimal (base 16), {x:X} with capital letters
#     {c:c}      the number shown as a character
#
# You'll see:
#   - print and write with formatted slots
#   - `format(&buffer, ...)`, which writes into a byte buffer instead
#   - a string with {slots} handed to a function, like any other text
#   - parse_int and parse_float to read numbers back out of text
#   - `\"` for a quote inside a string, `\{` for a curly bracket
#   - `.len` counts bytes, and some characters take more than one

struct Line
    item: str
    count: int
    cents: int          # money in whole cents, so no rounding surprises

fn money(cents: int) -> f64
    return cents / 100.0

fn stamp(text: str)
    print("*** {text} ***")

fn main()
    let lines = [
        Line("leaf latte", 2, 350),
        Line("dew drop tea", 1, 225),
        Line("clover cake", 3, 175),
        Line("mossy muffin", 1, 400),
    ]

    print("+------------------------------------+")
    print("|          THE  SLOW  CAFE           |")
    print("+------------------------------------+")
    var total = 0
    for l in lines
        let cost = l.count * l.cents
        total += cost
        print("| {l.count:2} x {l.item:-16}  {money(cost):11.2} |")
    print("|                         ---------- |")
    let tip = total * 15 / 100
    print("| {"tip (15%)":-21}  {money(tip):11.2} |")
    print("| {"TOTAL":-21}  {money(total + tip):11.2} |")
    print("+------------------------------------+")
    print("")

    # format() writes into a buffer and gives back the text it wrote.
    var buffer: [64]u8
    let order_code = format(&buffer, "ORD-{total:06}-{total:X}")
    print("order code: {order_code} ({order_code.len} characters)")

    # A string with {slots} is a value too, so any function that takes text
    # can be given one.
    stamp("{lines.len} orders, paid {money(total + tip):.2}")

    # Slicing: no copying, just a window onto the same bytes.
    print("the part after the dash: {order_code[4..10]}")
    print("starts with ORD? {order_code[0..3] == "ORD"}")

    # Reading numbers back out of text.
    let amount = parse_int(order_code[4..10])
    let price = parse_float("3.75")
    print("parsed back: {amount}, and 3.75 * 2 = {price * 2.0:.2}")
    print("")

    # Characters are just numbers.
    let letter = order_code[0]
    print("the first character is {letter:c}, which is number {letter}")
    print("quotes \"like this\" and \{curly brackets} need a backslash")

    # Letters beyond plain English take several bytes each (UTF-8).
    let name = "café"
    print("\"{name}\" has 4 letters but {name.len} bytes")
```

## SIMD: one instruction, many values
id: example-simd
ask: simd example | simd example program | counting letters 32 at a time with vector types
tags: example, example program
level: intermediate

Counting letters 32 at a time with vector types.

```snail
# SIMD: one instruction, many values
#
# A modern CPU can work on a whole row of numbers at once: compare 32 bytes
# with 32 other bytes in a single instruction. This is called SIMD ("single
# instruction, multiple data"). In Snail, a vector type like `u8x32` is a
# row of 32 bytes that you add, compare and combine all at once.
#
# Here we count letters in a long text. The plain way looks at one byte at a
# time. The SIMD way looks at 32: compare them all with the letter, which
# gives 32 yes/no answers, squash those into the 32 bits of one number with
# `.bits`, and count the 1s with `.count`.
#
#     text:     t  h  e     s  n  a  i  l     s  l  i  d ...
#     == 's'?   0  0  0  0  1  0  0  0  0  0  1  0  0  0 ...
#     .bits  -> 0b...0000010000010000   .count -> 2
#
# The same source code becomes SSE, AVX2 or AVX-512 instructions, whichever
# the CPU it is built for has. A release build targets your own CPU.
#
# You'll see:
#   - `u8x32.splat(c)`: 32 copies of one byte
#   - `u8x32.load(pointer)`: read 32 bytes from memory
#   - `==` on vectors, `.bits` to get one bit per lane, and `|` to combine
#   - `f32x8` for floats, and `.sum` to add up all the lanes

const Sentence = "the snail slid slowly past the sleepy slug, leaving a silvery trail. "

fn count_plain(text: []u8, letter: u8) -> int
    var count = 0
    for c in text
        if c == letter
            count += 1
    return count

fn count_simd(text: []u8, letter: u8) -> int
    let wanted = u8x32.splat(letter)
    var count = 0
    var i = 0
    while i + 32 <= text.len
        let chunk = u8x32.load(text.ptr + i)
        count += (chunk == wanted).bits.count
        i += 32
    # The last few bytes don't fill a whole vector: count them one by one.
    while i < text.len
        if text[i] == letter
            count += 1
        i += 1
    return count

# Several comparisons at once, combined with `|` (or).
fn count_vowels(text: []u8) -> int
    var count = 0
    var i = 0
    while i + 32 <= text.len
        let chunk = u8x32.load(text.ptr + i)
        let vowels = ((chunk == u8x32.splat('a')) | (chunk == u8x32.splat('e')) |
            (chunk == u8x32.splat('i')) | (chunk == u8x32.splat('o')) | (chunk == u8x32.splat('u')))
        count += vowels.bits.count
        i += 32
    while i < text.len
        let c = text[i]
        if c == 'a' or c == 'e' or c == 'i' or c == 'o' or c == 'u'
            count += 1
        i += 1
    return count

# Where is the first `letter` at or after `start`? `.first` is the lowest set bit.
fn find_simd(text: []u8, letter: u8, start: int) -> int
    let wanted = u8x32.splat(letter)
    var i = start
    while i + 32 <= text.len
        let found = (u8x32.load(text.ptr + i) == wanted).bits
        if found != 0
            return i + found.first
        i += 32
    while i < text.len
        if text[i] == letter
            return i
        i += 1
    return -1

fn main()
    # A long text: the sentence 1000 times over.
    var text: [..]u8
    for k in 0..1000
        for c in Sentence as []u8
            text.push(c)
    print("the text is {text.len} bytes long")
    print("")

    for letter in ['s', 'l', 'z']
        let plain = count_plain(text, letter)
        let fast = count_simd(text, letter)
        assert(plain == fast)
        print("'{letter:c}' appears {fast} times")
    print("vowels: {count_vowels(text)}")
    print("the first 'y' is at {find_simd(text, 'y', 0)}, the next at {find_simd(text, 'y', 22)}")
    print("")

    # Floats too: eight multiplications in one go, then add up the lanes.
    var a: [16]f32
    var b: [16]f32
    for i in 0..16
        a[i] = i + 1                    # 1, 2, ... 16
        b[i] = 0.5
    var sums = f32x8.splat(0.0)
    for i in [0, 8]
        sums = sums + f32x8.load(&a[i]) * f32x8.load(&b[i])
    print("half of 1 + 2 + ... + 16 is {sums.sum}")
    text.free()
```

## Threads: counting primes on every core
id: example-threads
ask: threads example | threads example program | counting primes on 8 threads with spawn, join and atomics
tags: example, example program
level: intermediate

Counting primes on 8 threads with `spawn`, `join` and atomics.

```snail
# Threads: counting primes on every core
#
# A prime is a number that only 1 and itself divide: 2, 3, 5, 7, 11, ...
# How many are there below 300,000? Checking each number takes a while, but
# the checks don't depend on each other, so we can split the range into 8
# parts and check them at the same time, one part per thread.
#
#     thread 0: 0 .. 37,500      thread 1: 37,500 .. 75,000     ...
#
# `spawn(work, &job)` starts `work(&job)` on a new thread and returns a
# handle right away. `join(handle)` waits for that thread to finish.
#
# Threads that share a variable must be careful: if two add to it at the
# same moment, one addition can be lost. `atomic_add` does the read, add and
# write as one unbreakable step, so every thread's count arrives safely.
#
# You'll see:
#   - `spawn` and `join`
#   - giving each thread its own job through a pointer
#   - `atomic_add` and `atomic_max` on shared totals

const Limit = 300000
const Threads = 8

struct Job
    from: int
    to: int
    primes: int         # each thread writes only its own job, so no clash here

# Totals that every thread adds to, so they need atomics.
var total_primes: int
var largest_prime: int

fn is_prime(n: int) -> bool
    if n < 2
        return false
    if n % 2 == 0
        return n == 2
    var d = 3
    while d * d <= n
        if n % d == 0
            return false
        d += 2
    return true

# What each thread does. It gets a pointer to its own Job.
fn count_primes(job: *Job)
    var biggest = 0
    for n in job.from..job.to
        if is_prime(n)
            job.primes += 1
            biggest = n
    atomic_add(&total_primes, job.primes)
    atomic_max(&largest_prime, biggest)

fn main()
    var jobs: [Threads]Job
    var handles: [Threads]u64
    let size = Limit / Threads
    for i in 0..Threads
        jobs[i] = Job(i * size, (i + 1) * size, 0)
        handles[i] = spawn(count_primes, &jobs[i])

    # While they work, main could do something else. We just wait.
    for i in 0..Threads
        join(handles[i])

    for i, job in jobs
        print("thread {i}: {job.from:6} to {job.to:6} has {job.primes:5} primes")
    print("")
    print("{total_primes} primes below {Limit}; the largest is {largest_prime}")
    print("(higher numbers take longer to check, so the last threads work hardest)")
```

## Calling C
id: example-c-interop
ask: c interop example | calling c example program | calling qsort, strtol and toupper from c
tags: example, example program
level: intermediate

Calling `qsort`, `strtol` and `toupper` from C.

```snail
# Calling C
#
# Snail turns your program into C, so calling a C library function is easy:
# tell Snail the function's name and types with `extern fn`, and call it.
# Snail checks your types on its side, and the C compiler checks the
# declaration against the real header.
#
# The functions here come with every C compiler:
#   qsort     sorts an array, using a compare function you give it
#   strtol    reads a number from text, in any base from 2 to 36
#   toupper   turns a letter into a capital
#   abs       ... but Snail already has a built-in `abs`, so we bind the C
#             one under a different Snail name
#
# You'll see:
#   - `extern fn` declarations, and `extern include "ctype.h"` for a header
#     Snail doesn't include by itself
#   - `extern "abs" fn c_abs(...)`: a C function under another Snail name
#   - `extern fn(*void, *void) -> int`: a C function pointer, made from a
#     Snail function
#   - `cstr`, the C kind of string; a Snail string literal passes as one

extern include "ctype.h"

# C declares qsort's compare function with `const void *` parameters, and
# Snail has no `const`. So we declare that parameter as a plain pointer and
# hand the function over as one (see `compare_with` below).
extern fn qsort(base: *void, count: u64, size: u64, compare: *void)
extern fn strtol(text: cstr, end: *void, base: int) -> i64
extern fn toupper(c: int) -> int
extern "abs" fn c_abs(x: int) -> int

# qsort hands us pointers to two items, without saying what they are (`*void`).
# We know they're ints, so we say so with `as *int`, then read with [0].
fn by_distance_from_ten(a: *void, b: *void) -> int
    let x = (a as *int)[0]
    let y = (b as *int)[0]
    return c_abs(x - 10) - c_abs(y - 10)

fn ascending(a: *void, b: *void) -> int
    let x = (a as *int)[0]
    let y = (b as *int)[0]
    return x < y ? -1 : x > y ? 1 : 0

# Turns a Snail function into a C function pointer, as a plain *void for qsort.
fn compare_with(f: extern fn(*void, *void) -> int) -> *void
    return f as *void

fn show(label: str, values: []int)
    write("{label:-24}")
    for v in values
        write(" {v}")
    print("")

fn main()
    var numbers = [42, 7, 14, 1, 25, 9, 10, 18, 3]     # all different distances from 10
    show("numbers:", numbers)

    # qsort needs: where the array starts, how many items, how big each one
    # is, and which function compares two of them.
    qsort(&numbers, numbers.len, sizeof(int), compare_with(ascending))
    show("sorted by qsort:", numbers)
    qsort(&numbers, numbers.len, sizeof(int), compare_with(by_distance_from_ten))
    show("closest to 10 first:", numbers)
    print("")

    # strtol reads digits in whatever base you ask for. `null` means we don't
    # need to know where it stopped reading.
    print("101010 in base 2 is {strtol("101010", null, 2)}")
    print("ff in base 16 is {strtol("ff", null, 16)}")
    print("snail in base 36 is {strtol("snail", null, 36)}")
    print("")

    let shout = "slow and steady"
    write("toupper: ")
    for c in shout as []u8
        write("{toupper(c):c}")
    print("")
```

## A GPU kernel: a million Collatz chains at once
id: example-gpu-kernel
ask: gpu kernel example | a gpu kernel example program | a million collatz chains in a @kernel on an nvidia gpu (or the cpu without one), then twice as fast with a bit trick
tags: example, example program
level: intermediate

A million Collatz chains in a `@kernel` on an NVIDIA GPU (or the CPU without one), then twice as fast with a bit trick.

```snail lib=cuda check
# A GPU kernel: a million Collatz chains at once
#
# Start with any number. If it's even, halve it; if it's odd, triple it and
# add one. Repeat. Every number anyone has tried eventually reaches 1:
#
#     6 -> 3 -> 10 -> 5 -> 16 -> 8 -> 4 -> 2 -> 1        (8 steps)
#
# Which start below a million takes the most steps? Each chain is its own
# little job, so this is perfect for a graphics card, which runs many
# thousands of small jobs side by side.
#
# A function marked `@kernel` runs on an NVIDIA GPU. Every GPU thread runs
# it once, and works out which number is its job from its position:
# `block_index` (which group of threads) and `thread_index` (which thread in
# the group). Ordinary functions called by the kernel, like `chain_length`,
# are compiled for the GPU as well, so the CPU can run the very same code.
#
# Then we make it about twice as fast, with a better idea instead of better
# hardware. Halving a number shifts its bits one place to the right, so a
# number that ends in k zero bits can be halved k times in a single step:
#
#     40 = 101000 in binary: three zeros at the end, so halve 3 times -> 101 = 5
#
# And 3x + 1 is always even when x is odd, so each turn of the loop can do
# one odd step plus every halving after it. The answers are the same, with
# about a third as many turns of the loop.
#
# Without a GPU that can run the kernels, the program just works it all out
# on the CPU, which takes a little longer. Either way it prints the same
# results, and it checks the answers against each other. How long each way
# took goes to the error stream, so the printed results never change.
#
# You'll see:
#   - `@kernel`, `block_index()`, `block_size()` and `thread_index()`
#   - lib/cuda, mounted in this folder's snail.toml: `use cuda/driver`
#   - GPU memory: device_alloc, launch, gpu_sync, download, device_free
#   - `can_load`, which checks that this GPU is new enough for the kernels
#   - `x.first`, the position of the lowest 1 bit: how many zeros end x
#   - `now_ms()` to time things

use cuda/driver

const Count = 1000000

# Shared by the GPU and the CPU. Numbers in a chain can get big (one chain
# below a million reaches 56 billion), so we count in u64.
fn chain_length(start: int) -> i32
    var x: u64 = start
    var steps: i32 = 0
    while x != 1
        x = x % 2 == 0 ? x / 2 : 3 * x + 1
        steps += 1
    return steps

# The same answer, faster: do all the halvings in a row at once.
fn chain_length_fast(start: int) -> i32
    var x: u64 = start
    let zeros = x.first                 # an even start: halve it until it's odd
    x = x >> zeros
    var steps: i32 = zeros
    while x != 1
        x = 3 * x + 1                   # x was odd, so now it's even...
        let halvings = x.first          # ...and ends in this many zero bits
        x = x >> halvings
        steps += 1 + halvings
    return steps

@kernel
fn all_chains(n: int, steps: *i32)
    let i = block_index().x * block_size().x + thread_index().x
    if i < n
        steps[i] = chain_length(i + 1)      # thread i does the number i + 1

@kernel
fn all_chains_fast(n: int, steps: *i32)
    let i = block_index().x * block_size().x + thread_index().x
    if i < n
        steps[i] = chain_length_fast(i + 1)

# C's standard error stream. Messages written there don't mix with the
# results, so the results look the same with or without a GPU.
extern fn fputs(text: cstr, stream: *void) -> int
extern const stderr: *void

# A string with {values} in it works anywhere text is wanted, even as a C
# string for a C function like fputs.
fn note(text: str)
    fputs("({text})\n", stderr)

# Runs one of the kernels over every number and returns how many milliseconds
# it took. A kernel's first launch also gets it ready, so each runs once
# before the run we time.
fn time_on_gpu(code: *Module, fast: bool, memory: DeviceMemory) -> f64
    let threads = 256                       # threads per group
    let groups = (Count + threads - 1) / threads
    var ms = 0.0
    for round in 0..2
        let start = now_ms()
        if fast
            launch(code, groups, threads, 0, gpu_args(all_chains_fast, Count, memory))
        else
            launch(code, groups, threads, 0, gpu_args(all_chains, Count, memory))
        gpu_sync()                          # wait for every thread to finish
        ms = now_ms() - start
    return ms

fn main()
    let steps = alloc[i32](Count)           # the answers, in ordinary memory
    let steps_fast = alloc[i32](Count)      # the shortcut's answers

    # By default the kernels are built for NVIDIA's "compute 7.5" and newer:
    # the GTX 16 and RTX 20 series onward. An older GPU can't load them, so it
    # gets the CPU path too.
    let (gpu, found) = gpu_open(0)
    let usable = found and can_load(gpu_code())
    if usable
        note(gpu.name)
        var code = load_module(gpu_code())  # the compiled kernels, built into this program
        var memory = device_alloc(Count * 4)
        let simple_ms = time_on_gpu(&code, false, memory)
        download(steps, memory, Count * 4)  # copy the answers back
        let fast_ms = time_on_gpu(&code, true, memory)
        download(steps_fast, memory, Count * 4)
        device_free(&memory)
        note("GPU: {simple_ms:.2} ms, with the shortcut {fast_ms:.2} ms")
    else
        if found
            note("this GPU is too old for the kernels, working on the CPU")
        else
            note("no NVIDIA GPU found, working on the CPU")
        var start = now_ms()
        for i in 0..Count
            steps[i] = chain_length(i + 1)
        let simple_ms = now_ms() - start
        start = now_ms()
        for i in 0..Count
            steps_fast[i] = chain_length_fast(i + 1)
        let fast_ms = now_ms() - start
        note("one CPU core: {simple_ms:.0} ms, with the shortcut {fast_ms:.0} ms")

    # Spot-check some answers on the CPU.
    var checked = 0
    var i = 0
    while i < Count
        assert(steps[i] == chain_length(i + 1))
        checked += 1
        i += 997
    print("spot-checked {checked} chains: all correct")

    # The shortcut must agree with the simple way on every single chain.
    for k in 0..Count
        assert(steps_fast[k] == steps[k])
    print("the shortcut agrees on all {Count} chains")

    var best = 0
    for k in 0..Count
        if steps[k] > steps[best]
            best = k
    print("6 takes {steps[5]} steps, 27 takes {steps[26]} steps")
    print("below {Count}, {best + 1} has the longest chain: {steps[best]} steps")
    free(steps)
    free(steps_fast)
```
> note: It times the GPU and prints the timings on stderr, so here it is only checked. Run it on a machine with an NVIDIA GPU, or without one to see the CPU fallback.

