import { useMemo, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import {
  getMenuCapabilities,
  MenuView,
  type MenuItem,
  type MenuSelectEvent,
  type NativeRef,
} from 'react-native-menus';
import AdvancedMenu from './AdvancedMenu';
import Inbox from './Inbox';

const choices = [
  {
    id: 'sort',
    title: 'Sort by',
    icon: '↓',
    color: '#2456CF',
    background: '#E8EFFF',
    items: [
      { identifier: 'date', title: 'Date', iosSymbol: 'calendar' },
      { identifier: 'name', title: 'Name', iosSymbol: 'textformat' },
      { identifier: 'rating', title: 'Rating', iosSymbol: 'star.fill' },
      { identifier: 'size', title: 'Size', iosSymbol: 'square.stack.3d.up' },
    ],
  },
  {
    id: 'priority',
    title: 'Priority',
    icon: '!',
    color: '#AF4217',
    background: '#FFEBDC',
    items: [
      { identifier: 'medium', title: 'Medium', iosSymbol: 'equal' },
      { identifier: 'low', title: 'Low', iosSymbol: 'arrow.down' },
      { identifier: 'high', title: 'High', iosSymbol: 'arrow.up' },
      {
        identifier: 'urgent',
        title: 'Urgent',
        iosSymbol: 'exclamationmark.triangle',
        tintColor: '#DC492A',
      },
    ],
  },
  {
    id: 'theme',
    title: 'Menu theme',
    icon: '◐',
    color: '#7840B5',
    background: '#F1E8FF',
    items: [
      { identifier: 'system', title: 'System', iosSymbol: 'gearshape' },
      { identifier: 'light', title: 'Light', iosSymbol: 'sun.max' },
      { identifier: 'dark', title: 'Dark', iosSymbol: 'moon.fill' },
    ],
  },
] as const;

const actions: MenuItem[] = [
  {
    identifier: 'reply',
    title: 'Reply',
    role: 'action',
    iosSymbol: 'arrowshape.turn.up.left',
  },
  {
    identifier: 'forward',
    role: 'action',
    title: 'Forward',
    iosSymbol: 'arrowshape.turn.up.right',
  },
  {
    identifier: 'copy',
    role: 'action',
    title: 'Copy',
    iosSymbol: 'doc.on.doc',
    separatorBefore: true,
  },
  {
    identifier: 'paste',
    role: 'action',
    title: 'Paste',
    disabled: true,
    iosSymbol: 'doc.on.clipboard',
  },
  {
    identifier: 'archive',
    role: 'action',
    title: 'Archive',
    iosSymbol: 'archivebox',
    subtitle: 'Move out of the inbox',
  },
  {
    identifier: 'remove',
    role: 'action',
    title: 'Remove',
    iosSymbol: 'trash',
    separatorBefore: true,
    destructive: true,
    accessibilityLabel: 'Remove message',
    accessibilityHint: 'This is a demo action',
    testID: 'message-remove',
  },
];

function Preferences() {
  const menu = useRef<NativeRef>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const theme = values.theme;
  return (
    <View style={styles.card}>
      {choices.map(({ id, title, icon, color, background, items }, index) => {
        const current =
          items.find((item) => item.identifier === values[id]) ?? items[0];
        return (
          <MenuView
            key={id}
            ref={id === 'theme' ? menu : undefined}
            accessibilityLabel={`${title}, ${current.title}`}
            menuItems={items}
            selectedIdentifier={current.identifier}
            androidDisplayMode="tooltip"
            themeVariant={
              theme === 'light' || theme === 'dark' ? theme : 'system'
            }
            onMenuSelect={({ nativeEvent }) =>
              setValues((prev) => ({
                ...prev,
                [id]: nativeEvent.identifier,
              }))
            }
          >
            <View style={[styles.row, index > 0 && styles.divider]}>
              <View style={[styles.icon, { backgroundColor: background }]}>
                <Text style={[styles.symbol, { color }]}>{icon}</Text>
              </View>
              <Text style={styles.label}>{title}</Text>
              <Text style={styles.value}>{current.title}</Text>
              <View style={styles.chevron} />
            </View>
          </MenuView>
        );
      })}
      <View style={[styles.commands, styles.divider]}>
        <Text style={styles.caption}>Theme ref</Text>
        <Pressable
          style={styles.command}
          accessibilityRole="button"
          onPress={() => menu.current?.open()}
        >
          <Text style={styles.link}>Open</Text>
        </Pressable>
        <Pressable
          style={styles.command}
          accessibilityRole="button"
          onPress={() => menu.current?.close()}
        >
          <Text style={styles.link}>Close</Text>
        </Pressable>
      </View>
    </View>
  );
}

const avatars = [
  require('./avatars/indigo.png'),
  require('./avatars/coral.png'),
  require('./avatars/mint.png'),
];

async function loadPeople(
  signal: AbortSignal,
  query = ''
): Promise<MenuItem[]> {
  const suffix = query ? '?q=' + encodeURIComponent(query) : '';
  const response = await fetch(
    'https://jsonplaceholder.typicode.com/users' + suffix,
    {
      signal,
    }
  );
  if (!response.ok)
    throw new Error(`Could not load users (${response.status})`);
  const users: { id: number; name: string; email: string }[] =
    await response.json();
  return users.map(({ id, name, email }) => ({
    identifier: String(id),
    title: name,
    subtitle: email,
    icon: avatars[(id - 1) % avatars.length],
    iconShape: 'circle',
    iconSize: 32,
    role: 'radio',
  }));
}

function AssigneePicker({ remote = false }: { remote?: boolean }) {
  const [person, setPerson] = useState<MenuSelectEvent>();
  const initials = person?.title
    .split(' ')
    .slice(0, 2)
    .map((word) => word[0])
    .join('');
  return (
    <MenuView
      testID={remote ? 'directory-picker' : 'assignee-picker'}
      accessibilityLabel={`${remote ? 'Directory' : 'Assign to'}, ${person?.title ?? 'Unassigned'}`}
      title={remote ? 'Directory' : 'Assign to'}
      loadMenuItems={remote ? undefined : loadPeople}
      asyncOptions={{
        loadingText: 'Loading people…',
        emptyText: 'No people available',
        errorText: 'Could not load people',
      }}
      searchable={
        remote
          ? {
              label: 'Search directory',
              minQueryLength: 2,
              debounceMs: 300,
              onSearch: (query, signal) => loadPeople(signal, query),
            }
          : { label: 'Search people' }
      }
      selectedIdentifier={person?.identifier}
      onMenuSelect={({ nativeEvent }) => setPerson(nativeEvent)}
    >
      <View style={[styles.card, styles.row]}>
        <View style={styles.avatar}>
          <Text style={styles.initials}>{initials ?? '+'}</Text>
        </View>
        <View style={styles.assignee}>
          <Text style={styles.person}>
            {person?.title ?? (remote ? 'Directory' : 'Assign to')}
          </Text>
          <Text style={styles.source}>
            {remote
              ? 'Search JSONPlaceholder by name or email'
              : 'Loads people from JSONPlaceholder'}
          </Text>
        </View>
        <View style={styles.chevron} />
      </View>
    </MenuView>
  );
}

function InteractionExample() {
  const [isOpen, setOpen] = useState(false);
  const [tooltip, setTooltip] = useState(false);
  const [longPress, setLongPress] = useState(true);
  const [opens, setOpens] = useState(0);
  const [closes, setCloses] = useState(0);
  const [selection, setSelection] = useState('None');
  const label = longPress ? 'Hold for actions' : 'Tap for actions';
  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <Text style={styles.label}>Long press</Text>
        <Switch
          accessibilityLabel="Long press"
          value={longPress}
          onValueChange={setLongPress}
        />
      </View>
      {Platform.OS === 'android' && (
        <View style={styles.row}>
          <Text style={styles.label}>Tooltip</Text>
          <Switch
            accessibilityLabel="Tooltip"
            value={tooltip}
            onValueChange={setTooltip}
          />
        </View>
      )}
      <MenuView
        title="Message actions"
        isOpen={isOpen}
        onOpenChange={setOpen}
        accessibilityLabel={label}
        menuAccessibilityHint="Try an action to see its event below"
        activationMode={longPress ? 'longPress' : 'press'}
        androidDisplayMode={tooltip ? 'tooltip' : 'dialog'}
        menuItems={actions}
        onMenuOpen={() => setOpens((n) => n + 1)}
        onMenuClose={() => setCloses((n) => n + 1)}
        onMenuSelect={({ nativeEvent }) => setSelection(nativeEvent.title)}
      >
        <View style={styles.button}>
          <Text style={styles.buttonText}>{label}</Text>
        </View>
      </MenuView>
      {getMenuCapabilities().supportsProgrammaticOpen && (
        <Pressable
          // Outside pointerdown closes the web menu before click. Keep that
          // release from activating the newly displayed Show action.
          key={isOpen ? 'hide' : 'show'}
          accessibilityRole="button"
          style={styles.command}
          onPress={() => setOpen(!isOpen)}
        >
          <Text style={styles.link}>
            {isOpen ? 'Hide actions' : 'Show actions'}
          </Text>
        </Pressable>
      )}
      <Text testID="menu-status" style={styles.status}>
        Opened {opens} · Closed {closes} · Selected {selection}
      </Text>
    </View>
  );
}

const folders = [
  'Accounting',
  'Administration',
  'Analytics',
  'Annual Reports',
  'Applications',
  'Archives',
  'Assets',
  'Audit',
  'Benefits',
  'Brand',
  'Budgets',
  'Campaigns',
  'Client Briefs',
  'Clients',
  'Community',
  'Compliance',
  'Contracts',
  'Customer Support',
  'Data',
  'Design',
  'Development',
  'Documentation',
  'Engineering',
  'Events',
  'Expenses',
  'Feedback',
  'Finance',
  'Forecasts',
  'Hiring',
  'Human Resources',
  'Ideas',
  'Invoices',
  'Legal',
  'Logistics',
  'Management',
  'Market Research',
  'Marketing',
  'Media',
  'Meeting Notes',
  'Newsletters',
  'Onboarding',
  'Operations',
  'Partnerships',
  'Payroll',
  'Planning',
  'Press',
  'Product',
  'Projects',
  'Proposals',
  'Purchasing',
  'Recruiting',
  'Research',
  'Sales',
  'Social Media',
  'Strategy',
  'Templates',
  'Training',
  'Travel',
  'Vendors',
  'Workshops',
].map((title, index) => ({
  identifier: title.toLowerCase().replace(/ /g, '-'),
  title,
  disabled: title === 'Market Research',
  keywords: title === 'Meeting Notes' ? ['minutes'] : undefined,
  subtitle:
    title === 'Hiring'
      ? 'Résumés and interviews'
      : index % 10 === 0
        ? 'Shared with the entire team'
        : undefined,
}));

function FolderPicker() {
  const [large, setLarge] = useState(false);
  const items = useMemo(
    () =>
      large
        ? Array.from({ length: 1000 }, (_, index) => ({
            identifier: `folder-${index}`,
            title: `Folder ${index}`,
            subtitle:
              index % 10 === 0 ? 'Shared with the entire team' : undefined,
          }))
        : folders,
    [large]
  );
  const [selection, setSelection] = useState<MenuSelectEvent>();
  const folder = selection ?? items[0]!;
  return (
    <>
      <View style={styles.row}>
        <Text style={styles.label}>Use 1,000 folders</Text>
        <Switch
          accessibilityLabel="Use 1,000 folders"
          value={large}
          onValueChange={(enabled) => {
            setLarge(enabled);
            setSelection(undefined);
          }}
        />
      </View>
      <MenuView
        testID="folder-picker"
        accessibilityLabel={`Move to folder, ${folder.title}`}
        menuItems={items}
        searchable={{
          label: 'Search folders',
          emptyText: 'No folders found',
          includeSubtitles: true,
          ignoreAccents: true,
        }}
        androidDisplayMode="tooltip"
        androidMenuMaxHeight={320}
        menuAlignment="start"
        themeVariant="dark"
        selectedIdentifier={folder.identifier}
        onMenuSelect={({ nativeEvent }) => setSelection(nativeEvent)}
      >
        <View style={styles.button}>
          <Text style={styles.buttonText}>Move to · {folder.title}</Text>
        </View>
      </MenuView>
      <Text style={styles.status}>
        {large
          ? 'Tap Search folders and enter “folder 999” to find the last item.'
          : 'Search for “minutes” to find Meeting Notes or “resumes” to find Hiring.'}
        {!large &&
          getMenuCapabilities().supportsKeyboardTypeahead &&
          ' Or type “mar” in the menu and press Enter to select Marketing.'}
      </Text>
    </>
  );
}

export default function App() {
  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.content}
      >
        <View style={styles.header}>
          <View style={styles.brand}>
            <Text style={styles.kicker}>REACT NATIVE</Text>
            <Text style={styles.title}>Menus</Text>
          </View>
          <View accessible={false} style={styles.art}>
            <View style={styles.back} />
            <View style={styles.sheet}>
              {['#FF9865', '#9DE5CE', '#FFFFFF'].map((color) => (
                <View key={color} style={styles.line}>
                  <View style={[styles.dot, { backgroundColor: color }]} />
                  <View style={styles.stroke} />
                </View>
              ))}
            </View>
          </View>
        </View>
        <AdvancedMenu />
        <Text accessibilityRole="header" style={styles.heading}>
          Async menu items
        </Text>
        <AssigneePicker />
        <AssigneePicker remote />
        <Text accessibilityRole="header" style={styles.heading}>
          Tap to read, hold for actions
        </Text>
        <Inbox />
        <Text accessibilityRole="header" style={styles.heading}>
          Single selection
        </Text>
        <Preferences />
        <Text accessibilityRole="header" style={styles.heading}>
          Message actions
        </Text>
        <InteractionExample />
        <Text accessibilityRole="header" style={styles.heading}>
          Long menus
        </Text>
        <FolderPicker />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F3F5FA',
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 64,
    maxWidth: 560,
    width: '100%',
    alignSelf: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  brand: { flex: 1 },
  kicker: {
    color: '#3458DA',
    fontWeight: '800',
    letterSpacing: 2.2,
    fontSize: 12,
  },
  title: {
    fontSize: 48,
    fontWeight: '800',
    letterSpacing: -2.2,
    color: '#141E38',
  },
  art: { width: 88, height: 68, marginRight: 6 },
  back: {
    position: 'absolute',
    width: 70,
    height: 56,
    backgroundColor: '#AFBFFF',
    borderRadius: 13,
    transform: [{ rotate: '-12deg' }],
  },
  sheet: {
    marginLeft: 12,
    marginTop: 5,
    width: 76,
    height: 60,
    borderRadius: 14,
    backgroundColor: '#3456DA',
    justifyContent: 'center',
    paddingHorizontal: 13,
    gap: 6,
    transform: [{ rotate: '9deg' }],
  },
  line: { flexDirection: 'row', gap: 7, alignItems: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4 },
  stroke: { height: 4, flex: 1, borderRadius: 2, backgroundColor: 'white' },
  heading: {
    fontSize: 21,
    fontWeight: '700',
    letterSpacing: -0.6,
    color: '#141E38',
    marginTop: 26,
    marginBottom: 12,
  },
  card: { backgroundColor: 'white', borderRadius: 22, paddingHorizontal: 18 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 64,
    paddingVertical: 10,
  },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: '#DBDFEA' },
  icon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  symbol: { fontSize: 21, fontWeight: '700' },
  label: { fontSize: 16, fontWeight: '600', color: '#18213A', flex: 1 },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#D5F6ED',
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: { color: '#096854', fontWeight: '700', fontSize: 17 },
  assignee: { flex: 1, gap: 3, paddingVertical: 6 },
  person: { fontSize: 16, fontWeight: '600', color: '#18213A' },
  source: { fontSize: 13, color: '#59667F' },
  value: { color: '#59667F', fontSize: 16, flexShrink: 1 },
  chevron: {
    height: 8,
    width: 8,
    borderRightWidth: 2,
    borderBottomWidth: 2,
    borderColor: '#75829A',
    transform: [{ rotate: '45deg' }],
    marginBottom: 4,
    marginRight: 3,
  },
  commands: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 18,
  },
  caption: { flexGrow: 1, color: '#59667F' },
  command: {
    minWidth: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  link: {
    fontSize: 15,
    fontWeight: '600',
    color: '#3456DA',
  },
  button: {
    backgroundColor: '#16213D',
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
  },
  buttonText: { color: 'white', fontSize: 16, fontWeight: '600' },
  status: { textAlign: 'center', paddingVertical: 18, color: '#53617C' },
});
