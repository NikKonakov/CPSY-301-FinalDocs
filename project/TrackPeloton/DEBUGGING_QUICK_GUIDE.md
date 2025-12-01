# Quick Visual Debugging Guide

## 🎯 What to Check Right Now

Run your app and check the console logs. Match what you see with one of these scenarios:

---

## Scenario A: ❌ User Has No Teams

```
Console Output:
✅ [ATHLETE HOME] Teams found: 0
📋 [ATHLETE HOME] Team details: []
```

**Problem:** Your user isn't in any team's `memberIds` array

**Fix in Firebase Console:**

1. Go to `teams` collection
2. Find or create a team
3. Edit the team document
4. Add your user ID to `memberIds` array:
   ```json
   {
     "memberIds": ["user-123", "YOUR_USER_ID_HERE"]
   }
   ```

---

## Scenario B: ✅ Has Teams, ❌ No Sessions

```
Console Output:
✅ [ATHLETE HOME] Teams found: 2
🆔 [ATHLETE HOME] Team IDs to query: ["team-A", "team-B"]
📨 [useUpcomingSessionsForTeams] Listener callback - Received 0 docs
⚠️ [ATHLETE HOME] No sessions returned from hook
```

**Problem:** The teams have no sessions in `teamSessions` collection

**Fix in Firebase Console:**

1. Go to `teamSessions` collection (create if doesn't exist)
2. Add a new document:
   ```json
   {
     "teamId": "team-A",
     "teamName": "My Team",
     "title": "Morning Practice",
     "startAt": Timestamp (set to tomorrow),
     "endAt": Timestamp (set to tomorrow + 1 hour),
     "location": "Main Gym",
     "coachNote": "Bring water bottle",
     "createdBy": "coach-123"
   }
   ```

---

## Scenario C: ✅ Has Sessions, ❌ But All in Past

```
Console Output:
✅ [ATHLETE HOME] Teams found: 2
📅 [useUpcomingSessionsForTeams] Date filter - From: 2025-11-04T00:00:00.000Z
📨 [useUpcomingSessionsForTeams] Listener callback - Received 0 docs
```

**Problem:** All sessions have `startAt` before today's midnight

**Fix:** Update sessions to have future dates

1. Go to `teamSessions` collection
2. Edit existing sessions
3. Change `startAt` to a future date (tomorrow or later)

---

## Scenario D: ✅ Has Sessions, ❌ Outside Filter Range

```
Console Output:
✅ [ATHLETE HOME] Teams found: 2
📨 [useUpcomingSessionsForTeams] Listener callback - Received 3 docs
📊 [ATHLETE HOME] Sessions received: 3
[But UI shows "No sessions in the next 7 days"]
```

**Problem:** Sessions exist but are beyond the 7-day WEEK filter

**Quick Test:**

- Tap the filter toggle to see if more options appear
- Check if session dates are > 7 days away

**Fix:** Either:

- Create sessions within next 7 days, OR
- Modify the filter range in code

---

## Scenario E: ❌ Missing Firestore Index

```
Console Output:
❌ [useUpcomingSessionsForTeams] Error: FirebaseError:
   The query requires an index. You can create it here: https://...
```

**Problem:** Firestore needs a composite index

**Fix:**

1. Click the link in the error message
2. Wait 2-3 minutes for index to build
3. Refresh the app

---

## Scenario F: ✅ Everything Works!

```
Console Output:
✅ [ATHLETE HOME] Teams found: 2
📅 [useUpcomingSessionsForTeams] Date filter - From: 2025-11-04T00:00:00.000Z
📨 [useUpcomingSessionsForTeams] Listener callback - Received 5 docs
➕ [useUpcomingSessionsForTeams] Adding session: abc123 - Morning Run
➕ [useUpcomingSessionsForTeams] Adding session: def456 - Evening Swim
...
📦 [useUpcomingSessionsForTeams] Wiring sessions, total count: 5
📊 [ATHLETE HOME] Sessions received: 5
```

**UI should show:** Session cards with dates, times, locations

If UI still empty but logs show sessions:

- Check `filteredCards` length in logs
- Verify dates are within TODAY or WEEK filter
- Check `SessionCardMapper` component for rendering issues

---

## 🔧 Quick Firestore Data Structure Reference

### Collection: `teams`

```json
{
  "id": "team-123",
  "name": "Track Team Alpha",
  "coachId": "coach-456",
  "memberIds": ["athlete-789", "athlete-012"],
  "color": "#FF6B6B"
}
```

### Collection: `teamSessions`

```json
{
  "id": "session-abc",
  "teamId": "team-123",
  "teamName": "Track Team Alpha",
  "title": "Morning Practice",
  "startAt": Timestamp(2025-11-05 08:00:00),
  "endAt": Timestamp(2025-11-05 10:00:00),
  "location": "Downtown Stadium",
  "coachNote": "Bring running shoes",
  "createdBy": "coach-456",
  "teamColor": "#FF6B6B"
}
```

### Collection: `authUsers` (if needed)

```json
{
  "id": "athlete-789",
  "email": "athlete@example.com",
  "name": "John Doe",
  "role": "athlete",
  "teamId": "team-123" // Optional reference
}
```

---

## 🎬 Step-by-Step First Time Setup

### Step 1: Create a Team

```
Firebase Console → Firestore → teams → Add Document
Document ID: Auto-generate

Data:
  name: "Test Team"
  coachId: "test-coach"
  memberIds: ["YOUR_USER_ID"]
  color: "#4CAF50"
```

### Step 2: Create a Session

```
Firebase Console → Firestore → teamSessions → Add Document
Document ID: Auto-generate

Data:
  teamId: [Use the team ID from Step 1]
  teamName: "Test Team"
  title: "Test Practice"
  startAt: [Click clock icon, set to tomorrow at 9 AM]
  endAt: [Click clock icon, set to tomorrow at 11 AM]
  location: "Test Gym"
  coachNote: "This is a test session"
  createdBy: "test-coach"
```

### Step 3: Restart App

1. Close and reopen the app
2. Check console logs
3. Should see sessions appear!

---

## 🐛 Still Not Working?

### Check these in order:

1. **User Authentication**
   - Is `GoogleSignin.getCurrentUser()` returning valid data?
   - Check log: `🔍 [ATHLETE HOME] Fetching teams for user:`
   - Should show a valid ID, not null/undefined

2. **Firebase Connection**
   - Is the app connected to Firebase?
   - Check if other Firebase features work
   - Verify `firebase/firebaseConfig.ts` is correct

3. **Collection Names**
   - Verify using `"teamSessions"` (with capital S)
   - NOT `"sessions"` or `"teamsessions"`

4. **Date/Time Issues**
   - Check your device timezone
   - Firestore Timestamps should be UTC
   - Log shows: `📅 Date filter - From: [ISO date]`

5. **Network Issues**
   - Check internet connection
   - Firestore requires active connection for real-time updates
   - Try turning airplane mode off/on

---

## 📱 Testing Commands

### Test 1: Check if Firebase is connected

```typescript
// Add to your component
import firestore from '@react-native-firebase/firestore';

useEffect(() => {
  firestore()
    .collection('teams')
    .get()
    .then((snap) => console.log('Firebase connected, teams count:', snap.size))
    .catch((err) => console.error('Firebase error:', err));
}, []);
```

### Test 2: Manually fetch sessions

```typescript
// Add to your component
useEffect(() => {
  firestore()
    .collection('teamSessions')
    .limit(5)
    .get()
    .then((snap) => {
      console.log('Total sessions in DB:', snap.size);
      snap.forEach((doc) => console.log('Session:', doc.data()));
    });
}, []);
```

---

## 💡 Pro Tips

1. **Use Firebase Emulator** for local testing (optional)
2. **Check Firestore Rules** - Make sure your rules allow reading:

   ```javascript
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /teamSessions/{session} {
         allow read: if request.auth != null;
       }
     }
   }
   ```

3. **Monitor Network Tab** in React Native Debugger to see Firestore requests

4. **Clear App Data** if you suspect caching issues

---

## 📞 Next Steps After Fixing

Once sessions appear:

1. Test the filters (TODAY vs WEEK)
2. Test adding a new session (should auto-appear due to real-time listener)
3. Test deleting a session (should auto-disappear)
4. Test with multiple teams
5. Test with sessions at different dates/times

**The real-time listeners should automatically update the UI as data changes!**
