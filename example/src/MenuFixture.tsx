import { useRef, useState } from 'react';
import { Text } from 'react-native';
import { MenuView, type NativeRef } from 'react-native-menus';

const triggerStyle = { height: 90, padding: 20 };
const remove = { identifier: 'remove', title: 'Remove this row' };
const branch = {
  identifier: 'branch',
  title: 'Group',
  children: [{ identifier: 'hide', title: 'Hide group' }],
};
const restore = { identifier: 'restore', title: 'Restore rows' };

function AsyncFixture() {
  const menu = useRef<NativeRef>(null);
  const [events, setEvents] = useState<string[]>([]);
  const [remote, setRemote] = useState(true);
  const [disabled, setDisabled] = useState(false);
  const record = (event: string) => setEvents((prev) => [...prev, event]);
  const load = async (signal: AbortSignal) => {
    record('load');
    // Deliberately let a cancelled response arrive after a later one.
    const response = await fetch('/async-items');
    const items = await response.json();
    record(signal.aborted ? 'aborted' : 'ready');
    return items;
  };
  return (
    <>
      <MenuView
        ref={menu}
        disabled={disabled}
        menuItems={[restore]}
        loadMenuItems={remote ? load : undefined}
        keepOpenOnSelect
        onMenuOpen={() => record('open')}
        onMenuClose={() => record('close')}
        onMenuSelect={({ nativeEvent }) => record(nativeEvent.identifier)}
      >
        <Text>Dynamic actions</Text>
      </MenuView>
      <button onClick={() => menu.current?.open()}>Load actions</button>
      <button onClick={() => menu.current?.close()}>Dismiss actions</button>
      <button onClick={() => setRemote(!remote)}>Switch source</button>
      <button onClick={() => setDisabled(!disabled)}>Disable actions</button>
      <div data-testid="async-events">{events.join(' ')}</div>
    </>
  );
}

function RemoteFixture() {
  const [events, setEvents] = useState<string[]>([]);
  const [directory, setDirectory] = useState(0);
  const record = (event: string) => setEvents((prev) => [...prev, event]);
  const suggestions = async (signal: AbortSignal) => {
    const response = await fetch('/suggestions', { signal });
    if (!response.ok) throw new Error('Suggestions unavailable');
    return response.json();
  };
  return (
    <>
      <MenuView
        loadMenuItems={
          location.hash === '#suggestions' ? suggestions : undefined
        }
        searchable={{
          label: 'Find people',
          scopeKey: directory,
          debounceMs: 0,
          async onSearch(query, signal) {
            // Deliberately let cancelled requests reach the hook.
            const response = await fetch(
              '/matches?q=' +
                encodeURIComponent(query) +
                '&directory=' +
                directory
            );
            const items = await response.json();
            record(query + (signal.aborted ? '-aborted' : '-ready'));
            return items;
          },
        }}
        onMenuSelect={({ nativeEvent }) => record(nativeEvent.identifier)}
        onMenuClose={() => record('closed')}
      >
        <Text>People</Text>
      </MenuView>
      <button onClick={() => setDirectory((current) => current + 1)}>
        Switch directory
      </button>
      <div data-testid="remote-events">{events.join(' ')}</div>
    </>
  );
}

function VisibilityFixture() {
  const [open, setOpen] = useState(location.hash === '#initiallyOpen');
  const [controlled, setControlled] = useState(
    location.hash !== '#uncontrolled'
  );
  const [disabled, setDisabled] = useState(false);
  const [events, setEvents] = useState<string[]>([]);
  const [locked, setLocked] = useState(false);
  const record = (event: string) => setEvents((prev) => [...prev, event]);
  const retained = useRef<NativeRef | null>(null);
  return (
    <>
      <MenuView
        ref={(value) => {
          retained.current ??= value;
        }}
        isOpen={controlled ? open : undefined}
        disabled={disabled}
        searchable
        onOpenChange={(next) => {
          record(next ? 'show' : 'hide');
          if (controlled && !locked) setOpen(next);
        }}
        onMenuOpen={() => record('opened')}
        onMenuClose={() => record('closed')}
        onMenuSelect={() => record('picked')}
        menuItems={[{ identifier: 'task', title: 'New task' }]}
      >
        <Text>Controlled actions</Text>
      </MenuView>
      <button onClick={() => setOpen(!open)}>Toggle state</button>
      <button onClick={() => setControlled(true)}>Control visibility</button>
      <button
        onClick={() => {
          retained.current?.open();
          retained.current?.close();
        }}
      >
        Toggle twice
      </button>
      <button onClick={() => setDisabled(!disabled)}>
        Toggle availability
      </button>
      <button onClick={() => setLocked(!locked)}>Lock state</button>
      <button onClick={() => retained.current?.open()}>Request open</button>
      <button onClick={() => retained.current?.close()}>Request close</button>
      <div data-testid="visibility-events">{events.join(' ')}</div>
    </>
  );
}

export default function MenuFixture() {
  const retained = useRef<NativeRef | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [disabled, setDisabled] = useState(false);
  const [hold, setHold] = useState(false);
  const [hidden, setHidden] = useState<string[]>([]);
  const [events, setEvents] = useState('');
  const search = useRef<NativeRef>(null);
  const [searchable, setSearchable] = useState(true);
  const [picked, setPicked] = useState<string[]>([]);
  const [closedSelection, setClosedSelection] = useState('');
  const [deleted, setDeleted] = useState(false);
  if (location.hash === '#remote' || location.hash === '#suggestions')
    return <RemoteFixture />;
  return (
    <>
      <button onClick={() => dialog.current?.showModal()}>Show dialog</button>
      <MenuView
        ref={(value) => {
          search.current ??= value;
        }}
        searchable={searchable}
        selectedIdentifiers={picked}
        keepOpenOnSelect
        menuItems={[
          {
            identifier: 'menu-search',
            title: 'Recent',
            children: [
              {
                identifier: 'files',
                title: 'Files',
                displayInline: true,
                children: [
                  { identifier: 'notes', title: 'Notes', role: 'checkbox' },
                ],
              },
            ],
          },
          {
            identifier: 'sort-field',
            title: 'Sort',
            children: [
              { identifier: 'sort-date', title: 'Sort by date', role: 'radio' },
              {
                identifier: 'sort-size',
                title: 'Sort by size',
                role: 'radio',
                disabled: true,
              },
              { identifier: 'other', title: 'Other', role: 'radio' },
              { identifier: 'sort-name', title: 'Sort by name', role: 'radio' },
            ],
          },
          {
            identifier: 'sort-direction',
            title: 'Sort',
            displayInline: true,
            children: [
              {
                identifier: 'sort-asc',
                title: 'Sort ascending',
                role: 'radio',
              },
              {
                identifier: 'sort-desc',
                title: 'Sort descending',
                role: 'radio',
              },
            ],
          },
          {
            identifier: 'finish',
            title: 'Done',
            role: 'action',
            keepOpenOnSelect: false,
          },
        ]}
        onMenuOpen={() => setEvents((value) => value + 'open ')}
        onMenuClose={() => {
          setClosedSelection(picked.join(', '));
          setEvents((value) => value + 'close ');
        }}
        onMenuSelect={({ nativeEvent: { identifier } }) => {
          setEvents((value) => value + identifier + ' ');
          setPicked([identifier]);
        }}
      >
        <Text>Searchable files</Text>
      </MenuView>
      <button onClick={() => search.current?.open()}>Open search menu</button>
      <button onClick={() => search.current?.close()}>Close search</button>
      <button onClick={() => setSearchable(!searchable)}>Toggle search</button>
      <div data-testid="search-events">{events}</div>
      <div data-testid="closed-selection">{closedSelection}</div>
      {!deleted && (
        <MenuView
          searchable
          menuItems={[{ identifier: 'delete', title: 'Delete file' }]}
          onMenuOpen={() => setEvents((value) => value + 'open ')}
          onMenuSelect={() => {
            setEvents((value) => value + 'delete ');
            setDeleted(true);
          }}
          onMenuClose={() => setEvents((value) => value + 'close ')}
        >
          <Text>File actions</Text>
        </MenuView>
      )}
      <MenuView
        menuItems={[
          { identifier: 'london', title: 'London' },
          { identifier: 'lodz', title: 'Łódź' },
          { identifier: 'new-delhi', title: 'New Delhi' },
          { identifier: 'new-york', title: 'New York' },
          { identifier: 'paris', title: 'Paris' },
          { identifier: 'plock', title: 'Płock' },
        ]}
      >
        <Text>Cities</Text>
      </MenuView>
      <MenuView
        selectedIdentifier="current"
        menuItems={[
          {
            identifier: 'choices',
            title: 'Choices',
            children: [
              { identifier: 'current', title: 'Current' },
              { identifier: 'extra', title: 'Extra', state: 'on' },
            ],
          },
        ]}
      >
        <Text>State overrides</Text>
      </MenuView>
      <MenuView
        selectedIdentifiers={['date', 'name', 'descending']}
        menuItems={[
          {
            identifier: 'sort',
            title: 'Sort',
            displayInline: true,
            children: [
              { identifier: 'date', title: 'Date', role: 'radio' },
              { identifier: 'name', title: 'Name', role: 'radio' },
              {
                identifier: 'order',
                title: 'Order',
                displayInline: true,
                children: [
                  {
                    identifier: 'ascending',
                    title: 'Ascending',
                    role: 'radio',
                  },
                  {
                    identifier: 'descending',
                    title: 'Descending',
                    role: 'radio',
                  },
                ],
              },
            ],
          },
          {
            identifier: 'locked',
            title: 'Locked',
            displayInline: true,
            disabled: true,
            children: [remove],
          },
          { ...branch, iosDisplayInline: true },
        ]}
      >
        <Text>Sort options</Text>
      </MenuView>
      <AsyncFixture />
      <dialog ref={dialog} dir="rtl">
        <button onClick={() => setDisabled(!disabled)}>Toggle disabled</button>
        <button onClick={() => setHold(!hold)}>Toggle long press</button>
        <button onClick={() => retained.current?.open()}>Open retained</button>
        <button
          onClick={() => {
            retained.current?.open();
            retained.current?.close();
          }}
        >
          Open and close
        </button>
        <MenuView
          ref={(value) => {
            retained.current ??= value;
          }}
          disabled={disabled}
          activationMode={hold ? 'longPress' : 'press'}
          onPrimaryPress={() => setEvents((value) => value + 'primary ')}
          style={triggerStyle}
          accessibilityLabel="Options"
          menuItems={[
            {
              identifier: 'actions',
              title: 'Actions',
              displayInline: true,
              children: [remove, branch, restore].filter(
                (item) => !hidden.includes(item.identifier)
              ),
            },
          ]}
          keepOpenOnSelect
          onMenuOpen={() => setEvents((value) => value + 'open ')}
          onMenuClose={() => setEvents((value) => value + 'close ')}
          onMenuSelect={({ nativeEvent: { identifier } }) =>
            setHidden((previous) =>
              identifier === 'restore'
                ? []
                : [...previous, identifier === 'hide' ? 'branch' : identifier]
            )
          }
        >
          <Text>Options</Text>
        </MenuView>
        <output>{events}</output>
      </dialog>
      <VisibilityFixture />
    </>
  );
}
