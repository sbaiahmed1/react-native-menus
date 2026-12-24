# React Native Menus example

Try the menus in a browser or an [Expo](https://docs.expo.dev/) development build.

- **[Inbox filters](src/AdvancedMenu.tsx)** — Select Pinned and Unread together, then open Labels → Priority. Change the alignment or switch between tooltip and dialog on Android.
- **[Single selection](src/App.tsx)** — Change the sort order, priority, or menu theme. The Open and Close controls call the theme menu’s ref methods.
- **[Message actions](src/App.tsx)** — Hold the trigger, choose an action, and watch the event counters. Turn off Long press to compare tap behavior. Actions only update the demo.

> **This app cannot run in Expo Go.** `react-native-menus` ships custom Fabric native code, so it
> needs a development build. The commands below produce one.

## Running

From the **repository root** (the example is a Yarn workspace):

```sh
yarn                  # install dependencies
yarn example web      # open the browser demo
yarn example ios      # build and run on an iOS simulator
yarn example android  # build and run on an Android emulator
```

Expo generates the native project on the first build for each platform.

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


## Web tests

From the repository root, run `yarn playwright install chromium` once, then `yarn test:web`. The suite exports the Expo app, serves it locally with Python 3 and tests keyboard, mouse and touch input.
