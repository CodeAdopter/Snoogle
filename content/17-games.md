---
id: games
label: Games & graphics
order: 16
blurb: Open a window, read the keyboard and gamepad, draw shapes, text and sprites, play sounds, and do the math games need.
icon: game
---

## Open a window and draw every frame
id: game-window
ask: open a window | game loop | make a game | draw in a window | pygame | raylib | sdl window | frame loop | delta time | create a game window
tags: game, window, frame, dt, time, fps, background, lib/game, use game, while, sdl, center
see: new-project, game-input, draw-shapes, chase-game, headless-game, hot-reload
level: intermediate

Mount `lib/game` (`libs = ["game"]`), then `use game`: `window(title, width, height)` opens a window and `while win.frame()` runs once a frame. Each pass shows what the one before drew, clears the window and reads the input; it returns false once the window closes.

For 3D in the same window, add `use game/scene3d`: see [Make a 3D game](#engine-3d).

```snail lib=game
use game

fn main()
    var win = window("Lettuce patch", 640, 360)
    win.background = rgb(30, 60, 40)              # the color each frame starts with
    var frames = 0
    while win.frame()
        frames += 1
        let grow = 30.0 + 10.0 * sin(win.time * 3.0)       # win.time: seconds since it opened
        win.circle(win.center, grow, rgb(90, 170, 80))
    print("the window closed after {frames} frames")
    print("it was {win.width} by {win.height}, centered at {win.center}")
```

Here the game ran for 30 frames without a screen, as the site runs every game (see [Test a game without a screen](#headless-game)); in a real window it runs until Escape or the close button.

- `win.dt` is the seconds since the last frame (at most 0.1). Multiply speeds by it, so a game moves the same on a 60 Hz and a 180 Hz screen.
- (0, 0) is the top-left corner and y points down. Resizing the window scales the picture to fit.
- Everything is `f32`: write `300.0`, not `300`, where a size or speed goes.

> tip: `snailc init --game mygame` writes this kind of program in a new folder (see [Start a new project](#new-project)), and `snailc run --hot` keeps the window open while you change the code (see [Change a running program](#hot-reload)).

## Read the keyboard, mouse and gamepad
id: game-input
ask: read keyboard input | key pressed | mouse click | gamepad input | controller input | wasd movement | arrow keys | is key down | mouse position | joystick
tags: game, input, down, pressed, released, move, mouse, mouse_world, clicked, mouse_held, wheel, pad_held, pad_pressed, pad_axis, stick, Key, MouseLeft, South
see: game-window, vec2-math, game-camera, fullscreen-window
level: intermediate

`win.move` is the direction the player steers, from W A S D, the arrow keys, the d-pad and the left stick, no longer than 1. For single keys, `win.down(k)` is held, `win.pressed(k)` went down this frame and `win.released(k)` came up this frame.

```snail lib=game
use game

fn main()
    var win = window("Snail controls", 640, 360)
    var snail = win.center
    var shots = 0
    while win.frame()
        var speed: f32 = 200.0
        if win.down(LeftShift): speed = 400.0                    # held: run
        snail += win.move * speed * win.dt
        if win.pressed(Space) or win.input.pad_pressed(South)    # once per press
            shots += 1
        if win.clicked(MouseLeft): snail = win.mouse_world       # crawl to the click
        if win.input.wheel != 0.0
            win.zoom = clamp(win.zoom + win.input.wheel * 0.1, 0.5, 3.0)
        win.square(snail, 30.0, rgb(250, 200, 60))
    print("nobody pressed anything: {shots} shots, snail at {snail}")
```

- Keys are named by their place on the keyboard, so W A S D are the same four keys on every layout: `A` to `Z`, `Num0` to `Num9`, `Space`, `Enter`, `Escape`, `Tab`, `Left`, `Right`, `Up`, `Down`, `LeftShift`, `LeftCtrl`, `F1` to `F12` and more.
- The mouse: `win.mouse` on the screen, `win.mouse_world` in the world under the camera; `win.clicked(MouseLeft)` and `win.mouse_held(MouseRight)`.
- The first gamepad plugged in: `win.input.pad_held(South)`, `pad_pressed(Start)`, `pad_axis(RightX)` (from -1 to 1) and `win.input.stick`. Buttons are named by position: `South` is A on an Xbox pad and Cross on a PlayStation pad.

> note: A key tapped and let go between two frames still counts as pressed; holding a key down does not repeat presses.

## Work with 2D vectors
id: vec2-math
ask: 2d vector | vector math | vec2 | point math | normalize a vector | distance between points | dot product | rotate a vector | direction to target | move toward
tags: Vec2, math, vector, length, normalized, distance, dot, cross, angle, rotated, perp, lerp, move_toward, limited, reflect, splat, from_angle, lib/math
see: game-window, collision-tests, smooth-motion, operator-overloading
level: intermediate

`lib/math`'s `Vec2` is a position, direction or size in `f32`, with `+ - * /` by another vector or a number. Methods without arguments read like fields: `v.length`, `v.normalized`.

```snail lib=math
use math

fn main()
    let snail = Vec2(3.0, 4.0)
    let lettuce = Vec2(10.0, 4.0)
    print(snail + lettuce, snail * 2.0, snail.length)
    print("distance {snail.distance(lettuce)}, direction {(lettuce - snail).normalized}")
    print("dot {snail.dot(lettuce)}, perp {snail.perp}, at most 1 long {snail.limited(1.0)}")
    let turned = Vec2(1.0, 0.0).rotated(radians(45.0))
    print("turned 45 degrees: ({turned.x:.3}, {turned.y:.3}), angle {degrees(turned.angle):.0}")
    var pos = snail
    for i in 0..3
        pos = pos.move_toward(lettuce, 2.5)         # never overshoots
        print("step {i}: {pos}")
    print(Vec2.splat(1.5), Vec2.from_angle(0.0), snail == Vec2(3.0, 4.0))
```

`lerp(o, t)`, `reflect(n)`, `cross`, `min`, `max` and `abs` are there too, and `Vec3`, `Vec4`, `Quat` and `Mat4` for 3D. `use game` brings in all of `lib/math`; a program without a window mounts it alone with `libs = ["math"]`.

> gotcha: There is no `vec2(1.0, 2.0)`: build a vector with its type's name, `Vec2(1.0, 2.0)`. Angles are radians, and on the screen, where y points down, a positive angle turns clockwise.

## Draw shapes
id: draw-shapes
ask: draw a rectangle | draw a circle | draw a line | draw shapes | fill a rectangle | draw an outline | health bar | draw a square
tags: game, square, box, rect, rect_outline, circle, circle_outline, line, screen_rect, screen_box, draw
see: draw-polygons, draw-text, game-colors, game-camera
level: intermediate

Call the window's drawing methods inside the frame loop: `win.square` and `win.box` are centered, `win.rect` starts at its top-left corner, and `win.circle` takes a center and a radius. Each takes a color last.

```snail lib=game
use game

fn main()
    var win = window("Garden shapes", 640, 360)
    win.background = rgb(30, 50, 35)
    var drawn = 0
    while win.frame()
        win.rect(20.0, 300.0, 600.0, 40.0, rgb(110, 80, 50))           # soil, from its top-left corner
        win.square(Vec2(100.0, 200.0), 40.0, rgb(250, 200, 60))        # centered
        win.box(Vec2(200.0, 200.0), Vec2(60.0, 30.0), rgb(200, 120, 60))
        win.circle(Vec2(320.0, 180.0), 30.0, rgb(90, 170, 80))
        win.circle_outline(Vec2(320.0, 180.0), 45.0, rgb(255, 255, 255))
        win.rect_outline(400.0, 150.0, 80.0, 60.0, rgb(255, 255, 255))
        win.line(Vec2(500.0, 100.0), Vec2(600.0, 250.0), rgb(255, 80, 80))
        win.screen_rect(10.0, 10.0, 150.0, 12.0, rgb(220, 60, 60))     # a health bar
        drawn += 1
    print("drew the garden {drawn} times")
```

Shapes are placed in the world and seen through the [camera](#game-camera); `win.screen_rect` and `win.screen_box` stay put on the screen, for bars, panels and menus. Outlines and `line` are one pixel wide; for wider lines see [Draw triangles, polygons and thick lines](#draw-polygons).

## Draw text on the screen
id: draw-text
ask: draw text | show the score | center text | text size | text color | write text in a game | font in a game | label above a player
tags: game, text, text_centered, text_at, text_width, font, size, score, hud
see: draw-shapes, game-window, game-camera
level: intermediate

`win.text(x, y, text)` draws text with its top-left corner at (x, y) in an 8 by 8 pixel font, twice as large unless you pass a size. `win.text_centered(y, text)` centers it across the screen, and `win.text_at(pos, text)` centers it on a point in the world.

```snail lib=game
use game

fn main()
    var win = window("Snail race", 640, 360)
    var lap = 3
    var frames = 0
    while win.frame()
        frames += 1
        win.text(16.0, 16.0, "lap {lap} of 5")                        # white, size 2
        win.text(16.0, 40.0, "best 12.5 s", rgb(250, 200, 60), 1.0)   # gold, half as big
        win.text_centered(150.0, "SNAIL RACE", rgb(120, 220, 120), 4.0)
        win.text_at(Vec2(320.0, 260.0), "Shelly")                     # over a snail in the world
    print("{frames} frames drawn")
    print("SNAIL RACE is {win.text_width("SNAIL RACE", 4.0)} wide at size 4")
```

Interpolated text such as `"lap {lap} of 5"` costs no allocation, so build it fresh every frame. `win.text_width(text, size)` measures text for laying out a menu.

> gotcha: The font shows ASCII only: other characters, such as `é`, draw as boxes. Text sits on the screen, so the camera does not move it; use `text_at` for a label that follows something in the world.

## Draw triangles, polygons and thick lines
id: draw-polygons
ask: draw a triangle | draw a polygon | draw a hexagon | thick line | line width | draw a spaceship | filled polygon
tags: game, triangle, polygon, thick_line, convex, from_angle, Tau
see: draw-shapes, vec2-math
level: intermediate

`win.triangle(a, b, c, color)` fills a triangle, `win.polygon(points, color)` fills a convex polygon whose points go around it in order, and `win.thick_line(a, b, width, color)` draws a line `width` units wide.

```snail lib=game
use game

fn main()
    var win = window("Shapes", 640, 360)
    var hexagon: [6]Vec2
    for i in 0..6
        hexagon[i] = Vec2(450.0, 180.0) + Vec2.from_angle(i as f32 * Tau / 6.0) * 60.0
    var frames = 0
    while win.frame()
        let ship = Vec2(150.0, 180.0)
        win.triangle(ship + Vec2(30.0, 0.0), ship + Vec2(-20.0, -18.0), ship + Vec2(-20.0, 18.0), rgb(120, 200, 255))
        win.polygon(hexagon, rgb(250, 200, 60))
        win.polygon([Vec2(280.0, 120.0), Vec2(320.0, 160.0), Vec2(280.0, 200.0), Vec2(240.0, 160.0)], rgb(200, 90, 200))
        win.thick_line(Vec2(40.0, 320.0), Vec2(600.0, 300.0), 8.0, rgb(110, 80, 50))
        frames += 1
    print("{frames} frames of triangles, hexagons and thick lines")
```

> gotcha: A polygon is drawn as a fan from its first point, so a concave one (a star, an L) comes out wrong: split it into convex parts or triangles. Points past the first 64 are left out.

## Draw images and sprite sheet frames
id: draw-sprites
ask: draw an image | load a png | draw a sprite | sprite sheet | animate a sprite | flip a sprite | rotate an image | tint a sprite | sprite animation frames
tags: game, image, sprite, cell, part, png, bmp, flip, angle, scale, tint, smooth, animation
see: draw-shapes, game-colors, play-sound
level: intermediate

`win.image("snail.png")` loads a PNG or BMP once, before the loop, and `win.sprite(img, center)` draws it, with optional `scale`, `angle`, `flip` and `tint`. `img.cell(n, w, h)` is frame `n` of a sprite sheet cut into `w` by `h` cells, counted left to right and then down.

```snail lib=game check
use game

fn main()
    var win = window("Sprites", 640, 360)
    let snail = win.image("snail.png")          # load before the loop, never inside it
    let sheet = win.image("beetle_walk.png")    # 4 frames of 16 x 16, side by side
    var x: f32 = 100.0
    while win.frame()
        x += 60.0 * win.dt
        win.sprite(snail, Vec2(x, 200.0))                                   # as it is
        win.sprite(snail, Vec2(300.0, 200.0), scale: 2.0, flip: true)       # twice as big, mirrored
        win.sprite(snail, Vec2(450.0, 200.0), angle: win.time, tint: rgb(255, 120, 120))
        let frame = (win.time * 8.0) as int % 4                             # 8 frames a second
        win.sprite(sheet.cell(frame, 16.0, 16.0), Vec2(550.0, 200.0), scale: 3.0)
        win.sprite(sheet.part(0.0, 0.0, 8.0, 16.0), Vec2(600.0, 300.0))     # any part of an image
```

Images keep their pixels sharp when scaled, as pixel art wants; `img.smooth()` blends them for painted art. Paths are relative to the folder the game runs in, which is the project folder under `snailc run`, and a missing file stops the game with its name. This program is checked rather than run here, since it needs the two image files.

## Play a sound
id: play-sound
ask: play a sound | sound effect | play a wav | audio in a game | game sound | volume | play music
tags: game, sound, play, wav, audio, volume
see: draw-sprites, game-input, engine-3d
level: intermediate

`win.sound("hit.wav")` loads a WAV file, before the loop, and `win.play(sound)` plays it from the start; `win.play(sound, 0.5)` plays it at half the volume.

```snail lib=game check
use game

fn main()
    var win = window("Sounds", 640, 360)
    let crunch = win.sound("crunch.wav")
    let splash = win.sound("splash.wav")
    while win.frame()
        if win.pressed(Space): win.play(crunch)
        if win.clicked(MouseLeft): win.play(splash, 0.5)
```

Up to 16 sounds play at once; a seventeenth cuts the oldest short. When no sound device can be opened, `play` does nothing, so a game runs the same on a machine without speakers. For music streams, sound layers and reverb, `lib/engine` has a mixer (see [Make a 3D game](#engine-3d)).

## Do something every few seconds
id: game-timer
ask: do something every second | repeating timer | spawn enemies every second | cooldown timer | interval timer | setinterval | timer in a game loop
tags: Timer, every, tick, interval, restart, dt, spawn, cooldown, lib/math
see: game-window, chase-game, seeded-random
level: intermediate

`Timer.every(seconds)` makes a timer, and `t.tick(win.dt)`, called once a frame, is true once each interval. It keeps the same average rate at any frame rate, so never count frames for timing.

```snail lib=math
use math

fn main()
    var spawn = Timer.every(0.5)          # a beetle every half second
    var blink = Timer.every(0.25)
    var beetles = 0
    var blinks = 0
    let dt: f32 = 1.0 / 60.0               # what win.dt is at 60 frames a second
    for frame in 0..186                    # 3.1 seconds
        if spawn.tick(dt): beetles += 1
        if blink.tick(dt): blinks += 1
    print("in 3.1 seconds: {beetles} beetles, {blinks} blinks")

    spawn.interval = 0.1                   # faster, as the game gets harder
    spawn.restart()                        # the next tick a whole interval from now
    beetles = 0
    for frame in 0..63
        if spawn.tick(dt): beetles += 1
    print("in the next 1.05 seconds: {beetles} beetles")
```

In a game the loop is the frame loop: `if spawn.tick(win.dt)`. When a frame takes longer than the interval, the ticks it missed come on the frames that follow, one a frame.

## Make random numbers that repeat
id: seeded-random
ask: random numbers in a game | seeded random | random position | random direction | random float between | rng | random seed same every run | random chance
tags: Rng, seeded, float, range, int_range, below, chance, direction, in_circle, hash2, hash_float, pcg, random, lib/math
see: random-numbers, value-noise, game-timer, random-bytes
level: intermediate

`Rng.seeded(n)` gives a generator that makes the same numbers for the same seed on every machine. `rng.range(a, b)` is an `f32` from `a` up to `b`, `rng.int_range(lo, hi)` an `int` with both ends included, and `rng.direction()` a unit `Vec2`.

```snail lib=math
use math

fn main()
    var rng = Rng.seeded(42)
    for i in 0..5
        write("{rng.int_range(1, 6)} ")             # dice: 1 to 6
    print("")
    print("float {rng.float():.4}, range {rng.range(10.0, 20.0):.3}, below {rng.below(100)}")
    print("chance {rng.chance(0.5)}, direction length {rng.direction().length:.3}")
    var again = Rng.seeded(42)
    print("same seed, same first roll: {again.int_range(1, 6)}")
    var zero: Rng                                      # a zeroed Rng works too
    print("from a zeroed Rng: {zero.below(10)}")
    print("a tile's hash: {hash2(3, 4)}, as a float {hash_float(7):.3}")
```

It is PCG32: small, fast and statistically sound. `rng.in_circle(r)` gives a point inside a circle, and `hash2(x, y)` turns a tile position into a number without any state, the same each time. For different numbers each run, seed it with something that changes, such as `now_ns()`.

> note: These numbers are for games and simulations, not secrets. For keys and tokens use `random_bytes` (see [Make random bytes and tokens](#random-bytes)).

## Test for collisions
id: collision-tests
ask: collision detection | circle collision | rectangle collision | aabb overlap | point in rectangle | hit test | push objects apart | circle vs rectangle
tags: collision, circles_overlap, circle_overlaps_rect, circle_push, Rect, contains, overlaps, closest, centered, expanded, aabb, lib/math
see: vec2-math, spatial-grid, chase-game
level: intermediate

`circles_overlap(a, ra, b, rb)` tests two circles, `Rect` tests rectangles (`contains` a point, `overlaps` another), and `circle_overlaps_rect(c, r, rect)` tests one of each. `circle_push` gives how far to move a circle so it no longer overlaps another.

```snail lib=math
use math

fn main()
    let snail = Vec2(100.0, 100.0)
    let beetle = Vec2(120.0, 105.0)
    print("circles touch: {circles_overlap(snail, 12.0, beetle, 10.0)}")
    let push = circle_push(snail, 12.0, beetle, 10.0)
    print("push the snail by ({push.x:.2}, {push.y:.2}), to {(snail + push).distance(beetle):.2} away")

    let wall = Rect(130.0, 80.0, 20.0, 60.0)          # x, y, width, height
    let crate = Rect.centered(Vec2(150.0, 150.0), Vec2(40.0, 40.0))
    print("wall overlaps crate: {wall.overlaps(crate)}, crate is {crate}")
    print("beetle inside the wall: {wall.contains(beetle)}, touching it: {circle_overlaps_rect(beetle, 10.0, wall)}")
    print("nearest point of the wall: {wall.closest(beetle)}")
```

After the push the circles just touch: 22 units apart, their two radii. With many things to test against each other every frame, find the near ones first with a [spatial grid](#spatial-grid).

## Move smoothly with damping, springs and easing
id: smooth-motion
ask: smooth movement | lerp camera | ease in out | easing functions | spring animation | damping | smooth follow | tween | interpolate smoothly
tags: damp, damp2, spring, spring2, ease_in, ease_out, ease_in_out, ease_out_back, ease_out_bounce, ease_out_elastic, lerp, remap, smoothstep, halflife, lib/math
see: vec2-math, game-camera, game-timer
level: intermediate

`damp(x, target, halflife, dt)` moves a value toward a target, halving the distance every `halflife` seconds at any frame rate. `spring(ref x, ref v, target, halflife, dt)` does the same with a velocity, so it carries momentum, and `ease_out(t)` and its friends shape an animation as `t` goes from 0 to 1.

```snail lib=math
use math

fn main()
    let dt: f32 = 1.0 / 60.0
    var camera: f32 = 0.0
    var x: f32 = 0.0
    var v: f32 = 0.0
    for frame in 0..31
        if frame % 10 == 0
            print("frame {frame:2}: damp {camera:6.2}  spring {x:6.2} (speed {v:6.1})")
        camera = damp(camera, 100.0, 0.1, dt)       # half the gap closes every 0.1 s
        spring(ref x, ref v, 100.0, 0.1, dt)
    for t in [0.0, 0.25, 0.5, 1.0]
        print("t {t:.2}: ease_out {ease_out(t):.3}  ease_in_out {ease_in_out(t):.3}  back {ease_out_back(t):.3}")
```

`damp2` and `spring2` do the same for a `Vec2`, as in `cam = damp2(cam, player, 0.15, win.dt)` for a camera that follows. `ease_out_back` overshoots a little, `ease_out_bounce` bounces and `ease_out_elastic` wobbles. `lerp`, `remap` and `smoothstep` work on single numbers.

## Make colors
id: game-colors
ask: make a color | rgb color | hex color | transparent color | alpha | blend two colors | color from 0 to 255 | color picker values
tags: Color, rgb, rgba, hex, with_alpha, lerp, bytes, alpha, transparent, lib/math
see: draw-shapes, draw-sprites, smooth-motion
level: intermediate

`rgb(r, g, b)` and `rgba(r, g, b, a)` take 0 to 255 as color pickers show, `Color.hex(0x336699)` takes what design tools write, and `Color.rgb(1.0, 0.8, 0.2)` takes 0 to 1. `c.with_alpha(0.5)` makes a color see-through.

```snail lib=math
use math

fn main()
    let moss = rgb(80, 140, 60)
    let sky = Color.hex(0x336699)
    let glow = Color.rgb(1.0, 0.8, 0.2)
    let ghost = moss.with_alpha(0.5)
    print("moss {moss.r:.3} {moss.g:.3} {moss.b:.3}, ghost alpha {ghost.a}")
    let (r, g, b, a) = sky.lerp(glow, 0.5).bytes()       # halfway, back as 0 to 255
    print("halfway from sky to glow: {r} {g} {b} {a}")
    print(rgba(255, 0, 0, 128))
```

A `Color` holds four `f32` channels from 0 to 1. `win.background` takes one, as does every drawing call.

## Make smooth noise for terrain
id: value-noise
ask: perlin noise | noise function | procedural terrain | random terrain map | fractal noise | fbm | simplex noise | procedural generation
tags: noise2, noise3, fbm2, fbm3, warped2, noise, procedural, terrain, seed, lib/math
see: seeded-random, game-colors
level: intermediate

`noise2(x, y)` gives smooth random values from 0 to 1 over the plane: nearby points get nearby values. `fbm2(x, y, octaves)` adds finer, fainter layers for natural detail. Each takes an optional `seed` and needs no setup.

```snail lib=math
use math

fn main()
    let shades = " .:-=+*#%@"
    for y in 0..12
        for x in 0..48
            let n = fbm2(x as f32 * 0.12, y as f32 * 0.2, 4, seed: 7)
            let i = clamp((n * 10.0) as int, 0, 9)
            write("{shades[i]:c}")
        print("")
    print("noise2(1.5, 2.5) = {noise2(1.5, 2.5):.3}, the same every time: {noise2(1.5, 2.5) == noise2(1.5, 2.5)}")
```

Scale the coordinates to choose the size of the features: small steps give broad hills, large ones busy detail. `noise3` and `fbm3` work in 3D, or in 2D with time as the third axis, and `warped2` bends the noise by itself for swirls.

## Fill the screen and handle Escape
id: fullscreen-window
ask: full screen | fullscreen game | toggle fullscreen | f11 | escape to quit | pause menu | quit the game | close the window
tags: fullscreen, fullscreen_on_f11, toggle_fullscreen, set_fullscreen, quit_on_escape, quit, F11, Escape
see: game-window, game-input
level: intermediate

F11 already switches a `lib/game` window to the full screen and back, and Escape quits. Set `win.quit_on_escape = false` to use Escape yourself, call `win.toggle_fullscreen()` or `win.set_fullscreen(on)` from code, and `win.quit()` to end the frame loop.

```snail lib=game
use game

fn main()
    var win = window("Snail Kart", 1280, 720)
    win.quit_on_escape = false          # Escape opens a pause menu instead
    var paused = false
    while win.frame()
        if win.pressed(Escape): paused = not paused
        if win.pressed(F): win.toggle_fullscreen()
        if paused
            win.text_centered(340.0, "PAUSED: Q quits, F fills the screen")
            if win.pressed(Q): win.quit()
    print("full screen at the end: {win.fullscreen}, F11 switches it: {win.fullscreen_on_f11}")
```

`win.fullscreen` says which it is now; `win.fullscreen_on_f11 = false` leaves F11 to the game.

## Follow the player with a camera
id: game-camera
ask: camera follow player | scroll the world | zoom in | world to screen | screen to world | 2d camera | big map scrolling | viewport
tags: camera, zoom, look_at, to_screen, to_world, mouse_world, world, screen, scroll
see: game-window, draw-text, smooth-motion, game-input
level: intermediate

`win.camera` is the world position shown at the top-left corner and `win.zoom` the scale; `win.look_at(p)` centers the view on `p`. Shapes and sprites are drawn in the world and move with the camera, while text stays on the screen.

```snail lib=game
use game

fn main()
    var win = window("Big meadow", 640, 360)
    let player = Vec2(1500.0, 900.0)              # far outside the first screen
    win.look_at(player)
    print("camera at {win.camera}, player on screen at {win.to_screen(player)}")
    win.zoom = 2.0
    win.look_at(player)
    print("zoomed in, a tree 50 units right is at {win.to_screen(player + Vec2(50.0, 0.0))}")
    print("screen corner (0, 0) is world {win.to_world(Vec2(0.0, 0.0))}")
    while win.frame()
        win.look_at(player)
        win.circle(player, 16.0, rgb(250, 200, 60))   # in the world: moves with the camera
        win.text(16.0, 16.0, "zoom {win.zoom}")       # on the screen: stays put
    print("done")
```

`win.to_screen` and `win.to_world` convert between the two, and `win.mouse_world` is where the mouse points in the world, for aiming. A camera that trails the player smoothly is `win.look_at(damp2(...))` (see [Move smoothly](#smooth-motion)).

## Write a small game: enemies that chase you
id: chase-game
ask: make a simple game | first game | enemies chase the player | survivors game | vampire survivors | game example | top down game | shoot enemies
tags: game, enemies, chase, spawn, Timer, Rng, move_toward, swap_remove, for ref, score, quit
see: game-window, game-timer, seeded-random, survivors-example, collision-tests
level: intermediate

State goes in `var`s of `main`, then each pass of `while win.frame()` updates and draws. Here beetles appear on a timer around the player and crawl toward it; a click squashes one, and one that reaches the player ends the game.

```snail lib=game
use game

struct Beetle
    pos: Vec2
    speed: f32

fn main()
    var win = window("Snail Survivors", 1280, 720)
    var rng = Rng.seeded(1)
    var player = win.center
    var beetles: [..]Beetle
    var spawn = Timer.every(0.5)
    var score = 0
    var frames = 0
    while win.frame()
        frames += 1
        player += win.move * 300.0 * win.dt
        if spawn.tick(win.dt)                    # a new beetle on a circle around the player
            beetles.push(Beetle(player + rng.direction() * 700.0, rng.range(60.0, 120.0)))
        for ref b in beetles
            b.pos = b.pos.move_toward(player, b.speed * win.dt)
        var i = beetles.len - 1                  # from the end, so swap_remove is safe
        while i >= 0
            if win.clicked(MouseLeft) and beetles[i].pos.distance(win.mouse_world) < 20.0
                beetles.swap_remove(i)
                score += 1
            elif beetles[i].pos.distance(player) < 30.0
                win.quit()
            i -= 1
        for b in beetles
            win.circle(b.pos, 16.0, rgb(220, 70, 70))
        win.square(player, 30.0, rgb(250, 200, 60))
        win.text(16.0, 16.0, "score {score}")
    print("the game ran {frames} frames; final score {score}")
```

- Load images and sounds before the loop, and time things with `win.dt` or a [Timer](#game-timer), never by counting frames.
- `for ref` changes the beetles where they are; a plain `for` gives copies.
- To remove while looping, walk from the end with `swap_remove`, or mark items and `beetles.retain(|b| b.alive)` after the loop.

> gotcha: `use game` takes `lib/math`'s names too: `Vec2`, `Color`, `Rect`, `Timer`, `Rng`, `Image`, `SoundFile`, `Window`, `lerp`, `damp`, `spring`, `window` and more. Name your own types and functions differently (`Beetle`, `Cooldown`), or the program does not compile. Enum members are not taken.

## Play and change the example game
id: survivors-example
ask: example game | snailc init --example | survivors example | sample game to learn from | game template | copy an example game
tags: snailc, init, example, survivors, game, SpatialGrid, camera, retain, swap_remove
see: chase-game, new-project, spatial-grid, hot-reload
level: intermediate

`snailc init --example survivors` copies a whole small game into a folder of your own: a snail in a big meadow, beetles crawling in from every side, bolts that fire at the nearest beetle by themselves, seeds to collect and upgrades to pick.

```shell
snailc init --example survivors
cd survivors
snailc run          # W A S D or a gamepad to move, 1 2 3 to pick an upgrade, R to restart
snailc run --hot    # the same, taking each change you save while you play
```

```toml
# A small survivors game: snailc run examples/games/survivors
main = "main.snail"
output = "build/survivors.exe"
libs = ["game"]
```

Its `main.snail`, about 250 lines with comments for beginners, shows a camera that follows the player around a world bigger than the screen, `for ref`, `swap_remove` and `retain` on lists of beetles, bolts and damage numbers, a [spatial grid](#spatial-grid) so a bolt checks only the beetles near it, and interpolated text handed straight to `win.text`. `snailc init --example` with no name lists the examples.

## Find nearby things fast with a spatial grid
id: spatial-grid
ask: find nearby enemies | spatial hash | spatial partitioning | many collisions fast | broad phase | nearest enemy | quadtree | neighbors within radius
tags: SpatialGrid, query, nearest, add, clear, spatial hash, grid, collision, lib/math
see: collision-tests, chase-game, survivors-example
level: advanced

A `SpatialGrid` sorts things into cells by position, so a query looks only at the cells near a point. Rebuild it each frame with `clear` and `add(id, pos)`, then `query(center, radius, &found)` lists the ids within the radius and `nearest(center, radius)` gives the closest one.

```snail lib=math
use math

struct Beetle
    pos: Vec2
    hp: int = 3

fn main()
    var rng = Rng.seeded(5)
    var beetles: [..]Beetle
    for i in 0..1000
        beetles.push(Beetle(Vec2(rng.range(0.0, 2000.0), rng.range(0.0, 2000.0))))
    var grid: SpatialGrid                  # cells of 64 units; SpatialGrid.of(size) for others
    grid.clear()
    for i, b in beetles
        grid.add(i, b.pos)
    let bolt = Vec2(1000.0, 1000.0)
    var near: [..]int
    grid.query(bolt, 80.0, &near)          # looks at a few cells, not 1000 beetles
    for i in near
        beetles[i].hp -= 1
    print("{near.len} beetles within 80 of the bolt")
    let closest = grid.nearest(bolt, 200.0)
    print("nearest: beetle {closest}, {beetles[closest].pos.distance(bolt):.1} away")
```

A good cell size is about the largest radius you ask for. The grid keeps its memory between frames, so rebuilding it every frame costs no allocation once it fits.

## Make a 3D game
id: engine-3d
ask: 3d game | 3d graphics | draw a 3d model | gpu rendering | game engine | render a mesh | directx | 3d camera | app or window | lib/engine vs lib/game | why App | 3d and 2d together | hud over 3d | scene3d
tags: engine, lib/engine, 3d, scene3d, Scene3D, App, Renderer, Mesh, Camera, Mat4, Quat, Vec3, gpu, windows, hud, show
see: game-window, vec2-math, draw-text, gpu-kernel
level: advanced
since: 0.1.4

Add `use game/scene3d` to a lib/game program and call `win.scene3d()`: lib/engine's renderer then draws meshes in light and shadow in the same window, and `scene.show()` puts the 3D picture among the 2D drawing where it is called, so a score drawn after it stays on top.

```snail lib=game
use game
use game/scene3d

fn main()
    var win = window("A turning box", 640, 360)
    let scene = win.scene3d()
    let box = scene.box(Vec3(1.0, 1.0, 1.0))
    let ground = scene.plane(8.0, 8.0)
    scene.camera.position = Vec3(0.0, 1.5, 4.0)
    scene.camera.look_at(Vec3(0.0, 0.0, 0.0))
    var turns = 0.0
    while win.frame()
        turns += 1.0 / 60.0
        scene.draw(ground, Mat4.translation(Vec3(0.0, -0.5, 0.0)), rgb(90, 140, 80))
        scene.draw(box, Mat4.rotation(Quat.axis_angle(Vec3.up(), turns)), rgb(230, 160, 60))
        scene.show()
        win.text(16.0, 16.0, "2D on top of 3D")
    print("drawn with the {SDL_GetRendererName(win.renderer)} renderer")
    scene.close()
```

- `scene.box(size)`, `scene.sphere(r)`, `scene.plane(w, d)` and `scene.cylinder(r, h)` make meshes; each gives a number that `scene.draw(mesh, model, color)` draws this frame, placed by a `Mat4` such as `Mat4.trs(position, rotation, scale)`. `scene.mesh(&m)` takes any `Mesh` built with `engine/mesh`.
- **2D and 3D share one window.** 2D drawn before `show()` is covered by the picture; 2D drawn after it is on top. A frame that does not call `show()` is plain 2D.
- The first `scene3d()` moves the window from SDL's own renderer onto a Direct3D 12 device that the engine draws with too, about a quarter second, and the images already loaded move with it. A 2D game that never asks for 3D keeps the faster-starting renderer.
- It runs on Windows only for now: the engine's shaders are compiled for Direct3D 12.
- `scene.renderer` is lib/engine's `Renderer` (materials, fog, bloom, sky). For the whole engine (its UI canvas, mixer, fixed-step clock, recording and replay) use its `App`, which opens the same `Window` type: `var app: App`, `app.open(title, w, h)`, `while app.frame()`. Its guide is `docs/engine.md` in the Snail repository (and in `share/snail/docs` beside an installed `snailc`).

> note: `use game` and `use engine` load together: the window, input and keys are one set of types shared by both, and lib/game's loaded sound is `SoundFile`, beside the engine mixer's `Sound`.

## Test a game without a screen
id: headless-game
ask: test a game | run a game headless | game in ci | automated game test | run without a window | SNAIL_GAME_FRAMES | smoke test a game
tags: SNAIL_GAME_FRAMES, headless, test, frames, ci, offscreen, game
see: game-window, test-blocks, hot-reload
level: intermediate

Set `SNAIL_GAME_FRAMES` to run a `lib/game` program for that many frames without a screen or speakers: `win.frame()` returns false after the last one, so the game ends by itself and exits 0 when nothing failed.

```shell
SNAIL_GAME_FRAMES=600 snailc run                       # bash
$env:SNAIL_GAME_FRAMES=600; snailc run                 # PowerShell
```

No input arrives in such a run and `win.dt` is real time, so check what holds whatever the timing. To test an input path, script it on a frame count in a copy of the game and print what happens:

```snail lib=game
use game

fn main()
    var win = window("Test run", 640, 360)
    var shells = 3
    var frames = 0
    while win.frame()
        frames += 1
        if frames == 10: shells -= 1         # stands in for the player losing a shell
        assert(shells >= 0)
    print("ran {frames} frames, {shells} shells left")
```

Every game on this site runs this way, for 30 frames. SDL may print `Installed Vulkan doesn't implement the VK_EXT_headless_surface extension`, which is harmless.
