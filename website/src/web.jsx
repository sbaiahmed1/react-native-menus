import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Text } from 'react-native';
import { MenuView } from 'react-native-menus';

const triggerStyle = {
  paddingHorizontal: 20,
  paddingVertical: 14,
  fontSize: 16,
  fontWeight: '600',
  color: '#191721',
};
function Trigger({ label, ...props }) {
  return (
    <MenuView {...props}>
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
