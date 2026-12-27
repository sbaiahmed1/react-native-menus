import React, { useState, useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import { Text } from 'react-native';
import { MenuView } from 'react-native-menus';
import { SearchPanel } from '../../src/SearchPanel';
import { SearchDialog } from '../../src/SearchDialog.web';
import { searchRows } from '../../src/menuSearch';
export { createTypeahead } from '../../src/typeahead.web';

const triggerStyle = {
  paddingHorizontal: 20,
  paddingVertical: 14,
  fontSize: 16,
  fontWeight: '600',
  color: '#191721',
};
function subscribeTheme(listener) {
  document.addEventListener('site-theme', listener);
  return () => document.removeEventListener('site-theme', listener);
}
function Trigger({ label, searchOnly, ...props }) {
  const theme = useSyncExternalStore(
    subscribeTheme,
    () => document.documentElement.style.colorScheme
  );
  // The simulated native menus can use the library's real search panel.
  if (searchOnly) {
    return (
      <SearchPanel
        Dialog={SearchDialog}
        label="Search"
        options={props.searchable === true ? {} : props.searchable}
        selection={props}
        rows={searchRows(props.menuItems, props)}
        theme={props.themeVariant ?? theme}
        onDismiss={props.onDismiss}
        onSelect={props.onSelect}
      />
    );
  }
  return (
    <MenuView themeVariant={theme} {...props}>
      <Text style={triggerStyle}>{label} ▾</Text>
    </MenuView>
  );
}

// Keep the same component mounted when editing props or selecting multiple rows.
export function createPreview(element) {
  const root = createRoot(element);
  return (props) => root.render(props ? <Trigger {...props} /> : null);
}

const sorts = ['Date', 'Name', 'Size', 'Kind'].map((title) => ({
  title,
  identifier: title.toLowerCase(),
}));
function SortExample() {
  const [sort, setSort] = useState(sorts[0]);
  return (
    <Trigger
      label={'Sort by ' + sort.title}
      menuItems={sorts}
      selectedIdentifier={sort.identifier}
      onMenuSelect={({ nativeEvent }) => setSort(nativeEvent)}
    />
  );
}
for (const host of document.querySelectorAll('[data-sort-example]')) {
  createRoot(host).render(<SortExample />);
}
