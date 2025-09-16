import { FontAwesome } from "@expo/vector-icons";
import { useLocalSearchParams } from "expo-router";
import { initializeApp } from "firebase/app";
import { addDoc, collection, deleteDoc, doc, getDocs, getFirestore, onSnapshot, orderBy, query, serverTimestamp } from "firebase/firestore";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { getAvatarColor } from "../(app)/messenger";
import firebaseConfig from "../../firebase/firebaseConfig";

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
type AvatarProps = { name: string; actualName?: string };

function Avatar({ name, actualName }: AvatarProps) {
  const displayName = actualName || name;
  const color = getAvatarColor(displayName);
  const initial = displayName && typeof displayName === 'string' && displayName.length > 0
    ? displayName.trim()[0].toUpperCase()
    : '?';
  return (
    <View style={[styles.avatar, { backgroundColor: color, justifyContent: 'center', alignItems: 'center' }]}> 
      <Text style={styles.avatarText}>{initial}</Text>
    </View>
  );
}

export default function ChatScreen() {
  const router = require('expo-router').useRouter();
  // Use chatId instead of id
  const { chatId, name } = useLocalSearchParams();
  const [input, setInput] = useState("");
  const [infoVisible, setInfoVisible] = useState(false);
  const [messages, setMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const members = 2;

  // Delete chat and its messages
  const deleteChat = async () => {
    if (!chatId) return;
    try {
      const messagesRef = collection(db, "conversations", String(chatId), "messages");
      const messagesSnap = await getDocs(messagesRef);
      for (const msgDoc of messagesSnap.docs) {
        await deleteDoc(msgDoc.ref);
      }
      await deleteDoc(doc(db, "conversations", String(chatId)));
      setInfoVisible(false);
      router.replace({ pathname: '/(app)/messenger', params: { fromDelete: '1' } });
    } catch (error) {
      console.error("Error deleting chat:", error);
    }
  };
  
  // Listen for Firestore updates for this chat
  useEffect(() => {
    if (!chatId) {
      setLoading(false); // Fallback if no id
      return;
    }
    const q = query(
      collection(db, "conversations", String(chatId), "messages"),
      orderBy("createdAt", "asc")
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      // Debug: log raw docs
      console.log("Firestore snapshot docs:", snapshot.docs.map(d => d.data()));
      const msgs = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      setMessages(msgs);
      setLoading(false);
      setError(null); // Clear error on success
    }, (error) => {
      console.error("Firestore error:", error);
      setLoading(false); // Ensure loading is false on error
      setError("Failed to load messages. Please try again.");
    });
    // Fallback timeout in case Firestore hangs
    const timeout = setTimeout(() => setLoading(false), 5000);
    return () => {
      unsubscribe();
      clearTimeout(timeout);
    };
  }, [chatId]);

  const sendMessage = async () => {
    if (input.trim() === "" || !chatId) return;
    try {
      await addDoc(collection(db, "conversations", String(chatId), "messages"), {
        sender: "You",
        text: input,
        createdAt: serverTimestamp(),
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      });
      setInput("");
    } catch (error) {
      console.error("Error sending message:", error);
    }
  };

  return (
    <View style={styles.container}>
      {/* Header with group avatar, name, and member count - moved to top */}
      <View style={styles.header}>
        {/* Back button to the left of avatar */}
        <TouchableOpacity onPress={() => router.back()} style={{ marginRight: 10 }}>
          <FontAwesome name="arrow-left" size={22} color="#4B7B7C" />
        </TouchableOpacity>
        {/* Avatar */}
        <View style={[styles.groupAvatar, { backgroundColor: getAvatarColor(name as string), justifyContent: 'center', alignItems: 'center' }]}> 
          <View style={{ alignItems: 'center', justifyContent: 'center' }}>
            <FontAwesome name="user" size={28} color="#fff" />
          </View>
        </View>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={styles.headerText}>{name ? name : "Team"}</Text>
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
        <View
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 20 }}
          pointerEvents="box-none"
        >
          <TouchableOpacity
            style={{ flex: 1 }}
            activeOpacity={1}
            onPress={() => setInfoVisible(false)}
          >
            <View style={{ flex: 1 }} />
          </TouchableOpacity>
          <View style={{ position: 'absolute', top: 60, right: 24 }}>
            <View style={{ backgroundColor: '#fff', borderRadius: 14, padding: 18, minWidth: 260, maxWidth: 320, alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.10, shadowRadius: 8, elevation: 8 }}>
              <TouchableOpacity style={popupStyles.option} onPress={() => {}}>
                <Text style={popupStyles.optionText}>Create group chat with {name}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={popupStyles.option} onPress={() => {}}>
                <Text style={popupStyles.optionText}>View shared media</Text>
              </TouchableOpacity>
              <TouchableOpacity style={popupStyles.option} onPress={() => {}}>
                <Text style={popupStyles.optionText}>Search in conversation</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[popupStyles.option, { backgroundColor: '#fee2e2' }]} onPress={deleteChat}> 
                <Text style={[popupStyles.optionText, { color: '#dc2626', fontWeight: 'bold' }]}>Delete chat</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}
      {/* Messages */}
      {loading ? (
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          <ActivityIndicator size="large" color="#4B7B7C" />
        </View>
      ) : error ? (
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          <Text style={{ color: '#dc2626', fontSize: 16 }}>{error}</Text>
        </View>
      ) : (
        <ScrollView style={styles.scrollView} contentContainerStyle={{ paddingBottom: 80 }}>
          {messages.length === 0 ? (
            <View style={{ alignItems: 'center', marginTop: 40 }}>
              <Text style={{ color: '#9ca3af', fontSize: 16 }}>No messages yet</Text>
            </View>
          ) : (
            messages.map((msg) => {
              const isSelf = msg.sender === "You";
              return (
                <View
                  key={msg.id}
                  style={[styles.messageRow, isSelf ? styles.messageRowSelf : styles.messageRowOther]}
                >
                  {!isSelf && <Avatar name={msg.sender} />}
                  <View style={[styles.bubble, isSelf ? styles.bubbleSelf : styles.bubbleOther]}>
                    {!isSelf && <Text style={styles.senderName}>{msg.sender}</Text>}
                    <Text style={[styles.messageText, isSelf ? styles.messageTextSelf : styles.messageTextOther]}>{msg.text || "No message"}</Text>
                    <Text style={styles.messageMeta}>{msg.time || ""}</Text>
                  </View>
                  {isSelf && (
                    <View style={[styles.avatar, { backgroundColor: '#4B7B7C', justifyContent: 'center', alignItems: 'center' }]}> 
                      <Text style={[styles.avatarText, { color: '#fff' }]}>Y</Text>
                    </View>
                  )}
                </View>
              );
            })
          )}
        </ScrollView>
      )}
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
    marginTop: 50, // <-- Added to move header down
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
    backgroundColor: '#4B7B7C',
  },
  bubbleOther: {
    borderTopLeftRadius: 0,
    marginRight: 8,
    backgroundColor: '#E3F2FD',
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
