import { useRouter } from "expo-router";
import { initializeApp } from "firebase/app";
import { addDoc, collection, getDocs, getFirestore, onSnapshot, orderBy, query } from "firebase/firestore";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import firebaseConfig from "../../firebase/firebaseConfig";

// Initialize Firebase app
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Generate a random pastel color for the avatar
export function getAvatarColor(name: string) {
  const normalized = name.trim().toLowerCase();
  let hash = 0;
  for (let i = 0; i < normalized.length; i++) hash += normalized.charCodeAt(i);
  const hue = hash % 360;
  return `hsl(${hue}, 70%, 85%)`;
}

import { FontAwesome } from "@expo/vector-icons";
function Avatar({ name }: { name: string }) {
  const color = getAvatarColor(name);
  return (
    <View style={[styles.avatar, { backgroundColor: color, justifyContent: 'center', alignItems: 'center' }]}>
      <FontAwesome name="user" size={24} color="#fff" />
    </View>
  );
}

export default function Messenger() {
  const router = useRouter();
  const navItems = [
    { name: "home", route: "/(app)", icon: "home" },
    { name: "calendar", route: "/(app)/calendar", icon: "calendar" },
    { name: "performance", route: "/(app)/performance", icon: "line-chart" },
    { name: "messenger", route: "/(app)/messenger", icon: "comments" },
  ];
  const currentRoute = "/(app)/messenger";
  const activeColor = "#4B7B7C";
  const inactiveColor = "#7c8a9a";

  // Popup state and input
  const [showInput, setShowInput] = useState(false);
  const [chatName, setChatName] = useState("");
  const [conversations, setConversations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  function getRandomPastelColor() {
    const hue = Math.floor(Math.random() * 360);
    return `hsl(${hue}, 70%, 85%)`;
  }

  const handleAddChat = async () => {
    if (chatName.trim()) {
      try {
        await addDoc(collection(db, "conversations"), {
          name: chatName.trim(),
          lastMessage: "No messages yet",
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          avatarColor: getRandomPastelColor(),
          unreadCount: 0,
        });
        setChatName("");
        setShowInput(false);
      } catch (error) {
        console.error("Error adding chat:", error);
      }
    }
  };

  // Listen for Firestore updates
  useEffect(() => {
    const q = query(collection(db, "conversations"), orderBy("time", "desc"));
    const unsubscribe = onSnapshot(q, async (snapshot) => {
      const convs = await Promise.all(snapshot.docs.map(async (doc) => {
        const data = { id: doc.id, ...doc.data() };
        // Fetch last message from messages subcollection
        const messagesRef = collection(db, "conversations", doc.id, "messages");
        const lastMsgQuery = query(messagesRef, orderBy("createdAt", "desc"));
        const lastMsgSnap = await getDocs(lastMsgQuery);
        let lastMessage = "No messages yet";
        if (!lastMsgSnap.empty) {
          const lastMsgDoc = lastMsgSnap.docs[0];
          lastMessage = lastMsgDoc.data().text || lastMessage;
        }
        return { ...data, lastMessage };
      }));
      setConversations(convs);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerText}>Messenger</Text>
        {/* Always show edit button */}
        <TouchableOpacity onPress={() => setShowInput(true)}>
          <FontAwesome name="edit" size={22} color={activeColor} />
        </TouchableOpacity>
      </View>
      {/* Conversation List */}
      {loading ? (
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          <ActivityIndicator size="large" color={activeColor} />
        </View>
      ) : (
        <ScrollView style={styles.scrollView}>
          {conversations.map((conv) => (
            <TouchableOpacity
              key={conv.id}
              style={styles.row}
              onPress={() => router.push({ pathname: '/(app)/chat/[id]', params: { id: conv.id, name: conv.name } })}
            >
              <Avatar name={conv.name} />
              <View style={styles.rowTextContainer}>
                <Text style={styles.name}>{conv.name}</Text>
                <Text
                  style={styles.lastMessage}
                  numberOfLines={1}
                >
                  {conv.lastMessage}
                </Text>
              </View>
              <View style={styles.rowRight}>
                <Text style={styles.time}>{conv.time}</Text>
                {conv.unreadCount > 0 && (
                  <View style={styles.unreadCountContainer}>
                    <Text style={styles.unreadCountText}>{conv.unreadCount}</Text>
                  </View>
                )}
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {/* New Chat Popup */}
      {showInput && (
        <View style={styles.inputOverlay}>
          <View style={styles.inputContainer}>
            <TextInput
              value={chatName}
              onChangeText={setChatName}
              placeholder="Search for people"
              style={styles.textInput}
              autoFocus
            />
            <TouchableOpacity onPress={handleAddChat} style={styles.addButton}>
              <Text style={{ color: "#fff", fontWeight: "bold" }}>Add</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setShowInput(false)} style={styles.cancelButton}>
              <Text style={{ color: "#2563eb" }}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Bottom Navigation */}
      <View style={styles.bottomNavIcons}>
        {navItems.map((item) => (
          <TouchableOpacity
            key={item.name}
            style={styles.navIconItem}
            onPress={() => router.replace(item.route as any)}
          >
            <FontAwesome
              size={36}
              name={item.icon as any}
              color={currentRoute === item.route ? activeColor : inactiveColor}
            />
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  infoOverlay: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.18)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 10,
  },
  infoContainer: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 28,
    width: 320,
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 8,
  },
  infoTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#222",
    marginBottom: 16,
  },
  infoName: {
    fontSize: 16,
    color: "#1e293b",
    marginBottom: 8,
  },
  infoMessage: {
    fontSize: 15,
    color: "#64748b",
    marginBottom: 8,
  },
  infoTime: {
    fontSize: 14,
    color: "#9ca3af",
    marginBottom: 16,
  },
  infoCloseButton: {
    paddingVertical: 8,
    paddingHorizontal: 32,
    borderRadius: 8,
    backgroundColor: "#e0e7ff",
    marginTop: 8,
  },
  inputOverlay: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    top: 0,
    backgroundColor: "rgba(0,0,0,0.18)",
    justifyContent: "center",
    alignItems: "center",
  },
  inputContainer: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 24,
    width: 300,
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 6,
  },
  textInput: {
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 8,
    padding: 10,
    width: "100%",
    backgroundColor: "#f1f5f9",
    marginBottom: 12,
  },
  addButton: {
    backgroundColor: "#2563eb",
    paddingVertical: 10,
    paddingHorizontal: 32,
    borderRadius: 8,
    marginBottom: 8,
  },
  cancelButton: {
    paddingVertical: 6,
    paddingHorizontal: 24,
  },
  container: {
    flex: 1,
    backgroundColor: "#f9fafb",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 18,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
  },
  headerText: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#222",
  },
  scrollView: {
    flex: 1,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#f3f4f6",
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 20,
  },
  rowTextContainer: {
    flex: 1,
    marginLeft: 16,
  },
  name: {
    fontWeight: "600",
    fontSize: 16,
    color: "#222",
    marginBottom: 2,
  },
  lastMessage: {
    color: "#6b7280",
    fontSize: 14,
  },
  rowRight: {
    alignItems: "flex-end",
    marginLeft: 12,
  },
  time: {
    fontSize: 12,
    color: "#9ca3af",
    marginBottom: 6,
  },
  unreadCountContainer: {
    minWidth: 18,
    paddingHorizontal: 6,
    height: 18,
    borderRadius: 9,
    backgroundColor: "#2563eb",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  unreadCountText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 12,
  },
  bottomNavIcons: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 40,
    paddingVertical: 24,
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderTopColor: "#e5e7eb",
    height: 80,
  },
  navIconItem: {
    flex: 1,
    alignItems: "center",
  },
});