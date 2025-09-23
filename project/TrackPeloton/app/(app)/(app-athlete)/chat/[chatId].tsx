import { getAvatarColor } from "@/app/(app)/(app-athlete)/messenger";
import {
  DB_COLLECTION_CONVERSATIONS,
  deleteDocument,
  deleteDocumentWithColRef,
} from "@/firebase/firestoreFunctions";
import { FontAwesome } from "@expo/vector-icons";
import { addDoc, serverTimestamp } from "@react-native-firebase/firestore";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

type AvatarProps = { name: string; actualName?: string };

// Avatar component for displaying sender's initial with colored background.
function Avatar({ name, actualName }: AvatarProps) {
  const displayName = actualName || name;
  const color = getAvatarColor(displayName);
  const initial =
    displayName && typeof displayName === "string" && displayName.length > 0
      ? displayName.trim()[0].toUpperCase()
      : "?";
  return (
    <View
      className="w-8 h-8 rounded-full items-center justify-center mx-1 border-2 border-white"
      style={{ backgroundColor: color }}
    >
      <Text className="text-white font-bold text-base">{initial}</Text>
    </View>
  );
}

// ChatScreen main component for displaying and managing chat messages.
export default function ChatScreen() {
  const { chatId, name } = useLocalSearchParams();
  const [input, setInput] = useState("");
  const [infoVisible, setInfoVisible] = useState(false);
  const [messages, setMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const members = 2;

  // Delete chat and its messages.
  const deleteChat = async () => {
    if (!chatId) return;
    try {
      // const messagesRef = collection(
      //   db,
      //   "conversations",
      //   String(chatId),
      //   "messages"
      // );
      // const messagesSnap = await getDocs(messagesRef);
      const messageColRef = await DB_COLLECTION_CONVERSATIONS.doc(
        chatId as string
      ).collection("messages");
      const messagesSnap = await messageColRef.get();
      for (const msgDoc of messagesSnap.docs) {
        await deleteDocumentWithColRef(msgDoc, messageColRef);
      }
      // await deleteDoc(doc(db, "conversations", String(chatId)));
      await deleteDocument({ id: chatId as string }, "conversations");
      setInfoVisible(false);
      // router.replace({
      //   pathname: "/(app)/messenger",
      //   params: { fromDelete: "1" },
      // });
    } catch (error) {
      console.error("Error deleting chat:", error);
    }
  };

  // Listen for Firestore updates for this chat.
  useEffect(() => {
    if (!chatId) {
      setLoading(false); // Fallback if no id
      return;
    }
    // const q = query(
    //   collection(db, "conversations", String(chatId), "messages"),
    //   orderBy("createdAt", "asc")
    // );
    const chatRef = DB_COLLECTION_CONVERSATIONS.doc(
      chatId as string
    ).collection("messages");
    const unsubscribe = chatRef.onSnapshot(
      (snapshot) => {
        // Debug: log raw docs
        // console.log(
        //   "Firestore snapshot docs:",
        //   snapshot.docs.map((d) => d.data())
        // );
        const msgs = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));
        setMessages(msgs);
        setLoading(false);
        setError(null); // Clear error on success
      },
      (error) => {
        console.error("Firestore error:", error);
        setLoading(false); // Ensure loading is false on error
        setError("Failed to load messages. Please try again.");
      }
    );
    // Fallback timeout in case Firestore hangs
    const timeout = setTimeout(() => setLoading(false), 5000);
    return () => {
      unsubscribe();
      clearTimeout(timeout);
    };
  }, [chatId]);

  // Send a new message to Firestore.
  const sendMessage = async () => {
    if (input.trim() === "" || !chatId) return;
    try {
      // await addDoc(
      //   collection(db, "conversations", String(chatId), "messages"),
      //   {
      //     sender: "You",
      //     text: input,
      //     createdAt: serverTimestamp(),
      //     time: new Date().toLocaleTimeString([], {
      //       hour: "2-digit",
      //       minute: "2-digit",
      //     }),
      //   }
      // );
      // addDocument({
      //   sender: GoogleSignin.getCurrentUser()?.user.name,
      //   text: input,
      //   createdAt: serverTimestamp(),
      //   time: new Date().toLocaleTimeString([], {
      //     hour: "2-digit",
      //     minute: "2-digit",
      //   }), }
      // );
      await addDoc(
        DB_COLLECTION_CONVERSATIONS.doc(chatId as string).collection(
          "messages"
        ),
        {
          sender: "You",
          text: input,
          createdAt: serverTimestamp(),
          time: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
        }
      );
      setInput("");
    } catch (error) {
      console.error("Error sending message:", error);
    }
  };

  return (
    <View className="flex-1 bg-gray-50">
      {/* Header */}
      <View className="flex-row items-center py-4 px-5 bg-white border-b border-gray-200 mt-12">
        <TouchableOpacity onPress={() => router.back()} className="mr-2">
          <FontAwesome name="arrow-left" size={22} color="#4B7B7C" />
        </TouchableOpacity>
        <View
          className="w-10 h-10 rounded-full items-center justify-center"
          style={{ backgroundColor: getAvatarColor(name as string) }}
        >
          <FontAwesome name="user" size={28} color="#fff" />
        </View>
        <View className="flex-1 ml-3">
          <Text className="text-lg font-bold text-gray-900">
            {name ? name : "Team"}
          </Text>
          <Text className="text-xs text-gray-500 mt-0.5">
            {members} member{members > 1 ? "s" : ""}
          </Text>
        </View>
        <TouchableOpacity onPress={() => setInfoVisible(true)}>
          <View className="w-8 h-8 rounded-full bg-gray-200 items-center justify-center">
            <Text className="text-teal-700 font-bold text-lg">i</Text>
          </View>
        </TouchableOpacity>
      </View>
      {/* Info Popup */}
      {infoVisible && (
        <View
          className="absolute top-0 left-0 right-0 bottom-0 z-20"
          pointerEvents="box-none"
        >
          <TouchableOpacity
            className="flex-1"
            activeOpacity={1}
            onPress={() => setInfoVisible(false)}
          >
            <View className="flex-1" />
          </TouchableOpacity>
          <View className="absolute top-16 right-6">
            <View className="bg-white rounded-xl p-4 min-w-[260px] max-w-xs items-center shadow-lg">
              <TouchableOpacity
                className="w-full py-2 px-3 rounded-lg bg-gray-100 mb-2 items-center"
                onPress={() => {}}
              >
                <Text className="text-base text-gray-900">
                  Create group chat with {name}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                className="w-full py-2 px-3 rounded-lg bg-gray-100 mb-2 items-center"
                onPress={() => {}}
              >
                <Text className="text-base text-gray-900">
                  View shared media
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                className="w-full py-2 px-3 rounded-lg bg-gray-100 mb-2 items-center"
                onPress={() => {}}
              >
                <Text className="text-base text-gray-900">
                  Search in conversation
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                className="w-full py-2 px-3 rounded-lg bg-red-100 items-center"
                onPress={deleteChat}
              >
                <Text className="text-base text-red-700 font-bold">
                  Delete chat
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}
      {/* Messages */}
      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#4B7B7C" />
        </View>
      ) : error ? (
        <View className="flex-1 items-center justify-center">
          <Text className="text-red-600 text-base">{error}</Text>
        </View>
      ) : (
        <ScrollView
          className="flex-1 px-4 pt-3"
          contentContainerStyle={{ paddingBottom: 80 }}
        >
          {messages.length === 0 ? (
            <View className="items-center mt-10">
              <Text className="text-gray-400 text-base">No messages yet</Text>
            </View>
          ) : (
            messages.map((msg) => {
              const isSelf = msg.sender === "You";
              return (
                <View
                  key={msg.id}
                  className={`mb-4 flex-row items-end ${isSelf ? "justify-end" : "justify-start"}`}
                >
                  {!isSelf && <Avatar name={msg.sender} />}
                  <View
                    className={`max-w-[70%] py-2 px-3 rounded-2xl shadow-sm mb-0.5 ${isSelf ? "bg-teal-700 ml-2 rounded-tr-none" : "bg-blue-100 mr-2 rounded-tl-none"}`}
                  >
                    {!isSelf && (
                      <Text className="text-xs font-bold text-gray-500 mb-0.5">
                        {msg.sender}
                      </Text>
                    )}
                    <Text
                      className={
                        isSelf
                          ? "text-white text-base"
                          : "text-gray-900 text-base"
                      }
                    >
                      {msg.text || "No message"}
                    </Text>
                    <Text className="text-xs text-gray-400 mt-1 text-right">
                      {msg.time || ""}
                    </Text>
                  </View>
                  {isSelf && (
                    <View
                      className="w-8 h-8 rounded-full items-center justify-center mx-1 border-2 border-white"
                      style={{ backgroundColor: "#4B7B7C" }}
                    >
                      <Text className="text-white font-bold text-base">Y</Text>
                    </View>
                  )}
                </View>
              );
            })
          )}
        </ScrollView>
      )}
      {/* Input */}
      <View className="flex-row items-center bg-white px-4 py-2 border-t border-gray-200 mb-4">
        <TextInput
          className="flex-1 border border-gray-200 rounded-full px-3 py-2 bg-gray-100 text-base mr-2"
          placeholder="Type a message..."
          value={input}
          onChangeText={setInput}
        />
        <TouchableOpacity
          className="bg-teal-700 rounded-full px-4 py-2"
          onPress={sendMessage}
        >
          <Text className="text-white font-bold text-base">Send</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
