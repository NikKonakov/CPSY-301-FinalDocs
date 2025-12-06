import styles from '@/_utils/css';
import React from 'react';
import { Text, TextInput, View } from 'react-native';

type SessionCardTextInputComponentProps = {
  title: string;
  value: string;
  onChangeText: React.Dispatch<React.SetStateAction<string>>;
  isMultiline?: boolean;
};

const SessionCardTextInputComponent = ({
  title,
  value,
  onChangeText,
  isMultiline = false,
}: SessionCardTextInputComponentProps) => {
  return (
    <View>
      <Text>{title + ':'}</Text>
      <TextInput
        style={styles.modalContentInput}
        value={value}
        onChangeText={onChangeText}
        multiline={isMultiline}
        //TODO: Understand what these options do!
        //for number of lines, it's ternary operator that decides amount of lines based on isMultiline prop
        numberOfLines={isMultiline ? 4 : 1}
        textAlignVertical={isMultiline ? 'top' : 'center'}
      ></TextInput>
    </View>
  );
};

export default SessionCardTextInputComponent;
