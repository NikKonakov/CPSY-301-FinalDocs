# Testing Guide for TrackPeloton

This guide provides comprehensive information on how to write, run, and maintain tests in the TrackPeloton project.

## Table of Contents

1. [Getting Started](#getting-started)
2. [Running Tests](#running-tests)
3. [Writing Tests](#writing-tests)
4. [Test Structure](#test-structure)
5. [Testing Patterns](#testing-patterns)
6. [Troubleshooting](#troubleshooting)

## Getting Started

### Prerequisites

Before running tests, ensure all dependencies are installed:

```bash
npm install
```

### Test Framework

This project uses:

- **Jest** `^29.7.0` - JavaScript testing framework
- **jest-expo** `~54.0.0` - Expo-specific Jest preset
- **@testing-library/react-native** `^13.3.3` - React Native testing utilities

### Verify Installation

Run tests to verify everything is set up correctly:

```bash
npm test
```

You should see output similar to:

```
PASS  _utils/__tests__/dateHelpers.test.ts
PASS  _utils/__tests__/timeUtils.test.ts
PASS  hooks/__tests__/useSessionTimer.test.ts
PASS  lib/__tests__/utils.test.ts

Test Suites: 16 passed, 16 total
Tests:       232 passed, 232 total
```

## Running Tests

### Basic Commands

```bash
# Run all tests once
npm test

# Run tests in watch mode (re-runs on file changes)
npm run test:watch

# Run tests with coverage report
npm run test:coverage
```

### Advanced Test Commands

```bash
# Run a specific test file
npm test -- _utils/__tests__/dateHelpers.test.ts

# Run tests matching a pattern in the test name
npm test -- --testNamePattern="startOfDay"

# Run tests for a specific module
npm test -- --testPathPattern="dateHelpers"

# Run tests with verbose output
npm test -- --verbose

# Run only tests that failed in the last run
npm test -- --onlyFailures

# Update snapshots (if you add snapshot tests in the future)
npm test -- -u

# Clear Jest cache (useful for troubleshooting)
npm test -- --clearCache
```

### VS Code Tasks

You can also run tests via VS Code tasks. Check `.vscode/tasks.json` for available test tasks.

## Writing Tests

### File Naming and Location

1. **Create a `__tests__` directory** next to the file you want to test
2. **Name your test file** with the `.test.ts` or `.test.tsx` extension
3. **Mirror the source file name**: `myModule.ts` → `__tests__/myModule.test.ts`

Example structure:

```
_utils/
├── dateHelpers.ts
└── __tests__/
    └── dateHelpers.test.ts

hooks/
├── useSessionTimer.ts
└── __tests__/
    └── useSessionTimer.test.ts
```

### Basic Test Template

```typescript
import { functionToTest } from '../yourModule';

describe('moduleName', () => {
  describe('functionToTest', () => {
    it('should perform expected behavior', () => {
      // Arrange: Set up test data
      const input = 'test';

      // Act: Execute the function
      const result = functionToTest(input);

      // Assert: Verify the result
      expect(result).toBe('expected');
    });
  });
});
```

## Test Structure

### Organizing Tests with `describe` Blocks

Use nested `describe` blocks to organize your tests logically:

```typescript
describe('DateHelper', () => {
  describe('Date Parsing', () => {
    describe('parseYmd', () => {
      it('should parse YYYY-MM-DD format', () => {
        /* ... */
      });
      it('should handle invalid dates', () => {
        /* ... */
      });
    });
  });

  describe('Date Formatting', () => {
    describe('toLocalYmd', () => {
      it('should format date as YYYY-MM-DD', () => {
        /* ... */
      });
      it('should pad single digits with zeros', () => {
        /* ... */
      });
    });
  });
});
```

### Writing Good Test Names

Test names should clearly describe what they test and what is expected:

✅ **Good:**

- `'should return true for dates within 7 days'`
- `'should throw error when date is invalid'`
- `'should format date as YYYY-MM-DD with zero padding'`

❌ **Bad:**

- `'test 1'`
- `'works correctly'`
- `'date test'`

### The AAA Pattern (Arrange-Act-Assert)

Always structure your tests using the AAA pattern:

```typescript
it('should calculate elapsed time correctly', () => {
  // Arrange: Set up the test data and conditions
  const startTime = new Date('2024-01-01T10:00:00');
  const endTime = new Date('2024-01-01T11:30:00');

  // Act: Execute the function being tested
  const elapsed = calculateElapsedTime(startTime, endTime);

  // Assert: Verify the result matches expectations
  expect(elapsed).toBe(90); // 90 minutes
});
```

## Testing Patterns

### Testing Utility Functions

Utility functions are pure functions that are easiest to test:

```typescript
import { toLocalYmd, parseYmd } from '../timeUtils';

describe('timeUtils', () => {
  describe('toLocalYmd', () => {
    it('should convert date to YYYY-MM-DD format', () => {
      const date = new Date(2024, 0, 15); // January 15, 2024
      expect(toLocalYmd(date)).toBe('2024-01-15');
    });

    it('should pad single digit months with zero', () => {
      const date = new Date(2024, 0, 5); // January 5, 2024
      expect(toLocalYmd(date)).toBe('2024-01-05');
    });
  });

  describe('parseYmd', () => {
    it('should parse YYYY-MM-DD string to Date', () => {
      const result = parseYmd('2024-01-15');

      expect(result.getFullYear()).toBe(2024);
      expect(result.getMonth()).toBe(0); // January is 0
      expect(result.getDate()).toBe(15);
    });

    it('should be reversible with toLocalYmd', () => {
      const original = '2024-06-15';
      const parsed = parseYmd(original);
      const formatted = toLocalYmd(parsed);

      expect(formatted).toBe(original);
    });
  });
});
```

### Testing React Hooks

For testing custom React hooks, use `@testing-library/react-native`:

```typescript
import { renderHook, act } from '@testing-library/react-native';
import { useSessionTimer } from '../useSessionTimer';

// Use fake timers for time-dependent hooks
jest.useFakeTimers();

describe('useSessionTimer', () => {
  // Clean up after each test
  afterEach(() => {
    jest.clearAllTimers();
  });

  it('should initialize with default values', () => {
    const { result } = renderHook(() => useSessionTimer());

    expect(result.current.sessionStartTime).toBeNull();
    expect(result.current.elapsedTime).toBe(0);
    expect(result.current.isSessionActive).toBe(false);
  });

  it('should start session and set start time', () => {
    const { result } = renderHook(() => useSessionTimer());

    act(() => {
      result.current.startSession();
    });

    expect(result.current.isSessionActive).toBe(true);
  });

  it('should increment elapsed time every second', () => {
    const { result } = renderHook(() => useSessionTimer());

    act(() => {
      result.current.startSession();
    });

    expect(result.current.elapsedTime).toBe(0);

    // Advance timer by 3 seconds
    act(() => {
      jest.advanceTimersByTime(3000);
    });

    expect(result.current.elapsedTime).toBe(3);
  });

  it('should stop session and reset values', () => {
    const { result } = renderHook(() => useSessionTimer());

    act(() => {
      result.current.startSession();
      jest.advanceTimersByTime(5000);
    });

    expect(result.current.elapsedTime).toBe(5);

    act(() => {
      result.current.stopSession();
    });

    expect(result.current.sessionStartTime).toBeNull();
    expect(result.current.elapsedTime).toBe(0);
    expect(result.current.isSessionActive).toBe(false);
  });
});
```

### Testing with Mock Timers

When testing time-dependent code:

```typescript
// At the top of your test file
jest.useFakeTimers();

describe('time-dependent tests', () => {
  afterEach(() => {
    jest.clearAllTimers();
  });

  it('should execute callback after delay', () => {
    const callback = jest.fn();
    setTimeout(callback, 1000);

    // Fast-forward time
    jest.advanceTimersByTime(1000);

    expect(callback).toHaveBeenCalled();
  });
});
```

### Testing Edge Cases

Always test edge cases and boundary conditions:

```typescript
describe('isNext7Days', () => {
  it('should return true for today', () => {
    const today = new Date();
    expect(isNext7Days(today)).toBe(true);
  });

  it('should return true for 6 days from now', () => {
    const future = new Date();
    future.setDate(future.getDate() + 6);
    expect(isNext7Days(future)).toBe(true);
  });

  it('should return false for 8 days from now', () => {
    const future = new Date();
    future.setDate(future.getDate() + 8);
    expect(isNext7Days(future)).toBe(false);
  });

  it('should return false for yesterday', () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    expect(isNext7Days(yesterday)).toBe(false);
  });
});
```

## Common Jest Matchers

### Equality Matchers

```typescript
expect(value).toBe(expected); // Strict equality (===)
expect(value).toEqual(expected); // Deep equality for objects/arrays
expect(value).not.toBe(unexpected); // Negation
```

### Truthiness Matchers

```typescript
expect(value).toBeTruthy(); // Any truthy value
expect(value).toBeFalsy(); // Any falsy value
expect(value).toBeNull(); // null
expect(value).toBeUndefined(); // undefined
expect(value).toBeDefined(); // Not undefined
```

### Number Matchers

```typescript
expect(value).toBeGreaterThan(3);
expect(value).toBeGreaterThanOrEqual(3);
expect(value).toBeLessThan(5);
expect(value).toBeLessThanOrEqual(5);
expect(value).toBeCloseTo(0.3, 5); // For floating point
```

### String Matchers

```typescript
expect(string).toMatch(/regex/);
expect(string).toMatch('substring');
expect(string).toContain('substring');
```

### Array and Iterable Matchers

```typescript
expect(array).toContain(item);
expect(array).toHaveLength(3);
expect(array).toEqual(expect.arrayContaining([1, 2]));
```

### Object Matchers

```typescript
expect(object).toHaveProperty('key');
expect(object).toHaveProperty('key', value);
expect(object).toMatchObject({ key: value });
```

### Function Matchers

```typescript
const mockFn = jest.fn();

expect(mockFn).toHaveBeenCalled();
expect(mockFn).toHaveBeenCalledTimes(2);
expect(mockFn).toHaveBeenCalledWith(arg1, arg2);
expect(mockFn).toHaveReturned();
```

## Troubleshooting

### Tests Not Found

If Jest can't find your tests:

1. Ensure test files are in `__tests__` directories or have `.test.ts`/`.test.tsx` extension
2. Check that test files are not in excluded directories (node_modules, .expo, etc.)
3. Run with verbose flag: `npm test -- --verbose`

### Import Errors

If you see "Cannot find module" errors:

1. Check the import path uses the `@/` alias or relative paths correctly
2. Ensure `jest.config.js` has the correct `moduleNameMapper` configuration
3. Verify TypeScript paths in `tsconfig.json` match Jest configuration

### Expo-Specific Errors

If you see errors about `__ExpoImportMetaRegistry`:

- This is already handled in `jest.setup.js`
- Make sure `setupFilesAfterEnv` points to the setup file in `jest.config.js`

### Cache Issues

If you see strange errors after updating dependencies:

```bash
# Clear Jest cache
npm test -- --clearCache

# Or remove cache manually (Windows PowerShell)
Remove-Item -Recurse -Force "$env:LOCALAPPDATA\Temp\jest" -ErrorAction SilentlyContinue
```

### Timeout Errors

If tests timeout:

1. Increase the timeout: `jest.setTimeout(10000)` in test file
2. Check for unresolved promises
3. Ensure all async operations complete

### Tests Passing Locally but Failing in CI

1. Run tests twice locally to check for consistency
2. Check for timezone-dependent tests
3. Look for tests that depend on file system state
4. Verify all dependencies are installed in CI

## Best Practices Checklist

- [ ] Tests are in `__tests__` directories
- [ ] Test files use `.test.ts` or `.test.tsx` extension
- [ ] Test names start with "should" and describe expected behavior
- [ ] Each test follows the AAA (Arrange-Act-Assert) pattern
- [ ] Tests are isolated and don't depend on execution order
- [ ] Mock external dependencies (timers, network, etc.)
- [ ] Clean up after tests with `afterEach()` when needed
- [ ] Test edge cases and error conditions
- [ ] Tests run consistently (run twice to verify)
- [ ] Coverage reports show adequate test coverage

## Additional Resources

- [Jest Documentation](https://jestjs.io/docs/getting-started)
- [React Native Testing Library](https://callstack.github.io/react-native-testing-library/)
- [Testing Library Best Practices](https://kentcdodds.com/blog/common-mistakes-with-react-testing-library)
- [Jest Cheat Sheet](https://github.com/sapegin/jest-cheat-sheet)

## Current Test Coverage

As of the latest update:

- **Total Tests:** 232 (all passing)
- **Test Suites:** 16

### Test Files

| Category  | Test File                                     | Description                 |
| --------- | --------------------------------------------- | --------------------------- |
| Utilities | `_utils/__tests__/dateHelpers.test.ts`        | Date parsing and formatting |
| Utilities | `_utils/__tests__/timeUtils.test.ts`          | Time utilities              |
| Utilities | `_utils/__tests__/bleDataParsers.test.ts`     | BLE data parsing            |
| Utilities | `_utils/__tests__/firestoreHelpers.test.ts`   | Firestore helpers           |
| Utilities | `_utils/__tests__/firestoreMappers.test.ts`   | Firestore data mappers      |
| Utilities | `_utils/__tests__/randomGreeting.test.ts`     | Random greeting generator   |
| Utilities | `lib/__tests__/utils.test.ts`                 | General utilities           |
| Hooks     | `hooks/__tests__/useSessionTimer.test.ts`     | Session timer hook          |
| Hooks     | `hooks/__tests__/useColorScheme.test.ts`      | Color scheme hook           |
| Hooks     | `hooks/__tests__/useColorScheme.web.test.ts`  | Web color scheme hook       |
| Hooks     | `hooks/__tests__/useThemeColor.test.ts`       | Theme color hook            |
| Hooks     | `hooks/__tests__/useStorageState.test.ts`     | Storage state hook          |
| Hooks     | `hooks/__tests__/useBluetooth.test.ts`        | Bluetooth hook              |
| Hooks     | `hooks/__tests__/useDeviceMonitoring.test.ts` | Device monitoring hook      |
| Hooks     | `hooks/__tests__/useAthleteCalendar.test.ts`  | Athlete calendar hook       |
| Hooks     | `hooks/__tests__/useTeamSessions.test.ts`     | Team sessions hook          |

Run `npm run test:coverage` to see detailed coverage reports.
