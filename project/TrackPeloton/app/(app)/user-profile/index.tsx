import {
  clearStoredExpoPushToken,
  getStoredExpoPushToken,
  registerForPushNotificationsAsync,
} from '@/_utils/notifications';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { UserHeader } from '@/components/UserHeader';
import { useSession } from '@/context/authContext';
import { useTheme } from '@/context/themeContext';
import {
  registerDeviceToken,
  removeDeviceToken,
  updateAuthUserNameByEmail,
  updateNotificationPreference,
} from '@/firebase/firestoreFunctions';
import { useDisplayUser } from '@/firebase/hooks/useDisplayUser';
import { cn } from '@/lib/utils';
import { LogOutIcon, PencilIcon, ShieldIcon } from 'lucide-react-native';
import * as React from 'react';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  Switch,
  TextInput,
  View,
} from 'react-native';

// TODO: Add privacy settings page

export default function UserProfileScreen() {
  const { user, loading, error, refresh } = useDisplayUser();
  const { signOut } = useSession();
  const [signingOut, setSigningOut] = useState(false);

  // ------- Edit Name ------- //
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [savingName, setSavingName] = useState(false);

  // ------- Theme ------- //
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';
  const darkMode = isDark;

  // ------- Notifications ------- //
  const [notifications, setNotifications] = useState(true);

  useEffect(() => {
    if (user?.preferences?.notifications !== undefined) {
      setNotifications(user.preferences.notifications);
    }
  }, [user?.preferences?.notifications]);

  // Pre-fill name input when user data is loaded
  useEffect(() => {
    if (user?.name) {
      setNameInput(user.name);
    }
  }, [user?.name]);

  async function handleNotificationToggle(nextValue: boolean) {
    if (!user || !user.id) {
      Alert.alert('Error', 'User data is not loaded yet.');
      return;
    }

    try {
      setNotifications(nextValue);
      await updateNotificationPreference(user.id, nextValue);

      if (nextValue) {
        // ON: request permission + get Expo token + register in Firestore
        const token = await registerForPushNotificationsAsync();
        await registerDeviceToken(user.id, token);
      } else {
        // OFF: read locally stored token and remove from Firestore
        const token = await getStoredExpoPushToken();
        if (token) {
          await removeDeviceToken(user.id, token);
        }
        await clearStoredExpoPushToken();
      }
    } catch (e) {
      setNotifications((prev) => !nextValue);
      const msg = e instanceof Error ? e.message : 'Unknown error';
      Alert.alert('Error', msg);
    }
  }

  async function handleSignOut() {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            try {
              setSigningOut(true);
              await signOut();
            } catch (e: unknown) {
              const message = e instanceof Error ? e.message : 'Unknown error';
              Alert.alert('Sign out failed', message);
            } finally {
              setSigningOut(false);
            }
          },
        },
      ],
      { cancelable: true }
    );
  }

  async function handleSaveName() {
    const trimmed = nameInput.trim();
    if (!trimmed) {
      Alert.alert('Invalid Name', 'Name cannot be empty.');
      return;
    }
    if (!user) return;

    try {
      setSavingName(true);

      await updateAuthUserNameByEmail(user.email, trimmed);
      await refresh();

      Alert.alert('Success', 'Name updated successfully.');
      setIsEditingName(false);
    } catch (e: unknown) {
      Alert.alert('Update Failed', (e as Error)?.message ?? 'Unknown error');
    } finally {
      setSavingName(false);
    }
  }

  if (loading)
    return (
      <View
        style={{ flex: 1, backgroundColor: isDark ? '#000000' : '#ffffff' }}
      >
        <Text className={cn('p-4', isDark ? 'text-white' : 'text-black')}>
          Loading profile…
        </Text>
      </View>
    );
  if (error)
    return (
      <View
        style={{ flex: 1, backgroundColor: isDark ? '#000000' : '#ffffff' }}
      >
        <Text className="p-4 text-red-500">{error}</Text>
      </View>
    );
  if (!user)
    return (
      <View
        style={{ flex: 1, backgroundColor: isDark ? '#000000' : '#ffffff' }}
      >
        <Text className={cn('p-4', isDark ? 'text-white' : 'text-black')}>
          No user found
        </Text>
      </View>
    );

  return (
    <>
      {/* Edit Name Modal */}
      <Modal
        visible={isEditingName}
        transparent
        animationType="fade"
        onRequestClose={() => !savingName && setIsEditingName(false)}
      >
        <View
          className={cn(
            'flex-1 items-center justify-center',
            isDark ? 'bg-black/60' : 'bg-black/40'
          )}
        >
          <View
            className={cn(
              'w-11/12 rounded-2xl p-4',
              isDark
                ? 'border border-white/10 bg-neutral-900'
                : 'border border-black/10 bg-white'
            )}
          >
            <Text
              className={cn(
                'mb-2 text-base font-semibold',
                isDark ? 'text-white' : 'text-black'
              )}
            >
              Edit name
            </Text>
            <Text
              className={cn(
                'mb-3 text-xs',
                isDark ? 'text-neutral-400' : 'text-black/60'
              )}
            >
              This name will be shown to your team.
            </Text>

            <TextInput
              value={nameInput}
              onChangeText={setNameInput}
              placeholder="Enter your name"
              placeholderTextColor={isDark ? '#9CA3AF' : '#9CA3AF'}
              autoFocus
              editable={!savingName}
              className={cn(
                'rounded-xl border px-3 py-2 text-sm',
                isDark
                  ? 'border-white/10 bg-neutral-900 text-white'
                  : 'border-black/10 bg-white text-black'
              )}
            />

            <View className="mt-4 flex-row justify-end gap-2">
              <Button
                variant="ghost"
                className="px-3"
                onPress={() => setIsEditingName(false)}
                disabled={savingName}
              >
                <Text className={isDark ? 'text-neutral-200' : 'text-black'}>
                  Cancel
                </Text>
              </Button>
              <Button
                className="px-3"
                onPress={handleSaveName}
                disabled={savingName || !nameInput.trim()}
              >
                {savingName ? <ActivityIndicator /> : <Text>Save</Text>}
              </Button>
            </View>
          </View>
        </View>
      </Modal>

      <ScrollView
        contentContainerStyle={{ padding: 12 }}
        className={cn('flex-1', isDark ? 'bg-black' : 'bg-neutral-100')}
      >
        <UserHeader
          name={user.name}
          email={user.email}
          role={user.role}
          photoUrl={user.photoUrl}
          teamName={user.teamName}
        />

        {/* Quick actions */}
        <View className="mt-4 flex-row gap-3">
          <Button
            variant="outline"
            className={cn(
              'flex-1',
              isDark
                ? 'border-white/20 bg-neutral-900'
                : 'border-black/10 bg-white'
            )}
            onPress={() => setIsEditingName(true)}
          >
            <Icon
              as={PencilIcon}
              className={cn('size-4', isDark ? 'text-white' : 'text-black')}
            />
            <Text className={isDark ? 'text-white' : 'text-black'}>
              Edit Name
            </Text>
          </Button>

          <Button
            variant="outline"
            className={cn(
              'flex-1',
              isDark
                ? 'border-white/20 bg-neutral-900'
                : 'border-black/10 bg-white'
            )}
            onPress={() => {
              // TODO: connect to privacy settings handler
            }}
          >
            <Icon
              as={ShieldIcon}
              className={cn('size-4', isDark ? 'text-white' : 'text-black')}
            />
            <Text className={isDark ? 'text-white' : 'text-black'}>
              Privacy
            </Text>
          </Button>
        </View>

        {/* Settings card */}
        <View
          className={cn(
            'mt-4 rounded-2xl border p-4',
            isDark
              ? 'border-white/10 bg-neutral-900'
              : 'border-black/10 bg-white'
          )}
        >
          <Text
            className={cn(
              'mb-3 text-base font-semibold',
              isDark ? 'text-white' : 'text-black'
            )}
          >
            Settings
          </Text>

          <SettingRow
            label="Dark Mode"
            value={darkMode}
            onValueChange={() => {
              toggleTheme();
            }}
          />

          <Divider />

          <SettingRow
            label="Notifications"
            value={notifications}
            onValueChange={handleNotificationToggle}
          />
        </View>

        {/* Secondary actions */}
        <View className="mt-4">
          <Button
            variant="ghost"
            className={cn(
              'justify-start gap-2 rounded-xl',
              isDark ? 'bg-neutral-900' : ''
            )}
            onPress={handleSignOut}
            disabled={signingOut}
          >
            <Icon
              as={LogOutIcon}
              className={cn('size-5', isDark ? 'text-red-300' : 'text-red-600')}
            />
            {signingOut ? (
              <ActivityIndicator />
            ) : (
              <Text className={isDark ? 'text-red-300' : 'text-red-600'}>
                Sign Out
              </Text>
            )}
          </Button>
        </View>
      </ScrollView>
    </>
  );
}

// ------- Sub components -------

function SettingRow({
  label,
  description,
  value,
  onValueChange,
}: {
  label: string;
  description?: string;
  value: boolean;
  onValueChange: (v: boolean) => void;
}) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <View className="flex-row items-center justify-between py-2">
      <View className="max-w-[75%]">
        <Text
          className={cn(
            'text-sm font-medium',
            isDark ? 'text-white' : 'text-black'
          )}
        >
          {label}
        </Text>
        {!!description && (
          <Text
            className={cn(
              'mt-0.5 text-xs',
              isDark ? 'text-neutral-400' : 'text-black/60'
            )}
          >
            {description}
          </Text>
        )}
      </View>
      <Switch value={value} onValueChange={onValueChange} />
    </View>
  );
}

function Divider() {
  return <View className="my-2 h-px bg-black/10" />;
}
