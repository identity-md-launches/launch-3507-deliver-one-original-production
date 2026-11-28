# Vendored: wasm-media-encoders 0.7.0

- Source: npm package `wasm-media-encoders@0.7.0` (https://github.com/arseneyr/wasm-media-encoders), file
  `dist/es/index.mjs`, which embeds the Ogg Vorbis and MP3 encoders as base64 WebAssembly.
  Copied unchanged except for one edit: the three `@swc/helpers` imports at the top now point to `./swc-helpers.mjs`,
  a tiny local re-implementation (`_define_property`, `_object_spread`, `_object_spread_props`, behaviour of
  @swc/helpers, MIT, (c) the swc project). This keeps the build free of npm installs.
- Upstream `LICENSE` (MIT, (c) 2020-2024 arseneyr), `package.json` and `README.md` are kept beside it.
- Embedded libraries:
  - **libogg** and **libvorbis**, (c) Xiph.Org Foundation, BSD-3-Clause
    (https://gitlab.xiph.org/xiph/vorbis/-/blob/master/COPYING). Used to produce `pepe-run-loop.ogg`.
  - **LAME** (MP3), LGPL-2.0-or-later (https://lame.sourceforge.io). Present in the upstream bundle, NOT used by this project.
- Only `createOggEncoder` is called, from `src/music/run-score.mjs`.
