import { appColorPallette } from "@/_utils/css";
import DateTimePicker from "@react-native-community/datetimepicker";
import React from "react";
import { Text, TouchableOpacity, View } from "react-native";

type TimeSelectorProps = {
  newTimeFormat: boolean;
  buttonText: string;
  time: Date;
  setTime: React.Dispatch<React.SetStateAction<Date>>;
};

const TimeSelector = ({
  newTimeFormat,
  buttonText,
  time,
  setTime,
}: TimeSelectorProps) => {
  const [show, setShow] = React.useState(false);
  //@ts-ignore
  const onChange = (event, selectedDate) => {
    const currentDate = selectedDate;
    setShow(false);
    setTime(currentDate);
  };
  return (
    <View>
      <TouchableOpacity onPress={() => setShow(true)}>
        <Text
          style={[
            {
              textAlign: "center",
              padding: 8,
              borderRadius: 8,
              backgroundColor: appColorPallette.buttonMainPallete[500],
            },
          ]}
        >
          {buttonText}
        </Text>
      </TouchableOpacity>
      {show && (
        <DateTimePicker
          value={time}
          mode={"time"}
          is24Hour={!newTimeFormat}
          onChange={onChange}
        />
      )}
    </View>
  );
};

export default TimeSelector;
