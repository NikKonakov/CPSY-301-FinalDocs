import styles from "@/_utils/css";
import React from "react";
import { View } from "react-native";
import { ScrollView } from "react-native-gesture-handler";
import SessionCard, { SessionCardProps } from "./SessionCard";

type SessionCardMapperProps = {
  // parallaxProps: ParallaxScrollViewProps;
  sessionCards: SessionCardProps[];
  title: string | null;
  onStartTracking?: (card: SessionCardProps) => void;
  onOpenCalendar?: (card: SessionCardProps) => void;
};

type SessionCardMapperExtendedProps = {
  childrenProps: SessionCardMapperProps;
};

export const SessionCardMapper = (props: SessionCardMapperProps) => {
  // Recompute the sorted list whenever the input list changes.
  const listOfCards = React.useMemo(() => {
    // Clone then sort to avoid mutating the incoming array
    return [...props.sessionCards].sort(
      (a, b) => a.time.startTime.getTime() - b.time.startTime.getTime()
    );
  }, [props.sessionCards]);

  return (
    // For really long lists, consider FlatList for better perf.
    <View>
      <ScrollView style={styles.scrollViewBox}>
        {listOfCards.map((card) => (
          <SessionCard
            // Prefer a stable unique key (eventId if available, otherwise a composite fallback)
            key={card.meta?.eventId ?? `${card.cardTitle}-${card.time.startTime.getTime()}`}
            cardTitle={card.cardTitle}
            time={card.time}
            location={card.location}
            coachNote={card.coachNote}
            timeFormat={card.timeFormat}
            permissionLevel={card.permissionLevel}
            isTracking={card.isTracking}
            meta={card.meta}
            teamName={card.teamName}
            onStartTracking={props.onStartTracking}
            onOpenCalendar={props.onOpenCalendar}
          />
        ))}
      </ScrollView>
    </View>
  );
};
export const SessionCardMapperByDate = (props: SessionCardMapperExtendedProps) => {
  const pProps = props.childrenProps;

  return (
    <SessionCardMapper
      title={pProps.title}
      sessionCards={pProps.sessionCards}
      onStartTracking={pProps.onStartTracking}
      onOpenCalendar={pProps.onOpenCalendar}
    />
  );
};
