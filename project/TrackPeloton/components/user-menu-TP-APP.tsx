import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Text } from '@/components/ui/text';
import { IS_TEST_LOGGING_ENABLED } from '@/constants/constants';
import { useSession } from '@/context/authContext';
import { useTheme } from '@/context/themeContext';
import {
  logFirestoreCallSummary,
  resetFirestoreCallCounts,
} from '@/firebase/firestoreFunctions';
import { cn } from '@/lib/utils';
import { MOCK_USER } from '@/mock/constants';
import { FirebaseAuthUser } from '@/types/authTypes';
import { FontAwesome5, FontAwesome6 } from '@expo/vector-icons';
import { GoogleSignin, User } from '@react-native-google-signin/google-signin';
import type { TriggerRef } from '@rn-primitives/popover';
import { router, useSegments } from 'expo-router';
import { PlusIcon, SettingsIcon } from 'lucide-react-native';
import * as React from 'react';
import { View } from 'react-native';

export function UserMenu() {
  console.log('[UserMenu] Component rendering');

  const popoverTriggerRef = React.useRef<TriggerRef>(null);
  const [user] = React.useState<User>(GoogleSignin.getCurrentUser() as User);

  console.log('[UserMenu] User loaded:', {
    hasUser: !!user,
    name: user?.user?.name,
  });

  const { session } = useSession();
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  console.log('[UserMenu] Theme:', theme);

  //Extra step to be sure that value would not be null
  const [sessionUser] = React.useState<FirebaseAuthUser>(() => {
    try {
      const parsed = JSON.parse(session as string);
      console.log('[UserMenu] Session parsed:', {
        role: parsed.role,
        name: parsed.name,
      });
      return parsed;
    } catch (e) {
      console.error('[UserMenu] Failed to parse session:', e);
      return MOCK_USER; // Fallback to mock user if parsing fails
    }
  });

  const segments = useSegments() as string[];
  if (IS_TEST_LOGGING_ENABLED) {
    console.log('[UserMenu] Current Segments are:', segments);
  }

  const switchLayouts = React.useCallback(() => {
    try {
      if (segments.includes('(app-coach)')) {
        // Use replace instead of push to avoid navigation stack issues
        router.replace('/(app)/(app-athlete)/home');
      } else if (segments.includes('(app-athlete)')) {
        router.replace('/(app)/(app-coach)/home');
      }
    } catch (error) {
      console.error('[UserMenu] Navigation error in switchLayouts:', error);
    }
  }, [segments]);

  // Early return if user is not available
  if (!user?.user?.name) {
    console.log('[UserMenu] No user name, returning placeholder');
    return (
      <Button variant="ghost" size="icon" className="size-8 rounded-full">
        <View className="size-14 rounded-full bg-neutral-300" />
      </Button>
    );
  }

  console.log('[UserMenu] About to return main Popover JSX');

  return (
    <Popover>
      <PopoverTrigger asChild ref={popoverTriggerRef}>
        <Button variant="ghost" size="icon" className="size-8 rounded-full">
          <UserAvatar user={user} className="size-14" />
        </Button>
      </PopoverTrigger>

      <PopoverContent
        align="center"
        side="bottom"
        className={cn(
          'w-80 p-0',
          isDark
            ? 'border border-white/10 bg-neutral-900'
            : 'border border-black/10 bg-white'
        )}
      >
        {/* ----- Top User Info Area ----- */}
        <View
          className={cn(
            'gap-3 border-b p-3',
            isDark ? 'border-white/10' : 'border-black/10'
          )}
        >
          <View className="flex-row items-center gap-3">
            <UserAvatar user={user} className="size-12" />
            <View className="flex-1">
              <Text
                className={cn(
                  'font-medium leading-5',
                  isDark ? 'text-white' : 'text-black'
                )}
              >
                {user.user.name}
              </Text>
              <Text
                className={cn(
                  'text-sm font-normal leading-4',
                  isDark ? 'text-neutral-400' : 'text-black/70'
                )}
              >
                {sessionUser?.role
                  ? `Role: ${sessionUser.role.charAt(0).toUpperCase() + sessionUser.role.slice(1)}`
                  : 'Role: Unknown'}
              </Text>
              {user.user.email?.length ? (
                <Text
                  className={cn(
                    'text-sm font-normal leading-4',
                    isDark ? 'text-neutral-400' : 'text-black/70'
                  )}
                >
                  {user.user.email}
                </Text>
              ) : null}
            </View>
          </View>

          {/* Got rid of Sign Out button -> Moved to user-profile page */}

          <View className="flex flex-1 gap-1">
            {/* For Both Coach and Athlete */}
            <Button
              variant="outline"
              size="sm"
              className={cn(
                'flex-1',
                isDark
                  ? 'border-white/20 bg-neutral-900'
                  : 'border-slate-100 bg-white'
              )}
              onPress={() => {
                try {
                  popoverTriggerRef.current?.close();
                  router.push('/(app)/user-profile');
                } catch (error) {
                  console.error(
                    '[UserMenu] Navigation error to user-profile:',
                    error
                  );
                }
              }}
            >
              <Icon
                as={SettingsIcon}
                className={cn(
                  'size-4',
                  isDark ? 'text-white' : 'text-slate-900'
                )}
              />
              <Text
                className={cn(
                  'text-sm',
                  isDark ? 'text-white' : 'text-slate-900'
                )}
              >
                Manage Account
              </Text>
            </Button>

            {/* Coach Only */}
            {sessionUser.role === 'coach' && (
              <>
                {/* Switch Layouts */}
                <Button
                  variant="outline"
                  size="sm"
                  className={cn(
                    'flex-1',
                    isDark
                      ? 'border-white/20 bg-neutral-900'
                      : 'border-slate-100 bg-white'
                  )}
                  onPress={() => {
                    try {
                      popoverTriggerRef.current?.close();
                      switchLayouts();
                    } catch (error) {
                      console.error('[UserMenu] Switch layouts error:', error);
                    }
                  }}
                >
                  <FontAwesome5
                    name="user-graduate"
                    size={14}
                    color={isDark ? '#e5e7eb' : '#111827'}
                  />
                  <Text
                    className={cn(
                      'text-center text-sm',
                      isDark ? 'text-neutral-100' : 'text-slate-900'
                    )}
                  >
                    {segments.includes('(app-athlete)')
                      ? 'Go to Coach Side'
                      : 'Go to Athlete Side'}
                  </Text>
                </Button>

                {/* Athlete Manager */}
                <Button
                  variant="outline"
                  size="sm"
                  className={cn(
                    'mx-1 flex-1',
                    isDark
                      ? 'border-white/20 bg-neutral-900'
                      : 'border-slate-100 bg-white'
                  )}
                  onPress={() => {
                    try {
                      popoverTriggerRef.current?.close();
                      router.push('/(app)/athlete-manager');
                    } catch (error) {
                      console.error(
                        '[UserMenu] Navigation error to athlete-manager:',
                        error
                      );
                    }
                  }}
                >
                  <FontAwesome6
                    name="people-group"
                    size={14}
                    color={isDark ? '#e5e7eb' : '#111827'}
                  />
                  <Text
                    className={cn(
                      'text-center text-sm',
                      isDark ? 'text-neutral-100' : 'text-slate-900'
                    )}
                  >
                    Go To Athlete Manager
                  </Text>
                </Button>

                {IS_TEST_LOGGING_ENABLED && (
                  <View className="flex-row gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      className={cn(
                        'flex-1 border bg-amber-50',
                        isDark
                          ? 'border-amber-400 bg-amber-900/20'
                          : 'border-amber-300'
                      )}
                      onPress={() => {
                        logFirestoreCallSummary();
                      }}
                    >
                      <Text
                        className={cn(
                          'text-center text-xs',
                          isDark ? 'text-amber-200' : 'text-amber-800'
                        )}
                      >
                        📊 DB Stats
                      </Text>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className={cn(
                        'flex-1 border bg-red-50',
                        isDark
                          ? 'border-red-400 bg-red-900/20'
                          : 'border-red-300'
                      )}
                      onPress={() => {
                        resetFirestoreCallCounts();
                      }}
                    >
                      <Text
                        className={cn(
                          'text-center text-xs',
                          isDark ? 'text-red-200' : 'text-red-800'
                        )}
                      >
                        🔄 Reset
                      </Text>
                    </Button>
                  </View>
                )}
              </>
            )}
          </View>
        </View>

        {/* ----- Add Account Button ----- */}
        <Button
          variant="ghost"
          size="lg"
          className={cn(
            'h-16 justify-start gap-3 rounded-none rounded-b-md px-3 sm:h-14',
            isDark ? 'bg-neutral-900' : 'bg-white'
          )}
          onPress={() => {
            // TODO: Navigate to add account screen
          }}
        >
          <View className="size-10 items-center justify-center">
            <View
              className={cn(
                'size-7 items-center justify-center rounded-full border border-dashed',
                isDark
                  ? 'border-neutral-600 bg-neutral-800'
                  : 'border-slate-300 bg-slate-100'
              )}
            >
              <Icon
                as={PlusIcon}
                className={cn(
                  'size-5',
                  isDark ? 'text-neutral-100' : 'text-slate-800'
                )}
              />
            </View>
          </View>
          <Text
            className={cn(
              'text-base',
              isDark ? 'text-neutral-100' : 'text-slate-900'
            )}
          >
            Add account
          </Text>
        </Button>
      </PopoverContent>
    </Popover>
  );
}

function UserAvatar({
  className,
  user,
  ...props
}: Omit<React.ComponentProps<typeof Avatar>, 'alt'> & { user: User }) {
  if (!user?.user?.name) {
    return null;
  }

  return (
    <Avatar
      alt={`${user.user.name}'s avatar`}
      className={cn('size-8', className)}
      {...props}
    >
      <AvatarImage source={{ uri: user.user.photo as string }} />
      <AvatarFallback>
        <Text>{String(user.user.name ?? 'User')}</Text>
      </AvatarFallback>
    </Avatar>
  );
}
