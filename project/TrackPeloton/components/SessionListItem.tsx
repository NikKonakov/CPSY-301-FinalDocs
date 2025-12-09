import type { SessionItem } from '@/types/dbTypes';
import { Text, View } from 'react-native';

export default function SessionListItem({ s }: { s: SessionItem }) {
  return (
    <View
      style={{
        padding: 12,
        backgroundColor: 'white',
        borderRadius: 10,
        marginVertical: 6,
      }}
    >
      <Text style={{ fontWeight: '700' }}>{s.title}</Text>
      <Text style={{ marginTop: 2 }}>
        {s.startAt.toLocaleDateString()} {s.startAt.toLocaleTimeString()} —{' '}
        {s.endAt.toLocaleTimeString()}
      </Text>
      {!!s.location && <Text style={{ marginTop: 2 }}>{s.location}</Text>}
    </View>
  );
}
