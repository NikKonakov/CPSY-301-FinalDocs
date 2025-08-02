import React, { useEffect, useState } from 'react';
import { Button, FlatList, StyleSheet, Text, TextInput, View, Alert } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import * as AuthSession from 'expo-auth-session';
import { makeRedirectUri, useAuthRequest } from 'expo-auth-session';

WebBrowser.maybeCompleteAuthSession();

const redirectUri = makeRedirectUri({ useProxy: true }); //#x
makeRedirectUri({ useProxy: true }) //#x

const CLIENT_ID = '424673566811-sc9f3de7bp2l7kge6glbn5l2vjhvib4d.apps.googleusercontent.com';

const REDIRECT_URI = makeRedirectUri({ useProxy: true }); //<- #x
//const REDIRECT_URI = 'https://auth.expo.io/@anonymous/trackpeloton'; //hardcoded otherwise dont work^^^^^^^^^^^ #x

const SCOPES = ['https://www.googleapis.com/auth/calendar'];//

const DISCOVERY = {
  authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
  tokenEndpoint: 'https://oauth2.googleapis.com/token',
};

export default function CalendarScreen() {
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [events, setEvents] = useState([]);
  const [summary, setSummary] = useState('');
  const [startDateTime, setStartDateTime] = useState('');
  const [endDateTime, setEndDateTime] = useState('');

  const [request, response, promptAsync] = useAuthRequest(
    {
      clientId: CLIENT_ID,
      scopes: SCOPES,
      redirectUri: REDIRECT_URI,
      extraParams: {
        prompt: 'select_account',
      },
    },
    DISCOVERY
  );

  useEffect(() => {
    if (response?.type === 'success') {
      const { access_token } = response.authentication!;
      setAccessToken(access_token);
      fetchEvents(access_token);
    }
  }, [response]);

  const fetchEvents = (token: string) => {
    fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(res => res.json())
      .then(data => setEvents(data.items || []))
      .catch(err => console.error('Error fetching events:', err));
  };

  const createEvent = async () => {
    if (!summary || !startDateTime || !endDateTime) {
      Alert.alert('All fields are required.');
      return;
    }

    const event = {
      summary,
      start: { dateTime: startDateTime },
      end: { dateTime: endDateTime },
    };

    try {
      const res = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(event),
      });

      if (res.ok) {
        Alert.alert('Event created!');
        setSummary('');
        setStartDateTime('');
        setEndDateTime('');
        fetchEvents(accessToken!);
      } else {
        const error = await res.json();
        console.error(error);
        Alert.alert('Failed to create event.');
      }
    } catch (err) {
      console.error(err);
      Alert.alert('Error creating event.');
    }
  };

  return (
    <View style={styles.container}>
      <Button title="Connect Google Calendar" disabled={!request} onPress={() => promptAsync()} />

      {accessToken && (
        <>
          <Text style={styles.heading}>Create Event</Text>
          <TextInput
            placeholder="Event Title"
            value={summary}
            onChangeText={setSummary}
            style={styles.input}
          />
          <TextInput
            placeholder="Start (e.g., 2025-08-01T14:00:00-06:00)"
            value={startDateTime}
            onChangeText={setStartDateTime}
            style={styles.input}
          />
          <TextInput
            placeholder="End (e.g., 2025-08-01T15:00:00-06:00)"
            value={endDateTime}
            onChangeText={setEndDateTime}
            style={styles.input}
          />
          <Button title="Create Event" onPress={createEvent} />

          <Text style={styles.heading}>Upcoming Events</Text>
          <FlatList
            data={events}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <View style={styles.event}>
                <Text style={styles.title}>{item.summary || 'No Title'}</Text>
                <Text>{item.start?.dateTime || item.start?.date}</Text>
              </View>
            )}
          />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  input: {
    borderWidth: 1,
    borderColor: '#aaa',
    padding: 8,
    marginVertical: 5,
    borderRadius: 5,
  },
  heading: { fontSize: 18, fontWeight: 'bold', marginTop: 20, marginBottom: 10 },
  event: { marginBottom: 10, borderBottomWidth: 1, paddingBottom: 5 },
  title: { fontWeight: 'bold' },
});

