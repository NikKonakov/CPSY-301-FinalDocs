/**
 * @fileoverview Coach Calendar Screen - Session scheduling and device calendar integration
 *
 * Features:
 * - Visual monthly calendar with session indicators
 * - Create/edit/delete training sessions for teams
 * - Two-way sync with device calendar (expo-calendar)
 * - Real-time Firestore integration for team sessions
 * - Team selection via chip-based UI
 * - Date/time pickers for session scheduling
 * - Duration and route selection
 *
 * Firestore Collections:
 * - `teamSessions`: Stores all training session documents
 * - `teams`: Team information for session assignment
 *
 * Device Calendar Integration:
 * - Creates events in device calendar with coaching metadata
 * - Stores eventId for bidirectional sync
 * - Updates/deletes device events when sessions change
 *
 * TODO: Extract TeamChips component to separate file for reusability
 * TODO: Move helper functions (diffMinutes, ymdFromDate) to utilities
 */

import { parseYmd, toLocalYmd, weekdayName } from '@/_utils/timeUtils';

import { useSession } from '@/context/authContext';
import { useTheme } from '@/context/themeContext';
import styles from '@/styles/calendar.styles';
import type { FirebaseAuthUser } from '@/types/authTypes';
import { CalendarDate, DaySession, MonthDotMap } from '@/types/calendarTypes';
import type {
  FirebaseReturnedDocument,
  FirebaseTeamSessionDoc,
} from '@/types/dbTypes';
import type { Team } from '@/types/teamsTypes';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Calendar as MyCalendar } from 'react-native-calendars';

import {
  createTeamSessionDoc,
  deleteTeamSessionDoc,
  getDocument,
  getDocuments,
  updateTeamSessionDoc,
} from '@/firebase/firestoreFunctions';

import {
  buildMonthDotsShared,
  loadDaySessionsShared,
} from '@/_utils/calendar.shared';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';

// === CONSTANTS ===

/** Time constants in milliseconds */
const ONE_MINUTE = 60 * 1000;
const ONE_HOUR = 60 * ONE_MINUTE;

// === HELPER FUNCTIONS ===
// TODO: Move to @/_utils/timeUtils for reusability

/**
 * Convert Date object to YYYY-MM-DD string in local timezone
 * @param {Date} d - Date to convert
 * @returns {string} Date string in YYYY-MM-DD format
 */
const _ymdFromDate = (d: Date) => toLocalYmd(d);

/**
 * Calculate the difference in minutes between two Date objects
 * @param {Date} a - Start date
 * @param {Date} b - End date
 * @returns {number} Number of minutes between a and b (0 if b <= a)
 */
function diffMinutes(a: Date, b: Date): number {
  const diffMs = b.getTime() - a.getTime();
  if (diffMs <= 0) return 0;
  return Math.round(diffMs / ONE_MINUTE);
}

// === COMPONENTS ===

/**
 * TeamChips - Chip-based team selector component
 *
 * Renders a horizontal row of selectable team chips with visual feedback.
 * Displays loading state and error messages.
 *
 * TODO: Extract to separate component file for reusability across coach screens
 *
 * @param {Object} props
 * @param {Array} props.teams - Array of team objects with id, name, and optional color
 * @param {string|null} props.value - Currently selected team id
 * @param {(next: string) => void} props.onChange - Callback when selection changes
 * @param {boolean} [props.loading] - Loading state indicator
 * @param {string|null} [props.error] - Error message to display
 * @returns {JSX.Element} Team selection chip row
 */
function TeamChips({
  teams,
  value,
  onChange,
  loading,
  error,
}: {
  teams: { id: string; name: string; color?: string; description?: string }[];
  value: string | null;
  onChange: (next: string) => void;
  loading?: boolean;
  error?: string | null;
}) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  return (
    <View style={{ marginTop: 10 }}>
      <View
        style={[styles.inputRow, { alignItems: 'center', marginBottom: 6 }]}
      >
        <View
          style={{ width: 110, flexDirection: 'row', alignItems: 'center' }}
        >
          <MaterialCommunityIcons
            name="account-group"
            size={18}
            color={isDark ? '#e5e7eb' : '#031926'}
            style={{ marginRight: 4 }}
          />
          <Text style={[styles.label, isDark && { color: '#e5e7eb' }]}>
            Select Team
          </Text>
        </View>
        {loading ? (
          <Text style={{ color: isDark ? '#9ca3af' : '#888' }}>Loading…</Text>
        ) : error ? (
          <Text style={{ color: isDark ? '#fecaca' : '#c00' }}>
            Failed: {error}
          </Text>
        ) : null}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 12, paddingVertical: 2 }}
      >
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {teams.map((t) => {
            const active = t.id === value;
            return (
              <TouchableOpacity
                key={t.id}
                onPress={() => onChange(t.id)}
                activeOpacity={0.9}
                style={[
                  styles.repeatToggle,
                  active ? styles.repeatToggleOn : styles.repeatToggleOff,
                  { flexDirection: 'row', alignItems: 'center' },
                  isDark &&
                    (active
                      ? {
                          // active chip in dark mode
                          backgroundColor: '#1f2937',
                          borderColor: '#4b5563',
                        }
                      : {
                          // inactive chip in dark mode
                          backgroundColor: '#020617',
                          borderColor: '#4b5563',
                        }),
                ]}
              >
                <View
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 4,
                    marginRight: 6,
                    backgroundColor:
                      t.color ?? (isDark ? '#93c5fd' : '#468189'),
                  }}
                />
                <Text
                  style={[
                    active
                      ? styles.repeatToggleTextOn
                      : styles.repeatToggleTextOff,
                    isDark && { color: active ? '#e5e7eb' : '#cbd5f5' },
                  ]}
                >
                  {t.name}
                </Text>
              </TouchableOpacity>
            );
          })}
          {teams.length === 0 && !loading && !error && (
            <View style={[styles.repeatToggle, styles.repeatToggleOff]}>
              <Text
                style={[
                  styles.repeatToggleTextOff,
                  isDark && { color: '#cbd5f5' },
                ]}
              >
                No teams
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

/**
 * CalendarScreen - Main calendar component for session scheduling
 *
 * Manages:
 * - Monthly calendar view with session indicators
 * - Session creation/editing modal
 * - Device calendar synchronization
 * - Real-time Firestore updates
 * - Team selection and session filtering
 *
 * Features:
 * - Two-way sync between device calendar and Firestore
 * - Visual indicators (dots) for sessions on calendar
 * - Date/time pickers for session scheduling
 * - Team-based session management
 * - Support for URL parameters (focusEventId, focusDate)
 *
 * @returns {JSX.Element} Calendar screen with session management
 */
export default function CalendarScreen() {
  const { focusEventId } = useLocalSearchParams<{ focusEventId?: string }>();
  const TODAY = toLocalYmd(new Date());
  const [focusHandled, setFocusHandled] = useState(false);
  // Extracts 'YYYY-MM' from a 'YYYY-MM-DD' string.
  const monthKey = (ymd: string) => ymd.slice(0, 7);
  const appliedFocusIdRef = React.useRef<string | null>(null);

  // Current session user
  const sessionUser = useSession().userData as FirebaseAuthUser;
  const createdBy = sessionUser?.id;

  const { theme } = useTheme();
  const isDark = theme === 'dark';

  // === TEAM STATE ===
  /** List of teams this coach manages */
  const [coachTeams, setCoachTeams] = useState<
    (Team & FirebaseReturnedDocument)[]
  >([]);
  /** Currently selected team for new sessions */
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  /** Loading state for team data fetch */
  const [loadingTeams, setLoadingTeams] = useState(false);
  /** Error message from team loading */
  const [teamLoadError, setTeamLoadError] = useState<string | null>(null);
  /** Lookup map of team metadata for sessions */
  const [_sessionTeams, _setSessionTeams] = useState<
    Record<string, { name: string; color?: string }>
  >({});

  /** Memoized team name lookup by ID */
  const _nameById = React.useMemo(
    () => Object.fromEntries(coachTeams.map((t) => [t.id, t.name])),
    [coachTeams]
  );

  /** Memoized team color lookup by ID (with default fallback) */
  const _teamColorById = React.useMemo(
    () =>
      Object.fromEntries(coachTeams.map((t) => [t.id, t.color ?? '#468189'])),
    [coachTeams]
  );

  /** Memoized color lookup (without fallback) */
  const _colorById = React.useMemo(
    () => Object.fromEntries(coachTeams.map((t) => [t.id, t.color])),
    [coachTeams]
  );

  // === CALENDAR STATE ===
  /** Device calendar ID for syncing events */
  const [_calendarId, _setCalendarId] = useState<string | null>(null);
  /** Currently selected date in YYYY-MM-DD format */
  const [selectedDate, setSelectedDate] = useState<string>(TODAY);
  /** Whether a date is actively selected */
  const [hasSelection, setHasSelection] = useState(false);
  /** Currently visible month in YYYY-MM-DD format */
  const [visibleMonth, setVisibleMonth] = useState<string>(TODAY);
  /** Marked dates object for calendar indicators/dots */
  const [marked, setMarked] = useState<
    Record<
      string,
      {
        marked?: boolean;
        dotColor?: string;
        selected?: boolean;
        selectedColor?: string;
      }
    >
  >({});
  const [sessions, setSessions] = useState<DaySession[]>([]);
  const [savedBanner, setSavedBanner] = useState(false);

  // === MODAL/EDIT STATE ===
  /** Whether the session modal is open */
  const [open, setOpen] = useState(false);
  /** Whether editing existing session (vs creating new) */
  const [isEditing, setIsEditing] = useState(false);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);

  const [draftDate, setDraftDate] = useState<string>(TODAY);
  // === SESSION FORM STATE ===
  /** Session title/name */
  const [title, setTitle] = useState('');
  /** Session start date and time */
  const [startTime, setStartTime] = useState<Date>(new Date());
  /** Session end date and time (default: 1 hour after start) */
  const [endTime, setEndTime] = useState<Date>(new Date(Date.now() + ONE_HOUR));
  /** Session location/route name */
  const [location, setLocation] = useState('');
  /** Additional session notes */
  const [notes, setNotes] = useState('');

  /** Load all teams (shared model) */
  async function loadAllTeams() {
    try {
      setTeamLoadError(null);
      setLoadingTeams(true);
      const teams = await getDocuments<Team & FirebaseReturnedDocument>(
        'teams'
      );
      setCoachTeams(teams);
      // Auto-select first team if none selected
      setSelectedTeamId((prev) => prev ?? teams[0]?.id ?? null);
    } catch (e) {
      console.warn('[teams] load error', e);
      setCoachTeams([]);
      setTeamLoadError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoadingTeams(false);
    }
  }

  /** Refresh sessions for the selected day */
  const refreshDayList = React.useCallback(
    async (yyyyMmDd: string) => {
      if (!coachTeams.length) {
        setSessions([]);
        return;
      }
      const list = await loadDaySessionsShared(coachTeams, yyyyMmDd);
      setSessions(list);
    },
    [coachTeams]
  );

  const refreshMonthDots = React.useCallback(
    async (
      yyyyMmDd: string,
      highlightedDate?: string,
      selectedOn?: boolean
    ) => {
      if (!coachTeams.length) {
        setMarked({});
        return;
      }
      const dots: MonthDotMap = await buildMonthDotsShared(
        coachTeams,
        yyyyMmDd
      );
      const newMarked: Record<
        string,
        {
          marked?: boolean;
          dots?: unknown[];
          selected?: boolean;
          selectedColor?: string;
        }
      > = {};
      for (const [day, v] of Object.entries(dots)) {
        newMarked[day] = { marked: true, dots: v.dots };
      }
      const on = selectedOn ?? hasSelection;
      const sel = on
        ? (highlightedDate ?? selectedDate)
        : toLocalYmd(new Date());
      if (sel) {
        newMarked[sel] = {
          ...(newMarked[sel] || {}),
          selected: true,
          selectedColor: '#468189',
        };
      }

      setMarked(newMarked);
    },
    [coachTeams, hasSelection, selectedDate]
  );

  // Initial load
  useEffect(() => {
    (async () => {
      await loadAllTeams();
      await refreshMonthDots(visibleMonth);
      await refreshDayList(selectedDate);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFocusDate = React.useCallback(
    async (ymd: string) => {
      if (focusHandled) return;
      setFocusHandled(true);

      setSelectedDate(ymd);
      setVisibleMonth(ymd);
      setHasSelection(true);

      await refreshDayList(ymd);
      await refreshMonthDots(ymd, ymd, true);
    },
    [focusHandled, refreshDayList, refreshMonthDots]
  );

  const focusByEventId = React.useCallback(async () => {
    if (!focusEventId) return;
    if (appliedFocusIdRef.current === String(focusEventId)) return;

    const doc = await getDocument<FirebaseTeamSessionDoc>(
      String(focusEventId),
      'teamSessions'
    );
    const ts = doc?.startAt;
    const startAt: Date | null = ts?.toDate
      ? ts.toDate()
      : ts instanceof Date
        ? ts
        : null;
    if (!startAt) return;

    const y = startAt.getFullYear();
    const m = `${startAt.getMonth() + 1}`.padStart(2, '0');
    const d = `${startAt.getDate()}`.padStart(2, '0');
    const ymd = `${y}-${m}-${d}`;

    await handleFocusDate(ymd);
    appliedFocusIdRef.current = String(focusEventId);
  }, [focusEventId, handleFocusDate]);

  useFocusEffect(
    React.useCallback(() => {
      setFocusHandled(() => false);
      focusByEventId();
      return () => {};
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [focusEventId, focusByEventId])
  );

  // Refresh when teams change
  useEffect(() => {
    (async () => {
      if (!coachTeams.length) return;
      await refreshMonthDots(visibleMonth);
      await refreshDayList(selectedDate);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [coachTeams, visibleMonth, selectedDate]);

  /** Handle month change in calendar */
  async function onMonthChange(m: CalendarDate) {
    setVisibleMonth(m.dateString);
    await refreshMonthDots(m.dateString, selectedDate, hasSelection);
  }

  /** Handle day press in calendar */
  async function onDayPress(d: CalendarDate) {
    setSelectedDate(d.dateString);
    if (monthKey(d.dateString) !== monthKey(visibleMonth)) {
      setVisibleMonth(d.dateString);
    }
    setHasSelection(true);
    await refreshDayList(d.dateString);
    await refreshMonthDots(d.dateString, d.dateString, true);
  }

  /** Open Android time picker with validation */
  function openTimePicker(field: 'start' | 'end') {
    const initial = field === 'start' ? startTime : endTime;
    DateTimePickerAndroid.open({
      value: initial,
      mode: 'time',
      is24Hour: false,
      onChange: (_, selected) => {
        if (!selected) return;

        if (field === 'start') {
          // If start >= end, adjust end time to 1 hour later
          if (selected >= endTime) {
            const newEnd = new Date(selected.getTime() + ONE_HOUR);
            setEndTime(newEnd);
          }
          setStartTime(selected);
        } else {
          // Prevent invalid end time earlier than start
          if (selected <= startTime) {
            Alert.alert('Invalid time', 'End time must be after start time.');
            return;
          }
          setEndTime(selected);
        }
      },
    });
  }

  /** Open Add Session modal */
  function openAdd() {
    setIsEditing(false);
    setEditingSessionId(null);
    setDraftDate(selectedDate);
    setTitle('');
    setStartTime(new Date());
    setEndTime(new Date(Date.now() + ONE_HOUR));
    setLocation('');
    setNotes('');
    setOpen(true);
  }

  /** Open Edit Session modal */
  function openEdit(s: DaySession) {
    setIsEditing(true);
    setEditingSessionId(s.id);
    setDraftDate(toLocalYmd(s.startAt));
    setTitle(s.title || '');
    setStartTime(new Date(s.startAt));
    setEndTime(new Date(s.endAt));
    setLocation(s.location || '');
    setNotes(s.coachNote || '');
    setSelectedTeamId(s.teamId || null);
    setOpen(true);
  }

  /** Save a session (create or update) */
  async function saveSession() {
    if (!createdBy) return Alert.alert('Error', 'User not signed in.');
    const cleanTitle = (title ?? '').trim();
    if (!cleanTitle) return Alert.alert('Please add a title.');
    if (!selectedTeamId)
      return Alert.alert('Please select a team for this session.');

    const start = parseYmd(draftDate);
    start.setHours(startTime.getHours(), startTime.getMinutes(), 0, 0);
    const end = parseYmd(draftDate);
    end.setHours(endTime.getHours(), endTime.getMinutes(), 0, 0);
    if (end <= start) return Alert.alert('End time must be after start time.');

    const teamNameSafe =
      coachTeams.find((t) => t.id === selectedTeamId)?.name ??
      selectedTeamId ??
      'Unknown';
    const teamColorSafe =
      coachTeams.find((t) => t.id === selectedTeamId)?.color ?? '#999999';

    try {
      if (isEditing && editingSessionId) {
        await updateTeamSessionDoc(editingSessionId, {
          teamId: selectedTeamId,
          teamName: teamNameSafe,
          teamColor: teamColorSafe,
          title: cleanTitle,
          cardTitle: cleanTitle,
          startAt: start,
          endAt: end,
          location: (location ?? '').trim(),
          coachNote: (notes ?? '').trim(),
          createdBy,
        });
      } else {
        await createTeamSessionDoc({
          teamId: selectedTeamId,
          teamName: teamNameSafe,
          teamColor: teamColorSafe,
          title: cleanTitle,
          cardTitle: cleanTitle,
          startAt: start,
          endAt: end,
          location: (location ?? '').trim(),
          coachNote: (notes ?? '').trim(),
          createdBy,
        });
      }

      setOpen(false);
      await refreshDayList(selectedDate);
      await refreshMonthDots(visibleMonth, selectedDate, true);
      setSavedBanner(true);
      setTimeout(() => setSavedBanner(false), 1500);
    } catch (e: unknown) {
      console.error(e);
      Alert.alert('Failed to save', (e as Error)?.message ?? String(e));
    }
  }

  /** Delete a session */
  async function askDelete(s: DaySession) {
    Alert.alert(
      'Delete this session?',
      'This will remove it for all coaches.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          onPress: async () => {
            try {
              await deleteTeamSessionDoc(s.id);
              await refreshDayList(selectedDate);
              await refreshMonthDots(visibleMonth, selectedDate, true);
            } catch (e: unknown) {
              console.error(e);
              Alert.alert('Delete failed', (e as Error)?.message ?? String(e));
            }
          },
        },
      ]
    );
  }

  return (
    <View style={[styles.container, isDark && { backgroundColor: '#020617' }]}>
      {/* Header */}
      <View style={styles.topRow}>
        <Text style={[styles.screenTitle, isDark && { color: '#f9fafb' }]}>
          Calendar
        </Text>
        <TouchableOpacity onPress={openAdd} style={styles.addBtn}>
          <Text style={[styles.addBtnText, isDark && { color: '#f9fafb' }]}>
            Add Session
          </Text>
        </TouchableOpacity>
      </View>

      <MyCalendar
        style={{ backgroundColor: isDark ? '#020617' : '#ffffff' }}
        key={`${monthKey(visibleMonth)}-${theme}`}
        current={visibleMonth}
        onDayPress={onDayPress}
        onMonthChange={onMonthChange}
        markedDates={{
          ...marked,
          [toLocalYmd(new Date())]: {
            ...(marked[toLocalYmd(new Date())] || {}),
            selected: true,
            selectedColor: isDark ? '#0f172a' : '#468189',
            // today text should stay white in both modes
            selectedTextColor: '#ffffff',
          },
          [selectedDate]: {
            ...(marked[selectedDate] || {}),
            selected: true,
            selectedColor: isDark ? '#1e293b' : '#a9cacf',
            selectedTextColor: isDark ? '#e5e7eb' : '#031926',
          },
        }}
        markingType="multi-dot"
        enableSwipeMonths
        theme={{
          backgroundColor: isDark ? '#020617' : '#ffffff',
          calendarBackground: isDark ? '#020617' : '#ffffff',
          arrowColor: isDark ? '#e5e7eb' : '#468189',
          monthTextColor: isDark ? '#e5e7eb' : '#031926',
          textDayFontWeight: '500',
          textDayStyle: { color: isDark ? '#e5e7eb' : '#031926' },
        }}
      />

      {/* Daily session list */}
      <View style={{ marginTop: 12 }}>
        <Text style={[styles.dayHeader, isDark && { color: '#e5e7eb' }]}>
          {parseYmd(selectedDate).toLocaleDateString(undefined, {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          })}
          {sessions.length
            ? ` • ${sessions.length} session${sessions.length > 1 ? 's' : ''}`
            : ''}
        </Text>

        {sessions.length ? (
          <ScrollView
            style={{ maxHeight: 360 }}
            contentContainerStyle={{ paddingBottom: 8 }}
          >
            {sessions.map((s) => (
              <View
                key={s.id}
                style={[
                  styles.dayCard,
                  isDark && {
                    backgroundColor: '#020617',
                    borderColor: '#1f2937',
                  },
                ]}
              >
                <View style={[styles.cardRow, styles.rowFix]}>
                  <Text
                    style={[
                      styles.textFix,
                      isDark && { color: '#e5e7eb' },
                      { fontWeight: '600', fontSize: 18, marginBottom: 4 },
                    ]}
                  >
                    {s.title || 'Session'}
                  </Text>
                </View>

                <View style={[styles.cardRow, styles.rowFix]}>
                  <MaterialCommunityIcons
                    name="account-group"
                    size={14}
                    color={s.teamColor ?? (isDark ? '#bfdbfe' : '#031926')}
                    style={styles.iconFix}
                  />
                  <Text
                    style={[styles.textFix, isDark && { color: '#e5e7eb' }]}
                  >
                    {s.teamName ?? 'No Team'}
                  </Text>
                </View>

                <View style={[styles.cardRow, styles.rowFix]}>
                  <MaterialCommunityIcons
                    name="clock-time-four-outline"
                    size={14}
                    color={isDark ? '#e5e7eb' : '#031926'}
                    style={styles.iconFix}
                  />
                  <Text style={isDark ? { color: '#e5e7eb' } : undefined}>
                    {s.startAt.toLocaleTimeString([], {
                      hour: 'numeric',
                      minute: '2-digit',
                    })}{' '}
                    -{' '}
                    {s.endAt.toLocaleTimeString([], {
                      hour: 'numeric',
                      minute: '2-digit',
                    })}{' '}
                    ({diffMinutes(s.startAt, s.endAt)} mins)
                  </Text>
                </View>

                {!!s.location && (
                  <View style={[styles.cardRow, styles.rowFix]}>
                    <MaterialCommunityIcons
                      name="map-marker"
                      size={14}
                      color={isDark ? '#e5e7eb' : '#031926'}
                      style={styles.iconFix}
                    />
                    <Text
                      style={[
                        styles.textFix,
                        styles.textPadRight40,
                        isDark && { color: '#e5e7eb' },
                      ]}
                    >
                      {s.location}
                    </Text>
                  </View>
                )}

                {!!s.coachNote && (
                  <View style={[styles.cardRow, styles.rowFix]}>
                    <MaterialCommunityIcons
                      name="note-text-outline"
                      size={14}
                      color={isDark ? '#e5e7eb' : '#031926'}
                      style={styles.iconFix}
                    />
                    <Text
                      style={[
                        styles.textFix,
                        styles.textPadRight40,
                        isDark && { color: '#e5e7eb' },
                      ]}
                    >
                      {s.coachNote}
                    </Text>
                  </View>
                )}

                <View style={styles.actionRow}>
                  <TouchableOpacity
                    onPress={() => askDelete(s)}
                    style={[styles.actionBtn, styles.deleteBtn]}
                  >
                    <Text style={[styles.actionText, { color: '#ffffff' }]}>
                      Delete Session
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => openEdit(s)}
                    style={[styles.actionBtn, styles.editBtn]}
                  >
                    <Text style={[styles.actionText, { color: '#468189' }]}>
                      Edit Session
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </ScrollView>
        ) : (
          <View
            style={[
              styles.dayCard,
              isDark && { backgroundColor: '#020617', borderColor: '#1f2937' },
            ]}
          >
            <Text style={{ color: isDark ? '#e5e7eb' : '#031926' }}>
              No sessions
            </Text>
          </View>
        )}
      </View>

      {/* add/edit modal */}
      <Modal visible={open} animationType="slide">
        <View style={[styles.sheet, isDark && { backgroundColor: '#020617' }]}>
          {/* header */}
          <View style={styles.sheetHeader}>
            <TouchableOpacity onPress={() => setOpen(false)}>
              <Text style={[styles.cancel, isDark && { color: '#e5e7eb' }]}>
                Cancel
              </Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={saveSession}>
              <Text style={[styles.save, isDark && { color: '#e5e7eb' }]}>
                Save
              </Text>
            </TouchableOpacity>
          </View>

          {/* title */}
          <View style={{ paddingHorizontal: 12, marginBottom: 10 }}>
            <TextInput
              placeholder="ADD TITLE"
              placeholderTextColor={isDark ? '#6b7280' : '#B9B9B9'}
              value={title}
              onChangeText={setTitle}
              style={{
                color: isDark ? '#f9fafb' : '#000000',
                fontSize: 20,
                fontWeight: '700',
                paddingVertical: 8,
                borderBottomWidth: 0,
                borderWidth: 0,
                backgroundColor: 'transparent',
              }}
            />
          </View>

          {/* inline calendar */}
          <MyCalendar
            style={isDark ? { backgroundColor: '#020617' } : undefined}
            key={`${draftDate}-${theme}`}
            current={draftDate}
            onDayPress={(d: CalendarDate) => setDraftDate(d.dateString)}
            markedDates={{
              [toLocalYmd(new Date())]: {
                selected: true,
                selectedColor: isDark ? '#0f172a' : '#468189',
                selectedTextColor: '#ffffff',
              },
              [draftDate]: {
                selected: true,
                selectedColor: isDark ? '#1e293b' : '#a9cacf',
                selectedTextColor: isDark ? '#e5e7eb' : '#031926',
              },
            }}
            theme={{
              backgroundColor: isDark ? '#020617' : '#ffffff',
              calendarBackground: isDark ? '#020617' : '#ffffff',
              selectedDayBackgroundColor: isDark ? '#0f172a' : '#468189',
              selectedDayTextColor: '#ffffff',
              arrowColor: isDark ? '#e5e7eb' : '#468189',
              textDayStyle: { color: isDark ? '#e5e7eb' : '#031926' },
              dayTextColor: isDark ? '#e5e7eb' : '#031926',
              textDisabledColor: isDark ? '#4b5563' : '#9ca3af',
              monthTextColor: isDark ? '#e5e7eb' : '#031926',
            }}
          />

          {/* details */}
          <View style={styles.fieldBlock}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                marginBottom: 6,
              }}
            >
              <MaterialCommunityIcons
                name="calendar-month-outline"
                size={20}
                color={isDark ? '#e5e7eb' : '#031926'}
                style={{ marginRight: 6 }}
              />
              <Text style={[styles.lineLeft, isDark && { color: '#e5e7eb' }]}>
                {weekdayName(parseYmd(draftDate))},{' '}
                {parseYmd(draftDate).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                })}
              </Text>
            </View>

            <View style={{ flexDirection: 'row', marginBottom: 4 }}>
              <Text
                style={[
                  styles.timeHalf,
                  { marginLeft: 4 },
                  isDark && { color: '#e5e7eb' },
                ]}
              >
                Start Time
              </Text>
              <View style={{ width: 12 }} />
              <Text
                style={[
                  styles.timeHalf,
                  { marginLeft: 4 },
                  isDark && { color: '#e5e7eb' },
                ]}
              >
                End Time
              </Text>
            </View>

            {/* time pickers */}
            <View style={styles.inputRow}>
              <TouchableOpacity
                onPress={() => openTimePicker('start')}
                style={[
                  styles.input,
                  isDark && {
                    backgroundColor: '#020617',
                    borderColor: '#4b5563',
                  },
                ]}
              >
                <Text style={isDark ? { color: '#e5e7eb' } : undefined}>
                  {startTime.toLocaleTimeString([], {
                    hour: 'numeric',
                    minute: '2-digit',
                  })}
                </Text>
              </TouchableOpacity>
              <Text style={isDark ? { color: '#e5e7eb' } : undefined}> — </Text>
              <TouchableOpacity
                onPress={() => openTimePicker('end')}
                style={[
                  styles.input,
                  isDark && {
                    backgroundColor: '#020617',
                    borderColor: '#4b5563',
                  },
                ]}
              >
                <Text style={isDark ? { color: '#e5e7eb' } : undefined}>
                  {endTime.toLocaleTimeString([], {
                    hour: 'numeric',
                    minute: '2-digit',
                  })}
                </Text>
              </TouchableOpacity>
            </View>
            <Text
              style={{
                textAlign: 'right',
                marginTop: 4,
                marginRight: 4,
                color: isDark ? '#e5e7eb' : undefined,
              }}
            >
              Duration: {diffMinutes(startTime, endTime)} mins
            </Text>

            {/* teams */}
            {loadingTeams && (
              <Text
                style={{
                  color: isDark ? '#9ca3af' : '#888',
                  marginTop: 6,
                  marginLeft: 12,
                }}
              >
                Loading teams…
              </Text>
            )}
            {teamLoadError && (
              <Text
                style={{
                  color: isDark ? '#fecaca' : '#c00',
                  marginTop: 6,
                  marginLeft: 12,
                }}
              >
                Failed to load teams: {teamLoadError}
              </Text>
            )}

            <TeamChips
              teams={coachTeams}
              value={selectedTeamId}
              onChange={(id) => setSelectedTeamId(id)}
            />

            <View style={[styles.sectionDivider, { marginTop: 14 }]} />

            {/* location */}
            <View style={[styles.inputRow, { marginTop: 15 }]}>
              <View
                style={{
                  width: 110,
                  flexDirection: 'row',
                  alignItems: 'center',
                }}
              >
                <MaterialCommunityIcons
                  name="map-marker"
                  size={18}
                  color={isDark ? '#e5e7eb' : '#031926'}
                  style={{ marginRight: 3 }}
                />
                <Text style={{ color: isDark ? '#e5e7eb' : '#031926' }}>
                  Add location
                </Text>
              </View>
              <TextInput
                placeholder="Add a location"
                placeholderTextColor={isDark ? '#6b7280' : '#B9B9B9'}
                value={location}
                onChangeText={setLocation}
                style={[
                  styles.input,
                  isDark && {
                    backgroundColor: '#020617',
                    borderColor: '#4b5563',
                    color: '#e5e7eb',
                  },
                ]}
              />
            </View>

            {/* notes */}
            <View style={styles.inputRow}>
              <View
                style={{
                  width: 110,
                  flexDirection: 'row',
                  alignItems: 'center',
                }}
              >
                <MaterialCommunityIcons
                  name="note-text-outline"
                  size={18}
                  color={isDark ? '#e5e7eb' : '#031926'}
                  style={{ marginRight: 4 }}
                />
                <Text style={{ color: isDark ? '#e5e7eb' : '#031926' }}>
                  Add note
                </Text>
              </View>

              <TextInput
                placeholder="Add notes"
                placeholderTextColor={isDark ? '#6b7280' : '#B9B9B9'}
                value={notes}
                onChangeText={setNotes}
                style={[
                  styles.input,
                  { height: 80, textAlignVertical: 'top' },
                  isDark && {
                    backgroundColor: '#020617',
                    borderColor: '#4b5563',
                    color: '#e5e7eb',
                  },
                ]}
                multiline
              />
            </View>
          </View>
        </View>
      </Modal>

      {savedBanner && (
        <View style={styles.savedAlert}>
          <Text style={{ color: '#ffffff', fontWeight: '600' }}>
            The session has been saved
          </Text>
        </View>
      )}
    </View>
  );
}
