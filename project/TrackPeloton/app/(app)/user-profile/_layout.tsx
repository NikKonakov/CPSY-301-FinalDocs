import { useTheme } from '@/context/themeContext';
import { Stack } from 'expo-router';

function ThemedStack() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <Stack
      screenOptions={{
        headerStyle: {
          backgroundColor: isDark ? '#000000' : '#ffffff',
        },
        headerTintColor: isDark ? '#f9fafb' : '#111827',
        headerTitleStyle: {
          color: isDark ? '#f9fafb' : '#111827',
        },
      }}
    >
      <Stack.Screen name="index" options={{ title: 'Manage Account' }} />
    </Stack>
  );
}

export default function Layout() {
  return <ThemedStack />;
}
