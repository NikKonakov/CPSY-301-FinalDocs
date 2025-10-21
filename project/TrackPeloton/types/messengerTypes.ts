import { FirebaseBaseDocument } from "./dbTypes";

export type AvatarProps = {
  name: string;
  actualName?: string;
};

export interface ChatX extends Chat {
  messages: Message[];
  lastMessageTime?: FirebaseBaseDocument["updatedAt"]; // Timestamp of the last message for sorting
  unreadCount?: number; // Optional: track unread messages
}

export interface Message extends FirebaseBaseDocument {
  chatId: string;
  senderId: string;
  senderName: string;
  senderAvatarUrl?: string;
  content: string;
}

export interface Chat extends FirebaseBaseDocument {
  name: string;
  memberIds: string[]; // Array of user IDs who are members of this chat
  avatarColor: string; // Hex color code for the chat avatar
  isGroupChat: boolean; // True if group chat, false if p2p chat
  isDeleted: boolean; // Soft delete flag
}
