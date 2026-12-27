# React Native Menus example

Try the menus in a browser or an [Expo](https://docs.expo.dev/) development build.

- **Image icons** — **Assign to** and **Directory** display bundled avatars in menu rows and search results. The images are decorative. Check that the name and email appear once in the accessibility label.
- **[Remote search](../README.md#remote-search)** — Open **Directory**, choose **Search directory** and type **ervin**. The first request starts after two characters. Clear the query, try a different name and select a result.
- **[Advanced local search](../README.md#advanced-local-search)** — In **Move to**, choose **Search folders**. Enter **resumes** to match the subtitle under Hiring or **minutes** to find Meeting Notes by keyword.
- **[Inbox filters](src/AdvancedMenu.tsx)** — Select Pinned and Unread together. Under Sort, switch from Date to Name and select Name again. Only Name should be checked. Go back and tap Done. Reopen to verify both filters and the sort order persisted.
- **[Inline sections](../README.md#inline-sections)** — In Inbox filters, open Labels and select Urgent or Low directly under Priority. On web and Android, press Down from Personal to skip disabled Shared and the Priority heading. Try both tooltip and dialog on Android.
- **[Tap to read, hold for actions](src/Inbox.tsx)** — Tap Maya’s message to read it. Hold it to preview Weekend plans, then select Reply. The counters should show one read, one menu and one action. Hold Sam’s message and dismiss the menu to check that the read count stays at one. On Android, Maya’s row opens a dialog and Sam’s opens a tooltip.
- **[Async menu items](../README.md#async-menu-items)** — Open **Assign to** with an internet connection to fetch people from [JSONPlaceholder](https://jsonplaceholder.typicode.com/users). Select Leanne Graham and reopen to check the selection. Choose **Search people**, type **ervin** and select Ervin Howell. To test a failure, open the menu offline, reconnect and tap **Retry** (reopen on iOS before 16).
- **[Single selection](src/App.tsx)** — Change the sort order, priority, or menu theme. The Open and Close controls call the theme menu’s ref methods.
- **[Keyboard typeahead](../README.md#keyboard-typeahead)** — Open **Move to** under **Long menus** on web or Android with a keyboard. Type **mar** to scroll to Marketing while Accounting stays selected. Press Enter to select Marketing. Reopen and press **m** repeatedly to cycle past the disabled Market Research folder.
- **[Touch search](../README.md#touch-search)** — Open **Move to** and tap **Search folders**. Enter **market** to see a disabled Market Research alongside Marketing. Clear the query, type **notes** and tap Meeting Notes. Reopen search and cancel to check that the choice persists.
- **Large menus** — Turn on **Use 1,000 folders**. Open **Move to**, tap **Search folders** and type **folder 999** to reach the last item. Switching lists resets the selection to the first folder.
- **[Message actions](src/App.tsx)** — Hold the trigger or tap **Show actions** to open it from React state on supported devices. Choose an action and check that each counter increases once. Turn off Long press to compare tap behavior. Actions only update the demo.

### Screenshots

| Interaction | iOS | Android | Web |
| --- | --- | --- | --- |
| Assign to with avatars | [iOS](../docs/menu-roadmap/ios-avatars.png) | [Android](../docs/menu-roadmap/android-avatars.png) | [Web](../docs/menu-roadmap/web-avatars.png) |
| Directory search for Ervin | [iOS](../docs/menu-roadmap/ios-remote.png) | [Android](../docs/menu-roadmap/android-remote.png) | [Web](../docs/menu-roadmap/web-remote.png) |
| Hold to preview Sam’s message | [iOS](../docs/menu-roadmap/ios-preview.png) | [Android](../docs/menu-roadmap/android-preview.png) | [Web](../docs/menu-roadmap/web-preview.png) |

See the **Assign to** menu after selecting Ervin Howell on [iOS](../docs/async-menu-items/ios.png), [Android](../docs/async-menu-items/android.png) and [web](../docs/async-menu-items/web.png).

See the **market** search results on [iOS](../docs/touch-search/ios.png), [Android](../docs/touch-search/android.png) and [web](../docs/touch-search/web.png).

Watch the [folder picker demo](../docs/menu-interactions/folder-picker.gif) ([1080p MP4](../docs/menu-interactions/folder-picker.mp4)) to compare scrolling and tapping on iOS with keyboard typeahead on Android and web.

Compare the Priority section with Urgent selected on [iOS](../docs/inline-sections/ios.png), [Android dialog](../docs/inline-sections/android-dialog.png), [Android tooltip](../docs/inline-sections/android-tooltip.png) and [web](../docs/inline-sections/web.png).

> **iOS and Android require a development build.** Expo Go does not include the native Fabric component. The web example runs directly in a browser.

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

From the repository root, run `yarn playwright install chromium` once, then `yarn test:web`. The suite exports the Expo app, serves it locally with Python 3 and tests keyboard, mouse and touch input. To use an existing Chrome installation, run `PLAYWRIGHT_CHANNEL=chrome yarn test:web`.
