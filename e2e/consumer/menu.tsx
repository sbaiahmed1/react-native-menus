import { createRef } from 'react';
import DefaultMenu, {
  MenuView,
  asSFSymbol,
  getMenuCapabilities,
  type MenuItem,
  type MenuAsyncOptions,
  type MenuSearchOptions,
  type MenuSelectEvent,
  type MenuViewProps,
  type NativeRef,
} from 'react-native-menus';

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
// @ts-expect-error Loaded rows need an identifier, just like static rows.
export const invalidLoader = <MenuView loadMenuItems={missingId} />;

const items: readonly MenuItem[] = [
  { identifier: 'pinned', title: 'Pinned', role: 'checkbox' },
  { identifier: 'sort', title: 'Sort', children: choices, displayInline: true },
  { identifier: 'done', title: 'Done', role: 'action' },
];
const search: MenuSearchOptions = { label: 'Find a filter' };
export const filters = (
  <MenuView
    activationMode="longPress"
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
