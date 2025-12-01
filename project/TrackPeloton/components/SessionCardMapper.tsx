import styles from '@/_utils/css';
import React from 'react';
import { View } from 'react-native';
import SessionCard, { SessionCardProps } from './SessionCard';

type SessionCardMapperProps = {
  sessionCards: SessionCardProps[];
  title: string | null;
  onStartTracking?: (card: SessionCardProps) => void;
  onOpenCalendar?: (card: SessionCardProps) => void;
};

type SessionCardMapperExtendedProps = {
  childrenProps: SessionCardMapperProps;
};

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
