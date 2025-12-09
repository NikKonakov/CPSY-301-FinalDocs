/**
 * SessionCardMapper component - Renders a list of training session cards
 * 
 * A mapper component that:
 * - Takes an array of session data
 * - Renders each session as a SessionCard component
 * - Handles key generation for list rendering
 * - Passes through action callbacks (tracking, calendar)
 * - Memoizes the list for performance optimization
 * 
 * Used in home screens, calendar views, and session lists to display multiple sessions.
 * 
 * @component
 */

import styles from '@/_utils/css';
import React from 'react';
import { View } from 'react-native';
import SessionCard, { SessionCardProps } from './SessionCard';

/**
 * Props for SessionCardMapper component
 * 
 * @interface SessionCardMapperProps
 * @property {SessionCardProps[]} sessionCards - Array of session card data
 * @property {string | null} title - Optional title for the session list
 * @property {function} [onStartTracking] - Callback when user starts tracking a session
 * @property {function} [onOpenCalendar] - Callback when user opens calendar from a session
 */
type SessionCardMapperProps = {
  sessionCards: SessionCardProps[];
  title: string | null;
  onStartTracking?: (card: SessionCardProps) => void;
  onOpenCalendar?: (card: SessionCardProps) => void;
};

/**
 * Extended props type (reserved for future use)
 * @interface SessionCardMapperExtendedProps
 */
type SessionCardMapperExtendedProps = {
  childrenProps: SessionCardMapperProps;
};

/**
 * SessionCardMapper - Renders a list of session cards
 * 
 * @param {SessionCardMapperProps} props - Component props
 * @returns {JSX.Element} List of session cards
 * 
 * @example
 * ```tsx
 * const sessions = [
 *   {
 *     cardTitle: "Morning Training",
 *     time: { startTime: new Date(), endTime: new Date() },
 *     location: { locationName: "Track", latitude: 0, longitude: 0 },
 *     coachNote: "Focus on intervals",
 *     meta: { eventId: "session-1" }
 *   }
 * ];
 * 
 * <SessionCardMapper
 *   sessionCards={sessions}
 *   title="Today's Sessions"
 *   onStartTracking={(card) => console.log('Start', card)}
 * />
 * ```
 */
export const SessionCardMapper = (props: SessionCardMapperProps) => {
  const listOfCards = React.useMemo(() => props.sessionCards, [props.sessionCards]);

  return (
    <View>
      <View style={styles.scrollViewBox}>
        {listOfCards.map((card, index) => {
          const startTime = card?.time?.startTime;
          const timestamp =
            startTime instanceof Date && !isNaN(startTime.getTime())
              ? startTime.getTime()
              : Date.now();
          const fallbackKey = `${card?.cardTitle || 'session'}-${timestamp}-${index}`;

          return (
            <SessionCard
              key={card?.meta?.eventId ?? fallbackKey}
              cardTitle={card.cardTitle}
              time={card.time}
              location={card.location}
              coachNote={card.coachNote}
              timeFormat={card.timeFormat}
              permissionLevel={card.permissionLevel}
              isTracking={card.isTracking}
              meta={card.meta}
              teamName={card.teamName}
              teamColor={card.teamColor}
              onStartTracking={props.onStartTracking}
              onOpenCalendar={props.onOpenCalendar}
              showActions={card.showActions}
            />
          );
        })}
      </View>
    </View>
  );
};

export const SessionCardMapperByDate = (props: SessionCardMapperExtendedProps) => {
  const pProps = props.childrenProps;

  const sorted = React.useMemo(
    () =>
      [...pProps.sessionCards].sort((a, b) => {
        const aTime =
          a.time?.startTime instanceof Date
            ? a.time.startTime.getTime()
            : new Date(a.time?.startTime || 0).getTime();
        const bTime =
          b.time?.startTime instanceof Date
            ? b.time.startTime.getTime()
            : new Date(b.time?.startTime || 0).getTime();
        return aTime - bTime;
      }),
    [pProps.sessionCards]
  );

  return (
    <SessionCardMapper
      title={pProps.title}
      sessionCards={sorted}
      onStartTracking={pProps.onStartTracking}
      onOpenCalendar={pProps.onOpenCalendar}
    />
  );
};
