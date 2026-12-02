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

## Title screen, pause and game over
id: game-states
ask: title screen | pause the game | game over screen | game states | state machine for a game | main menu | restart the game | press start | pause menu | menu screen
tags: game, state, enum, match, title, pause, game over, restart, pressed, text_centered, menu
see: game-window, define-enum, match-statement, chase-game, game-input
level: intermediate

Keep the game's state in an enum and `match` on it inside the frame loop: each state draws its own screen and decides when to move to another. `win.pressed(Enter)` starts or restarts, `win.pressed(P)` pauses, and `win.text_centered(y, text)` writes a line in the middle of the window.

```snail lib=game
use game

enum Mode: u8
    Title
    Playing
    Paused
    Over

fn main()
    var win = window("Snail dash", 640, 360)
    var mode = Title
    var snail = win.center
    var lettuce = 0
    var frames = 0
    while win.frame()
        frames += 1
        match mode
            Title
                win.text_centered(150.0, "SNAIL DASH", rgb(250, 200, 60), 4.0)
                win.text_centered(200.0, "press Enter to start")
                if win.pressed(Enter) or frames == 5: mode = Playing     # frame 5: a stand-in key press
            Playing
                snail += win.move * 200.0 * win.dt
                lettuce += 1
                win.square(snail, 30.0, rgb(250, 200, 60))
                win.text(16.0, 16.0, "lettuce {lettuce}")
                if win.pressed(P): mode = Paused
                if lettuce == 20: mode = Over
            Paused
                win.square(snail, 30.0, rgb(120, 120, 120))
                win.text_centered(170.0, "paused: P to go on")
                if win.pressed(P): mode = Playing
            Over
                win.text_centered(150.0, "GAME OVER", rgb(240, 90, 80), 4.0)
                win.text_centered(200.0, "{lettuce} lettuce. Enter to play again")
                if win.pressed(Enter)
                    lettuce = 0
                    snail = win.center
                    mode = Playing
    print("ended on {mode} with {lettuce} lettuce")
```

- A `match` statement may leave members out, so a state with nothing to do needs no arm. Each arm is a small screen of its own; for bigger ones, call a function per state.
- Pausing is simply not moving anything: the `Paused` arm draws the frozen scene and waits.
- Starting over means setting every value back, so keep a game's values in a struct and write `game = Game()` to reset them all at once.

## Draw a tile map from a grid
id: tile-map
ask: tile map | tilemap | draw a grid of tiles | level from text | 2d level | grid based game | tiles | dungeon map | walls from a map | tile collision
tags: game, tile, grid, map, level, rect, array, wall, collision, cell, sprite
see: game-window, multi-dim-array, draw-shapes, draw-sprites, game-camera, collision-tests
level: intermediate

Write the level as rows of text, one character per tile, and draw each tile with `win.rect` at its column and row times the tile size. The same grid answers collisions: a position divided by the tile size gives the tile it is on.

```snail lib=game
use game

const Tile = 32.0
const Level = [
    "##########",
    "#..L.....#",
    "#.####...#",
    "#....#.L.#",
    "#.S..#...#",
    "##########",
]

fn tile_at(p: Vec2) -> u8
    let col = (p.x / Tile) as int
    let row = (p.y / Tile) as int
    if row < 0 or row >= Level.len or col < 0 or col >= Level[row].len: return '#'
    return Level[row][col]

fn main()
    var win = window("Garden maze", 320, 192)
    var snail = Vec2(1.5 * Tile, 4.5 * Tile)
    var lettuce = 0
    for row in Level
        for c in row
            if c == 'L': lettuce += 1
    while win.frame()
        let next = snail + win.move * 120.0 * win.dt
        if tile_at(next) != '#': snail = next               # walls stop the snail
        for r, row in Level
            for c, ch in row
                let x = c as f32 * Tile
                let y = r as f32 * Tile
                match ch
                    '#': win.rect(x, y, Tile, Tile, rgb(70, 90, 80))
                    'L': win.circle(Vec2(x + Tile / 2.0, y + Tile / 2.0), 8.0, rgb(120, 200, 90))
                    else: win.rect(x, y, Tile, Tile, rgb(30, 40, 35))
        win.square(snail, 20.0, rgb(250, 200, 60))
    print("{Level.len} rows of {Level[0].len} tiles, {lettuce} lettuces")
    print("the snail stands on '{tile_at(snail):c}'")
```

- With a sprite sheet, draw `win.sprite(sheet.cell(n, 32.0, 32.0), center)` for each tile instead of a rectangle (see [Draw images](#draw-sprites)).
- For a map larger than the window, move [the camera](#game-camera) with the player and draw only the rows and columns it can see.
- A level that changes, such as tiles the player digs out, goes in a `[Rows][Cols]u8` array copied from the text once.

## Aim and turn toward a target
id: aim-and-turn
ask: aim at the mouse | rotate toward a target | turn toward | point at the mouse | angle between two points | turret aiming | face the player | rotate a sprite to face | degrees to radians | turn the shortest way
tags: game, angle, atan2, aim, rotate, turn, wrap_angle, angle_diff, move_toward, radians, degrees, from_angle, Vec2, turret
see: vec2-math, game-input, draw-sprites, math-functions
level: intermediate

The angle from `a` to `b` is `(b - a).angle`, in radians. To turn toward it at a limited speed, take the shortest turn with `angle_diff(current, target)`, which goes the short way round, and clamp it to the speed times `win.dt`. `Vec2.from_angle(a)` turns an angle back into a direction.

```snail lib=game
use game

fn main()
    var win = window("Turret", 640, 360)
    let turret = win.center
    var facing: f32 = 0.0                      # radians, 0 points right
    let turn_speed = radians(180.0)            # half a turn a second
    let target = Vec2(320.0, 40.0)             # straight up from the turret
    while win.frame()
        let want = (target - turret).angle
        let turn = clamp(angle_diff(facing, want), -turn_speed * win.dt, turn_speed * win.dt)
        facing = wrap_angle(facing + turn)
        win.line(turret, turret + Vec2.from_angle(facing) * 60.0, rgb(250, 200, 60))
        win.circle(target, 6.0, rgb(240, 90, 80))
    print("wants {degrees((target - turret).angle):.0} degrees")
    print("angle_diff(170, -170) = {degrees(angle_diff(radians(170.0), radians(-170.0))):.0}")
    print("wrap_angle(370) = {degrees(wrap_angle(radians(370.0))):.0}")
```

- y points down on the screen, so up is -90 degrees.
- `angle_diff` keeps a turret from spinning the long way round when the target crosses behind it: from 170 to -170 degrees is a turn of 20, not 340.
- `win.sprite(img, pos, angle: facing)` draws a picture rotated to the same angle; `move_toward(x, target, step)` does for any number what the clamp does here.

## Type text into a game
id: game-text-input
ask: type text in a game | enter your name | text box in a game | keyboard text input | high score name entry | read typed characters | text field | backspace in a game
tags: game, text, typed_text, input, SDL_StartTextInput, backspace, tapped, name, keyboard
see: game-input, draw-text, key-modifiers, save-high-score
level: intermediate

`win.input.typed_text()` gives the text typed since the last frame, already in the right case and layout. Turn text input on once with `SDL_StartTextInput(win.sdl)`, append what arrives, and remove the last letter when `win.input.tapped(Backspace)`, which repeats while the key is held.

```snail lib=game
use game

fn main()
    var win = window("Your name", 640, 360)
    SDL_StartTextInput(win.sdl)                # letters now arrive as text
    var name: [..]u8
    defer name.free()
    while win.frame()
        name += win.input.typed_text()
        if win.input.tapped(Backspace) and name.len > 0
            name.pop()
        if win.pressed(Enter) and name.len > 0: break
        win.text_centered(140.0, "Name your snail:")
        win.text_centered(180.0, "{str(name)}_", rgb(250, 200, 60))
    print("typed {name.len} letters")
```

- The built-in font draws ASCII letters only; text with other letters needs lib/engine's TrueType text.
- `SDL_StopTextInput(win.sdl)` turns it off again, so W A S D stop arriving as letters during play.

## Drag, double-click and scroll with the mouse
id: mouse-drag
ask: drag with the mouse | drag and drop | double click | mouse wheel | scroll wheel | mouse movement | mouse delta | right click | click and drag | how far did the mouse move
tags: game, mouse, drag, doubled, clicked, wheel, dx, dy, moved, down, pressed, released, MouseLeft, MouseRight
see: game-input, game-camera, key-modifiers
level: intermediate

`win.input.mouse` tells everything about the mouse this frame: `down(MouseLeft)` while held, `pressed` and `released` on the frame it changes, `clicked` for a press and release that hardly moved, `doubled` for a double click, `dx` and `dy` for how far it moved, and `wheel` for scroll turns.

```snail lib=game
use game

fn main()
    var win = window("Drag the shell", 640, 360)
    var shell = win.center
    var dragging = false
    var size: f32 = 30.0
    while win.frame()
        let m = &win.input.mouse
        if m.pressed(MouseLeft) and win.mouse_world.distance(shell) < size: dragging = true
        if m.released(MouseLeft): dragging = false
        if dragging: shell += Vec2(m.dx, m.dy) / win.zoom      # follows the mouse
        if m.doubled(MouseLeft): shell = win.center             # double click: back home
        size = clamp(size + m.wheel * 4.0, 10.0, 80.0)          # the wheel resizes it
        win.circle(shell, size, dragging ? rgb(250, 200, 60) : rgb(200, 150, 50))
    print("shell at {shell}, size {size}")
```

- A drag is a press, movement while `down`, and a release; `clicked` is false after one, since the mouse moved too far between.
- `dx` and `dy` are in screen pixels; divide by `win.zoom` to move things in the world under a zoomed [camera](#game-camera).

## Keyboard shortcuts and held keys
id: key-modifiers
ask: keyboard shortcut | ctrl+s in a game | shift click | alt key | key repeat | modifier keys | hold a key to repeat | ctrl z undo | how many keys are held
tags: game, input, ctrl, shift, alt, tapped, held_count, pressed, down, Key, shortcut, repeat
see: game-input, game-text-input, mouse-drag
level: intermediate

`win.input.ctrl()`, `shift()` and `alt()` say whether either key of that kind is held, so a shortcut is `ctrl() and pressed(S)`. `tapped(key)` is true when the key goes down and again at the keyboard's repeat rate while it stays down, the way text editors move a cursor.

```snail lib=game
use game

fn main()
    var win = window("Shortcuts", 640, 360)
    var saves = 0
    var cursor = 0
    while win.frame()
        let keys = &win.input
        if keys.ctrl() and keys.pressed(S): saves += 1          # Ctrl+S, once per press
        if keys.tapped(Right): cursor += 1                      # repeats while held
        if keys.tapped(Left) and cursor > 0: cursor -= 1
        let step: f32 = keys.shift() ? 10.0 : 1.0               # Shift for big steps
        win.text(16.0, 16.0, "cursor {cursor}, saves {saves}, step {step}, keys held {keys.held_count()}")
    print("cursor {cursor}, saves {saves}")
```

> note: `pressed` is once per press and never repeats; `tapped` repeats; `down` is true on every frame while held.

## Set the window title and show the frame rate
id: window-title-fps
ask: window title | change the window title | show fps | frames per second | frame rate counter | how long has the game run | frame count | fps counter
tags: game, window, set_title, fps, frames, time, dt, title
see: game-window, draw-text, measure-time
level: intermediate

`win.set_title(text)` changes the title bar, `win.fps` is the frame rate, smoothed, `win.frames` counts the frames shown and `win.time` the seconds since the window opened.

```snail lib=game
use game

fn main()
    var win = window("Snail race", 640, 360)
    var score = 0
    while win.frame()
        score += 1
        if win.frames % 10 == 0: win.set_title("Snail race: {score} points")
        win.text(16.0, 16.0, "{win.fps:.0} fps")
    print("{win.frames} frames, ran {win.time >= 0.0 ? "some" : "no"} time, score {score}")
```

The title is copied when set, so an interpolated string is fine; changing it every frame costs a call into the system, so change it when it changes.

## Save a screenshot
id: save-screenshot
ask: save a screenshot | take a screenshot | save the screen to a file | capture the window | save frame as png | screen capture | export an image of the game
tags: game, screenshot, save_frame, png, image, capture, window, F12
see: game-window, headless-game, hot-reload
level: intermediate

`win.save_frame("shot.png")` saves the next frame the window shows to a PNG file. Call it once, such as when a key is pressed.

```snail lib=game,base
use game
use base/sys

fn main()
    var win = window("Photo", 320, 180)
    while win.frame()
        win.circle(win.center, 40.0, rgb(250, 200, 60))
        if win.pressed(F12) or win.frames == 10: win.save_frame("shot.png")   # frame 10: a stand-in for F12
    print("saved: {file_exists("shot.png")}")
    delete_file("shot.png")
```

A running hot session takes one from another terminal with `snailc hot shot` (see [Change a running program](#hot-reload)), and lib/engine's `App` saves one on F12.

## Save and load a high score
id: save-high-score
ask: save the high score | save game progress | load a save file | where to put save files | persist data in a game | save settings for my game | app data folder | game save folder
tags: game, save, load, high score, local_data_dir, write_text, read_file, parse_int, file, base, sys, pack
see: program-folders, write-file, read-file, binary-pack, save-versions
level: intermediate

Write the score as text with `write_text` and read it back with `read_file` and `parse_int`. Keep save files in the player's data folder: `local_data_dir()` from `base/sys` is `%LOCALAPPDATA%` on Windows and `~/.cache` on Linux, and `combine` from `base/paths` joins a folder of your own onto it.

```snail lib=base
use base/sys
use base/paths

fn load_best(path: str) -> int
    let data = read_file(path) or return 0          # no file yet: no best score
    return parse_int(str(data)) as int

fn save_best(path: str, best: int)
    write_text(path, "{best}\n")

fn main()
    let path = combine(temp_dir(), "snail-dash-best.txt")   # a real game: combine(local_data_dir(), "SnailDash")
    delete_file(path)
    print("best before any game: {load_best(path)}")
    for score in [120, 340, 90]
        if score > load_best(path): save_best(path, score)
    print("best after three games: {load_best(path)}")
    delete_file(path)
```

- For more than a number, put the save in a struct and write it with [`to_pack`](#binary-pack), which reads old saves after the struct grows a field.
- Make the folder first with `make_dir`; write to a new file and rename it over the old one, so a crash while saving never leaves half a save.

## Move along a curve
id: curves
ask: bezier curve | catmull rom | smooth path | move along a path | curve through points | spline | enemy path | camera rail | interpolate between points
tags: math, curve, bezier, quadratic_bezier, cubic_bezier, catmull_rom, catmull_rom2, spline, path, lerp, Vec2
see: vec2-math, smooth-motion, game-window
level: intermediate

`quadratic_bezier(a, b, c, t)` and `cubic_bezier(a, b, c, d, t)` from lib/math give the point at `t`, from 0 to 1, of a curve pulled toward its middle points. `catmull_rom2(a, b, c, d, t)` passes through `b` and `c`, so a path through many points uses it on each four in a row.

```snail lib=math
use math

fn main()
    let a = Vec2(0.0, 0.0)
    let b = Vec2(50.0, 100.0)
    let c = Vec2(100.0, 0.0)
    for i in 0..5
        let t = i as f32 / 4.0
        let p = quadratic_bezier(a, b, c, t)
        print("t {t:.2}: ({p.x:.1}, {p.y:.1})")
    let path = [Vec2(0.0, 0.0), Vec2(10.0, 0.0), Vec2(20.0, 10.0), Vec2(30.0, 10.0)]
    let mid = catmull_rom2(path[0], path[1], path[2], path[3], 0.5)
    print("halfway from path[1] to path[2]: ({mid.x:.2}, {mid.y:.2})")
```

To move at a steady speed, advance `t` by `speed * win.dt / length` each frame, with the curve's length measured once by adding up short steps.

## Vectors, rotations and matrices in 3D
id: vec3-quat-mat4
ask: 3d vector | vec3 | quaternion | rotate in 3d | matrix math | look at matrix | perspective matrix | slerp | euler angles | cross product | 3d math
tags: math, Vec3, Quat, Mat4, axis_angle, euler, slerp, look_rotation, trs, look_at, perspective, transform_point, cross, dot, 3d
see: vec2-math, engine-3d, aim-and-turn
level: advanced

`Vec3` works like `Vec2`, with `cross` too. A `Quat` is a rotation: `Quat.axis_angle(axis, angle)`, `Quat.euler(yaw, pitch, roll)`, `q * v` turns a vector, and `a.slerp(b, t)` blends two rotations. `Mat4.trs(position, rotation, scale)` places a thing in the world, and `transform_point` applies it.

```snail lib=math
use math

fn main()
    let up = Vec3(0.0, 1.0, 0.0)
    let right = Vec3(1.0, 0.0, 0.0)
    print("cross: {right.cross(up)}")

    let quarter = Quat.axis_angle(up, radians(90.0))       # a quarter turn about y
    let turned = quarter * right
    print("right turned: ({turned.x:.2}, {turned.y:.2}, {turned.z:.2})")
    let half = Quat.identity().slerp(quarter, 0.5)
    let h = half * right
    print("halfway: ({h.x:.3}, {h.y:.3}, {h.z:.3})")

    let place = Mat4.trs(Vec3(10.0, 0.0, 0.0), quarter, Vec3(2.0, 2.0, 2.0))
    let p = place.transform_point(right)
    print("placed: ({p.x:.2}, {p.y:.2}, {p.z:.2})")
```

- lib/engine's renderer and `game/scene3d` take these types: a `Mat4.look_at(eye, target, up)` view and a `Mat4.perspective(fov, aspect, near, far)` projection make a camera.
- `Vec2d` and friends hold `f64` for worlds too large for `f32` precision; `single()` turns one into a `Vec2`.

## Shake the screen
id: screen-shake
ask: screen shake | camera shake | shake effect | hit effect | juice | impact shake | shake the camera when hit
tags: game, camera, shake, Rng, trauma, damp, effect, juice
see: game-camera, seeded-random, smooth-motion
level: intermediate

Keep a `shake` amount that a hit sets and that fades every frame, and move the camera by a random offset that size: `win.camera` is the world point at the top-left of the screen, so adding to it moves everything drawn in the world, while `win.text` stays put.

```snail lib=game
use game

fn main()
    var win = window("Bonk", 640, 360)
    var rng = Rng.seeded(7)
    var shake: f32 = 0.0
    var biggest: f32 = 0.0
    let home = Vec2(0.0, 0.0)
    while win.frame()
        if win.pressed(Space) or win.frames == 3: shake = 1.0     # frame 3: a stand-in hit
        shake = max(shake - 2.0 * win.dt, 0.0)                    # gone in half a second
        let strength = shake * shake * 12.0                       # squared: a sharp start, a soft end
        let offset = Vec2(rng.range(-1.0, 1.0), rng.range(-1.0, 1.0)) * strength
        win.camera = home + offset
        biggest = max(biggest, strength)
        win.square(Vec2(320.0, 180.0), 60.0, rgb(250, 200, 60))
        win.text(16.0, 16.0, "Space to bonk")                    # on the screen: does not shake
    print("shook {biggest > 0.0 ? "yes" : "no"}, settled: {shake == 0.0 or shake < 1.0}")
```

A camera that also follows the player sets `win.look_at(player)` first, then adds the offset. Squaring the amount makes small bumps barely move the screen and big hits jolt it.

## Read a gamepad's triggers and check it is plugged in
id: gamepad-triggers
ask: gamepad triggers | controller triggers | analog trigger | is a controller connected | gamepad plugged in | xbox controller | playstation controller | right trigger | rumble | pad axis
tags: game, gamepad, pad, controller, trigger, axis, connected, PadAxis, LeftTrigger, RightTrigger, pad_axis, stick
see: game-input, key-modifiers
level: intermediate

`win.input.pad_axis(RightTrigger)` gives how far the right trigger is pulled, from 0 to 1, and `pad_axis(LeftX)` a stick from -1 to 1. `win.input.pad.connected()` says whether a gamepad is plugged in at all.

```snail lib=game
use game

fn main()
    var win = window("Throttle", 640, 360)
    var speed: f32 = 0.0
    var had_pad = false
    while win.frame()
        if win.input.pad.connected(): had_pad = true
        let gas = win.input.pad_axis(RightTrigger)            # 0 when nothing is pulled
        let brake = win.input.pad_axis(LeftTrigger)
        speed = clamp(speed + (gas - brake) * 300.0 * win.dt, 0.0, 400.0)
        win.text(16.0, 16.0, had_pad ? "speed {speed:.0}" : "plug in a gamepad, or use the keys")
    print("a gamepad was {had_pad ? "" : "not "}connected; speed {speed:.0}")
```

The axes are `LeftX`, `LeftY`, `RightX`, `RightY`, `LeftTrigger` and `RightTrigger`. A game that also takes the keyboard reads `win.move`, which already combines the keys, the d-pad and the left stick (see [Read the keyboard, mouse and gamepad](#game-input)).

## Pick things in 3D with a ray from the mouse
id: mouse-ray
ask: mouse picking 3d | ray from the mouse | click on a 3d object | screen to world 3d | raycast | ray plane intersection | ray sphere | where did the mouse click on the ground
tags: math, Ray, from_screen, ray_plane, ray_sphere, ray_aabb, Plane, Mat4, picking, raycast, 3d
see: vec3-quat-mat4, engine-3d, collision-tests
level: advanced

`Ray.from_screen(view_projection, mouse, screen_size)` from lib/math turns a point on the screen into a ray into the world. `ray_plane(ray, plane)` and `ray_sphere(ray, center, radius)` give how far along the ray it hits, or -1 for a miss, and `ray.at(t)` is the point there.

```snail lib=math
use math

fn main()
    let size = Vec2(1280.0, 720.0)
    let view = Mat4.look_at(Vec3(0.0, 10.0, 10.0), Vec3(0.0, 0.0, 0.0), Vec3(0.0, 1.0, 0.0))
    let projection = Mat4.perspective(radians(60.0), size.x / size.y, 0.1, 100.0)
    let mouse = size / 2.0                                  # the middle of the screen
    let ray = Ray.from_screen(projection * view, mouse, size)

    let ground = Plane.through(Vec3(0.0, 0.0, 0.0), Vec3(0.0, 1.0, 0.0))
    let t = ray_plane(ray, ground)
    let hit = ray.at(t)
    print("the click lands on the ground at ({hit.x:.2}, {hit.y:.2}, {hit.z:.2})")
    print("hits a ball at the origin: {ray_sphere(ray, Vec3(0.0, 0.0, 0.0), 1.0) >= 0.0}")
    print("hits a ball off to the side: {ray_sphere(ray, Vec3(8.0, 0.0, 0.0), 1.0) >= 0.0}")
```

lib/engine's `Camera.ray_through(x, y, width, height)` gives the same ray from its own camera, and `ray_aabb` and `ray_triangle` test boxes and triangles.

## Synthesize tones and noise with lib/engine
id: engine-sound
ask: synthesize a sound | sound without a wav file | generate a tone | synth | play a tone | noise burst | procedural audio | retro beeps | 3d positional audio | engine audio | Sound.tone
tags: engine, audio, Sound, tone, noise, fm, mixer, play, start_audio, App, 3d sound, place
see: play-sound, engine-3d, engine-text
level: advanced

lib/engine's mixer makes sounds from nothing: `Sound.tone(seconds, hertz)` is a pure note, `Sound.noise(seconds)` a burst for hits and wind, and `Sound.fm(seconds, hertz)` a brighter, bell-like note. `app.start_audio(seed)` starts the mixer and `app.mixer.play(sound)` plays one.

```snail lib=engine args="--frames 30 --hidden"
use engine

fn main()
    var app: App
    app.open("Snail sounds", 640, 360)
    app.start_audio(1)
    var played = 0
    var frames = 0
    while app.frame()
        frames += 1
        if app.input.pressed(Space) or frames == 5                   # frame 5: a stand-in key
            app.mixer.play(Sound.tone(0.3, 440.0))                   # an A, for 0.3 s
            played += 1
        if app.input.pressed(B) or frames == 10
            var bonk = Sound.noise(0.15)
            bonk.gain = 0.5
            bonk.lowpass = 800.0                                     # duller, like a thud
            app.mixer.play(bonk)
            played += 1
    app.close()
    print("{played} sounds played")
```

- A `Sound` is a struct: set `gain`, `pan`, `lowpass`, `attack` and `release` before playing it. `s.place(where)` puts it in the 3D world, heard from the listener.
- `Sound.clip(&buffer)` plays a decoded WAV, Ogg or MP3 file, and music decks stream long Ogg or MP3 tracks with loops and crossfades.
- `--frames 30 --hidden` runs an `App` for 30 frames in a hidden window, as here; lib/game's own window plays WAV files with [`win.sound`](#play-sound).

## Draw TrueType text with lib/engine
id: engine-text
ask: truetype font | custom font | load a ttf font | unicode text in a game | accented letters in a game | nicer text | font size | ui text | game ui | hud text
tags: engine, ui, UiCanvas, open_font, text, UiTextStyle, font, ttf, truetype, unicode, embed, hud
see: draw-text, engine-sound, engine-3d, embed-file
level: advanced

lib/game's built-in font is 8 by 8 pixels and ASCII only. lib/engine's `UiCanvas` draws TrueType fonts at any size, with any letters the font has: `ui.open_font(embed("font.ttf"))` loads one built into the program, and `ui.text(x, y, text, UiTextStyle(...))` draws it.

```snail lib=engine args="--frames 30 --hidden"
use engine

fn main()
    var app: App
    app.open("Garden sign", 960, 540)
    var renderer: Renderer
    renderer.init(&app.gpu)
    var ui: UiCanvas
    ui.init()
    var ui_gpu: UiRenderer
    ui_gpu.init(&app.gpu, &ui, CaptureFormat)
    renderer.ui = &ui_gpu
    let face = ui.open_font(embed("engine/assets/fonts/ZenKakuGothicNew-Latin.ttf"))
    var camera: Camera
    camera.init()
    var frames = 0
    while app.frame()
        frames += 1
        ui_begin(&ui, &app, &app.input)
        let style = UiTextStyle(face: face, size: 32.0, color: rgb(240, 240, 240))
        ui.text(24.0, 24.0, "Café des escargots: crêpes, naïve snails", style)
        ui_end(&ui, &app)
        var frame = app.gpu.begin_frame()
        renderer.finish(&frame, &camera)
    app.gpu.wait()
    ui_gpu.release()
    renderer.release()
    app.close()
    print("drew the sign for {frames} frames")
```

The font here is one that comes with lib/engine; `embed("assets/font.ttf")` loads one of your own from beside the program. The UI also lays boxes out in rows and columns, and draws rounded boxes, shadows, gradients and health bars.

## Step a game at a fixed rate
id: fixed-timestep
ask: fixed timestep | fixed time step | physics at 60 hz | frame rate independent physics | deterministic simulation | interpolate rendering | slow motion | pause the simulation | game loop with fixed update
tags: engine, Clock, step, step_dt, alpha, fixed, timestep, physics, interpolate, slow motion, pause, App
see: game-window, smooth-motion, engine-sound, game-states
level: advanced

lib/engine's `app.clock` runs the simulation in equal steps, 60 a second, however long frames take: `while app.clock.step()` runs as many steps as the time since the last frame covers, each `app.clock.step_dt` seconds long. Draw between the last two steps with `app.clock.alpha`, so motion stays smooth on a 144 Hz screen.

```snail lib=engine args="--frames 30 --hidden"
use engine

fn main()
    var app: App
    app.open("Fixed steps", 640, 360)
    var x: f64 = 0.0
    var before: f64 = 0.0
    var steps = 0
    var drawn: f64 = 0.0
    while app.frame()
        while app.clock.step()                       # 0, 1 or more steps this frame
            before = x
            x += 120.0 * app.clock.step_dt           # the same distance every step
            steps += 1
        drawn = before + (x - before) * app.clock.alpha     # between the last two steps
        if app.input.pressed(P): app.clock.toggle_pause()
        sleep_ms(10)            # stands in for drawing: a hidden window does not wait for the screen
    app.close()
    print("steps of {app.clock.step_dt * 1000.0:.2} ms; ran some: {steps > 0}")
    print("drawn position within one step of the simulation: {x - drawn <= 120.0 * app.clock.step_dt + 0.001}")
```

- The same inputs give the same game on every computer, which replays, networked games and tests rely on.
- `toggle_pause()`, `step_once()` (one step while paused) and `toggle_slow_motion()` are there for debugging; `scale` sets the speed.
- lib/game's `win.dt` is the plain alternative: one update per frame, multiplied by the frame's length (see [Open a window](#game-window)).

## Orbit or fly the camera in 3D
id: camera-controls
ask: orbit camera | fly camera | free camera | rotate the camera around an object | mouse look | first person camera | camera controller | editor camera | wasd camera 3d
tags: engine, camera, Camera, OrbitControl, FlyControl, orbit, fly, look_at, mouse, 3d, view
see: engine-3d, vec3-quat-mat4, mouse-ray, game-camera
level: advanced

lib/engine has two ready camera controls. `OrbitControl` circles a point: dragging turns around it and the wheel moves closer or further. `FlyControl` moves freely, steered by the mouse, with W A S D. Each frame, `control.update(&camera, &app.input)` moves the `Camera`.

```snail lib=engine args="--frames 30 --hidden"
use engine

fn main()
    var app: App
    app.open("Look around", 960, 540)
    var camera: Camera
    camera.init()
    var orbit: OrbitControl
    orbit.init(Vec3(0.0, 0.0, 0.0), 10.0)           # around the origin, 10 away
    var flying = false
    var fly: FlyControl
    while app.frame()
        if app.input.pressed(Tab)                     # Tab switches between the two
            flying = not flying
            if flying: fly.init(&camera)
        if flying: fly.update(&camera, &app.input, app.clock.dt as f32)
        else: orbit.update(&camera, &app.input)
    app.close()
    let p = camera.position
    print("camera {(p - orbit.target).length:.1} from the target, looking at it: {camera.forward().dot((orbit.target - p).normalized()) > 0.99}")
```

`camera.view()` and `camera.projection(aspect)` give the matrices to draw with, `camera.ray_through(x, y, w, h)` [a ray from the mouse](#mouse-ray), and `camera.screen_point(p, w, h)` where a world point lands on the screen.

## Skip what the camera cannot see
id: frustum-culling
ask: frustum culling | is this on screen in 3d | cull objects | visible objects | bounding box | aabb | bounding sphere | camera frustum | draw only what is visible
tags: math, Frustum, Aabb, sees_sphere, sees_box, culling, bounds, camera, 3d, Mat4
see: vec3-quat-mat4, camera-controls, mouse-ray, spatial-grid
level: advanced

A `Frustum` set from the camera's view-projection matrix says whether a sphere or a box can be seen: `frustum.sees_sphere(center, radius)` and `frustum.sees_box(aabb)`. Skipping what it cannot see saves drawing it.

```snail lib=math
use math

fn main()
    let view = Mat4.look_at(Vec3(0.0, 0.0, 10.0), Vec3(0.0, 0.0, 0.0), Vec3(0.0, 1.0, 0.0))
    let projection = Mat4.perspective(radians(60.0), 16.0 / 9.0, 0.1, 100.0)
    var frustum: Frustum
    frustum.set(projection * view)
    print("ahead: {frustum.sees_sphere(Vec3(0.0, 0.0, 0.0), 1.0)}")
    print("behind the camera: {frustum.sees_sphere(Vec3(0.0, 0.0, 20.0), 1.0)}")
    print("far off to the side: {frustum.sees_sphere(Vec3(50.0, 0.0, 0.0), 1.0)}")
    let crate = Aabb.around(Vec3(2.0, 0.0, 0.0), Vec3(0.5, 0.5, 0.5))
    print("the crate: {frustum.sees_box(crate)}, holds its center: {crate.contains(crate.center())}")
```

An `Aabb` turned with its object, `box.transformed(model)`, still bounds it; `grow(p)` and `union(o)` build one around many points or boxes.
