/**
 * ExternalLink component - Link that opens external URLs in browser
 * 
 * A wrapper around Expo Router's Link component that handles external URLs properly:
 * - Web: Opens in new tab (default behavior)
 * - Native (iOS/Android): Opens in-app browser using expo-web-browser
 * 
 * Prevents default behavior on native to avoid opening device's default browser,
 * providing a better user experience with an in-app browser.
 * 
 * @component
 */

import { Href, Link } from 'expo-router';
import { openBrowserAsync } from 'expo-web-browser';
import { type ComponentProps } from 'react';
import { Platform } from 'react-native';

/**
 * Props for ExternalLink component
 * 
 * @interface Props
 * @extends Omit<ComponentProps<typeof Link>, 'href'>
 * @property {Href & string} href - External URL to open
 */
type Props = Omit<ComponentProps<typeof Link>, 'href'> & {
  href: Href & string;
};

/**
 * ExternalLink - Renders a link that opens external URLs appropriately per platform
 * 
 * @param {Props} props - Component props (href and all Link component props)
 * @returns {JSX.Element} Platform-aware external link
 * 
 * @example
 * ```tsx
 * <ExternalLink href="https://trackpeloton.com">
 *   Visit our website
 * </ExternalLink>
 * 
 * <ExternalLink href="https://docs.trackpeloton.com/help">
 *   <Text>Help Documentation</Text>
 * </ExternalLink>
 * ```
 */
export function ExternalLink({ href, ...rest }: Props) {
  return (
    <Link
      target="_blank"
      {...rest}
      href={href}
      onPress={async (event) => {
        if (Platform.OS !== 'web') {
          // Prevent the default behavior of linking to the default browser on native.
          event.preventDefault();
          // Open the link in an in-app browser.
          await openBrowserAsync(href);
        }
      }}
    />
  );
}
