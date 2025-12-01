import { SmartMessageDisplayer } from '@/components/ui/SmartMessageDisplayer';
import React from 'react';
import { Text, View } from 'react-native';
import { UserMenu } from './user-menu-TP-APP';

type Props = {
  name: string | null;
  photo?: string | null;
  greeting: string;
};

export default function GreetingRow({
  name,
  greeting,
  isDark,
}: Props & { isDark: boolean }) {
  console.log('[GreetingRow] Rendering:', { name, greeting, isDark });
  console.log('[GreetingRow] Rendering with values:', {
    nameType: typeof name,
    greetingType: typeof greeting,
    greetingValue: greeting,
  });

  const safeGreeting = String(greeting || 'Welcome!');
  console.log('[GreetingRow] Safe greeting:', safeGreeting);

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}
    >
      <View style={{ flex: 1 }}>
        <SmartMessageDisplayer name={name ?? ''} isDark={isDark} />
        <Text style={{ fontSize: 14, color: isDark ? '#d1d5db' : '#6b7280' }}>
          {safeGreeting}
        </Text>
      </View>
      <UserMenu />
    </View>
  );
}
