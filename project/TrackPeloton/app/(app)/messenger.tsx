import { useRouter } from "expo-router";
import { initializeApp } from "firebase/app";
import { addDoc, collection, getFirestore, onSnapshot, orderBy, query } from "firebase/firestore";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import firebaseConfig from "../../firebase/firebaseConfig";

// Initialize Firebase app
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

export function getAvatarColor(name: string) {
	const normalized = name.trim().toLowerCase();
	let hash = 0;
	for (let i = 0; i < normalized.length; i++) hash += normalized.charCodeAt(i);
	const hue = hash % 360;
	return `hsl(${hue}, 70%, 85%)`;
}

export function getRandomPastelColor() {
	const hue = Math.floor(Math.random() * 360);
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


		const handleAddChat = async () => {
			if (chatName.trim()) {
						try {
							const now = new Date();
							const avatarColor = getRandomPastelColor();
							const docRef = await addDoc(collection(db, "conversations"), {
								name: chatName.trim(),
								lastMessage: "No messages yet",
								createdAt: now,
								avatarColor,
								unreadCount: 0,
							});
							// Optimistically add new chat to top of list, using Date object for createdAt
							setConversations(prev => {
								const newConv = {
									id: docRef.id,
									name: chatName.trim(),
									lastMessage: "No messages yet",
									createdAt: now,
									avatarColor,
									unreadCount: 0,
									lastMessageTime: now
								};
												// Always use the most recent between lastMessageTime and createdAt
												return [newConv, ...prev].sort((a, b) => {
													const getTime = (conv: any) => {
														let msgTime = 0;
														if (conv.lastMessageTime) {
															if (conv.lastMessageTime.seconds) msgTime = conv.lastMessageTime.seconds * 1000;
															else if (conv.lastMessageTime instanceof Date) msgTime = conv.lastMessageTime.getTime();
														}
														let createdTime = 0;
														if (conv.createdAt) {
															if (conv.createdAt.seconds) createdTime = conv.createdAt.seconds * 1000;
															else if (conv.createdAt instanceof Date) createdTime = conv.createdAt.getTime();
														}
														return Math.max(msgTime, createdTime);
													};
													return getTime(b) - getTime(a);
												});
							});
							setChatName("");
							setShowInput(false);
							// Navigate to the real chat
							router.push({ pathname: '/(app)/chat/[id]', params: { id: docRef.id, name: chatName.trim() } });
						} catch (error) {
							console.error("Error adding chat:", error);
						}
			}
		};

  // Listen for Firestore updates
  useEffect(() => {
	const q = query(collection(db, "conversations"), orderBy("createdAt", "desc"));
    let messageUnsubscribers: (() => void)[] = [];
    const unsubscribe = onSnapshot(q, (snapshot) => {
      // Clean up previous message listeners
      messageUnsubscribers.forEach(unsub => unsub());
      messageUnsubscribers = [];
      const convs: any[] = [];
			if (snapshot.empty) {
				setConversations([]);
				setLoading(false);
				return;
			}
			// ...existing code...
							snapshot.docs.forEach((doc) => {
								const data = { id: doc.id, ...doc.data() };
								const messagesRef = collection(db, "conversations", doc.id, "messages");
								const lastMsgQuery = query(messagesRef, orderBy("createdAt", "desc"));
								// Listen for last message in real time
								const unsubMsg = onSnapshot(lastMsgQuery, (msgSnap) => {
									let lastMessage = "No messages yet";
									let lastMessageTime = null;
									if (!msgSnap.empty) {
										const lastMsgDoc = msgSnap.docs[0];
										lastMessage = lastMsgDoc.data().text || lastMessage;
										lastMessageTime = lastMsgDoc.data().createdAt;
												} else {
													// If no messages, use createdAt as lastMessageTime, fallback to now if missing
													lastMessageTime = (doc.data().createdAt) ? doc.data().createdAt : new Date();
									}
									// Update or add conversation
									const idx = convs.findIndex(c => c.id === data.id);
									const convObj = { ...data, lastMessage, lastMessageTime };
									if (idx >= 0) {
										convs[idx] = convObj;
									} else {
										convs.push(convObj);
									}
									// Sort by most recent activity
									const sortedConvs = [...convs].sort((a, b) => {
										const getTime = (conv: any) => {
											let msgTime = 0;
											if (conv.lastMessageTime) {
												if (conv.lastMessageTime.seconds) msgTime = conv.lastMessageTime.seconds * 1000;
												else if (conv.lastMessageTime instanceof Date) msgTime = conv.lastMessageTime.getTime();
											}
											let createdTime = 0;
											if (conv.createdAt) {
												if (conv.createdAt.seconds) createdTime = conv.createdAt.seconds * 1000;
												else if (conv.createdAt instanceof Date) createdTime = conv.createdAt.getTime();
											}
											return Math.max(msgTime, createdTime);
										};
										return getTime(b) - getTime(a);
									});
									setConversations(sortedConvs);
									setLoading(false);
								});
								messageUnsubscribers.push(unsubMsg);
							});
    });
    return () => {
      unsubscribe();
      messageUnsubscribers.forEach(unsub => unsub());
    };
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
      ) : conversations.length === 0 ? (
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          <Text style={{ color: '#9ca3af', fontSize: 16 }}>No messages</Text>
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
				<Text style={styles.time}>{conv.createdAt ? new Date(conv.createdAt.seconds ? conv.createdAt.seconds * 1000 : conv.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}</Text>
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
	infoOverlay: {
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
