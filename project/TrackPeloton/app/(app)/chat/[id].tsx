import { useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";

const participants = {
  Coach: { color: "#A7C7E7", initial: "C" }, // blue bubble
  Alex: { color: "#E5E7EB", initial: "A" }, // gray bubble
  Sofia: { color: "#F9A8D4", initial: "S" }, // pink bubble
  John: { color: "#FBBF24", initial: "J" }, // yellow bubble
  Liu: { color: "#6EE7B7", initial: "L" }, // green bubble
  You: { color: "#4B7B7C", initial: "Y" }, // dark blue bubble
};

const exampleMessagesTeam1 = [
  { id: 1, sender: "Coach", text: "Thank you!", time: "7:13 PM" },
  { id: 2, sender: "Alex Carter", text: "How about next week?", time: "4:26 PM" },
  { id: 3, sender: "John Doe", text: "Yes, and Bob is coming as well", time: "10:42 AM" },
  { id: 4, sender: "Coach", text: "Rest well everyone, tomorrow is a recovery ride", time: "7:15 PM" },
];

const exampleMessagesLiuWei = [
  { id: 1, sender: "Liu Wei", text: "How'd the session go for you today?", time: "3:56 PM" },
  
];

const exampleMessagesSofiaKim = [
  { id: 2, sender: "You", text: "Are you coming tomorrow?", time: "10:13 PM" },
  { id: 1, sender: "Sofia Kim", text: "No, I'm not feeling well :(", time: "11:34 AM" },
];

function Avatar({ sender }: { sender: keyof typeof participants }) {
  const { color, initial } = participants[sender] || { color: '#E5E7EB', initial: sender[0] };
  return (
    <View style={[styles.avatar, { backgroundColor: color }]}> 
      <Text style={styles.avatarText}>{initial}</Text>
    </View>
  );
}

export default function ChatScreen() {
  const { id, name } = useLocalSearchParams();
  const [input, setInput] = useState("");
  const [infoVisible, setInfoVisible] = useState(false);
  type Message = { id: number; sender: string; text: string; time: string };
  let initialMessages: Message[] = [];
  let members = 1;
  if (id === "1") {
    initialMessages = exampleMessagesTeam1;
    members = 4;
  } else if (id === "2") {
    initialMessages = exampleMessagesLiuWei;
    members = 2;
  } else if (id === "3") {
    initialMessages = exampleMessagesSofiaKim;
    members = 2;
  }
  const [messages, setMessages] = useState<Message[]>(initialMessages);

  const sendMessage = () => {
    if (input.trim() === "") return;
    setMessages([...messages, { id: messages.length + 1, sender: "You", text: input, time: "Now" }]);
    setInput("");
  };

  return (
    <View style={styles.container}>
      {/* Header with group avatar, name, and member count */}
      <View style={styles.header}>
        <View style={styles.groupAvatar}><Text style={styles.groupAvatarText}>{name ? name[0] : "G"}</Text></View>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={styles.headerText}>{name ? name : "Team 1"}</Text>
          <Text style={styles.headerSubText}>{members} member{members > 1 ? "s" : ""}</Text>
        </View>
        <TouchableOpacity onPress={() => setInfoVisible(true)}>
          <View style={{
            width: 32,
            height: 32,
            borderRadius: 16,
            backgroundColor: '#e5e7eb',
            alignItems: 'center',
            justifyContent: 'center',
            shadowColor: '#000',
            shadowOpacity: 0.08,
            shadowRadius: 2,
          }}>
            <Text style={{
              color: '#4B7B7C',
              fontWeight: 'bold',
              fontSize: 18,
            }}>i</Text>
          </View>
        </TouchableOpacity>
      </View>
      {/* Info Popup */}
      {infoVisible && (
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 20 }}>
          <TouchableOpacity
            style={{ flex: 1 }}
            activeOpacity={1}
            onPress={() => setInfoVisible(false)}
          >
            <View style={{ flex: 1 }} />
          </TouchableOpacity>
          <View style={{ position: 'absolute', top: 60, right: 24 }}>
            <View style={{ backgroundColor: '#fff', borderRadius: 14, padding: 18, minWidth: 260, maxWidth: 320, alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.10, shadowRadius: 8, elevation: 8 }}>
              <TouchableOpacity style={popupStyles.option}>
                <Text style={popupStyles.optionText}>View shared media</Text>
              </TouchableOpacity>
              <TouchableOpacity style={popupStyles.option}>
                <Text style={popupStyles.optionText}>Search in conversation</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[popupStyles.option, { backgroundColor: '#fee2e2' }]}> 
                <Text style={[popupStyles.optionText, { color: '#dc2626', fontWeight: 'bold' }]}>Delete chat</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}
      {/* Messages */}
      <ScrollView style={styles.scrollView} contentContainerStyle={{ paddingBottom: 80 }}>
        {messages.length === 0 ? (
          <View style={{ alignItems: 'center', marginTop: 40 }}>
            <Text style={{ color: '#9ca3af', fontSize: 16 }}>No messages yet.</Text>
          </View>
        ) : (
          messages.map((msg) => {
            const isSelf = msg.sender === "You";
            const bubbleColor = participants[msg.sender as keyof typeof participants]?.color || '#E5E7EB';
            return (
              <View
                key={msg.id}
                style={[styles.messageRow, isSelf ? styles.messageRowSelf : styles.messageRowOther]}
              >
                {!isSelf && <Avatar sender={msg.sender as keyof typeof participants} />}
                <View style={[styles.bubble, { backgroundColor: bubbleColor }, isSelf ? styles.bubbleSelf : styles.bubbleOther]}>
                  {!isSelf && <Text style={styles.senderName}>{msg.sender}</Text>}
                  <Text style={[styles.messageText, isSelf ? styles.messageTextSelf : styles.messageTextOther]}>{msg.text}</Text>
                  <Text style={styles.messageMeta}>{msg.time}</Text>
                </View>
                {isSelf && <Avatar sender={msg.sender as keyof typeof participants} />}
              </View>
            );
          })
        )}
      </ScrollView>
      {/* Input */}
      <View style={styles.inputBar}>
        <TextInput
          style={styles.input}
          placeholder="Type a message..."
          value={input}
          onChangeText={setInput}
        />
        <TouchableOpacity style={styles.sendButton} onPress={sendMessage}>
          <Text style={styles.sendButtonText}>Send</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const popupStyles = StyleSheet.create({
  option: {
    width: '100%',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: '#f3f4f6',
    marginBottom: 8,
    alignItems: 'center',
  },
  optionText: {
    fontSize: 15,
    color: '#222',
  },
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 18,
    paddingHorizontal: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  groupAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#a5b4fc',
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupAvatarText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 22,
  },
  headerText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#222',
  },
  headerSubText: {
    fontSize: 13,
    color: '#6b7280',
    marginTop: 2,
  },
  headerIcon: {
    fontSize: 22,
    color: '#4B7B7C',
    marginLeft: 12,
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  messageRow: {
    marginBottom: 18,
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  messageRowSelf: {
    justifyContent: 'flex-end',
  },
  messageRowOther: {
    justifyContent: 'flex-start',
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 4,
    borderWidth: 2,
    borderColor: '#fff',
  },
  avatarText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 15,
  },
  bubble: {
    maxWidth: '70%',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
    marginBottom: 2,
  },
  bubbleSelf: {
    borderTopRightRadius: 0,
    marginLeft: 8,
  },
  bubbleOther: {
    borderTopLeftRadius: 0,
    marginRight: 8,
  },
  senderName: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#6b7280',
    marginBottom: 2,
  },
  messageText: {
    fontSize: 15,
  },
  messageTextSelf: {
    color: '#fff',
  },
  messageTextCoach: {
    color: '#222',
  },
  messageTextOther: {
    color: '#222',
  },
  messageMeta: {
    fontSize: 11,
    color: '#9ca3af',
    marginTop: 4,
    textAlign: 'right',
  },
  inputBar: {
    position: 'relative',
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    marginBottom: 16,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: '#f3f4f6',
    fontSize: 15,
    marginRight: 8,
  },
  sendButton: {
    backgroundColor: '#4B7B7C',
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingVertical: 8,
  },
  sendButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 15,
  },
});
