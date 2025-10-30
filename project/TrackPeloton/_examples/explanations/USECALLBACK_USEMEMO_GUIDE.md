# 🎓 Complete Guide: useCallback & useMemo

## 📖 Overview

Both are **React performance hooks** that prevent unnecessary work:

- `useCallback` → Memoizes **functions**
- `useMemo` → Memoizes **values**

---

## 1️⃣ useCallback - Memoize Functions

### Basic Syntax

```typescript
const memoizedFunction = useCallback(
  (arg1, arg2) => {
    // Your function logic
    return result;
  },
  [dependency1, dependency2] // Only recreate if these change
);
```

### How It Works

```typescript
// WITHOUT useCallback
function Component() {
  const [count, setCount] = useState(0);

  // ❌ New function created on EVERY render
  const handleClick = () => {
    console.log('Clicked!');
  };

  return <ChildComponent onClick={handleClick} />;
  // ChildComponent re-renders every time even if count is the same!
}

// WITH useCallback
function Component() {
  const [count, setCount] = useState(0);

  // ✅ Same function reference across renders
  const handleClick = useCallback(() => {
    console.log('Clicked!');
  }, []); // Empty array = never changes

  return <ChildComponent onClick={handleClick} />;
  // ChildComponent only re-renders when handleClick actually changes!
}
```

### Real Example from Your Chat App

```typescript
// In chatContext.tsx

// ✅ Function reference stays stable unless conversations changes
const getConversation = useCallback(
  (chatId: string): ChatX | undefined => {
    return conversations.get(chatId);
  },
  [conversations] // Only recreate when conversations Map changes
);

// ✅ Update function never changes (uses functional update)
const updateConversation = useCallback(
  (chatId: string, updates: Partial<ChatX>) => {
    setConversations((prev) => {
      // Functional update = no deps needed
      const newMap = new Map(prev);
      const existing = newMap.get(chatId);
      if (existing) {
        newMap.set(chatId, { ...existing, ...updates });
      }
      return newMap;
    });
  },
  [] // Empty array because we use functional update
);
```

### When to Use useCallback

#### ✅ DO use when:

1. **Passing callbacks to optimized child components**

```typescript
const Parent = () => {
  const handleClick = useCallback(() => {
    // handler logic
  }, []);

  return <React.memo(Child) onClick={handleClick} />;
};
```

2. **Function is a dependency in useEffect**

```typescript
const fetchData = useCallback(() => {
  // fetch logic
}, [userId]);

useEffect(() => {
  fetchData(); // Won't cause infinite loop
}, [fetchData]);
```

3. **Creating custom hooks**

```typescript
function useConversations() {
  const updateChat = useCallback((chatId, data) => {
    // update logic
  }, []);

  return { updateChat };
}
```

#### ❌ DON'T use when:

- Function is only used locally in the component
- No performance issues
- Not passed to child components or used in effects

---

## 2️⃣ useMemo - Memoize Values

### Basic Syntax

```typescript
const memoizedValue = useMemo(
  () => {
    // Expensive calculation
    return computedValue;
  },
  [dependency1, dependency2] // Only recalculate if these change
);
```

### How It Works

```typescript
// WITHOUT useMemo
function Component({ conversations }) {
  // ❌ Sorts on EVERY render, even if conversations didn't change!
  const sorted = Array.from(conversations.values()).sort(...);

  return <List items={sorted} />;
}

// WITH useMemo
function Component({ conversations }) {
  // ✅ Only sorts when conversations actually changes
  const sorted = useMemo(
    () => Array.from(conversations.values()).sort(...),
    [conversations]
  );

  return <List items={sorted} />;
}
```

### Real Example from Your Chat App

```typescript
// In index.tsx - Sorting conversations

// ✅ Only recalculates when conversations Map changes
const conversationsArray = useMemo(() => {
  return Array.from(conversations.values()).sort((a, b) => {
    const aTime = a.lastMessageTime || a.updatedAt;
    const bTime = b.lastMessageTime || b.updatedAt;
    return (bTime?.toMillis() || 0) - (aTime?.toMillis() || 0);
  });
}, [conversations]);
```

### Context Value Example

```typescript
// In chatContext.tsx

// ✅ Context value object only changes when contents change
const value = useMemo(
  () => ({
    selectedChat,
    setSelectedChat,
    conversations,
    setConversations,
    getConversation,
    updateConversation,
  }),
  [selectedChat, conversations, getConversation, updateConversation]
);

return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
```

### When to Use useMemo

#### ✅ DO use when:

1. **Expensive calculations**

```typescript
const expensiveResult = useMemo(() => {
  return items.reduce((sum, item) => sum + complexCalculation(item), 0);
}, [items]);
```

2. **Filtering/mapping large arrays**

```typescript
const filteredMessages = useMemo(() => {
  return messages.filter((msg) => msg.content.includes(searchTerm));
}, [messages, searchTerm]);
```

3. **Creating objects/arrays to prevent reference changes**

```typescript
const config = useMemo(
  () => ({
    theme: "dark",
    fontSize: 14,
  }),
  []
); // Stable reference
```

4. **Context provider values**

```typescript
const value = useMemo(
  () => ({
    data,
    methods,
  }),
  [data, methods]
);
```

#### ❌ DON'T use when:

- Simple calculations (adding numbers, string concatenation)
- Primitive values (numbers, strings, booleans)
- The calculation is already fast

---

## 🔄 Comparison Table

| Feature      | useCallback                            | useMemo                                 |
| ------------ | -------------------------------------- | --------------------------------------- |
| **Returns**  | Memoized **function**                  | Memoized **value**                      |
| **Use Case** | Event handlers, callbacks              | Computed values, expensive calculations |
| **Syntax**   | `useCallback(() => {}, [deps])`        | `useMemo(() => value, [deps])`          |
| **Example**  | `const handleClick = useCallback(...)` | `const sortedList = useMemo(...)`       |

---

## 🎯 Dependency Array Rules

### Rule 1: Include ALL values used inside

```typescript
// ❌ BAD - Missing userId dependency
const fetchUser = useCallback(() => {
  fetch(`/api/users/${userId}`); // userId not in deps!
}, []);

// ✅ GOOD - All dependencies included
const fetchUser = useCallback(() => {
  fetch(`/api/users/${userId}`);
}, [userId]);
```

### Rule 2: Empty array `[]` = Never changes

```typescript
// Function never recreated
const stableFunction = useCallback(() => {
  console.log("Hello");
}, []);
```

### Rule 3: Use functional updates to avoid dependencies

```typescript
// ❌ Needs count in dependencies
const increment = useCallback(() => {
  setCount(count + 1);
}, [count]); // Changes every time count changes!

// ✅ No dependencies needed
const increment = useCallback(() => {
  setCount((prev) => prev + 1); // Functional update
}, []);
```

---

## 📊 Performance Impact

### Scenario: Chat List with 1000 conversations

#### Without Optimization

```typescript
function ChatList({ conversations }) {
  // ❌ Sorts 1000 items on EVERY render
  const sorted = conversations.sort(...);

  // ❌ New function every render → child re-renders
  const handleClick = (id) => console.log(id);

  return sorted.map(conv => (
    <ChatItem onClick={handleClick} {...conv} />
  ));
}
// Result: Slow, laggy, poor UX
```

#### With Optimization

```typescript
function ChatList({ conversations }) {
  // ✅ Sorts only when conversations change
  const sorted = useMemo(
    () => conversations.sort(...),
    [conversations]
  );

  // ✅ Stable function → child doesn't re-render unnecessarily
  const handleClick = useCallback(
    (id) => console.log(id),
    []
  );

  return sorted.map(conv => (
    <React.memo(ChatItem) onClick={handleClick} {...conv} />
  ));
}
// Result: Fast, smooth, great UX
```

---

## 🎨 Visual Mental Model

### useCallback Flow

```
Component Renders
    ↓
Is callback in memory? → NO → Create new function → Store in memory
    ↓                    ↓
   YES                  YES
    ↓                    ↓
Dependencies changed? → YES → Create new function → Replace in memory
    ↓
   NO
    ↓
Return cached function
```

### useMemo Flow

```
Component Renders
    ↓
Is value in memory? → NO → Calculate value → Store in memory
    ↓                ↓
   YES              YES
    ↓                ↓
Dependencies changed? → YES → Recalculate → Replace in memory
    ↓
   NO
    ↓
Return cached value
```

---

## ⚡ Common Patterns

### Pattern 1: Stable Context Value

```typescript
export function MyProvider({ children }) {
  const [state, setState] = useState();

  // Stable functions
  const updateState = useCallback((newState) => {
    setState(newState);
  }, []);

  // Memoized context value
  const value = useMemo(() => ({
    state,
    updateState
  }), [state, updateState]);

  return <Context.Provider value={value}>{children}</Context.Provider>;
}
```

### Pattern 2: Filtered List

```typescript
function SearchableList({ items, searchTerm }) {
  const filteredItems = useMemo(() => {
    return items.filter(item =>
      item.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [items, searchTerm]);

  return <List items={filteredItems} />;
}
```

### Pattern 3: Expensive Computation

```typescript
function DataVisualization({ data }) {
  const processedData = useMemo(() => {
    // Expensive data transformation
    return data.map(item => ({
      ...item,
      computed: expensiveCalculation(item)
    }));
  }, [data]);

  return <Chart data={processedData} />;
}
```

---

## 🚨 Common Mistakes

### Mistake 1: Missing Dependencies

```typescript
// ❌ BAD - count is stale
const logCount = useCallback(() => {
  console.log(count);
}, []); // count not in deps!

// ✅ GOOD
const logCount = useCallback(() => {
  console.log(count);
}, [count]);
```

### Mistake 2: Overusing

```typescript
// ❌ BAD - Unnecessary for simple operations
const sum = useMemo(() => a + b, [a, b]);

// ✅ GOOD - Just calculate directly
const sum = a + b;
```

### Mistake 3: Memoizing primitives

```typescript
// ❌ BAD - Strings/numbers don't need memoization
const memoizedString = useMemo(() => "Hello", []);

// ✅ GOOD - Just use directly
const string = "Hello";
```

---

## ✅ Best Practices Checklist

- [ ] Use `useCallback` for functions passed to child components
- [ ] Use `useMemo` for expensive calculations
- [ ] Always include all dependencies
- [ ] Don't optimize prematurely - profile first!
- [ ] Use functional updates when possible to avoid dependencies
- [ ] Combine with `React.memo` for child components
- [ ] Test with React DevTools Profiler

---

## 🎯 Quick Decision Tree

```
Need to optimize?
    ↓
Is it a FUNCTION?
    ↓ YES → useCallback
    ↓ NO
    ↓
Is it a VALUE/CALCULATION?
    ↓ YES → useMemo
    ↓
Done!
```

---

## 📚 Further Reading

- React Docs: https://react.dev/reference/react/useCallback
- React Docs: https://react.dev/reference/react/useMemo
- When to useMemo and useCallback: https://kentcdodds.com/blog/usememo-and-usecallback
