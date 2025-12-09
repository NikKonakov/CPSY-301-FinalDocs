import { Stack } from 'expo-router';

export default function ConnectDeviceLayout() {
  return (
    <Stack>
      <Stack.Screen
        name="index"
        options={{
          title: 'Connect Device',
          headerShown: true,
        }}
      />
    </Stack>
  );
}
