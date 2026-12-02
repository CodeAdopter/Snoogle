---
id: web
label: Web apps & servers
order: 17
blurb: Web apps and JSON APIs with lib/web, background services with lib/app, and TCP with lib/net.
icon: web
---

## Make a web app
id: web-app
ask: make a web app | web server | http server | make a website | snailc init --web | serve a web page | web framework | express | flask | asp.net | start a web project | web_app
tags: web, web_app, http, server, site, route, json, init, lib, app, run, Ctx
see: web-routes, web-json-api, web-files, app-settings, web-deploy, new-project
level: intermediate

`snailc init --web mysite` writes a web app that runs at once: `cd mysite`, `snailc run`, and open http://127.0.0.1:8080. Its `snail.toml` mounts the library with `libs = ["web"]`, and `main.snail` makes the app with `web_app`, adds a route for each address, and calls `run`.

### The program it writes

```snail lib=web check
use web

struct Site
    visits: int

struct Greeting
    text: str
    visits: int

fn setup(site: *Site, cfg: *Config) -> bool
    return true

fn hello(c: *Ctx[Site])
    let visits = atomic_add(&c.app.visits, 1) + 1
    c.json(Greeting(text: "Hello from mysite!", visits: visits))

fn main()
    var app = web_app[Site](setup)
    app.get("/api/hello", hello)
    app.run()                                 # serves until Ctrl+C
```

The one `snailc init --web` writes also serves its `public` folder of pages with one more line, `app.files("/", embed_dir("public"))` (see [Serve a website's files](#web-files)).

- `Site` holds what every request shares: counters, a cache, a database. `run` calls `setup` once, after reading the [settings](#app-settings), to fill it in; a `setup` that gives false stops the program.
- Each handler is given a `*Ctx[Site]`: the request, the answer it fills in, and the shared `Site` as `c.app`.
- Handlers run on several threads at once, one per core, so what they change in `c.app` needs [atomics](#atomics) or a [lock](#spin-lock).

### Try it without a browser

`run` serves until it is stopped. A program can also host itself: `start` serves in the background and `stop` ends it. This one asks itself for the page twice, with a few lines that stand in for a browser, and prints what came back:

```snail lib=web
use web
use net

struct Site
    visits: int

struct Greeting
    text: str
    visits: int

fn setup(site: *Site, cfg: *Config) -> bool
    return true

fn hello(c: *Ctx[Site])
    let visits = atomic_add(&c.app.visits, 1) + 1
    c.json(Greeting(text: "Hello from mysite!", visits: visits))

fn main()
    var app = web_app[Site](setup)
    app.get("/api/hello", hello)
    app.server.port = 0                       # any free port
    if not app.start(): exit(1)
    let port = app.server.bound_port()
    ask(port, "/api/hello")
    ask(port, "/api/hello")
    ask(port, "/nowhere")
    app.stop()

# A tiny client in place of a browser: one GET, then the status and the body.
fn ask(port: int, path: str)
    var conn = net_connect("127.0.0.1", port) or return
    defer conn.close()
    conn.send("GET {path} HTTP/1.1\r\nHost: localhost\r\nConnection: close\r\n\r\n")
    var reply: [..]u8
    defer reply.free()
    conn.read_all(&reply)
    var body = false
    for i, line in str(reply).split('\n')
        if i == 0: write("{path} -> {line[9..line.len - 1]}")
        elif body and line.len > 0: write("  {line}")
        if line == "\r": body = true
    print("")
```

> tip: `snailc init --api` starts a JSON API instead (a todo list to try with `curl`), `--service` a program that works in the background, and `--net` a TCP server.

## Route requests to handlers
id: web-routes
ask: route requests | url parameters | route parameters | path parameters | query string | get a url parameter | handle post requests | rest routes | wildcard route | web routes | param_int | 404 not found | 405 method not allowed
tags: web, route, get, post, put, delete, patch, param, param_int, query, path, wildcard, 404, 405, Ctx, error
see: web-app, web-json-api, web-files, optional-or

`app.get("/snails/:id", handler)` sends a `GET` for that path to `handler`; `post`, `put`, `delete` and `patch` take the other methods. `:id` takes one segment of the path and `*rest` everything after it; the handler reads them with `c.param("id")` or `c.param_int("id")`, and the query string with `c.query("name")`.

```snail lib=web
use web
use net

struct Garden
    names: [..]str

fn setup(g: *Garden, cfg: *Config) -> bool
    g.names.push("Shelly")
    g.names.push("Gus")
    return true

fn get_snail(c: *Ctx[Garden])
    let i = c.param_int("id") or return       # not a number: already answered 400
    if i < 0 or i >= c.app.names.len
        c.error(404, "no snail {i}")
        return
    c.text("snail {i} is {c.app.names[i]}")

fn search(c: *Ctx[Garden])
    let name = c.query("name") ?? "anybody"
    c.text("looking for {name}")

fn show_file(c: *Ctx[Garden])
    c.text("path: {c.param("path")}")

fn main()
    var app = web_app[Garden](setup)
    app.get("/snails/:id", get_snail)
    app.get("/search", search)
    app.get("/files/*path", show_file)
    app.server.port = 0
    if not app.start(): exit(1)
    let port = app.server.bound_port()
    for path in ["/snails/1", "/snails/7", "/snails/abc", "/search?name=Gus", "/search", "/files/a/b.txt"]
        ask(port, "GET", path)
    ask(port, "POST", "/snails/1")
    app.stop()

# A tiny client in place of a browser: one request, then the status and the body.
fn ask(port: int, method: str, path: str)
    var conn = net_connect("127.0.0.1", port) or return
    defer conn.close()
    conn.send("{method} {path} HTTP/1.1\r\nHost: localhost\r\nContent-Length: 0\r\nConnection: close\r\n\r\n")
    var reply: [..]u8
    defer reply.free()
    conn.read_all(&reply)
    var body = false
    for i, line in str(reply).split('\n')
        if i == 0: write("{method} {path} -> {line[9..line.len - 1]}")
        elif body and line.len > 0: write("  {line}")
        if line == "\r": body = true
    print("")
```

- Routes are tried in the order they were added, ignoring case and one trailing slash.
- A path that only other methods take is answered 405, with an `Allow` header naming them; one that nothing takes, 404. `HEAD` runs the `GET` route without the body.
- `c.param_int` and `c.body[T]()` give an optional: when the value is wrong they have answered 400 already, so `or return` is all a handler needs.

> gotcha: Route parameters are `:id` and `*rest`, never `{id}`: in a Snail string, `{id}` interpolates the variable `id`.

## Make a JSON API
id: web-json-api
ask: json api | rest api | read json from a request | send json response | post json | parse request body | return json | api endpoint | c.body | c.json | status code 201 | crud api
tags: web, json, api, rest, body, post, status, error, own_text, lock, Ctx, 201, 400
see: web-routes, web-app, json-read, json-write, spin-lock, arena-text

`c.body[Item]()` reads the request's JSON into an `Item`, field by field, and `c.json(x)` answers with any struct, list or value as JSON. A body that is not the JSON wanted has been answered 400, with what was wrong, by the time the optional comes back empty.

```snail lib=web
use web
use net

struct Item
    name: str
    price: f64

struct Shop
    items: [..]Item
    lock: int

fn setup(s: *Shop, cfg: *Config) -> bool
    s.items.push(Item(name: "lettuce", price: 1.5))
    return true

fn list_items(c: *Ctx[Shop])
    lock(&c.app.lock)
    defer unlock(&c.app.lock)
    c.json(c.app.items)

fn add_item(c: *Ctx[Shop])
    let item = c.body[Item]() or return        # bad JSON: already answered 400
    if item.price < 0.0
        c.error(400, "a price cannot be negative")
        return
    lock(&c.app.lock)
    defer unlock(&c.app.lock)
    c.app.items.push(Item(name: own_text(item.name), price: item.price))
    c.status(201)
    c.json(item)

fn main()
    var app = web_app[Shop](setup)
    app.get("/items", list_items)
    app.post("/items", add_item)
    app.server.port = 0
    if not app.start(): exit(1)
    let port = app.server.bound_port()
    ask(port, "POST", "/items", "\{\"name\": \"clover\", \"price\": 2.25}")
    ask(port, "POST", "/items", "\{\"name\": 3}")
    ask(port, "POST", "/items", "\{\"name\": \"moss\", \"price\": -1}")
    ask(port, "GET", "/items")
    app.stop()

# A tiny client in place of curl: one request, then the status and the body.
fn ask(port: int, method: str, path: str, body: str = "")
    var conn = net_connect("127.0.0.1", port) or return
    defer conn.close()
    conn.send("{method} {path} HTTP/1.1\r\nHost: localhost\r\nContent-Length: {body.len}\r\nConnection: close\r\n\r\n{body}")
    var reply: [..]u8
    defer reply.free()
    conn.read_all(&reply)
    var in_body = false
    for i, line in str(reply).split('\n')
        if i == 0: write("{method} {path} -> {line[9..line.len - 1]}")
        elif in_body and line.len > 0: write("  {line}")
        if line == "\r": in_body = true
    print("")
```

- Text read from a request, the body's strings included, lasts only until the handler returns. Copy what the app keeps with `own_text`, as `add_item` does with the name.
- Handlers run at once on several threads: the list is changed and read under a [lock](#spin-lock).
- `c.error(code, message)` answers `{"error": message}`; `c.status(code)` sets the status of an answer that follows.

## Serve a website's files
id: web-files
ask: serve static files | serve html files | static website | serve a folder | serve index.html | serve css and javascript | embed files in the program | single file web server | public folder
tags: web, files, static, html, css, embed_dir, EmbeddedFile, index.html, public, etag, cache
see: web-app, embed-file, web-deploy

`app.files("/", embed_dir("public"))` serves every file under the `public` folder, which `embed_dir` builds into the program, so the program is the whole site: one file to copy to a server. A path ending in `/` serves its `index.html`, and `/about` serves `about.html`.

```html file=public/index.html
<h1>The snail garden</h1>
```

```html file=public/about.html
<p>Run by snails since 2026.</p>
```

```snail file=main.snail lib=web
use web
use net

struct Site
    pages: int

fn setup(site: *Site, cfg: *Config) -> bool
    return true

fn main()
    var app = web_app[Site](setup)
    app.files("/", embed_dir("public"))
    app.server.port = 0
    if not app.start(): exit(1)
    let port = app.server.bound_port()
    for path in ["/", "/about", "/index.html", "/missing.png"]
        ask(port, path)
    app.stop()

# A tiny client in place of a browser: one GET, then the status and the body.
fn ask(port: int, path: str)
    var conn = net_connect("127.0.0.1", port) or return
    defer conn.close()
    conn.send("GET {path} HTTP/1.1\r\nHost: localhost\r\nConnection: close\r\n\r\n")
    var reply: [..]u8
    defer reply.free()
    conn.read_all(&reply)
    var body = false
    for i, line in str(reply).split('\n')
        if i == 0: write("{path} -> {line[9..line.len - 1]}")
        elif body and line.len > 0: write("  {line}")
        if line == "\r": body = true
    print("")
```

- Every answer has an `ETag` and `Last-Modified`, so a browser that asks again gets a short 304 while the file is the same. The `Content-Type` comes from the extension.
- Nothing is read from the disk while serving: no request can reach a file outside the folder.
- Every answer also carries headers that make a browser refuse scripts and frames the site did not mean to allow. Change `app.headers` before `run` to loosen them.

## Read settings from app.toml, flags and the environment
id: app-settings
ask: app settings | read app.toml | configuration file for a server | command line flags for a server | environment variables config | change the port | set the port | --port | config precedence | appsettings.json
tags: app, config, Config, settings, app.toml, flags, environment, port, address, log, cfg, text, int, boolean
see: web-app, background-service, config-file, environment-variable, parse-flags

`setup` is given the settings as `cfg`. `cfg.int("port", 8080)`, `cfg.text(...)` and `cfg.boolean(...)` look for each key as a flag (`--port 9001`), then an environment variable (`MYSITE_PORT=9001`, the program's name and the key in capitals), then the `app.toml` beside the program, and last the default given.

```toml file=app.toml
greeting = "good morning"
port = 8000
log = "off"

[garden]
beds = 12
```

```snail file=main.snail lib=app args="--port 9001 --quiet"
use app

struct Garden
    greeting: str
    beds: i64

fn setup(g: *Garden, cfg: *Config) -> bool
    g.greeting = own_text(cfg.text("greeting", "hello"))
    g.beds = cfg.int("garden.beds", 4)               # [garden] beds
    print("{g.greeting}, {g.beds} beds")
    print("port {cfg.int("port", 8080)}, quiet {cfg.boolean("quiet", false)}")
    print("read from {cfg.path}")
    return true

fn stop_now(g: *Garden)
    request_stop()

fn main()
    var app = service_app[Garden](setup)
    app.background(stop_now)
    app.run()
```

The flag `--port 9001` won over `port = 8000` in the file, and a bare `--quiet` is true. `--config other.toml` reads another file.

| Key | Default | |
|---|---|---|
| `port` | 8080 | the port a web app listens on |
| `address` | `127.0.0.1` | `0.0.0.0` serves other machines too |
| `threads` | one per core | the server's worker threads |
| `max-body` | 1048576 | the largest request body, in bytes |
| `log` | `info` | the least level logged: `debug`, `info`, `warn`, `error` or `off` |
| `log-json` | false | log lines as JSON, as log collectors read them |
| `supervise` | false | start the program again whenever it crashes |

> tip: `cfg.read[Settings]()` reads the whole file into a struct of your own, the way [`read_config`](#config-file) does.

## Run a background service
id: background-service
ask: background service | background task | run every few seconds | scheduled task | cron job | worker process | daemon | windows service | systemd service | service_app | app.every | graceful shutdown | stop on ctrl+c
tags: app, service, service_app, every, background, stopping, request_stop, task, timer, daemon, shutdown, sigterm
see: app-settings, web-app, threads, game-timer

`service_app[S](setup)` is the host of a web app without the web server: settings, logging, a clean stop on Ctrl+C or SIGTERM, and tasks. `app.every(ms, task)` runs a task on a thread of its own every `ms` milliseconds; `app.background(task)` runs one once, until it returns.

```snail lib=app args="--log off"
use app

struct Garden
    ticks: int

fn setup(g: *Garden, cfg: *Config) -> bool
    return true

fn water(g: *Garden)
    g.ticks += 1
    print("watering, round {g.ticks}")
    if g.ticks == 3: request_stop()          # as Ctrl+C would

fn main()
    var app = service_app[Garden](setup)
    app.every(100, water)
    app.run()                                # returns once the tasks have stopped
    print("stopped cleanly")
```

- The host logs when it starts and stops; `--log off` (or `log = "off"` in `app.toml`) keeps this page's output to the program's own lines.
- A `background` task should return once `stopping()` is true: `while not stopping()` is its usual loop.
- After a stop, `run` waits for the tasks to finish and returns, so `main` can save and close what it holds.
- With `supervise = true` in [the settings](#app-settings) the program runs itself as a child and starts it again whenever it crashes.

## Write a TCP server
id: tcp-server
ask: tcp server | socket server | listen on a port | accept connections | network server | echo server | custom protocol | sockets | TcpServer | chat server
tags: net, tcp, server, socket, TcpServer, TcpConn, send, port, listen, protocol, bound_port
see: tcp-client, web-app, background-service

`TcpServer(port: 9000, handler: f)` listens for connections and calls `f(c, data)` with the bytes a connection has sent and the handler has not used yet. The handler answers with `c.send`, and returns how many bytes it used: a message that has not fully arrived waits, as 0 used, until more come.

```snail lib=net
use net

# Answers each line with the line in capitals. A line without its end yet waits for more.
fn shout(c: *TcpConn, data: []u8) -> i64
    var used: i64 = 0
    for i in 0..data.len
        if data[i] != '\n': continue
        var loud: [..]u8
        for ch in data[used..i]
            loud.push(ch >= 'a' and ch <= 'z' ? ch - 32 : ch)
        loud.push('\n')
        c.send(str(loud))
        loud.free()
        used = i + 1
    return used

fn main()
    var server = TcpServer(port: 0, handler: shout)     # 0: any free port
    if not server.start()
        print("cannot listen: {str(server.error)}")
        exit(1)
    let port = server.bound_port()

    var conn = net_connect("127.0.0.1", port) or panic("cannot connect")
    conn.send("hello\nslow and steady\n")
    conn.finish_sending()
    var reply: [..]u8
    conn.read_all(&reply)
    write(str(reply))
    conn.close()
    reply.free()
    server.stop()
```

- The handler runs on the server's threads, several connections at once; `c.data` holds the program's own state for a connection, and `opened` and `closed` handlers run as each one opens and closes.
- A connection whose unused bytes reach `max_input` is closed, and so is one that sends and receives nothing for `idle_ms` milliseconds.
- To run until Ctrl+C, start the server under a `Host`, as `snailc init --net` writes, and call `host.wait()`.

## Connect to a server over TCP
id: tcp-client
ask: tcp client | connect to a server | open a socket | send data over the network | make a network connection | net_connect | http request by hand | read from a socket | socket client
tags: net, tcp, client, net_connect, NetStream, send, recv, read_all, timeout, finish_sending, socket
see: tcp-server, web-app, web-json-api

`net_connect(host, port)` opens a connection, or gives none when it cannot. On the `NetStream` it gives, `send(text)` sends, `recv(buffer)` reads what has arrived, `read_all(&list)` reads until the other side closes, and `close()` ends it.

```snail lib=web
use web
use net

struct Site
    hits: int

fn setup(site: *Site, cfg: *Config) -> bool
    return true

fn hello(c: *Ctx[Site])
    c.text("hello, client")

fn main()
    var app = web_app[Site](setup)          # a server to talk to
    app.get("/", hello)
    app.server.port = 0
    if not app.start(): exit(1)

    var conn = net_connect("127.0.0.1", app.server.bound_port()) or panic("no server")
    conn.timeout(2000)                       # give up on a read after 2 seconds
    conn.send("GET / HTTP/1.1\r\nHost: localhost\r\nConnection: close\r\n\r\n")
    var reply: [..]u8
    conn.read_all(&reply)
    conn.close()
    let text = str(reply)
    print("{reply.len} bytes back, starting {text[0..15]}")
    print("ends with: {text[text.len - 13..text.len]}")
    reply.free()
    app.stop()
```

- `finish_sending()` tells the other side that nothing more is coming, while the reply can still be read.
- There is no HTTPS client yet: the connection is plain TCP.

## Put a web app online
id: web-deploy
ask: deploy a web app | put my site online | host a website | https | tls | ssl certificate | reverse proxy | run on a server | serve other machines | listen on all interfaces | production server | snailc serve | caddy
tags: web, deploy, https, tls, caddy, reverse proxy, address, 0.0.0.0, serve, release, supervise, log-json, production
see: web-app, app-settings, web-files, build-executable

Build it with `snailc build -c release` and copy the one executable to the server: [files under `public/`](#web-files) are inside it. Let it listen on every address with `--address 0.0.0.0` (or `address` in `app.toml`), and put a server with HTTPS in front of it, since Snail serves plain HTTP for now.

```shell
snailc build -c release                     # build/mysite.exe (build/mysite on Linux)
./build/mysite --address 0.0.0.0 --port 8080 --supervise
snailc serve                                # the release build, run where it was built
```

[Caddy](https://caddyserver.com) gets and renews certificates by itself; this is its whole `Caddyfile`:

```text
mysite.example.com {
    reverse_proxy 127.0.0.1:8080
}
```

- `supervise = true` restarts the program whenever it crashes, waiting longer the faster it keeps failing; a crash costs only the requests in flight.
- `log-json = true` writes the log as JSON lines, as log collectors read them, and `log-file` sends it to a file.
- On Ctrl+C or SIGTERM the app stops taking connections, gives the requests in flight up to `shutdown-ms` (5000) to finish, and exits, as a service manager such as systemd expects.

## Redirect, add headers, and loosen the security headers
id: web-redirect-headers
ask: redirect | http redirect | 301 redirect | 302 redirect | set a response header | add a header | content security policy | cors | allow inline scripts | cache control header | set_header
tags: web, redirect, set_header, header, headers, csp, security, cache_control, 301, 302, cors, Ctx
see: web-routes, web-files, web-app
level: intermediate

`c.redirect(url)` answers 302 to send the browser elsewhere, and `c.redirect(url, permanent: true)` 301. `c.set_header(name, value)` adds a header to the answer, and `c.header(name)` reads one from the request.

```snail lib=web
use web
use net

struct Site
    hits: int

fn setup(site: *Site, cfg: *Config) -> bool
    return true

fn old_page(c: *Ctx[Site])
    c.redirect("/garden", permanent: true)

fn garden(c: *Ctx[Site])
    c.set_header("X-Snails", "3")
    c.text("welcome, {c.header("User-Agent")}")

fn main()
    var app = web_app[Site](setup)
    app.get("/old-garden", old_page)
    app.get("/garden", garden)
    app.server.port = 0
    if not app.start(): exit(1)
    let port = app.server.bound_port()
    ask(port, "/old-garden")
    ask(port, "/garden")
    app.stop()

# A tiny client in place of a browser: one GET, then the lines that matter here.
fn ask(port: int, path: str)
    var conn = net_connect("127.0.0.1", port) or return
    defer conn.close()
    conn.send("GET {path} HTTP/1.1\r\nHost: localhost\r\nUser-Agent: snail-client\r\nConnection: close\r\n\r\n")
    var reply: [..]u8
    defer reply.free()
    conn.read_all(&reply)
    var body = false
    for i, line in str(reply).split('\n')
        let l = line.len > 0 and line[line.len - 1] == '\r' ? line[0..line.len - 1] : line
        if i == 0: print("{path} -> {l[9..12]}")                      # the status code
        elif l.len > 9 and (l[0..9] == "Location:" or l[0..9] == "X-Snails:"): print("  {l}")
        elif body and l.len > 0: print("  {l}")
        if l.len == 0: body = true
```

Every answer also carries headers that make a browser refuse what the app did not mean to allow: only the site's own scripts, styles, pictures and fonts, no framing, no MIME sniffing. `app.headers` holds them as text; set it before `run` to allow more, and `app.cache_control` to change the files' `Cache-Control`.

## Limit how many requests a client makes
id: rate-limit
ask: rate limit | throttle requests | too many requests | 429 | limit requests per ip | api rate limiting | brute force protection | WebLimiter
tags: web, rate limit, WebLimiter, take, retry_after, 429, throttle, limiter, ip
see: web-routes, web-json-api, app-settings
level: advanced

A `WebLimiter(limit: 5, window_ms: 60000)` lets each key, such as an address or an account, make `limit` requests per window. `take(key)` is false once the key has used them up, and `retry_after()` says in how many seconds to try again.

```snail lib=web
use web

fn main()
    var limiter = WebLimiter(limit: 3, window_ms: 60000)
    for i in 1..6
        let ok = limiter.take("10.0.0.7")
        print("request {i} from 10.0.0.7: {ok ? "served" : "429, try again in {limiter.retry_after()} s"}")
    print("another client: {limiter.take("10.0.0.8") ? "served" : "429"}")
```

In a handler, answer a refused request with `c.set_header("Retry-After", ...)` and `c.error(429, "too many requests")`. The limiter's table has a fixed size however many keys it sees, so a flood of made-up addresses cannot grow its memory.

## Handle every request yourself with WebServer
id: web-server-raw
ask: low level http server | handle raw requests | WebServer | custom routing | http server without the framework | WebRequest | WebResponse | minimal http server
tags: web, WebServer, WebRequest, WebResponse, handler, status, body, http, server, drain, stop
see: web-app, web-routes, tcp-server
level: advanced

`web_app` is built on `WebServer`, which a program can use by itself: give it a `handler: fn(*WebRequest, *WebResponse)` that every request reaches, fill in the response's `status`, `content_type` and `body`, and `start` it.

```snail lib=web
use web
use net
use base/text

fn answer(req: *WebRequest, res: *WebResponse)
    if req.path == "/hello"
        res.content_type = "text/plain"
        res.body += "hello from {req.method} {req.path}"
    else
        res.status = 404

fn main()
    var server = WebServer(port: 0, handler: answer)
    if not server.start(): exit(1)
    for path in ["/hello", "/elsewhere"]
        var conn = net_connect("127.0.0.1", server.bound_port()) or panic("no server")
        conn.send("GET {path} HTTP/1.1\r\nHost: localhost\r\nConnection: close\r\n\r\n")
        var reply: [..]u8
        conn.read_all(&reply)
        conn.close()
        let text = str(reply)
        let body_at = index_of_text(text, "\r\n\r\n") + 4
        print("{path}: {text[9..12]} {text[body_at..text.len]}")
        reply.free()
    server.drain(1000)
    server.stop()
```

`req.app` points at whatever the program set as `server.app`, the way `web_app` reaches its services. `WebFiles` serves files from memory and `WebLimiter` limits clients, for a server put together by hand.
