# react-native-menus example

An [Expo](https://docs.expo.dev/) app that exercises every `MenuView` feature: theming, SF
Symbols, subtitles, destructive items, the Android tooltip/dialog display modes, and the
imperative `open()` / `close()` ref methods.

> **This app cannot run in Expo Go.** `react-native-menus` ships custom Fabric native code, so it
> needs a development build. The commands below produce one.

## Running

From the **repository root** (the example is a Yarn workspace):

```sh
yarn                  # install dependencies
yarn example ios      # build and run on an iOS simulator
yarn example android  # build and run on an Android emulator
```

Each of those runs `expo prebuild` first, so the native projects are generated for you.

To start only the dev server against an already-installed build:

```sh
yarn example start
```

## Continuous native generation

`example/ios` and `example/android` are **not** checked into git. They are generated from
`example/app.json` by [`expo prebuild`](https://docs.expo.dev/workflow/prebuild/) and are safe to
delete at any time.

Edit native configuration through `example/app.json` (or an Expo config plugin) rather than by
hand-editing the generated projects — `expo prebuild --clean` will overwrite manual changes.

To regenerate them from scratch:

```sh
yarn example prebuild
```

## Using the local library

`example/react-native.config.js` points `react-native-menus` at the repository root, so the
example always builds against the library source in `../src`, `../ios` and `../android` — no
publishing or linking step required. Metro is configured for the monorepo in
`example/metro.config.js`.

## Menu interaction test

Start with a freshly loaded development build, dismiss the Expo developer overlay
and leave the first card at its defaults. The counters should both read zero.
With Argent installed, run the following from the repository root, replacing
`DEVICE_ID` with the simulator UDID or emulator serial.

```sh
argent run e2e-execute --name menu-interactions --project_root "$PWD" --device DEVICE_ID --prerequisiteAcknowledged
```

The test checks that a short tap does nothing, a long press opens the menu,
disabled Paste leaves the menu open, and selecting Copy produces one open and
one close. Reload the app before repeating it.

To check dismissal manually, open the menu again and tap outside. Both counters
should increase by one and the selection should stay on Copy. On Android,
enable Tooltip to try the native popup and use Back to dismiss it. In both
display modes, check for a separator above Remove.
