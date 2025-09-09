import React from "react";
import { ScrollView, Text } from "react-native-gesture-handler";
import SessionCard, { SessionCardProps } from "./SessionCard";

type Props = {
  // parallaxProps: ParallaxScrollViewProps;
  sessionCards: SessionCardProps[];
};

// type ParallaxScrollViewProps = {
//   headerImage: React.ReactElement;
//   headerBackgroundColor: { dark: string; light: string };
//   children: React.ReactNode;
// };

export const SessionCardMapper = (props: Props) => {
  const [pProps] = React.useState<Props>(props);
  //Sort all the cards by starting time in desc order
  const [listOfCards] = React.useState(
    pProps.sessionCards.sort((a, b) => {
      if (a.time.startTime > b.time.startTime) {
        return 1;
      } else if (a.time.startTime < b.time.startTime) {
        return -1;
      } else {
        return 0;
      }
    })
  );
  return (
    //Better to use flatList to parse long list of data. Since Scrollview loads all the data at the same time
    <ScrollView>
      {pProps.sessionCards.map((card, index) => (
        <SessionCard
          key={index}
          cardTitle={card.cardTitle}
          time={card.time}
          location={card.location}
          coachNote={card.coachNote}
          timeFormat={card.timeFormat}
          permissionLevel={card.permissionLevel}
          isTracking={card.isTracking}
        />
      ))}
      {/* <SessionCard
        cardTitle="Morning Ride"
        time={{
          startTime: new Date("2024-06-01T07:00:00"),
          endTime: new Date("2024-06-01T08:00:00"),
        }}
        location={{
          locationName: "City Park Loop",
        }}
        coachNote="Focus on maintaining a steady pace in Zone 3 (75 - 85 FTP)."
        timeFormat={12}
        permissionLevel={1}
      />
      <SessionCard
        cardTitle="Evening Session"
        time={{
          startTime: new Date("2024-06-01T19:00:00"),
          endTime: new Date("2024-06-01T20:30:00"),
        }}
        location={{ locationName: "Science Park River Loop" }}
        coachNote="Ride steady in Zone 2 (60 - 75 FTP). No sprinting."
        timeFormat={12}
        permissionLevel={1}
      /> */}
    </ScrollView>
  );
};
