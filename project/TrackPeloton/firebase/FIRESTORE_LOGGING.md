# Firestore Function Call Logging

## 📊 Overview

The Firestore module includes **comprehensive automatic call tracking** to help identify performance issues, excessive database reads, and memory leaks. Every database operation is monitored and logged with detailed information.

## ✨ Features

### Automatic Tracking

Every Firestore function call is automatically tracked and logged with:

- **Function name** - Which operation was called
- **Call count** - Cumulative count since app start or last reset
- **Collection name** - Which Firestore collection
- **Document ID** - Specific document (where applicable)
- **Additional context** - Query details, team counts, date ranges, etc.

### 📋 Complete List of Tracked Functions (24 Functions)

**Core Database Operations:**

- `getDocument` - Single document reads
- `getDocuments` - Query multiple documents
- `listenToCollection` - Real-time listeners with queries
- `listenToCollectionWithRef` - Real-time listeners with collection references
- `addDocument` - Create new documents
- `addDocumentWithQuery` - Create documents with custom queries
- `setDocument` - Overwrite documents (merge or replace)
- `updateDocument` - Update existing documents
- `deleteDocument` - Delete documents
- `deleteDocumentWithColRef` - Delete documents using collection reference

**Team & Session Operations:**

- `getTeamSessionsForTeamsInMonth` - Fetch team sessions for a month
- `getTeamsForMember` - Get teams a user belongs to
- `getTeamSessionsForTeamsOnDay` - Fetch team sessions for a specific day
- `createTeamSession` - Create a new team session
- `getTeamsByCoachOrMemberIds` - Find teams by coach or member IDs
- `deleteTeamAndUnassignMembers` - Delete team and cleanup members
- `createTeamSessionDoc` - Create team session document
- `updateTeamSessionDoc` - Update team session fields
- `deleteTeamSessionDoc` - Delete team session

**Utility Operations:**

- `listDocsByFieldIn` - Query documents by field values (handles chunking)
- `listDocsByFieldInWithId` - Query documents with automatic ID mapping
- `getAthletesLite` - Get lightweight athlete list
- `addMemberToTeam` - Add a member to a team
- `removeMemberFromTeam` - Remove a member from a team

## 🚀 Usage Guide

### Method 1: Automatic Console Logs (Always Active)

All function calls are automatically logged in real-time:

```javascript
// Example console output as your app runs:
[Firestore] listenToCollection called (1x) { collection: 'authUsers' }
[Firestore] getDocument called (1x) { collection: 'teams', docId: 'abc123' }
[Firestore] getDocuments called (2x) { collection: 'teamSessions' }
[Firestore] getTeamSessionsForTeamsInMonth called (1x) { teamCount: 3, monthStart: '2025-11-01', monthEnd: '2025-11-30' }
[Firestore] updateDocument called (1x) { collection: 'authUsers', docId: 'xyz789' }
```

**Where to view:**

- Terminal running Expo
- React Native debugger console
- Chrome DevTools console (web)
- Metro bundler logs

The number in parentheses `(2x)` shows the cumulative count since app start or last reset.

### Method 2: In-App Debug Buttons (Coach Users)

**Requirements:**

- Logged in as a **coach** user
- `IS_TEST_LOGGING_ENABLED` set to `true` in constants

**How to use:**

1. Tap your avatar (top right) to open the user menu
2. You'll see two debug buttons at the bottom:
   - **📊 DB Stats** - Logs full summary to console
   - **🔄 Reset** - Resets all counters to zero

**Example workflow:**

```
1. Tap 🔄 Reset (start fresh)
2. Navigate to the screen you want to test
3. Complete the actions you want to measure
4. Tap 📊 DB Stats to see detailed summary
```

### Method 3: Developer Console Commands

Open browser DevTools or React Native debugger and use global helpers:

```javascript
// Show formatted summary
global.firestoreStats.summary();

// Reset all counters to zero
global.firestoreStats.reset();

// Get raw counts object
const counts = global.firestoreStats.getCounts();
console.log(counts);
```

### Method 4: Programmatic Access

Import and call functions directly in your code:

```typescript
import {
  logFirestoreCallSummary,
  resetFirestoreCallCounts,
  getFirestoreCallCounts,
} from '@/firebase/firestoreFunctions';

// Log summary to console
logFirestoreCallSummary();

// Reset counters
resetFirestoreCallCounts();

// Get counts object
const counts = getFirestoreCallCounts();
console.log(`Total getDocument calls: ${counts.getDocument}`);
```

## 📊 Example Output

### Console Summary

```
========================================
FIRESTORE FUNCTION CALL SUMMARY
========================================
listenToCollection                  : 3x
getDocuments                        : 5x
getDocument                         : 2x
getTeamSessionsForTeamsInMonth      : 1x
updateDocument                      : 1x
----------------------------------------
TOTAL CALLS: 12
========================================
```

### Real-time Logs

```
[Firestore] listenToCollection called (1x) { collection: 'authUsers' }
[Firestore] getTeamsForMember called (1x) { uid: 'user_123' }
[Firestore] getTeamSessionsForTeamsInMonth called (1x) {
  teamCount: 2,
  monthStart: '2025-11-01',
  monthEnd: '2025-11-30'
}
[Firestore] listenToCollection called (2x) { collection: 'conversations' }
```

## 🔍 Debugging Guide

### Scenario 1: Finding Multiple Database Reads

**Problem:** Suspecting excessive database calls on a screen.

**Solution:**

```javascript
// 1. Reset counters
global.firestoreStats.reset()

// 2. Navigate to the screen
// (let the screen load completely)

// 3. View summary
global.firestoreStats.summary()

// 4. Analyze results
// Look for unexpectedly high counts:
listenToCollection: 5x  ← ⚠️ TOO MANY! Should be 1-2x
getDocument: 3x         ← ✅ Reasonable
getDocuments: 1x        ← ✅ Good
```

### Scenario 2: Tracking Memory Leaks

**Problem:** App getting slower over time.

**Solution:**

```javascript
// Take measurements at different intervals

// At app start:
global.firestoreStats.reset();
// Wait 1 minute...
global.firestoreStats.summary(); // Note the counts

// Wait 5 more minutes...
global.firestoreStats.summary(); // Compare with first reading

// Growing listenToCollection count = memory leak
// Listeners not being cleaned up properly
```

### Scenario 3: Comparing Screen Performance

**Problem:** Want to know which screen makes more database calls.

**Solution:**

```javascript
// Test Screen A
global.firestoreStats.reset();
// Navigate to Screen A
// Wait for loading...
global.firestoreStats.summary();
// Note: Screen A = 8 total calls

// Test Screen B
global.firestoreStats.reset();
// Navigate to Screen B
// Wait for loading...
global.firestoreStats.summary();
// Note: Screen B = 15 total calls (needs optimization!)
```

## 🎯 Performance Guidelines

### Good Patterns ✅

```
Per screen/feature:
listenToCollection: 1-2x     ← Setting up real-time listeners
getDocuments: 1-3x           ← Loading initial data
getDocument: 0-5x            ← Fetching specific items
updateDocument: As needed    ← User actions
```

### Bad Patterns ⚠️

```
listenToCollection: 5-10x    ← Memory leak, duplicate subscriptions
getDocument: 20+ times       ← Should batch with getDocuments
getDocuments: 10+ times      ← Should use single query with filters
updateDocument: Rapid calls  ← Missing debouncing
```

### Common Issues and Solutions

#### Issue 1: Multiple `listenToCollection` Calls

**Symptom:**

```
[Firestore] listenToCollection called (3x) { collection: 'authUsers' }
```

**Causes:**

- Missing cleanup in `useEffect`
- Component re-rendering causing new subscriptions
- Missing dependency array

**Solution:**

```typescript
useEffect(
  () => {
    const unsubscribe = listenToCollection(/* ... */);

    // ✅ ALWAYS return cleanup function
    return () => {
      if (unsubscribe) unsubscribe();
    };
  },
  [
    /* proper dependencies */
  ]
); // ✅ Include all dependencies
```

#### Issue 2: Excessive `getDocument` Calls

**Symptom:**

```
[Firestore] getDocument called (20x) { collection: 'teams' }
```

**Causes:**

- Fetching documents in a loop
- Missing caching
- Should use bulk query instead

**Solution:**

```typescript
// ❌ BAD: Multiple individual reads
for (const teamId of teamIds) {
  const team = await getDocument(teamId, 'teams');
}

// ✅ GOOD: Single bulk query
const teams = await getDocuments(
  'teams',
  query(collection(DB, 'teams'), where('id', 'in', teamIds))
);
```

#### Issue 3: Listener Not Unsubscribing

**Symptom:** Listener count keeps growing over time

**Causes:**

- Forgot to call unsubscribe
- Storing unsubscribe in wrong scope

**Solution:**

```typescript
useEffect(() => {
  let unsubscribe: (() => void) | undefined;

  if (userId) {
    unsubscribe = listenToCollection(/* ... */);
  }

  // ✅ Cleanup even if listener wasn't created
  return () => {
    if (unsubscribe) unsubscribe();
  };
}, [userId]);
```

## 🛠️ Troubleshooting

### High Call Counts

If you see unexpectedly high call counts:

1. **Check for infinite loops**
   - Look for `useEffect` without proper dependencies
   - Check if state updates trigger re-renders that cause new queries

2. **Check for duplicate listeners**
   - Ensure cleanup functions are called
   - Use refs to track if listener already exists

3. **Check for redundant queries**
   - Consolidate similar queries
   - Use query filters instead of fetching everything

4. **Use memoization**
   - Cache expensive query results
   - Use `useMemo` for derived data

### Query Performance

**Slow queries:**

- Check if you need composite indexes
- Look for `where` clauses on multiple fields
- Verify `orderBy` works with your filters

**Too many results:**

- Add pagination with `limit()`
- Use date range filters
- Filter by user/team membership

## 📚 Best Practices

### 1. Development Workflow

```javascript
// Start of development session
global.firestoreStats.reset();

// Work on features...

// End of session
global.firestoreStats.summary();
// Review what changed and optimize if needed
```

### 2. Feature Testing

```javascript
// Before implementing optimization
global.firestoreStats.reset();
// Use the feature
const before = global.firestoreStats.getCounts();

// After implementing optimization
global.firestoreStats.reset();
// Use the feature again
const after = global.firestoreStats.getCounts();

// Compare: Did calls go down?
```

### 3. Screen-by-Screen Analysis

Create a log of expected vs actual calls:

```
Screen: Coach Home
Expected: listenToCollection (2x), getDocuments (1x)
Actual: listenToCollection (2x), getDocuments (1x) ✅

Screen: Athlete Calendar
Expected: getTeamSessionsForTeamsInMonth (1x)
Actual: getTeamSessionsForTeamsInMonth (3x) ⚠️ Investigate!
```

### 4. Production Considerations

- Tracking has minimal overhead (<1ms per call)
- Logs can be disabled by removing console.log calls
- Consider conditional logging based on environment:

```typescript
const isDebug = __DEV__ || IS_TEST_LOGGING_ENABLED;
if (isDebug) {
  console.log(`[Firestore] ${functionName}...`);
}
```

## 📖 Quick Reference

| Task                | Command                                                                   |
| ------------------- | ------------------------------------------------------------------------- |
| View real-time logs | Check terminal/console output                                             |
| View summary        | `global.firestoreStats.summary()` or tap 📊 button                        |
| Reset counters      | `global.firestoreStats.reset()` or tap 🔄 button                          |
| Get raw data        | `global.firestoreStats.getCounts()`                                       |
| Enable UI buttons   | Set `IS_TEST_LOGGING_ENABLED=true` + login as coach                       |
| Import functions    | `import { logFirestoreCallSummary } from '@/firebase/firestoreFunctions'` |

## 🔗 Related Files

- **`firebase/firestoreFunctions.ts`** - Main implementation with all tracking logic
- **`components/user-menu-TP-APP.tsx`** - UI integration for debug buttons
- **`context/authContext.tsx`** - Example of proper listener cleanup
- **`constants/constants.ts`** - `IS_TEST_LOGGING_ENABLED` configuration

## 🎓 Learning Resources

### Understanding Firestore Performance

- [Firestore Best Practices](https://firebase.google.com/docs/firestore/best-practices)
- [Optimize Cloud Firestore](https://firebase.google.com/docs/firestore/query-data/queries#performance)
- [Firestore Pricing](https://firebase.google.com/docs/firestore/quotas)

### React Native Performance

- [React Native Performance](https://reactnative.dev/docs/performance)
- [Optimizing useEffect](https://react.dev/reference/react/useEffect#removing-unnecessary-effect-dependencies)

---

**Last Updated:** November 7, 2025  
**Version:** 1.0.0
