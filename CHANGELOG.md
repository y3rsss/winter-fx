# Changelog

## 0.2.0 (2026-12-01)

- `snow()` takes `shape: "crystal"`, which draws the flakes as thin six-armed crystals and small clumps that sway and turn as they fall. Dots stay the default.
- `snow()` takes `size`, from above 0 up to 3, which makes the flakes smaller or bigger. The default is `1`.
- `snow()` is 2.5 kB minified and compressed, up from 1.6 kB, with either shape.
- `garland()` and `frost()` keep their look on pages whose CSS sets a stroke on every `svg`. Before, the bulbs got outlines and the lines could turn dashed or faded.

## 0.1.0 (2026-11-24)

First release, with three effects:

- `snow()`: snowflakes falling over the page, in three depth layers.
- `garland()`: a string of twinkling lights across the top of the page.
- `frost()`: ice crystals that grow in from the edges of the screen.

Each effect returns a function that removes it, checks its settings when called, and follows the visitor's reduced motion setting.
