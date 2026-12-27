import { createRef } from 'react';
import DefaultMenu, {
  MenuView,
  asSFSymbol,
  getMenuCapabilities,
  type MenuCapabilities,
  type MenuItem,
  type MenuAsyncOptions,
  type MenuSearchOptions,
  type MenuSelectEvent,
  type MenuViewProps,
  type NativeRef,
} from 'react-native-menus';

// All eight 0.6.0 flags must remain sufficient and required.
const originalFlags = {
  supportsProgrammaticOpen: true,
  supportsKeepOpenOnSelect: true,
  supportsSubmenus: true,
  supportsMixedState: true,
  supportsCustomIcons: false,
  supportsInlineSections: false,
  supportsElementSize: false,
  supportsHapticFeedback: false,
};
const legacyCapabilities: MenuCapabilities = originalFlags;
export const requiredFlags: typeof originalFlags = legacyCapabilities;

// Check the getter independently of MenuCapabilities so a missing flag fails.
const currentCapabilities = getMenuCapabilities();
export const completeFlags: typeof originalFlags & {
  supportsImageIcons: boolean;
  supportsKeyboardTypeahead: boolean;
  supportsSearch: boolean;
  supportsAsyncMenuItems: boolean;
} = currentCapabilities;
// @ts-expect-error The getter's flags remain read-only.
currentCapabilities.supportsSearch = false;

// Keep the original single-selection API usable without any new options.
const choices = [
  { identifier: 'date', title: 'Date', iosSymbol: asSFSymbol('calendar') },
  { identifier: 'name', title: 'Name' },
] as const;
const ref = createRef<NativeRef>();
const single: MenuViewProps = {
  menuItems: choices,
  selectedIdentifier: 'date',
  androidDisplayMode: 'dialog',
  onMenuSelect: ({ nativeEvent }) => {
    const selection: MenuSelectEvent = nativeEvent;
    if (selection.identifier === 'date') ref.current?.close();
    // @ts-expect-error Selection events must retain their typed payload.
    nativeEvent.value;
  },
};
export const picker = <DefaultMenu ref={ref} {...single} />;
ref.current?.open();

const labels: MenuAsyncOptions = {
  emptyText: 'No choices',
  retryLabel: 'Reload',
};
export const dynamic = (
  <MenuView
    loadMenuItems={async (signal) => (signal.aborted ? [] : choices)}
    asyncOptions={labels}
    searchable
  />
);
const missingId = async () => [{ title: 'Missing ID' }];
export const directory = (
  <MenuView
    searchable={{
      scopeKey: 'work',
      minQueryLength: 2,
      debounceMs: 300,
      onSearch: async (query, signal) =>
        signal.aborted
          ? []
          : choices.filter((item) => item.title.includes(query)),
    }}
  />
);
// @ts-expect-error Loaded rows need an identifier, just like static rows.
export const invalidLoader = <MenuView loadMenuItems={missingId} />;

const items: readonly MenuItem[] = [
  {
    identifier: 'pinned',
    title: 'Pinned',
    role: 'checkbox',
    keywords: ['saved'],
  },
  { identifier: 'sort', title: 'Sort', children: choices, displayInline: true },
  {
    identifier: 'done',
    title: 'Done',
    role: 'action',
    icon: { uri: 'https://example.org/a.png' },
    iconShape: 'circle',
  },
];
const search: MenuSearchOptions = {
  label: 'Find a filter',
  ignoreAccents: true,
  includeSubtitles: true,
};
export const filters = (
  <MenuView
    activationMode="longPress"
    preview={{ title: 'Filters', body: 'Narrow the list.' }}
    isOpen={false}
    onOpenChange={(open: boolean) => {
      if (open) ref.current?.close();
    }}
    onPrimaryPress={() => ref.current?.open()}
    menuItems={items}
    selectedIdentifiers={['pinned'] as const}
    keepOpenOnSelect
    searchable={getMenuCapabilities().supportsSearch && search}
  />
);

// @ts-expect-error Only supported native presentation modes are valid.
export const invalid = <MenuView androidDisplayMode="sheet" />;
// @ts-expect-error Fabric flags are private to the implementation.
export const internal = <MenuView hasPrimaryPress />;
