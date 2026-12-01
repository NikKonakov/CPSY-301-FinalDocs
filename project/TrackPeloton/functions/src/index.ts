import { getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore, type QueryDocumentSnapshot } from 'firebase-admin/firestore';
import { onDocumentCreated, type FirestoreEvent } from 'firebase-functions/v2/firestore';
import fetch from 'node-fetch';

if (!getApps().length) {
  initializeApp();
}

const db = getFirestore();

/**
 * Triggered when a new message is created under:
 * conversations/{chatId}/messages/{messageId}
 *
 * It sends an Expo push notification to all conversation members
 * except the sender, if they have notifications enabled and a stored Expo token.
 */
export const sendPushOnNewMessage = onDocumentCreated(
  'conversations/{chatId}/messages/{messageId}',
  async (event: FirestoreEvent<QueryDocumentSnapshot | undefined>) => {
    const chatId = event.params.chatId as string;
    const snapshot = event.data;

    if (!snapshot) {
      console.log('No snapshot data found for new message.');
      return;
    }

    const messageData = snapshot.data() as {
      chatId: string;
      senderId: string;
      senderName: string;
      content: string;
    };

    const senderId = messageData.senderId;

    // 1) Load conversation document to get memberIds
    const chatDoc = await db.collection('conversations').doc(chatId).get();

    if (!chatDoc.exists) {
      console.log(`Conversation ${chatId} not found`);
      return;
    }

    const chatData = chatDoc.data() as {
      memberIds: string[];
      name?: string;
    };

    const memberIds = chatData.memberIds || [];

    // 2) Exclude the sender from the recipient list
    const recipientIds = memberIds.filter((id) => id !== senderId);

    if (recipientIds.length === 0) {
      console.log('No recipients for this message');
      return;
    }

    // 3) For each recipient, check notification preference and Expo push tokens
    const userDocs = await Promise.all(
      recipientIds.map((id) => db.collection('authUsers').doc(id).get())
    );

    const tokens: string[] = [];

    for (const userDoc of userDocs) {
      if (!userDoc.exists) continue;

      const userData = userDoc.data() as {
        preferences?: { notifications?: boolean };
        expoPushTokens?: string[];
      };

      const preferences = userData.preferences ?? {};
      const notificationsEnabled =
        preferences.notifications === undefined
          ? true // default: treat undefined as enabled
          : Boolean(preferences.notifications);

      if (!notificationsEnabled) {
        continue;
      }

      const userTokens: string[] = userData.expoPushTokens || [];
      tokens.push(...userTokens);
    }

    if (tokens.length === 0) {
      console.log('No expoPushTokens found for recipients');
      return;
    }

    // 4) Build Expo push payloads
    const notifications = tokens.map((to) => ({
      to,
      sound: 'default',
      title: messageData.senderName || 'New message',
      body:
        messageData.content?.length > 100
          ? messageData.content.slice(0, 100) + '...'
          : messageData.content || '',
      data: {
        type: 'chat_message',
        chatId,
        senderId,
        messageId: snapshot.id,
      },
    }));

    // 5) Send notifications to Expo in chunks
    const expoUrl = 'https://exp.host/--/api/v2/push/send';
    const chunkSize = 90;

    for (let i = 0; i < notifications.length; i += chunkSize) {
      const chunk = notifications.slice(i, i + chunkSize);

      try {
        const res = await fetch(expoUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(chunk),
        });

        const body = await res.json();
        console.log('Expo push response:', body);
      } catch (err) {
        console.error('Error sending push notification chunk:', err);
      }
    }

    return;
  }
);
