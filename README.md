<h1 align="center">React Native Menus</h1>

<p align="center">
  <strong>Define your menu once. Keep your own trigger.</strong><br />
  Share actions, pickers, and nested filters across iOS, Android, and web with one typed <code>MenuView</code>.
</p>

<p align="center">
  <strong><a href="https://sbaiahmed1.github.io/react-native-menus/">Website</a> ·
  <a href="https://sbaiahmed1.github.io/react-native-menus/docs/">Docs</a> ·
  <a href="https://sbaiahmed1.github.io/react-native-menus/playground/">Playground</a></strong> ·
  <a href="https://sbaiahmed1.github.io/react-native-menus/llms.txt">LLM docs</a>
</p>

<p align="center">
  <a href="#why-react-native-menus">Why React Native Menus?</a> ·
  <a href="#installation">Install</a> ·
  <a href="#react-native-web">Web setup</a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="#tap-and-hold">Tap and hold</a> ·
  <a href="#inbox-filters">Inbox filters</a> ·
  <a href="#async-menu-items">Async menu items</a> ·
  <a href="#api-reference">API</a> ·
  <a href="#accessibility-and-testing">Accessibility</a> ·
  <a href="example/README.md#running">Example app</a>
</p>

<p align="center">
  <img src="docs/menu-interactions/ios.gif" width="38%" alt="iOS demo selecting Unread alongside Pinned, then changing the sort order from Date to Name" />
  &nbsp;&nbsp;
  <img src="docs/menu-interactions/android.gif" width="37%" alt="Android demo adding Unread, opening the Labels submenu, and selecting Work before tapping Done" />
</p>

<p align="center">
  <strong>iOS</strong> · Filter and sort &nbsp;&nbsp; | &nbsp;&nbsp; <strong>Android</strong> · Choose nested labels<br />
  <a href="example/src/AdvancedMenu.tsx">View filter source</a> ·
  <a href="ios-image.png">iOS screenshot</a> ·
  <a href="android-image.png">Android screenshot</a>
</p>

## Why React Native Menus?

In an inbox, select **Unread** and **Pinned**, then open **Labels** and choose **Work**. One `MenuView` definition and one selection handler cover that flow on iOS, Android, and web.

- **Keep your trigger.** Wrap the button, list row, or toolbar icon you already use. No Expo dependency is required.
- **Define the menu as data.** Map folders, labels, or permissions to typed `MenuItem` objects. Show related choices in a submenu or an inline section.
- **Control selection in React.** Store selected IDs in React. Let people pick several filters before tapping **Done** on iOS 16+, Android, and web.

[Try multi-select](https://sbaiahmed1.github.io/react-native-menus/playground/?preset=filters) · [See the inbox example](https://sbaiahmed1.github.io/react-native-menus/docs/#inbox-filters)

### Which menu library fits your app?

| Library | How you build a menu | When to choose it |
| --- | --- | --- |
| [React Native Menus](https://sbaiahmed1.github.io/react-native-menus/docs/#menuview) (main) | Pass a typed item tree and selected IDs to one `MenuView` on iOS, Android, and web. | You share dynamic filters across mobile and web. Native Expo apps need a development build. |
| [Expo UI](https://docs.expo.dev/versions/latest/sdk/ui/universal/) | Use the universal [Picker](https://docs.expo.dev/versions/latest/sdk/ui/universal/picker/) for single selection, or [SwiftUI Menu](https://docs.expo.dev/versions/latest/sdk/ui/swift-ui/menu/) and [Compose DropdownMenu](https://docs.expo.dev/versions/latest/sdk/ui/jetpack-compose/dropdownmenu/) for platform-specific menus. | You need a picker in Expo Go or want direct access to SwiftUI and Compose controls. |
| [Zeego](https://zeego.dev/components/dropdown-menu) | Compose triggers, items, checkboxes, and submenus in JSX. Zeego uses native menus on iOS and Android and Radix UI on web. | You prefer composable components and want to style the web menu yourself. |
| [@react-native-menu/menu](https://github.com/react-native-menu/menu#readme) | Pass an `actions` array with optional `subactions` to an iOS or Android menu. | You need a mobile-only action menu backed by iOS `UIMenu` or Android `PopupMenu`. |

## Installation

**Latest stable release** · [npm v1.0.0](https://www.npmjs.com/package/react-native-menus/v/1.0.0) · Try nested menus and multi-select in the [playground](https://sbaiahmed1.github.io/react-native-menus/playground/).

```sh
npm install react-native-menus
```

Or run `yarn add react-native-menus`. On iOS and Android the library uses Fabric and includes native code. Rebuild your app after installation. Native Expo projects need a development build because Expo Go does not include this component.

The examples on this branch include unreleased features. See the [migration guide](docs/migration.md) before upgrading an existing app.

| Platform | Setup |
| --- | --- |
| iOS with CocoaPods | Run `cd ios && pod install` from your app root, then rebuild the workspace. |
| iOS with SwiftPM | Run `npx react-native spm update` from your app root, then rebuild the `.xcodeproj`. |
| Android | Rebuild your app. Autolinking handles the native module. |
| Web | Install `react-native-web` and a matching version of `react-dom` for React 18+. In Expo, run `npx expo install react-native-web react-dom`. |

<details>
<summary>Using React Native’s Swift Package Manager integration</summary>

React Native autolinks `ReactNativeMenus` and generates Fabric headers for `MenuView`. The manifest depends on app-generated packages, so adding this repository directly in Xcode won't work. This setup was tested with React Native 0.88.1. See the [SwiftPM screenshots](docs/swiftpm). The Expo example uses CocoaPods.

</details>

### React Native Web

Use the same `react-native-menus` import and props on all three platforms. Expo Web selects the browser entry automatically. For a custom bundler, alias `react-native` to `react-native-web` and enable the `browser` export condition for both client and server builds. The trigger renders on the server. Opening a menu mounts it in a portal inside the nearest open HTML dialog or, otherwise, under the document body.

By default, click the trigger or press Enter, Space, Arrow Up or Arrow Down to open it. With `activationMode="longPress"`, hold for half a second, right-click or press Shift+F10 to open the menu. Adding [`onPrimaryPress`](#tap-and-hold) assigns clicks, Enter and Space to the primary action. Arrow Up and Arrow Down still open the menu.

Use Up, Down, Home and End to navigate, or [type the start of a title](#keyboard-typeahead) to jump to a row. Left and Right move between levels. Escape goes back one level or closes the menu. Tab and outside clicks dismiss it. On touchscreens, tap the submenu heading to return.

Web supports controlled selection, mixed states, nested menus, [inline sections](#inline-sections), `keepOpenOnSelect`, refs, alignment, offsets in CSS pixels and light or dark themes. Row selectors use `data-testid` with `testID` or the item identifier. Callbacks expose the documented `nativeEvent` payload. Native icons, haptics, minimum hit-area expansion and platform-specific sizing and colors are ignored. Size the trigger content for touch use.

To try it locally, run `yarn` and `yarn example web` from the repository root. The [Expo example](example/README.md#running) uses the same [inbox filters](example/src/AdvancedMenu.tsx) on all three platforms. The [website playground](https://sbaiahmed1.github.io/react-native-menus/playground/) renders the package’s web component and generates TypeScript as you edit props.

## Quick start

Wrap your trigger in `MenuView`. Use a stable identifier for each item and store the selected identifier in React state. The same value drives the checkmark and the trigger text.

```tsx
import { useState } from 'react';
import { Text } from 'react-native';
import { MenuView } from 'react-native-menus';

const options = [
  { identifier: 'date', title: 'Date', iosSymbol: 'calendar' },
  { identifier: 'name', title: 'Name', iosSymbol: 'textformat' },
];

export function SortMenu() {
  const [sort, setSort] = useState('date');
  const current = options.find((item) => item.identifier === sort);

  return (
    <MenuView
      accessibilityLabel={`Sort by ${current?.title}`}
      menuItems={options}
      selectedIdentifier={sort}
      onMenuSelect={({ nativeEvent }) => setSort(nativeEvent.identifier)}
    >
      <Text style={{ padding: 16 }}>Sort by {current?.title} ▾</Text>
    </MenuView>
  );
}
```

For one-off actions like **Reply** or **Archive**, omit `selectedIdentifier` and handle the action in `onMenuSelect`.

## Tap and hold

Tap an inbox row to read it. Hold the same row for **Reply** and **Archive**. Set `activationMode="longPress"` and put `onPrimaryPress` on `MenuView` itself. Use ordinary content for the child so the trigger handles both gestures.

```tsx
import { Text } from 'react-native';
import { MenuView } from 'react-native-menus';

export function MessageRow() {
  return (
    <MenuView
      activationMode="longPress"
      preview={{ title: 'Weekend plans', body: 'Meet at the trailhead at 9?' }}
      onPrimaryPress={() => console.log('Read message')}
      menuItems={[
        { identifier: 'reply', title: 'Reply' },
        { identifier: 'archive', title: 'Archive' },
      ]}
      onMenuSelect={({ nativeEvent }) => console.log(nativeEvent.identifier)}
    >
      <Text style={{ padding: 16 }}>Weekend plans</Text>
    </MenuView>
  );
}
```

A short tap runs only `onPrimaryPress`. Holding, choosing an action, dismissing the menu or calling `ref.open()` never runs it. Scrolling before the hold completes cancels the gesture. Omit the callback to ignore short taps in long-press mode. The default `press` mode always uses a tap to open the menu.

The optional `preview` shows a read-only title and body with the actions in `longPress` mode. On iOS, a long press shows the UIKit preview. Opening programmatically with `ref.open()` or `isOpen={true}` shows only the actions. Android and web show the text above the root actions. Right-click and keyboard shortcuts on web include the same preview. Keep the text short since long previews can be truncated.

When testing on iOS, wait for `onMenuClose` before tapping the row again. UIKit can still intercept touches during the dismissal animation.

Rebuild native apps after upgrading to a package that includes `onPrimaryPress`. [Try tap and hold](https://sbaiahmed1.github.io/react-native-menus/playground/?preset=inbox) or [see the scrolling inbox example](example/src/Inbox.tsx).

## Inbox filters

Mix actions, checkboxes and radio buttons in one menu with `MenuItem.role`. **Pinned** and **Unread** toggle independently. Under **Sort**, selecting **Name** replaces **Date**. **Done** closes the menu without changing either setting.

React owns the selection. Store the filters in an array and the sort order in a separate value, then pass both through `selectedIdentifiers`. Only leaves fire `onMenuSelect`.

```tsx
import { useState } from 'react';
import { Text } from 'react-native';
import { MenuView, type MenuItem } from 'react-native-menus';

const filters: MenuItem[] = [
  { identifier: 'pinned', title: 'Pinned', role: 'checkbox' },
  { identifier: 'unread', title: 'Unread', role: 'checkbox' },
  {
    identifier: 'sort',
    title: 'Sort',
    children: [
      { identifier: 'date', title: 'Date', role: 'radio' },
      { identifier: 'name', title: 'Name', role: 'radio' },
    ],
  },
  {
    identifier: 'done',
    title: 'Done',
    role: 'action',
    separatorBefore: true,
    keepOpenOnSelect: false,
  },
];

export function InboxFilters() {
  const [selected, setSelected] = useState(['pinned']);
  const [sortBy, setSortBy] = useState('date');

  return (
    <MenuView
      menuItems={filters}
      selectedIdentifiers={[...selected, sortBy]}
      keepOpenOnSelect
      androidDisplayMode="tooltip"
      menuAlignment="end"
      onMenuSelect={({ nativeEvent: { identifier } }) => {
        if (identifier === 'done') return;
        if (identifier === 'date' || identifier === 'name') {
          setSortBy(identifier);
          return;
        }
        setSelected((ids) =>
          ids.includes(identifier)
            ? ids.filter((id) => id !== identifier)
            : [...ids, identifier]
        );
      }}
    >
      <Text style={{ padding: 16 }}>
        Filter messages ({selected.length}) · Sort by {sortBy}
      </Text>
    </MenuView>
  );
}
```

Try the [interactive menu](https://sbaiahmed1.github.io/react-native-menus/playground/?preset=filters) or open [Inbox filters in the example app](example/src/AdvancedMenu.tsx). Rebuild native apps to pick up the new item field.

| Leaf role | Selection behavior |
| --- | --- |
| `action` | Always a plain command, even when its ID appears in the selection. Ignores `state`. Use `keepOpenOnSelect: false` for a closing action like Done. |
| `checkbox` | Independent of other choices. Supports `on`, `off` and `mixed`. |
| `radio` | At most one explicit radio choice is checked per sibling list. Use separate submenus or inline sections for independent groups. A separator only changes appearance. |

Omitting `role` preserves existing behavior. Submenu parents ignore it. If several sibling radios match, the first with `state: 'on'` wins. Otherwise, the first matching ID in menu order wins. Radio items with `state: 'off'` or `'mixed'` stay unchecked.

Explicit `checkbox` and `radio` roles show distinct controls on web and Android. On web, omitting `role` keeps the checkmark on selected rows and leaves unchecked rows unmarked, even when screen readers announce a single choice as a radio button. iOS uses UIKit checkmarks for both roles, with different accessibility hints.

Keeping a menu open after selection works on web, Android and iOS 16+. On earlier iOS versions, reopen the menu to choose another filter.

On Android, tap the submenu heading to go up one level. System Back goes up a level in a dialog and closes an anchored tooltip. Moving between levels keeps the same menu open.

`start` and `end` follow the layout direction. iOS and Android can shift anchored menus to fit the screen. Android bottom dialogs ignore `menuAlignment`. UIKit controls title colors on iOS, so use `iosSymbol` with `tintColor` to distinguish actions.

If an open Android system tooltip receives updated items or selection, it switches to custom rows and starts at the top. Android’s system popup does not expose its scroll position. For live updates, set an explicit alignment such as `menuAlignment="start"` to use custom rows from the beginning. Mixed and checked state changes then keep the focused row and scroll position.

## Inline sections

Set `displayInline: true` on an item with children to show them under its title in the current menu. In [Inbox filters](example/src/AdvancedMenu.tsx), opening **Labels** reveals **Urgent** and **Low** under **Priority** in one step.

```tsx
import type { MenuItem } from 'react-native-menus';

const labels: MenuItem = {
  identifier: 'labels',
  title: 'Labels',
  children: [
    { identifier: 'work', title: 'Work', role: 'checkbox' },
    {
      identifier: 'priority',
      title: 'Priority',
      displayInline: true,
      separatorBefore: true,
      children: [
        { identifier: 'urgent', title: 'Urgent', role: 'checkbox' },
        { identifier: 'low', title: 'Low', role: 'checkbox' },
      ],
    },
  ],
};
```

Pass `menuItems={[labels]}` to `MenuView`. Keyboard navigation skips the heading. Only leaf items fire `onMenuSelect`, and their selection and dismissal rules stay the same. A disabled section shows a disabled row with its children hidden. An empty `children` array leaves the item selectable.

Submenus remain the default. Use `iosDisplayInline` for an iOS-only section. Either flag enables inline display on iOS. Rebuild native apps after upgrading to use `displayInline`. [Try inline groups in the playground](https://sbaiahmed1.github.io/react-native-menus/playground/?preset=inline).

## Keyboard typeahead

Open the [folder picker](example/src/App.tsx) or the [Typeahead playground](https://sbaiahmed1.github.io/react-native-menus/playground/?preset=typeahead) and type **mar**. Focus moves to **Marketing**, skipping the disabled **Market Research** row. The menu scrolls to the match and keeps the current selection. Press Enter to activate the focused row.

- Matching uses the start of each item's `title` and ignores case. Pause for 700 ms to start a new search.
- Type **meeting n** in the folder picker to find **Meeting Notes**. Space continues a search only if an enabled title matches what you typed plus the space. Otherwise, it activates the focused row.
- Press the same letter repeatedly to cycle through matching rows and wrap to the first one.
- Each submenu has its own search. Inline children participate in the current level. Headings, disabled rows and the Back button are skipped.

Typeahead works automatically on web and with a hardware keyboard in Android dialogs and custom anchored tooltips. Rebuild the Android app to pick up the native change. iOS and simple Android system popups keep their platform keyboard behavior.

## Touch search

For long menus, set `searchable` to add **Search** as the first action on iOS, Android and web. Tap it to open a focused search field. In the [folder picker](example/src/App.tsx), enter **notes** to find **Meeting Notes** anywhere in the list. In the [playground](https://sbaiahmed1.github.io/react-native-menus/playground/?preset=typeahead), enable **Searchable** in any platform preview and try **ket**.

```tsx
<MenuView
  menuItems={folders}
  searchable={{ label: 'Search folders', emptyText: 'No folders found' }}
  selectedIdentifier={folder.identifier}
  onMenuSelect={({ nativeEvent }) => setFolder(nativeEvent)}
>
  <Text>Move to · {folder.title}</Text>
</MenuView>
```

Pass `true` for the default labels or supply a `MenuSearchOptions` object. The defaults are `label` (“Search”), `clearLabel` (“Clear search”), `cancelLabel` (“Cancel”) and `emptyText` (“No results”). The label also names the input.

- Search matches any part of a leaf's title, ignoring case and surrounding query spaces. Nested results show their parent path. Disabled items stay disabled and disabled groups hide their children.
- On web, use Tab to focus a result. Arrow keys move between enabled radio choices in the same group. Press Space or Enter to select the focused choice.
- Selecting a result sends the original identifier and title. Controlled checkmarks and `keepOpenOnSelect` still apply. Opening search sends no selection event. The menu and search share one `onMenuOpen` / `onMenuClose` cycle.
- Cancel, tap outside or call `ref.current?.close()` to dismiss. Reopening starts with an empty query. The results panel uses `themeVariant`, text labels and shared `icon` images. Native menu icons, sizing and haptics apply to the original menu.

If the trigger is inside a React Native `ScrollView` or `FlatList`, set `keyboardShouldPersistTaps="handled"` on the containing list so a single tap selects a result while the keyboard is open.

### Advanced local search

Titles are matched by default. To include subtitles and ignore common accents, pass `searchable={{ includeSubtitles: true, ignoreAccents: true }}`. A search for **resumes** then matches the subtitle **Résumés and interviews**. Add `keywords: ['minutes']` to **Meeting Notes** to match a synonym without displaying it. These options apply to local search, including lists fetched on open. Keyboard typeahead still uses title prefixes.

### Remote search

Set `searchable.onSearch` to query a directory on iOS, Android or web. The [example](example/src/App.tsx) searches JSONPlaceholder. A search-only menu can omit `menuItems`. If supplied, these items appear as suggestions before typing.

```tsx
<MenuView
  searchable={{
    label: 'Search directory',
    minQueryLength: 2,
    debounceMs: 300,
    onSearch: (query, signal) => searchUsers(query, signal),
  }}
  onMenuSelect={({ nativeEvent }) => setPerson(nativeEvent)}
>
  <Text>Directory</Text>
</MenuView>
```

Return a promise of menu items. Forward the signal to `fetch`. The query is trimmed and the defaults are one character and 300 ms. Set the minimum to zero to query on an empty field. A changed query or dismissal cancels pending work. Late responses are ignored. Results keep the server's order, even when titles don't contain the query. Use `promptText`, `loadingText`, `emptyText`, `errorText` and `retryLabel` to customize the messages. Retry repeats the current search.

When you combine `loadMenuItems` with `searchable.onSearch`, the loader supplies suggestions. You can search while suggestions load, if they fail, or if the list is empty. Loading messages and retry actions stay in the menu and never appear as suggestions.

If the directory can change while search is open, pass a stable `searchable.scopeKey` such as an account ID. Changing this string or number clears previous remote results, cancels the pending search and runs the current query against the new directory. Recreating the callback alone keeps the existing results. Update the suggestions separately if they also depend on the directory.

## Async menu items

Pass `loadMenuItems` to fetch the choices when the menu opens on iOS, Android or web. The [example app](example/src/App.tsx) loads people from [JSONPlaceholder](https://jsonplaceholder.typicode.com/users) and keeps the selected person in React state.

```tsx
import { useState } from 'react';
import { Text } from 'react-native';
import { MenuView, type MenuItem, type MenuSelectEvent } from 'react-native-menus';

async function loadPeople(signal: AbortSignal): Promise<MenuItem[]> {
  const response = await fetch('https://jsonplaceholder.typicode.com/users', { signal });
  if (!response.ok) throw new Error('Could not load people');
  const users: { id: number; name: string; email: string }[] = await response.json();
  return users.map(({ id, name, email }) => ({
    identifier: String(id),
    title: name,
    subtitle: email,
    role: 'radio',
  }));
}

export function AssigneePicker() {
  const [person, setPerson] = useState<MenuSelectEvent>();
  return (
    <MenuView
      loadMenuItems={loadPeople}
      asyncOptions={{ loadingText: 'Loading people…', emptyText: 'No people available' }}
      searchable={{ label: 'Search people' }}
      selectedIdentifier={person?.identifier}
      onMenuSelect={({ nativeEvent }) => setPerson(nativeEvent)}
    >
      <Text>{person?.title ?? 'Assign to'}</Text>
    </MenuView>
  );
}
```

- Each open starts a fresh request. The loader takes precedence over `menuItems`. Adding a loader while the menu is open starts a request. Removing it restores the static items.
- Forward the signal to `fetch` so closing, disabling or unmounting the menu, or removing the loader, cancels pending work. Late responses are ignored even if the loader ignores the signal.
- Return a tree of [menu items](#menuitem) with stable identifiers. [Search](#touch-search) filters the loaded choices locally. Opening search or changing a checkmark keeps the current results.
- An empty array shows a disabled message. Throw or reject to show an error. **Retry** loads again in the same menu on iOS 16+, Android and web. On earlier iOS versions, dismiss and reopen to retry. Status messages and retries never fire `onMenuSelect`.

Customize the messages with `asyncOptions` (`MenuAsyncOptions`). The defaults are `loadingText` (“Loading…”), `emptyText` (“No items”), `errorText` (“Could not load items”) and `retryLabel` (“Retry”).

## Platform capabilities

Call `getMenuCapabilities()` from `react-native-menus` to check `supportsProgrammaticOpen`, `supportsKeepOpenOnSelect`, `supportsSubmenus`, `supportsMixedState`, `supportsCustomIcons`, `supportsImageIcons`, `supportsInlineSections`, `supportsKeyboardTypeahead`, `supportsSearch`, `supportsAsyncMenuItems`, `supportsElementSize` and `supportsHapticFeedback`. These flags describe OS support. Hardware, user preferences and the current presentation can still affect behavior.

```tsx
import { useRef } from 'react';
import { Button, Text } from 'react-native';
import { getMenuCapabilities, MenuView, type NativeRef } from 'react-native-menus';

export function Actions() {
  const menu = useRef<NativeRef>(null);
  const { supportsProgrammaticOpen } = getMenuCapabilities();
  return (
    <>
      <MenuView ref={menu} menuItems={[{ identifier: 'copy', title: 'Copy' }]}>
        <Text>Actions</Text>
      </MenuView>
      {supportsProgrammaticOpen && (
        <Button title="Open actions" onPress={() => menu.current?.open()} />
      )}
    </>
  );
}
```

## API reference

### MenuView

| Prop | Behavior |
| --- | --- |
| `children` | React content that serves as the trigger. Put custom layout and styling here. |
| `menuItems` | Readonly array of [menu items](#menuitem). Defaults to `[]`. |
| `loadMenuItems` | Optional `(signal: AbortSignal) => Promise<readonly MenuItem[]>` for [async menu items](#async-menu-items). Runs on open and retry. |
| `asyncOptions` | Optional `MenuAsyncOptions` labels for loading, empty results, errors and retry. |
| `searchable` | Add [touch search](#touch-search) with `true` or a `MenuSearchOptions` object. Defaults to `false`. |
| `preview` | Optional [long-press preview](#tap-and-hold) with a string `title` and `body`. |
| `isOpen` / `onOpenChange` | [Control visibility](#controlled-visibility) with a boolean and an `(open: boolean) => void` callback. Omit `isOpen` for the default behavior. |
| `selectedIdentifier` | String ID of the checked item. |
| `selectedIdentifiers` | Readonly array of checked IDs. Takes precedence over `selectedIdentifier`, even when empty. |
| `keepOpenOnSelect` | Keep the menu open after a selection. Defaults to `false`. |
| `hapticFeedback` | `none` (default) or `selection` for extra feedback on leaf actions. |
| `hapticOnOpen` | Add feedback once on presentation, independent of selection. Defaults to `false`. Platform gestures may already provide their own feedback. |
| `activationMode` | `press` (default) opens the menu on tap. `longPress` opens it on hold. |
| `onPrimaryPress` | Optional `() => void` for short taps in `longPress` mode. Requires an enabled trigger with at least one menu item. |
| `disabled` | Block the primary action and menu opening, including programmatic opening. Defaults to `false`. |
| `title` | Optional menu heading. |
| `iosElementSize` | Preferred UIKit row size on iOS 16+. Choose `auto`, `small`, `medium`, or `large`. |
| `menuOffsetX` / `menuOffsetY` | Shift the anchor right or down by a signed number of points or dp. Screen edges can limit placement. |
| `androidMenuWidth` / `androidMenuMaxHeight` | Positive integer dp. Minimums of 160 and 96 respectively, subject to screen space. |
| `androidMenuCornerRadius` / `androidMenuElevation` | Nonnegative integer dp. Zero removes rounding or elevation. |
| `menuAlignment` | `auto` (default), `start`, `center`, or `end`. Applies to anchored menus. |
| `androidDisplayMode` | `dialog` (default) or `tooltip` for a menu anchored to the trigger. |
| `themeVariant` | `system` (default), `light`, or `dark`. |
| `color` | Native iOS button title color. Style custom trigger text on the child itself. |
| `checkedColor` / `uncheckedColor` | Android selection indicator colors. Defaults are `#007AFF` and `#8E8E93`. |
| `onMenuSelect` | Receives an event with `nativeEvent.identifier` and `nativeEvent.title`. |
| `onMenuOpen` / `onMenuClose` | Callbacks for presentation and dismissal, including dismissal without a selection. |
| `accessibilityLabel` / `menuAccessibilityHint` | Override the trigger's spoken name and activation hint. |
| `enforceMinimumTouchTarget` | Expand the hit area without changing layout. Defaults to `true`. |

### MenuItem

| Field | Behavior |
| --- | --- |
| `identifier` | **Required.** Unique string ID across the entire menu tree. |
| `title` | **Required.** Visible string label. |
| `subtitle` | Secondary text below the title on supported menu rows. |
| `keywords` | Optional readonly string array of additional local search terms. |
| `children` | Nonempty array of items that creates a submenu by default. |
| `role` | Optional [leaf role](#inbox-filters) of `action`, `checkbox` or `radio`. Exported as `MenuItemRole`. |
| `keepOpenOnSelect` | Override the menu's setting for this action. |
| `disabled` | Show the item but prevent selection. |
| `destructive` | Mark an action such as Delete as destructive. |
| `separatorBefore` | Start a new group. Ignored on the first item. |
| `state` | Set a selectable leaf to `on`, `off` or `mixed`. Explicit state overrides both selection props. Only checkboxes and rows without a role support `mixed`. A tap emits the usual selection event so your app can update the state. |
| `displayInline` | Show children in an [inline section](#inline-sections) on iOS, Android and web. Defaults to `false`. |
| `iosDisplayInline` | Show children inline on iOS only. Android and web ignore this flag. |
| `iosImage` | Local iOS asset catalog name. Falls back to `iosSymbol` if missing. |
| `icon` | A bundled image such as `require('./person.png')` or `{ uri: 'https://example.org/person.png' }`. Use a small PNG or JPEG. The iOS native menu attempts up to 64 uncached HTTP(S) downloads per opening and skips responses larger than 1 MiB. Supply `iosImage` or `iosSymbol` for a fallback. |
| `iconShape` | `square` (default) or `circle` for avatars. The image fills the square and keeps its original colors. |
| `androidIcon` | App drawable name such as `ic_share` or platform drawable such as `android:ic_menu_share`. Keep dynamically referenced resources when shrinking the app. |
| `iconSize` | Requested icon size in points, dp or CSS pixels (12–48). Shared images default to 22. UIKit may adjust the final size. |
| `iosSymbol` | SF Symbol name. The package also exports `SFSymbol`, `asSFSymbol`, `CommonSFSymbols`, and `isLikelySFSymbol`. |
| `color` | Android title color and fallback iOS symbol tint in `#RRGGBB`. |
| `tintColor` | Icon and Android checked indicator tint in `#RRGGBB`. |
| `accessibilityLabel` / `accessibilityHint` | Override the spoken item text or add guidance. |
| `testID` | Override the default test handle, which uses `identifier`. |

### Controlled visibility

Pair `isOpen` with `onOpenChange` to let a parent show the menu or dismiss it from React state. Omit `isOpen` to keep the default behavior.

```tsx
const [open, setOpen] = useState(false);

<MenuView
  isOpen={open}
  onOpenChange={setOpen}
  menuItems={[{ identifier: 'reply', title: 'Reply', role: 'action' }]}
  onMenuSelect={({ nativeEvent }) => console.log(nativeEvent.identifier)}
>
  <Text>Actions</Text>
</MenuView>
```

- Set `open` to `true` or `false` from another control. Opening needs a nonempty menu, an enabled trigger and [programmatic opening support](#programmatic-control). On iOS, presentation waits for the anchor to have a nonzero width and height. If the trigger has no child, size it with `style` and give it an `accessibilityLabel`.
- In controlled mode, the ref requests a change through `onOpenChange`. Updating the prop directly does not echo the same request back. Pass the new value to your state setter to accept a gesture or dismissal. Native gestures can present or dismiss the menu before React receives the event.
- Use `onMenuOpen` and `onMenuClose` for actual presentation events. Switching to the search field keeps the same session. Setting `isOpen={false}` also dismisses search.

### Programmatic control

Pass a `useRef<NativeRef>(null)` to `MenuView`. Call `ref.current?.open()` to present the menu or `ref.current?.close()` to dismiss it. The [theme picker](example/src/App.tsx) demonstrates both commands.

**On iOS, `open()` requires 17.4 or later.** Earlier versions log a warning and ignore the command. Touch activation and `close()` still work. For layout measurements, attach a separate ref to a wrapping `View`.

## Accessibility and testing

The trigger is a single button for VoiceOver and TalkBack. Set `accessibilityLabel` explicitly when the trigger combines several pieces of information. Otherwise the trigger uses the label or title of the sole checked leaf, including one set with `state="on"`. With zero or multiple checked items, it falls back to the menu title and then the trigger’s text.

Between opens, an async trigger uses the last successful response to look up the current selection. If a preselected item needs a spoken name before the first load, pass `accessibilityLabel` explicitly.

With `onPrimaryPress` in long-press mode, name the row for its primary action. Screen reader activation runs that action. TalkBack exposes long-click and expand actions for the menu. VoiceOver users can double-tap and hold, or choose **Open menu** from the Actions rotor when [programmatic opening](#programmatic-control) is available. On web, use Shift+F10, Arrow Up or Arrow Down for the menu. Use `menuAccessibilityHint` to customize the menu instructions.

On iOS, a checkbox or radio button's selection guidance precedes any custom `accessibilityHint`. On web, if `state` overrides would leave multiple radio buttons checked, rows without an explicit `role` are announced as checkboxes. All checkmarks are preserved.

The default minimum hit area is 44 pt on iOS and 48 dp on Android. Android dialogs move accessibility focus into the menu and return it to the trigger on dismissal. Keep item titles meaningful even when you supply a custom label because UIKit's handling of item labels can vary.

Use unique identifiers across all levels. Native development builds warn about duplicates. Android custom menus follow system appearance and the trigger’s layout direction. Use the arrow keys to move through rows, Enter to activate, and Escape to go back or dismiss. The horizontal submenu keys reverse in RTL layouts.

The [folder picker](example/src/App.tsx) demonstrates scrolling through 60 entries at larger font sizes. For TypeScript wrappers, the package exports `MenuItemState`, `MenuAlignment`, `IOSMenuElementSize` and `AndroidMenuDisplayMode`.

### Finding native rows

Menu rows live outside the React tree. Give the trigger its own `testID` and use the item's `identifier` or custom `testID` for the action.

| Surface | How to locate an item |
| --- | --- |
| iOS | Use the action's accessibility identifier with Detox, XCUITest, or Appium. |
| Android dialog or advanced tooltip | Match the row’s resource ID using the item’s `testID` or, by default, its `identifier`. |
| Android system popup (simple tooltip) | Match visible text. The system popup does not expose custom row IDs. |

```js
// Detox, with testID="sort-menu" on the trigger and identifier="date" on the item
await element(by.id('sort-menu')).tap();
await element(by.id('date')).tap();
```

Simple Android tooltips use the platform popup menu. Its group dividers require API 28+. For visible dividers on older devices, use the default dialog. Tooltips with subtitles, Android icons, item tints, explicit alignment, sizing, offsets, corner radius, elevation, multiple selection, mixed states, keep-open actions, inline sections or submenus use an anchored window with custom native rows.

## Example app

From the repository root, run `yarn`, then `yarn example web`, `yarn example ios` or `yarn example android`. See the [development build instructions](example/README.md) for setup and the [demo source](example/src/App.tsx) for gesture controls and event counters.

## Contributing

See the [contributing guide](CONTRIBUTING.md) for the development workflow.

## License

[MIT](LICENSE)
