import styles, { appColorPallette } from "@/_utils/css";
import { FontAwesome6 } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import { BlurView } from "expo-blur";
import React, { SetStateAction } from "react";
import { Modal, Text, TextInput, TouchableOpacity, View } from "react-native";
import { SessionCardLocation, SessionCardTime } from "../SessionCard";

//GPT suggests to create an interface for the props in order to silence the errors.
interface SessionCardEditModalProps {
  isModalOpen: boolean;
  setIsModalOpen: React.Dispatch<SetStateAction<boolean>>;
  time: SessionCardTime;
  setTime: React.Dispatch<SetStateAction<SessionCardTime>>;
  location: SessionCardLocation;
  setLocation: React.Dispatch<SetStateAction<SessionCardLocation>>;
  coachNote: string;
  setCoachNote: React.Dispatch<SetStateAction<string>>;
  timeFormatAM: boolean;
  setTimeFormat: React.Dispatch<SetStateAction<boolean>>;
  cardTitle: string;
  setCardTitle: React.Dispatch<SetStateAction<string>>;
}

const ComponentName = ({
  isModalOpen,
  setIsModalOpen,
  time,
  setTime,
  location,
  setLocation,
  coachNote,
  setCoachNote,
  //I don't know how this works...
  timeFormatAM: timeFormat,
  setTimeFormat,
  cardTitle,
  setCardTitle,
}: SessionCardEditModalProps) => {
  const [newTime, setNewTime] = React.useState<SessionCardTime>(time);
  const [newLocation, setNewLocation] =
    React.useState<SessionCardLocation>(location);
  const [newCoachNote, setNewCoachNote] = React.useState<string>(coachNote);
  const [newTimeFormat, setNewTimeFormat] = React.useState<boolean>(timeFormat);
  const [newCardTitle, setNewCardTitle] = React.useState<string>(cardTitle);
  const saveAndExit = () => {
    /**
     * Save logic for the modal
     */
    setCardTitle(newCardTitle);
    setLocation(newLocation);
    setTime(newTime);
    setCoachNote(newCoachNote);
    setTimeFormat(newTimeFormat);
    //Hides the modal
    setIsModalOpen(false);
  };
  return (
    <>
      <Modal
        animationType="fade"
        visible={isModalOpen}
        transparent={true}
        onRequestClose={() => {
          setIsModalOpen(false);
        }}
        style={styles.modalBackground}
      >
        {/* Suggestion from ChatGPT to create a blur view */}
        <BlurView intensity={100} tint="dark" style={styles.modalBackground}>
          <View style={styles.modalContent}>
            <TouchableOpacity
              style={{
                position: "absolute",
                top: 5,
                right: 5,
              }}
              onPress={() => setIsModalOpen(false)}
            >
              <FontAwesome6 name="window-close" size={24} color="black" />
            </TouchableOpacity>
            <Text>Edit Card Data</Text>
            <View>
              <Text>Card Title:</Text>
              <TextInput
                style={styles.modalContentInput}
                value={newCardTitle}
                onChangeText={setNewCardTitle}
              ></TextInput>
            </View>
            <View>
              <Text>Time:</Text>
              {/* <DateTimePicker
                value={new Date()}
                minimumDate={new Date()}
                maximumDate={new Date()}
              /> */}
            </View>
            {/* <View>
              <Text>Location</Text>
              <TextInput
                value={newLocation.locationName}
                onChangeText={setNewLocation(newLocation)}
              ></TextInput>
            </View> */}
            <View>
              <Text>Note</Text>
              <TextInput
                value={newCoachNote}
                onChangeText={setNewCoachNote}
              ></TextInput>
            </View>
            <TouchableOpacity
              onPress={() => {
                saveAndExit();
              }}
            >
              <Text
                style={[
                  styles.buttonTextPrimary,
                  {
                    textAlign: "center",
                    backgroundColor:
                      appColorPallette.buttonSecondaryPallete[500],
                    padding: 8,
                    borderRadius: 8,
                  },
                ]}
              >
                Save & Exit
              </Text>
            </TouchableOpacity>
          </View>
        </BlurView>
      </Modal>
    </>
  );
};

export default ComponentName;
