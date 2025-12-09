/**
 * UserHeader component - User profile display card
 * 
 * Displays comprehensive user information in a card format:
 * - Profile photo/avatar with fallback initials
 * - User name and email
 * - Role badge (Coach/Athlete/Admin)
 * - Optional team name
 * 
 * Features:
 * - Theme-aware styling (light/dark mode)
 * - Rounded avatar with border
 * - Role-based color coding
 * - Responsive layout
 * 
 * @component
 */

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Text } from '@/components/ui/text';
import { useTheme } from '@/context/themeContext';
import { cn } from '@/lib/utils';
import { View } from 'react-native';

/**
 * UserHeader - Renders user profile information card
 * 
 * @param {Object} props - Component props
 * @param {string} props.name - User's display name
 * @param {string} props.email - User's email address
 * @param {'coach' | 'athlete' | 'admin'} props.role - User's role in the system
 * @param {string | null} [props.photoUrl] - URL to user's profile photo
 * @param {string} [props.teamName] - Name of user's team (if applicable)
 * @returns {JSX.Element} User profile card
 * 
 * @example
 * ```tsx
 * <UserHeader
 *   name="John Doe"
 *   email="john.doe@example.com"
 *   role="athlete"
 *   photoUrl="https://example.com/photo.jpg"
 *   teamName="Elite Squad"
 * />
 * ```
 */
export function UserHeader({
  name,
  email,
  role,
  photoUrl,
  teamName,
}: {
  name: string;
  email: string;
  role: 'coach' | 'athlete' | 'admin';
  photoUrl?: string | null;
  teamName?: string;
}) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <View
      className={cn(
        'rounded-2xl p-4',
        isDark ? 'border border-white/10 bg-neutral-900' : 'border border-black/0 bg-[#f6f7fb]'
      )}
    >
      <View className="flex-row items-center gap-4">
        <Avatar
          alt={`${name}'s avatar`}
          className={cn(
            'h-16 w-16 overflow-hidden rounded-full',
            isDark ? 'border border-white/10' : 'border border-black/5'
          )}
        >
          {photoUrl ? (
            <AvatarImage source={{ uri: photoUrl }} className="h-full w-full" resizeMode="cover" />
          ) : (
            <AvatarFallback>
              <Text className={cn('text-xl', isDark ? 'text-white' : 'text-black')}>
                {name?.[0] ?? 'U'}
              </Text>
            </AvatarFallback>
          )}
        </Avatar>

        <View className="flex-1">
          <View className="flex-row items-center gap-2">
            <Text className={cn('text-xl font-semibold', isDark ? 'text-white' : 'text-black')}>
              {name}
            </Text>

            {/* Role badge */}
            <View
              className={cn(
                'rounded-full border px-2 py-0.5',
                isDark ? 'border-white/10 bg-neutral-800' : 'border-black/10 bg-white/70'
              )}
            >
              <Text
                className={cn(
                  'text-[11px] font-medium',
                  isDark ? 'text-neutral-300' : 'text-gray-600'
                )}
              >
                {role.charAt(0).toUpperCase() + role.slice(1)}
              </Text>
            </View>
          </View>

          {!!email && (
            <Text className={cn('mt-0.5 text-sm', isDark ? 'text-neutral-400' : 'text-black/60')}>
              {email}
            </Text>
          )}

          {role === 'athlete' && !!teamName && (
            <View
              className={cn(
                'mt-1 rounded-full border px-3 py-1',
                isDark ? 'border-white/10 bg-neutral-800' : 'border-black/10 bg-white/70'
              )}
              style={{ alignSelf: 'flex-start' }}
            >
              <Text
                className={cn('text-xs font-medium', isDark ? 'text-neutral-300' : 'text-black')}
              >
                Team: {teamName}
              </Text>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}
