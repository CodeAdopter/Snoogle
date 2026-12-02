---
id: library
label: The base library
order: 12
blurb: JSON, TOML and config files, command-line flags, logging, dates and durations, crypto, binary saves, maps, pools and paths.
icon: library
---

## Write a struct as JSON
id: json-write
ask: write json | serialize to json | struct to json | json.dumps | JSON.stringify | to_json | convert an object to json | save as json | json encode | marshal json
tags: json, to_json, write_json, serialize, encode, stringify, pretty, base
see: json-read, json-field-names, json-object-map, binary-pack
since: 0.1.4

`to_json(x)` from `base/json` turns a struct, list, number or text into JSON text, a new `[..]u8` you free. `to_json(x, true)` writes it in indented lines.

```snail lib=base
use base/json

enum Shell
    Spiral
    Flat

struct Snail
    name: str
    age: int
    speed: f64
    shell: Shell
    friends: [..]str
    nickname: str?

fn main()
    var gus = Snail(name: "Gus", age: 3, speed: 0.5, shell: Spiral)
    gus.friends.push("Shelly")
    gus.friends.push("Turbo")
    defer gus.friends.free()
    var text = to_json(gus)
    defer text.free()
    print(str(text))
    var pretty = to_json(gus, true)
    defer pretty.free()
    print(str(pretty))
```

Each field becomes a key with the field's name. An enum writes its member's name, a `T?` its value or `null`, a `[..]u8` a string, a list or array a JSON array, and a struct inside a struct an object. Quotes, backslashes and line breaks in text are escaped, and a float that is not finite writes `null`. `write_json(&out, x)` appends to a `[..]u8` you already have, to build a bigger reply.

> gotcha: A tuple or a pointer is not JSON: `to_json` stops the compile with "JSON holds booleans, numbers, text, enums, lists, arrays, T? and structs of them". A `Map` writes its inner fields rather than an object of its keys; see [Write a dictionary as a JSON object](#json-object-map).

## Read JSON into a struct
id: json-read
ask: read json | parse json | json to struct | json.loads | JSON.parse | from_json | deserialize json | load a json file | decode json | unmarshal json
tags: json, from_json, parse, deserialize, decode, free_json, base
see: json-write, json-errors, json-array, json-any-shape, json-field-names, read-file
since: 0.1.4

`from_json[T](text)` from `base/json` reads JSON into a `T` and gives a `T?`, which is none when the text is not JSON of that shape. Keys the struct has no field for are passed over, and fields the text leaves out keep their defaults.

```text file=garden.json
{
  "name": "North bed",
  "snails": [
    {"name": "Gus", "age": 3, "friends": ["Shelly"]},
    {"name": "Shelly", "age": 5, "speed": 0.8, "colour": "green"}
  ]
}
```

```snail file=main.snail lib=base
use base/json
use base/sys

struct Snail
    name: str
    age: int
    speed: f64 = 1.0
    friends: [..]str

struct Garden
    name: str
    snails: [..]Snail

fn main()
    let data = read_file("garden.json") or panic("cannot read garden.json")
    var garden = from_json[Garden](str(data)) or panic("garden.json is not a garden")
    defer free_json(&garden)
    print("{garden.name}: {garden.snails.len} snails")
    for s in garden.snails
        print("{s.name}, age {s.age}, speed {s.speed}, {s.friends.len} friends")
```

`free_json(&garden)` frees every list the read made, at any depth. Strings are not copied: a `str` field views the text it was read from, so keep that text while you use them. A string with escapes such as `\n` is decoded into memory kept for the rest of the run.

> gotcha: A read is strict about types: `"age": "3"` or `"age": 3.5` makes the whole read give none, and so does a number too big for its field (`300` for a `u8`). To learn which key was wrong, read with a `JsonReader` ([Say what is wrong with JSON](#json-errors)).

## Rename or skip JSON fields
id: json-field-names
ask: json field name | rename a json key | json tag | skip a field in json | ignore a field when serializing | json:"name" | JsonProperty | serde rename | camelCase json keys | omit a field from json
tags: json, @json, @skip, tag, rename, camelCase, fields, base
see: json-write, json-read, fields-loop, binary-pack
since: 0.1.4

Tag a field `@json("name")` to give it another key in JSON, and `@skip` to leave it out both ways: it is never written, and a read never sets it.

```snail lib=base
use base/json

struct Racer
    name: str
    top_speed: f64 @json("topSpeed")
    wins: int
    trail: [..]int @skip                    # only this program needs it

fn main()
    var turbo = Racer(name: "Turbo", top_speed: 0.03, wins: 7)
    turbo.trail.push(4)
    defer turbo.trail.free()
    var text = to_json(turbo)
    defer text.free()
    print(str(text))
    let pip = from_json[Racer]("{{\"name\": \"Pip\", \"topSpeed\": 0.02, \"trail\": [9, 9]}") or panic("not a racer")
    print(pip.name, pip.top_speed, pip.trail.len)
```

The same `@skip` leaves a field out of [binary saves](#binary-pack), [config files](#config-file) and [command-line flags](#parse-flags). A `T?` field reads `null` as none and writes none as `null`; there is no tag to leave such a key out of the text.

## Say what is wrong with JSON
id: json-errors
ask: json error message | invalid json | json parse error | why did the json fail | validate json | json error position | bad request body | JsonReader | try catch json | json.error
tags: json, JsonReader, error, error_at, validate, parse, server, base
see: json-read, json-array, error-handling, optional-values
since: 0.1.4

A `JsonReader` reads like `from_json`, and after a read that gives none it says why in `json.error` and at which byte in `json.error_at`. `json.free()` frees the text it decoded, which suits a server reading request after request.

```text file=orders.jsonl
{"plant": "lettuce", "count": 3}
{"plant": "clover", "count": "three"}
{"plant": "moss", "count": 2,}
{"plant": "mint", "count": 99999999999}
```

```snail file=main.snail lib=base
use base/json
use base/sys

struct Order
    plant: str
    count: int

fn take_order(body: str)
    var json = JsonReader(text: body)
    defer json.free()
    let (order, ok) = json.read[Order]()
    if not ok
        print("refused: {json.error} at byte {json.error_at}")
        return
    print("ok: {order.count} {order.plant}")

fn main()
    let data = read_file("orders.jsonl") or panic("cannot read orders.jsonl")
    for line in str(data).split('\n') where line.len > 0
        take_order(line)
```

A read refuses anything malformed or of another shape: a missing comma or an extra one, text where a number belongs, an enum name no member has, a number that does not fit its field, or nesting deeper than 256 levels. Unknown keys are passed over, not refused.

## Read a JSON array into a list
id: json-array
ask: parse a json array | json list | read a list of objects from json | top level json array | json array to list | read_into | json array of numbers | from_json a list
tags: json, JsonReader, read_into, array, list, base
see: json-read, json-errors, json-write
since: 0.1.4

For JSON whose top level is an array, declare the list and let a `JsonReader` fill it with `read_into(&list)`, which gives `false` when the text does not fit.

```snail lib=base
use base/json

struct Racer
    name: str
    laps: int

fn main()
    var json = JsonReader(text: "[{{\"name\": \"Gus\", \"laps\": 3}, {{\"name\": \"Turbo\", \"laps\": 7}]")
    defer json.free()
    var racers: [..]Racer
    defer free_json(&racers)
    json.read_into(&racers) or panic("not a list of racers: {json.error}")
    for r in racers
        print(r.name, r.laps)
```

`read_into` takes a pointer to any variable, so it also reads a single struct into one you set up with defaults first.

`from_json` takes a list type too, and gives none when the text does not fit:

```snail lib=base
use base/json

struct Racer
    name: str
    laps: int

fn main()
    var racers = from_json[[..]Racer]("[{{\"name\": \"Shelly\", \"laps\": 4}]") or panic("not a list of racers")
    defer free_json(&racers)
    print(racers.len, racers[0].name, racers[0].laps)
```

## Write a dictionary as a JSON object
id: json-object-map
ask: dictionary to json | map to json object | json object with dynamic keys | serialize a hashmap | json from key value pairs | write json by hand | write_json_string | escape a json string
tags: json, write_json_string, write_json, Map, dictionary, object, escape, base
see: json-write, typed-map-more, hash-map
since: 0.1.4

`to_json` writes structs, whose keys are known when the program compiles. For keys known only at run time, such as a `Map`'s, write the braces yourself: `write_json_string(&out, key)` writes a key quoted and escaped, and `write_json(&out, value)` writes any value after it.

```snail lib=base
use base/json
use base/maps

fn main()
    var stock: Map[str, int]
    defer stock.free()
    stock.set("lettuce", 12)
    stock.set("clover \"red\"", 3)
    stock.set("mint", 0)
    var out: [..]u8
    defer out.free()
    out += '{'
    var first = true
    for (plant, count) in stock.items()
        if not first: out += ','
        first = false
        write_json_string(&out, plant)
        out += ':'
        write_json(&out, count)
    out += '}'
    print(str(out))
```

To read an object whose keys you do not know, walk it as a tree ([Read JSON of unknown shape](#json-any-shape)).

## Read JSON of unknown shape
id: json-any-shape
ask: parse arbitrary json | json without a struct | dynamic json | json tree | walk a json object | list the keys of a json object | untyped json | json dom | read any json
tags: json, json_tree, JsonTreeReader, Json, tree, dynamic, keys, base
see: json-read, json-errors, toml-read
since: 0.1.4
level: intermediate

When no struct fits, `JsonTreeReader` from `base/json_tree` reads JSON into a tree of `*Json` nodes: each has a `kind` (`JObject`, `JArray`, `JString`, `JNumber`, `JBool` or `JNull`), `get(key)` and `item(i)` to step inside, `count`, and `text`, which holds a string's contents or a number as written.

```snail lib=base
use base/json_tree

fn main()
    var r = JsonTreeReader(text: "{{\"garden\": \"north\", \"open\": true, \"gate\": null, \"beds\": [{{\"plant\": \"lettuce\", \"rows\": 4}, {{\"plant\": \"clover\", \"rows\": 2}]}")
    let root = r.value()
    for i in 0..root.count
        print(root.keys[i], root.values[i].kind)
    print(root.text_of("garden"), root.is_true("open"), root.get("missing") == null)
    let beds = root.get("beds")
    for i in 0..beds.count
        let bed = beds.item(i)
        print("{bed.text_of("plant")}: {parse_int(bed.get("rows").text)} rows")
```

`get` gives `null` for a key that is not there, and `text_of(key)` gives empty text when the key is missing or not a string. Each `value()` call reads the next value, so a reader also walks JSON values written one after another.

> gotcha: The tree reader was made for trusted input, such as the compiler reading clang's output: bad JSON ends the program with `bad JSON: expected a value at byte 6` and exit code 1, and the tree is never freed. For text from outside, read into a struct with a [JsonReader](#json-errors), which reports errors instead.

## Parse command-line flags
id: parse-flags
ask: parse command line flags | argparse | command line options | getopt | parse --flags | cli argument parser | flags into a struct | clap | optparse | parse_args
tags: args, parse_args, flags, options, argparse, getopt, cli, @rest, @flag, base
see: flags-help, arg-parser, command-line-args, log-level
since: 0.1.4

`parse_args[Options]()` from `base/args` reads the command line into a struct: each field is a flag named after it, with `-` for `_`, and the field's default is the flag's. The arguments that are not flags go to a `[..]str` field tagged `@rest`.

```snail lib=base args="--laps 5 -v --tag red --tag=blue --pace fast lettuce.txt clover.txt"
use base/args

enum Pace
    Slow
    Steady
    Fast

struct Options
    laps: int = 3
    racer_name: str = "Gus"
    pace: Pace = Steady
    verbose: bool @short("v")
    tags: [..]str @flag("tag")
    files: [..]str @rest

fn main()
    let o = parse_args[Options]()
    print(o.laps, o.racer_name, o.pace, o.verbose)
    print("tags: {o.tags.len}, files: {o.files.len}")
    for f in o.files
        print("  {f}")
```

- A value follows its flag as `--laps 5` or `--laps=5`, or joins a short one: `-n5`.
- A `bool` flag is set by `--verbose` alone, and `--verbose=false` turns it off.
- An enum takes a member's name in any case; a list takes a value each time its flag is given; a `T?` stays none unless given.
- `@flag("tag")` names a flag, `@short("v")` gives it a one-letter form, `@skip` leaves a field out, and `--` makes every argument after it a plain argument.

## Show help for flags and require some
id: flags-help
ask: help text for flags | --help | usage message | print usage for flags | print a usage line | required argument | mandatory flag | short flag -v | help for command line options | argparse help | @help
tags: args, @help, @short, @required, usage, help, flags, exit code, base
see: parse-flags, arg-parser, exit-code
since: 0.1.4

`@help("...")` gives a flag its line in the usage that `-h` or `--help` prints, made from the fields with their defaults. `parse_args` prints it and ends the program with code 0.

```snail lib=base args="-h"
use base/args

struct Options
    laps: int = 3 @help("how many laps to race")
    name: str = "Gus" @help("the racer's name")
    verbose: bool @short("v") @help("say more")
    files: [..]str @rest

fn main()
    let o = parse_args[Options]()
    print("racing {o.laps} laps")
```

`@required` makes leaving a flag out an error. A wrong or missing flag prints what is wrong to standard error, names `--help`, and ends the program with exit code 2:

```snail lib=base args="--laps 2" exit=2
use base/args

struct Options
    laps: int = 3
    track: str @required @help("which track to race on")

fn main()
    let o = parse_args[Options]()
    print("{o.laps} laps on {o.track}")
```

The program's name in these lines is its executable's file name, here `main`.

## Parse arguments without exiting
id: arg-parser
ask: parse arguments without exiting | parse a list of arguments | parse flags from a string | command console | repl commands with flags | test argument parsing | ArgParser | subcommand flags
tags: args, ArgParser, parse, usage, help_asked, error, base
see: parse-flags, flags-help, split-string
level: intermediate
since: 0.1.4

An `ArgParser` parses any list of arguments into a struct and gives `false` on a problem, leaving the program running: `p.error` says what was wrong, and `p.help_asked` is set for `-h`. `p.usage[T]()` makes the usage text.

```snail lib=base
use base/args

struct Move
    steps: int = 1 @short("n")
    to: str @required

fn obey(words: []str)
    var p = ArgParser(program: "move")
    var m: Move
    if p.parse(words, &m)
        print("moving {m.steps} to the {m.to}")
    elif p.help_asked
        var usage = p.usage[Move]()
        write(str(usage))
        usage.free()
    else
        print("move: {str(p.error)}")

fn main()
    obey(["--to", "lettuce", "-n3"])
    obey(["--steps", "two", "--to", "moss"])
    obey(["-n", "2"])
    obey(["--help"])
```

Fields keep the values they had where no flag is given, and `var m: Move` starts at the struct's defaults. The same parser serves commands typed into a game console: split the line into words first.

## Log messages with levels
id: logging
ask: logging | log a message | log levels | log info warning error | logger | console.log with a level | log to a file | python logging | log4j | log_info
tags: log, log_info, log_warn, log_error, log_debug, log_to_file, logging, logger, base
see: log-level, log-json, print-to-stderr, caller-location
since: 0.1.4

`log_info("text")` from `base/log` writes a line to standard error with the time, the level and the file and line that logged it; `log_debug`, `log_warn` and `log_error` are the other levels. `log_to_file(path)` sends the lines to the end of a file instead.

```snail lib=base
use base/log
use base/sys
use base/text

fn main()
    log_to_file("garden.log") or panic("cannot open garden.log")
    log_info("watering {3} beds")
    log_debug("not written: the level starts at Info")
    log_warn("a snail is on the lettuce")
    log_error("out of water")
    log_to_stderr()
    # Each line starts with the time, which changes every run: print what follows it.
    let text = read_file("garden.log") or []
    for line in str(text).split('\n') where line.len > 0
        print(line[index_of(line, ' ') + 1..line.len])
```

A whole line reads `2026-12-01T10:15:30.25Z INFO  main.snail:7 watering 3 beds`: the time in UTC as ISO 8601, the level padded to five letters, the place, and the message. `log_to_stderr()` sends lines back to standard error and closes the file. Threads may log at once; each line is written whole.

> gotcha: `log` is the logarithm built-in, so a function of yours cannot be called `log`; the library's names all start with `log_`.

## Choose which log lines are written
id: log-level
ask: set the log level | debug logging | turn off logging | verbose logging | log level from an environment variable | quiet mode | LOG_LEVEL | log_level | log level flag
tags: log, log_level, LogLevel, Debug, Info, Warn, Error, Off, log_level_named, @when, base
see: logging, log-json, parse-flags, when-attribute
since: 0.1.4

`log_level` is the least level written, `Info` at the start: `Debug` shows everything and `Off` nothing. A line below the level costs one comparison, as its message is never even formatted.

```snail lib=base args="--log warn"
use base/args
use base/log
use base/sys
use base/text

struct Options
    log: LogLevel = Info @help("the least level to write")

fn main()
    let o = parse_args[Options]()
    log_level = o.log
    log_to_file("app.log") or panic("cannot open app.log")
    log_debug("counting snails")
    log_info("3 snails found")
    log_warn("one of them is slow")
    log_to_stderr()
    let text = read_file("app.log") or []
    for line in str(text).split('\n') where line.len > 0
        print(line[index_of(line, ' ') + 1..line.len])
```

`LogLevel` is an enum, so it works as a flag as it is: `--log debug`. To read the level from an environment variable, `log_level_named(word)` takes `debug`, `info`, `warn` or `warning`, `error` or `off` in any case and gives none for another word:

```snail lib=base
use base/log
use base/sys

fn main()
    set_env_var("GARDEN_LOG", "DEBUG")
    log_level = log_level_named(env_var("GARDEN_LOG") or "info") or Info
    print(log_level)
```

The log functions are marked `@when(log_level <= Debug)` and so on, which skips the whole call, arguments included, below the level ([more on @when](#when-attribute)).

## Write log lines as JSON
id: log-json
ask: json logging | structured logging | log as json | machine readable logs | logs for a log collector | ndjson logs | json lines log | log_as_json
tags: log, log_as_json, json, structured, logging, base
see: logging, log-level, json-read
since: 0.1.4

Set `log_as_json = true` and each log line is a JSON object with `time`, `level`, `at` and `message`, one a line, as log collectors read them.

```snail lib=base
use base/log
use base/json
use base/sys
use base/time

struct LogLine
    time: str
    level: str
    at: str
    message: str

fn main()
    log_as_json = true
    log_to_file("garden.log") or panic("cannot open garden.log")
    log_warn("Gus said \"hi\"")
    log_error("out of water")
    log_to_stderr()
    # Read the lines back. The time changes every run, so check it rather than print it.
    let text = read_file("garden.log") or []
    for line in str(text).split('\n') where line.len > 0
        let l = from_json[LogLine](line) or panic("not a log line")
        print(l.level, l.at, l.message, parse_time(l.time) != null)
```

A line reads `{"time":"2026-12-01T10:15:30.25Z","level":"warn","at":"main.snail:15","message":"Gus said \"hi\""}`, with the message escaped as JSON.

## Work with dates and times
id: date-time
ask: date and time | datetime | get the year month day | day of the week | current date | make a date | timestamp to date | weekday | calendar date | what day is it
tags: time, Date, Time, now, date, weekday, year, month, day, datetime, DayNames, base
see: parse-date, durations, time-between, unix-time
since: 0.1.4

`now()` from `base/time` gives the current moment as a `Time`, in UTC. `t.date()` splits a `Time` into `year`, `month`, `day`, `hour`, `minute`, `second`, `micro` and `weekday` (0 is Sunday), and `Date(...).time()` makes a `Time` from a date.

```snail lib=base
use base/time

fn main()
    let launch = Date(year: 2026, month: 12, day: 1, hour: 9, minute: 30).time()
    print(launch)
    let d = launch.date()
    print("{DayNames[d.weekday]} {d.day} {MonthNames[d.month - 1]} {d.year}, {d.hour:02}:{d.minute:02}")
    let later = (launch + 45 * Day).date()
    print("45 days later: {later.year}-{later.month:02}-{later.day:02}, a {DayNames[later.weekday]}")
    print("it is 2026 or later: {now().date().year >= 2026}")
```

- A `Time` prints as ISO 8601 (`2026-12-01T09:30:00Z`), compares with `<` and `==`, and moves by a [Duration](#durations).
- Date fields past their range carry over: `Date(year: 2026, month: 13, day: 1)` is 1 January 2027. `time()` ignores `weekday`.
- `days_in_month(year, month)` knows leap years. `DayNames` and `MonthNames` hold three-letter names from `"Sun"` and `"Jan"`.

> gotcha: Times are UTC and `base/time` has no time zones. For a place with a known offset, add it yourself: `(t + 2 * Hour).date()`.

> note: The text a `Time` prints comes from a ring of 16 shared buffers, enough to print or copy it but not to keep it. `t.write_iso(&out)` appends it to a `[..]u8` that lasts.

## Parse a date from text
id: parse-date
ask: parse a date | parse iso 8601 | string to date | strptime | Date.parse | parse a timestamp | rfc 3339 | parse an http date | read a date from json | date from string
tags: time, parse_time, parse_http_date, http_date, iso 8601, rfc 3339, date, base
see: date-time, durations, json-read
since: 0.1.4

`parse_time(text)` from `base/time` reads ISO 8601 text, as JSON, logs and RFC 3339 write it, into a `Time?`. A date alone is midnight, and a time of day may end in `Z`, an offset such as `+02:00`, or nothing, which means UTC.

```snail lib=base
use base/time

fn main()
    for text in ["2026-12-01", "2026-12-01T10:15:30Z", "2026-12-01 12:15+02:00", "2026-12-01T10:15:30.25Z", "2026-02-30", "01/12/2026"]
        let (t, ok) = parse_time(text)
        if ok: print("{text:-26} {t}")
        else: print("{text:-26} not a moment")
    let sent = parse_http_date("Wed, 04 Nov 2026 08:12:33 GMT") or panic("not an HTTP date")
    print(sent, sent.http_date())
```

A moment with an offset is turned into UTC. `parse_http_date` reads the dates of HTTP headers such as `Last-Modified`, in the one form `t.http_date()` writes; any other text gives none.

## Durations: minutes, seconds and milliseconds
id: durations
ask: duration | timespan | time interval | timedelta | add minutes | 90 seconds as 1m30s | format a duration | convert seconds to minutes | Duration | time.Duration
tags: time, Duration, Second, Minute, Hour, Day, Millisecond, timespan, timedelta, base
see: time-between, date-time, measure-time
since: 0.1.4

A `Duration` from `base/time` is a length of time: multiply a unit (`Microsecond`, `Millisecond`, `Second`, `Minute`, `Hour` or `Day`) by a number, as in `5 * Minute` or `1.5 * Second`. Durations add, subtract, compare and print in the largest units they fill, such as `1m30s`.

```snail lib=base
use base/time

fn main()
    let lap = 1.5 * Minute
    print(lap, 3 * lap, lap / 2, lap + 250 * Millisecond)
    var total: Duration
    for secs in [12.5, 30.0, 47.25]
        total += secs * Second
    print("total {total}, under two minutes: {total < 2 * Minute}")
    print("{lap.seconds()} seconds, {lap.ms()} ms, {Minute / Second} seconds a minute")
    print(Duration(us: 250), -(5 * Second), 2 * Hour, Day)
```

A duration is a whole number of microseconds in its `us` field, and may be negative. Dividing one duration by another counts how many fit, as an `f64`. Hours are the largest unit printed, so a day prints as `24h0m`.

## Time between two dates
id: time-between
ask: time between two dates | difference between dates | days between dates | how long ago | time until | date diff | elapsed days | subtract dates | add days to a date | countdown
tags: time, Duration, Time, difference, days, subtract, add, elapsed, base
see: durations, date-time, parse-date, measure-time
since: 0.1.4

Subtract one `Time` from another to get a `Duration`, and divide it by a unit to count them: `(later - earlier) / Day` is the days between, as an `f64`. Adding a `Duration` to a `Time` moves it.

```snail lib=base
use base/time

fn main()
    let planted = parse_time("2026-03-14") or panic("bad date")
    let harvest = parse_time("2026-06-02T18:00:00Z") or panic("bad date")
    let grown = harvest - planted
    print("grew for {grown}: {grown / Day:.1} days, {grown / (7 * Day):.1} weeks")
    let watering = planted + 3 * Day + 6 * Hour
    print("first watering {watering}, before the harvest: {watering < harvest}")
    let start = now_ms()                    # a stopwatch, unlike now()
    var leaves = 0
    for i in 0..100000
        leaves += i % 7
    let took = (now_ms() - start) * Millisecond
    print("counted the leaves in under a second: {took < Second}")
```

`now()` follows the wall clock, which can jump when it is set; to measure how long something takes, use `now_ms()`, and multiply the milliseconds by `Millisecond` for a `Duration`.

## Convert Unix timestamps
id: unix-time
ask: unix timestamp | epoch time | seconds since 1970 | timestamp to date | date to timestamp | unix time in milliseconds | epoch milliseconds | file modified time | time.time()
tags: time, time_of_unix, unix, unix_ms, epoch, timestamp, time_of_ticks, file_stat, base
see: date-time, parse-date, file-exists
since: 0.1.4

`time_of_unix(seconds)` from `base/time` turns Unix time into a `Time`, and `t.unix()` and `t.unix_ms()` turn one back. A `Time` holds microseconds since 1970 in its `us` field.

```snail lib=base
use base/time
use base/sys

fn main()
    let t = time_of_unix(1796120130)
    print(t, t.unix(), t.unix_ms())
    print(Time(us: 0))
    write_text("seed.txt", "lettuce")
    let stamp = file_stat("seed.txt") or panic("no seed.txt")
    let written = time_of_ticks(stamp.ticks)
    print("written in the last minute: {now() - written < Minute}")
```

File times from `base/sys` (`FileStamp.ticks` and `DirEntry.ticks`) count 100-nanosecond ticks since the year 1; `time_of_ticks` turns them into a `Time`. Unix seconds round down, so a moment half a second before 1970 is `-1`.

## Read a config file into a struct
id: config-file
ask: read a config file | load settings | config file | settings file | read toml into a struct | app configuration | parse a config | ini file | appsettings | read_config
tags: config, read_config, toml, settings, configuration, struct, base
see: config-errors, toml-read, parse-flags, project-file
since: 0.1.4

`read_config[Config](path)` from `base/config` reads a TOML file into a struct: each key fills the field of its name (`max-snails` or `max_snails` for `max_snails`), each `[table]` a struct field, and each `[[table]]` an item of a list of structs. A key the file leaves out keeps the field's default.

```toml file=garden.toml
# The north garden
name = "North"
max-snails = 25
weather = "rainy"
tags = ["shady", "damp"]

[watering]
morning = true

[[beds]]
plant = "lettuce"
rows = 4

[[beds]]
plant = "clover"
```

```snail file=main.snail lib=base
use base/config

enum Weather
    Sunny
    Rainy

struct Watering
    every_hours: int = 24
    morning: bool

struct Bed
    plant: str
    rows: int = 1

struct Garden
    name: str
    max_snails: int = 10
    weather: Weather = Sunny
    tags: [..]str
    watering: Watering              # [watering]
    beds: [..]Bed                   # [[beds]]

fn main()
    let g = read_config[Garden]("garden.toml") or exit(2)
    print(g.name, g.max_snails, g.weather, g.tags.len)
    print(g.watering)
    for b in g.beds
        print(b)
```

An enum is a member's name in any case, a `T?` is none when its key is missing, an array takes up to its length of items, and `@toml("name")` gives a field another key. The text of strings is kept for the rest of the run.

## Catch mistakes in a config file
id: config-errors
ask: config file error | typo in a config file | unknown setting | validate a config file | config error with line number | wrong type in settings | from_toml | ConfigReader
tags: config, read_config, from_toml, ConfigReader, error, error_line, toml, validate, base
see: config-file, toml-read, exit-code
since: 0.1.4

`read_config` refuses a key no field has, since that is most often a typo, and a value of the wrong kind or size. It writes `file:line: what is wrong` to standard error and gives none, so `or exit(2)` ends the program.

```snail lib=base exit=2
use base/config
use base/sys

struct Garden
    name: str
    max_snails: int = 10

fn main()
    write_text("garden.toml", "# a typo on line 3\nname = \"North\"\nmax-snials = 25\n")
    let g = read_config[Garden]("garden.toml") or exit(2)
    print(g.name, g.max_snails)
```

For text that is not in a file, `from_toml[T](text)` gives the `T?` alone, and a `ConfigReader` also says what was wrong, in `error` and `error_line`, without writing anything:

```snail lib=base
use base/config

struct Server
    port: u16 = 8080
    host: str = "localhost"

fn main()
    var c: ConfigReader
    defer c.free()
    for text in ["port = 80", "port = \"eighty\"", "prot = 80", "port = 99999", "port = 80\nport = 81"]
        let (s, ok) = c.read[Server](text)
        if ok: print("{s.host}:{s.port}")
        else: print("line {c.error_line}: {c.error}")
```

## Read any TOML file
id: toml-read
ask: parse toml | read a toml file | toml parser | toml without a struct | walk toml tables | toml array of tables | tomllib | TomlReader
tags: toml, TomlReader, TomlValue, parse, table, config, base
see: config-file, config-errors, json-any-shape
since: 0.1.4
level: intermediate

A `TomlReader` from `base/toml` reads TOML of any shape into a tree of `*TomlValue`: `get(key)` gives a table's value or `null`, `item(i)` and `len()` walk an array, and `text`, `integer`, `float` and `line` hold what was read. `read()` gives `null` on an error, with `error` and `error_line`.

```toml file=race.toml
title = "Snail race"
laps = 3

[track]
length = 12.5
wet = true

[[racer]]
name = "Gus"

[[racer]]
name = "Shelly"
speed = 2
```

```snail file=main.snail lib=base
use base/toml
use base/sys

fn main()
    let data = read_file("race.toml") or panic("cannot read race.toml")
    var toml = TomlReader(text: str(data))
    defer toml.free()
    let root = toml.read() or panic("race.toml:{toml.error_line}: {toml.error}")
    print(root.get("title").text, root.get("laps").integer)
    let track = root.get("track")
    print(track.get("length").float, track.get("wet").kind)
    let racers = root.get("racer")
    for i in 0..racers.len()
        let r = racers.item(i)
        let speed = r.get("speed")
        print(r.get("name").text, speed == null ? 1 : speed.integer, "from line {r.line}")
    for i in 0..root.keys.len
        print(root.keys[i], root.values[i].kind)
    var bad = TomlReader(text: "a = 1\nb = [1, 2\n")
    defer bad.free()
    if bad.read() == null: print("line {bad.error_line}: {bad.error}")
```

A table's `keys` and `values` keep the order they were written in, and each value's `line` is where it was written (for a `[[racer]]` item, its header). A bool reads with `kind` `TomlBool` and `integer` 1 or 0, and a date stays as its text (`TomlDate`). `free()` frees the tree and the strings' text.

> gotcha: `get` on a missing key gives `null`, and calling `get` on that `null` crashes: `root.get("server").get("port")` needs a `[server]` table. Check each step, as with `speed` above, or read into a struct with [read_config](#config-file).

## Make secure random bytes and tokens
id: random-bytes
ask: secure random | cryptographically secure random bytes | generate a token | session id | random key | csprng | urandom | secrets.token_urlsafe | random salt | uuid
tags: crypto, random_bytes, random_token, random_key, random_u64, secure, token, base
see: hash-password, hmac-sign, random-numbers, base64-hex
since: 0.1.4

`random_bytes(buffer)` from `base/crypto` fills a buffer from the system's secure generator; `random_token()` gives 32 random bytes as URL-safe text (43 characters), `random_key()` a `[32]u8`, and `random_u64()` a number.

```snail lib=base
use base/crypto

fn main()
    var token = random_token()              # a [..]u8 to free
    defer token.free()
    print("a session token of {token.len} characters")
    var salt: [16]u8
    random_bytes(salt)
    let key = random_key()
    let other = random_key()
    print("two keys differ: {str(key) != str(other)}")
    let die = random_u64() % 6 + 1
    print("rolled 1 to 6: {1 <= die <= 6}")
```

These are for secrets: tokens, keys and salts. For games and simulations, a seeded generator is faster and repeats on demand ([Random numbers](#random-numbers)). `random_token(16)` gives a shorter token from 16 bytes. There is no UUID function: 16 random bytes through [to_hex](#base64-hex) make a random id as unlikely to repeat.

## Hash and check a password
id: hash-password
ask: hash a password | store passwords | check a password | bcrypt | password hashing | pbkdf2 | verify a password | salted hash | argon2 | hash_password
tags: crypto, hash_password, check_password, pbkdf2, password, salt, base
see: random-bytes, hmac-sign, sha256-hash
since: 0.1.4

`hash_password(pw)` from `base/crypto` gives a salted hash to store in place of the password, and `check_password(pw, stored)` tells whether a password is the one it was made from.

```snail lib=base
use base/crypto

fn main()
    var stored = hash_password("lettuce4ever")
    defer stored.free()
    print(str(stored)[0..21])               # the rest is the salt and the hash
    print("{stored.len} characters to store")
    print("right password: {check_password("lettuce4ever", str(stored))}")
    print("wrong password: {check_password("lettuce4never", str(stored))}")
```

The stored text is `pbkdf2-sha256$600000$<salt>$<hash>`: PBKDF2 with HMAC-SHA256 over 600000 rounds, a fresh 16-byte salt each time, and the comparison takes the same time however much matches. `hash_password(pw, rounds)` picks other rounds; `check_password` reads them from the stored text, so old hashes still check after you raise them.

> gotcha: Each hash and check takes a noticeable fraction of a second on purpose, which makes guessing slow. Never store a password itself, or a plain SHA-256 of it.

## Sign a message with HMAC
id: hmac-sign
ask: hmac | sign a message | hmac sha256 | verify a signature | signed cookie | webhook signature | message authentication code | compare secrets safely | constant time compare | fixed_time_equals
tags: crypto, hmac_sha256, fixed_time_equals, Hmac, sign, verify, base
see: random-bytes, base64-hex, sha256-hash, hash-password
since: 0.1.4

`hmac_sha256(key, message)` from `base/crypto` gives a 32-byte tag that only a holder of the key can make. To check a tag that comes back, make it again and compare with `fixed_time_equals`, which takes the same time wherever the bytes differ.

```snail lib=base
use base/crypto

fn main()
    let key = "a secret only the garden knows"
    let tag = hmac_sha256(key, "user=gus&leaves=5")
    var hex = to_hex(str(tag))
    defer hex.free()
    print(str(hex))
    let same = hmac_sha256(key, "user=gus&leaves=5")
    let forged = hmac_sha256(key, "user=gus&leaves=500")
    print("untouched: {fixed_time_equals(str(tag), str(same))}")
    print("changed: {fixed_time_equals(str(tag), str(forged))}")
```

`str(tag)` reads the `[32]u8` as bytes; keep the array in a `let` first, as `str` of an array a call returns would point at it after its statement. For a long message in pieces, an `Hmac` takes `start(key)`, `update(piece)` and `digest()`.

## Hash text with SHA-256
id: sha256-hash
ask: sha256 | hash a string | checksum | sha-256 hash of a file | hashlib | digest | content hash | fingerprint text | Sha256
tags: sha256, Sha256, hash, digest, checksum, hex, base
see: hmac-sign, base64-hex, hash-password
since: 0.1.4

A `Sha256` from `base/sha256` hashes text fed to it in pieces: `start()`, then `update(piece)` as often as needed, then `hex()` for 64 uppercase hex digits or `digest()` for the 32 bytes.

```snail lib=base
use base/sha256
use base/crypto

fn main()
    var s: Sha256
    s.start()
    s.update("abc")
    print(s.hex())
    var parts: Sha256
    parts.start()
    for piece in ["lettuce ", "and ", "clover"]
        parts.update(piece)
    let digest = parts.digest()
    var hex = to_hex(str(digest))           # lowercase, as most tools print it
    defer hex.free()
    print(str(hex))
```

`hex()` and `digest()` finish the hash, so `start()` again before hashing something new. It uses the CPU's SHA instructions when it has them. A hash is for spotting changed content; to prove who made a message use [HMAC](#hmac-sign), and for passwords [hash_password](#hash-password).

## Base64 and hex text
id: base64-hex
ask: base64 encode | base64 decode | hex encode | bytes to hex | hex string to bytes | url safe base64 | btoa atob | binascii | hexdump a string | to_base64
tags: crypto, to_base64, to_base64_url, from_base64, to_hex, from_hex, encode, decode, base
see: random-bytes, hmac-sign, sha256-hash
since: 0.1.4

`to_base64(data)`, `to_base64_url(data)` and `to_hex(data)` from `base/crypto` turn bytes into text, each a new `[..]u8` to free; `from_base64` and `from_hex` turn text back into bytes, as a `[..]u8?` that is none for text they cannot read.

```snail lib=base
use base/crypto

fn main()
    var b = to_base64("snail?>")
    defer b.free()
    var u = to_base64_url("snail?>")
    defer u.free()
    var h = to_hex("snail")
    defer h.free()
    print(str(b), str(u), str(h))
    var back = from_base64(str(u)) or []
    defer back.free()
    var bytes = from_hex("736E61696C") or []
    defer bytes.free()
    print(str(back), str(bytes))
    print(from_base64("not base64!") == null, from_hex("abc") == null)
```

`to_base64` uses `+`, `/` and `=` padding, as MIME and `data:` URLs do; `to_base64_url` uses `-` and `_` and no padding, for tokens, cookies and JWTs. `from_base64` reads both. `to_hex` writes lowercase, and `from_hex` reads either case. Each takes a `str`, and `str(bytes)` reads a `[N]u8`, `[]u8` or `[..]u8` as one.

## Save a struct as compact binary
id: binary-pack
ask: binary save file | serialize to binary | save game state | pack a struct into bytes | serialize a struct to bytes | msgpack | protobuf | pickle | binary serialization | write a struct to a file | to_pack
tags: pack, to_pack, from_pack, free_pack, binary, save, serialize, base
see: save-versions, json-write, write-file, read-file
since: 0.1.4

`to_pack(x, version)` from `base/pack` encodes a struct as compact bytes, with no field names, for save files and network messages; `from_pack[T](str(bytes), version)` reads them back as a `T?`.

```snail lib=base
use base/pack
use base/sys

struct Snail
    name: str
    x: f32
    y: f32

struct Save
    level: int
    coins: int
    snails: [..]Snail

fn main()
    var save = Save(level: 4, coins: 120)
    save.snails.push(Snail("Gus", 1.5, 2.0))
    save.snails.push(Snail("Shelly", 3.0, 0.5))
    var bytes = to_pack(save, 1)
    print("{bytes.len} bytes")
    write_file("save.dat", bytes) or panic("cannot save")
    bytes.free()
    save.snails.free()

    let data = read_file("save.dat") or panic("no save")
    var loaded = from_pack[Save](str(data), 1) or panic("not a save")
    defer free_pack(&loaded)
    print(loaded.level, loaded.coins)
    for s in loaded.snails
        print(s)
```

Numbers are their bytes, little-endian, and text and lists their length and then their items. A read gives none for data that is cut short, has bytes left over, or is of a later version; a `PackReader` says which in `error`. A `str` read views the data, which must outlive it, and `free_pack(&x)` frees the lists a read made.

## Read old saves after adding fields
id: save-versions
ask: versioned save file | add a field to a save file | read old save files | backwards compatible save | save format version | migrate save data | schema version | @since
tags: pack, @since, version, save, compatible, migrate, base
see: binary-pack, field-defaults
since: 0.1.4
level: intermediate

Tag each field added in a later version `@since(n)` and raise the version you write: a read of older data skips the newer fields, which keep their defaults.

```snail lib=base
use base/pack

# How version 1 of the game saved.
struct SaveV1
    level: int
    name: str

# Version 2 adds two fields.
struct Save
    level: int
    name: str
    music: f32 = 0.5 @since(2)
    hat: str = "none" @since(2)

fn main()
    var old = to_pack(SaveV1(level: 3, name: "Gus"), 1)
    defer old.free()
    let s = from_pack[Save](str(old), 2) or panic("not a save")
    print(s)
    var fresh = to_pack(Save(level: 9, name: "Shelly", music: 0.8, hat: "acorn"), 2)
    defer fresh.free()
    let t = from_pack[Save](str(fresh), 2) or panic("not a save")
    print(t)
    print("version 1 cannot read it: {from_pack[Save](str(fresh), 1) == null}")
```

The version is the first byte or two of the data. `from_pack[T](data, 2)` reads data of version 1 or 2, and gives none for version 3, which an older program cannot know.

Keep a few bytes of each old version in a [test](#test-blocks), so a change that breaks old saves fails at once:

```snail test lib=base
use base/pack

struct Save
    level: int
    name: str
    music: f32 = 0.5 @since(2)

test "a save from version 1 still reads"
    # version 1, the level as four bytes, the name's length, then its bytes
    let old: [9]u8 = [1, 3, 0, 0, 0, 3, 'G', 'u', 's']
    let s = from_pack[Save](str(old), 2) or panic("the version 1 save does not read")
    assert(s.level == 3)
    assert(s.name == "Gus")
    assert(s.music == 0.5)
```

> gotcha: Always write with the newest version. `to_pack` writes every field whatever version it is given, so `to_pack(save, 1)` of a struct with `@since(2)` fields makes data that no read accepts ("bytes are left after the value"). Never remove, reorder or retype a field that older saves hold: the data has no names, so a read would take its bytes for the next field.

## Reuse slots for bullets and particles: Pool
id: object-pool
ask: object pool | pool of bullets | reuse objects | entity handles | generational index | slot map | particles without allocating | handle to an enemy | Pool[T] | free list
tags: Pool, Handle, pool, handles, bullets, particles, entities, generation, base
see: typed-map-more, list-item-pointer, game-window, remove-while-looping
level: intermediate

A `Pool[T]` from `base/pool` keeps values in slots that a removed value frees for the next. `add` gives a `Handle[T]`, and `get(handle)` gives a pointer to the value, or `null` once it is removed, even after another value takes its slot.

```snail lib=base
use base/pool

struct Bullet
    x: f32
    speed: f32

fn main()
    var bullets: Pool[Bullet]
    defer bullets.free()
    let slow = bullets.add(Bullet(0.0, 2.0))
    let fast = bullets.add(Bullet(0.0, 5.0))
    bullets.add(Bullet(0.0, 3.0))
    for frame in 0..3
        for b in bullets.items()            # a *Bullet for each one in the pool
            b.x += b.speed
        for h in bullets.handles()
            if bullets.get(h).x > 12.0: bullets.remove(h)
    print("{bullets.len} left, the fast one gone: {bullets.get(fast) == null}")
    let spark = bullets.add(Bullet(0.0, 1.0))
    print("reuses its slot: {spark.index == fast.index}, old handle finds it: {bullets.get(fast) != null}")
    let b = bullets.get(slow) or panic("the slow bullet is gone")
    print("the slow bullet is at {b.x}")
```

Removing while walking `items()` or `handles()` is safe; adding is not, as it may move the values. A pointer from `get` stays valid until the next `add`, so keep handles, not pointers, from frame to frame. A zeroed pool is empty and ready, and a zeroed handle finds nothing.

## More with Map: struct keys, counting, ignoring case
id: typed-map-more
ask: map with a struct key | tuple as a dictionary key | count with a map | defaultdict | dictionary insertion order | case insensitive dictionary | update a value in a map | pointer to a map value | setdefault | Map put
tags: Map, maps, put, find, get_or, ignore_case, items, struct key, defaultdict, base
see: hash-map, set-of-items, count-occurrences, json-object-map, object-pool
level: intermediate

`Map[K, V]` from `base/maps` takes keys of any integer, enum, pointer, `str` or a struct of those, compared field by field. `put(key)` gives a pointer to the value and whether the key was just added, with the value zeroed, which makes counting one line.

```snail lib=base
use base/maps

struct Cell
    x: int
    y: int

enum Plant
    Lettuce
    Clover

fn main()
    var garden: Map[Cell, Plant]
    defer garden.free()
    garden.set(Cell(2, 3), Clover)
    garden.set(Cell(0, 0), Lettuce)
    garden.set(Cell(2, 3), Lettuce)         # replaces Clover
    print(garden.len, garden.get(Cell(2, 3)))
    var visits: Map[str, int]
    defer visits.free()
    for name in ["Gus", "Shelly", "Gus", "Turbo", "Gus"]
        let (count, added) = visits.put(name)
        if added: print("first visit: {name}")
        *count += 1
    visits.remove("Shelly")
    for (name, n) in visits.items()         # in the order the keys were added
        print(name, n)
    let turbo = visits.find("Turbo") or panic("no Turbo")
    *turbo = 10
    print(visits.get("Turbo"), visits.get_or("Pip", 0))
    var files: Map[str, int]
    defer files.free()
    files.ignore_case = true
    files.set("Lettuce.PNG", 1)
    print(files.has("lettuce.png"))
```

- `get(key)` panics on a missing key, naming the line that asked; `get_or(key, fallback)` and `find(key)` (a `*V` or `null`) do not.
- `items()` gives keys in the order they were added; a removed key that comes back goes to the end.
- A `str` key is kept, not copied: its text must last as long as the map.
- A pointer from `put` or `find` is valid until the next `set`, `put` or `remove`.
- Keys may also be `bool`s. Iteration never follows the hashes, so a program that prints a map prints the same on every run.

## Take the most urgent first: Heap
id: heap-priority
ask: priority queue | heap | min heap | heapq | task queue by priority | dijkstra queue | smallest first | max heap | Heap[T] | PriorityQueue
tags: Heap, queue, priority, heap, push, pop, peek, operator, base
see: priority-queue, queue, operator-overloading, sort-structs

A `Heap[T]` from `base/queue` gives back its smallest item first: `push` adds one, `pop` takes the smallest, and `peek` looks at it. For a struct, declare `fn <(a: T, b: T) -> bool` to say which is smaller.

```snail lib=base
use base/queue

struct Job
    priority: int
    name: str

fn <(a: Job, b: Job) -> bool
    return a.priority < b.priority

fn main()
    var todo: Heap[Job]
    defer todo.free()
    todo.push(Job(3, "sweep the path"))
    todo.push(Job(1, "save the lettuce"))
    todo.push(Job(2, "feed Gus"))
    print("first up: {todo.peek().name}, {todo.len} jobs")
    while todo.len > 0
        let j = todo.pop()
        print(j.priority, j.name)
```

For the largest first, make `<` compare the other way (`a.priority > b.priority`). `pop` and `peek` on an empty heap panic, naming your line. `Queue[T]` in the same file is first in, first out ([Make a queue](#queue)).

> gotcha: Items that compare equal come out in no fixed order. When order matters among equals, add a counter field and compare it second.

## Split and join file paths
id: file-paths
ask: join paths | path.join | get the file extension | file name from a path | change a file extension | folder of a file | dirname basename | os.path | split a path | Path.Combine
tags: paths, combine, combine3, file_name_of, extension_of, change_extension, directory_name, relative_path, basename, dirname, base
see: read-file, list-directory, make-directory, typed-map-more

`combine(a, b)` from `base/paths` joins two parts of a path with one separator, and `file_name_of`, `extension_of`, `directory_name` and `change_extension` take a path apart.

```snail lib=base
use base/paths

fn main()
    let photo = combine3("garden", "photos", "lettuce.png")
    print(photo)
    print(file_name_of(photo), file_name_without_extension(photo), extension_of(photo))
    print(directory_name(photo))
    print(change_extension(photo, ".jpg"))
    print(extension_of("README") == "", extension_of("seeds.tar.gz"))
    print(relative_path("garden", photo))
```

The output above is from Windows, where the separator is `\`; on Linux the same program prints `/`. Both separators are read on Windows. `combine` adds no separator when the first part ends with one, and a rooted second part (`/x`, `C:\x`) replaces the first. `full_path(path)` gives the absolute path, `same_path(a, b)` compares two paths as the system does (ignoring case on Windows), and a `Map` keyed by paths can set `ignore_case = paths_ignore_case()`.

## Make text that lasts the whole run: keep and cat
id: arena-text
ask: keep a string forever | string that never needs freeing | concatenate many strings at once | arena allocation | join strings with base | keep | cat | join_texts | strcat
tags: mem, keep, cat, cat3, join_texts, join_list, int_text, arena, base
see: copy-string, join-strings, string-builder, memory-management
level: intermediate

`keep(s)` from `base/mem` copies text into an arena that is never freed, so the copy lasts the whole run with nothing to free. `cat3(a, b, c)` (and `cat2` to `cat12`, or `cat` of a slice) joins pieces into one such text, and `join_texts(sep, parts)` puts a separator between them.

```snail lib=base
use base/mem

fn main()
    var buf: [32]u8
    var beds: [..]str
    defer beds.free()
    for i in 1..4
        beds.push(keep(format(&buf, "bed {i}")))     # format reuses buf; keep copies out
    print(join_texts(" | ", beds))
    let shed = cat3("garden", "/", "shed")
    print(shed, shed.len, int_text(-42))
```

The arena suits programs that run and end, such as the compiler, which is built on it. Text made this way is never freed, so a server that makes it in a loop keeps growing; there, build text in a `[..]u8` and free it ([Build a string piece by piece](#string-builder)).

> gotcha: `base/mem`'s names are public, and every public name is global: with `base/json` or most other files of `base` in use, a function of yours called `take`, `keep`, `cat` or `heap` is declared twice. Pick another name or mark yours `private`.

## Run a program alongside and talk to it
id: talk-to-program
ask: talk to another program | pipe to a child process | write to a program's stdin | read a program's output as it runs | popen read write | subprocess pipe | start a program in the background | start_piped
tags: start_piped, start_process, start_program, Process, pipe, stdin, child, process, stream, base
see: run-command, read-input, threads
level: intermediate
since: 0.1.4

`start_piped(program, args)` from `base/stream` starts a program and returns at once with a `Process`: what you write to `p.input` reaches its standard input, and its output comes back through `p.output`. Here the program starts a copy of itself, `arg(0)`, as the helper.

```snail lib=base
use base/stream
use base/sys
use base/text

# Started with "shout", this program answers each line in capitals.
fn shout()
    loop
        let line = read_line() or break
        var loud: [..]u8
        for c in line
            loud.push(upper_ascii(c))
        print("{str(loud)}!")
        loud.free()

fn main(args: []str)
    if args.len > 0 and args[0] == "shout"
        shout()
        return
    var p = start_piped(arg(0), ["shout"]) or panic("cannot start the helper")   # arg(0): this program
    p.input.write("lettuce\nclover\n" as []u8)
    p.input.close()                         # the end of its input: read_line gives none
    var reply: [..]u8
    defer reply.free()
    var buffer: [256]u8
    loop
        let n = p.output.read(buffer[0..buffer.len])
        if n <= 0: break
        reply += str(buffer[0..n])
    let code = p.wait()
    for line in str(reply).split('\n') where line.len > 0
        print("it said: {trim(line)}")
    print("exit code {code}")
```

`p.wait()` waits for the program to end and gives its exit code; `p.stop()` ends it at once. `start_process` is the same with only the output piped. `start_program(exe, args)` from `base/process` starts one that prints to the console as usual: its `ended(ms)` waits up to `ms` milliseconds and gives whether it has ended and its exit code, and `stop()` ends it.

> gotcha: On Windows a line another program prints ends in `\r\n`, which is why each line is trimmed here. `File.write` takes bytes, so a `str` needs `as []u8`.

## Run several programs at once
id: run-many
ask: run commands in parallel | run several programs at once | parallel processes | run jobs concurrently | xargs -P | process pool | run_all | wait for many processes
tags: run_all, command_line, RunResult, process, parallel, concurrent, base
see: talk-to-program, run-command, threads, cpu-count
level: intermediate

`run_all(commands)` from `base/process` runs command lines at the same time, up to one per CPU core, waits for them all, and gives a `RunResult` for each in the order of the commands: its exit `code` and what it printed, `out` and `err`. `command_line(program, args)` makes a command line, quoting each argument as needed.

```snail lib=base
use base/process
use base/sys
use base/text

fn count_primes(limit: int) -> int
    var count = 0
    for n in 2..limit
        var d = 2
        while d * d <= n and n % d != 0
            d += 1
        if d * d > n: count += 1
    return count

fn main(args: []str)
    if args.len > 1 and args[0] == "primes"
        print(count_primes(parse_int(args[1])))
        return
    var commands: [..]str
    defer commands.free()
    for limit in ["1000", "10000", "100000", "300000"]
        commands.push(command_line(arg(0), ["primes", limit]))
    var results = run_all(commands)
    defer results.free()
    for i, r in results
        print("job {i}: exit {r.code}, {trim(r.out)} primes")
```

The program runs copies of itself here: `arg(0)` is the program's own path, which `args` leaves out, so the example needs no other tool. The results come back in order however the jobs finish. For a few jobs inside one program, [threads](#threads) cost less than processes.

## Copy text that must outlive a request or a thread
id: own-text
ask: own_text | copy a string to keep it | keep text from a request | string outlives its buffer | thread safe string copy | keep vs own_text | text disappears after the handler | dangling string
tags: own_text, keep, text, copy, arena, thread, web, request, free, base
see: arena-text, copy-string, web-json-api, text-lifetime
level: advanced

A `str` only views bytes someone else owns: a request's body, a buffer `read_line` reuses, a list that grows. `own_text(s)` from `base/text` copies the text into memory of its own, safe from any thread, and `free(t.ptr)` gives it back. `keep(s)` copies into an arena that lasts the whole run, which is faster but for one thread only.

```snail lib=base
use base/text

var names: [..]str

fn remember(name: str)
    names.push(own_text(name))               # the copy stays after the caller's text is gone

fn main()
    var line: [..]u8
    for n in ["Gus", "Shelly"]
        line.clear()
        line += "snail {n}"
        remember(str(line))                   # line is reused next time round
    line.free()
    for n in names: print(n)
    for n in names: free(n.ptr)
    names.free()
```

| | `own_text(s)` | `keep(s)` |
|---|---|---|
| Lasts | until `free(t.ptr)` | the whole run, never freed |
| Threads | any | the thread that made it |
| Use it for | what a server or worker keeps from a request | names and labels a program makes once |

## Hash a string to a number
id: hash-text
ask: hash a string | string hash | hash function | fnv hash | hash bytes | hash code | checksum of text | hash an integer | mix bits | stable hash
tags: hash, hash_text, hash_folded, hash_bytes, hash_id, mix, u64, map, base
see: hash-map, sha256-hash, seeded-random
level: intermediate

`hash_text(s)` from `base/map` gives a 64-bit hash of a string, the one base's maps use; `hash_folded(s)` ignores ASCII case, `hash_bytes(p, n)` hashes any bytes, and `hash_id(n)` mixes an integer so that close numbers land far apart.

```snail lib=base
use base/map

fn main()
    print(hash_text("lettuce") == hash_text("lettuce"))
    print(hash_text("lettuce") == hash_text("Lettuce"), hash_folded("lettuce") == hash_folded("LETTUCE"))
    let buckets: u64 = 16
    for crop in ["lettuce", "clover", "moss", "fern"]
        print("{crop} goes in bucket {hash_text(crop) % buckets}")
    print("ids 1 and 2 mixed apart: {hash_id(1) != hash_id(2) and hash_id(1) >> 32 != hash_id(2) >> 32}")
```

These are for tables and quick checks, not security: for a hash nobody can forge, use [`hmac_sha256`](#hmac-sign) from `base/crypto`.
