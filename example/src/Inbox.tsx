import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MenuView, type MenuItem } from 'react-native-menus';

const messages = [
  {
    id: 'trip',
    sender: 'Maya Chen',
    subject: 'Weekend plans',
    body: 'Meet at the trailhead at 9 on Saturday?',
    color: '#3155C6',
    display: 'dialog',
  },
  {
    id: 'photos',
    sender: 'Sam Rivera',
    subject: 'Photos from Lisbon',
    body: 'I just shared the album from our trip.',
    color: '#087864',
    display: 'tooltip',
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
    identifier: 'archive',
    title: 'Archive',
    role: 'action',
    iosSymbol: 'archivebox',
  },
];

export default function Inbox() {
  const [preview, setPreview] = useState(
    'Tap a message to read it. Hold for actions.'
  );
  const [reads, setReads] = useState(0);
  const [opens, setOpens] = useState(0);
  const [selections, setSelections] = useState(0);

  return (
    <View style={styles.card}>
      {messages.map((message) => (
        <MenuView
          key={message.id}
          testID={`message-${message.id}`}
          accessibilityLabel={`Read message from ${message.sender}, ${message.subject}`}
          activationMode="longPress"
          preview={{ title: message.subject, body: message.body }}
          androidDisplayMode={message.display}
          menuItems={actions}
          onPrimaryPress={() => {
            setReads((n) => n + 1);
            setPreview(message.body);
          }}
          onMenuOpen={() => setOpens((n) => n + 1)}
          onMenuSelect={({ nativeEvent }) => {
            setSelections((n) => n + 1);
            setPreview(`${nativeEvent.title} · ${message.subject}`);
          }}
        >
          <View style={styles.row}>
            <View style={[styles.avatar, { backgroundColor: message.color }]}>
              <Text style={styles.initial}>{message.sender[0]}</Text>
            </View>
            <View style={styles.message}>
              <Text style={styles.sender}>{message.sender}</Text>
              <Text style={styles.subject}>{message.subject}</Text>
            </View>
          </View>
        </MenuView>
      ))}
      <View style={styles.feedback}>
        <Text
          testID="message-preview"
          style={styles.preview}
          accessibilityLiveRegion="polite"
        >
          {preview}
        </Text>
        <Text testID="message-counts" style={styles.subject}>
          Reads {reads} · Menus {opens} · Actions {selections}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: 'white', borderRadius: 22, paddingHorizontal: 18 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: '#DBDFEA',
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  initial: { fontSize: 17, color: 'white', fontWeight: '700' },
  message: { flex: 1, gap: 3 },
  sender: { color: '#18213A', fontSize: 16, fontWeight: '600' },
  subject: { color: '#53617C', fontSize: 14 },
  feedback: { paddingVertical: 16, gap: 8 },
  preview: { color: '#18213A', fontSize: 15 },
});
