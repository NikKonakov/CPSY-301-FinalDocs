import styles, { appColorPallette } from '@/_utils/css';
import { FontAwesome6 } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import React, { SetStateAction } from 'react';
import { Modal, Text, TouchableOpacity, View } from 'react-native';
import { SessionCardLocation, SessionCardTime } from '../SessionCard';
import SessionCardTextInputComponent from './SessionCardInputTextComponent';
import TimeSelector from './TimeSelector';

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

const SessionCardEditModal = ({
  //Passing all upper state functions to save the data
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
  //Local states for the modal
  const [startTime, setStartTime] = React.useState<Date>(time.startTime);
  const [endTime, setEndTime] = React.useState<Date>(time.endTime);
  const [newLocation, setNewLocation] =
    React.useState<SessionCardLocation>(location);
  const [newCoachNote, setNewCoachNote] = React.useState<string>(coachNote);
  const [newTimeFormat, setNewTimeFormat] = React.useState<boolean>(timeFormat);
  const [newCardTitle, setNewCardTitle] = React.useState<string>(cardTitle);

  const saveAndExit = () => {
    /**
     * Save logic for the modal
     */
    setCardTitle(newCardTitle.trim());
    setLocation(newLocation);
    setTime({ startTime, endTime });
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
                position: 'absolute',
                top: 5,
                right: 5,
              }}
              onPress={() => setIsModalOpen(false)}
            >
              <FontAwesome6 name="window-close" size={24} color="black" />
            </TouchableOpacity>
            <Text
              style={[
                {
                  display: 'flex',
                  textAlign: 'center',
                  marginBottom: 12,
                  fontSize: 18,
                },
              ]}
            >
              Edit Card Data
            </Text>
            <SessionCardTextInputComponent
              title={'Card Title'}
              value={newCardTitle}
              onChangeText={setNewCardTitle}
            />
            {/* Time Components */}
            <Text>Time:</Text>
            <TimeSelector
              newTimeFormat={newTimeFormat}
              buttonText={'Select Start Time'}
              time={startTime}
              setTime={setStartTime}
            ></TimeSelector>
            <View style={[styles.line, { padding: 3 }]}></View>
            <TimeSelector
              newTimeFormat={newTimeFormat}
              buttonText={'Select End Time'}
              time={endTime}
              setTime={setEndTime}
            ></TimeSelector>
            {/* <View>
              <Text>Location</Text>
              <TextInput
                value={newLocation.locationName}
                onChangeText={setNewLocation(newLocation)}
              ></TextInput>
            </View> */}
            <SessionCardTextInputComponent
              title="Coach's Note"
              value={newCoachNote}
              onChangeText={setNewCoachNote}
              isMultiline={true}
            />
            <TouchableOpacity
              onPress={() => {
                saveAndExit();
              }}
            >
              <Text
                style={[
                  styles.buttonTextPrimary,
                  {
                    textAlign: 'center',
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

export default SessionCardEditModal;
