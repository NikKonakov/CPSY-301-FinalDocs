import * as DeviceCalendar from "expo-calendar";
import { addDays, durationMs, weeksToDays, withEnd } from "./time-helper";
import { endOfDayYmd, isoDayLocal } from "./date-helper";

export type SeriesScope = "ONE" | "THIS_AND_FUTURE" | "ALL"; // for recurring event edits/deletes

// find first and last instance of a recurring event by listing events in a wide range
export async function getRecurringEventBounds(
  calendarId: string,
  eventDetails: DeviceCalendar.Event
): Promise<{ firstStart: Date; lastStart: Date; interval: number; until?: Date }> {
  const interval = eventDetails.recurrenceRule?.interval ?? 1; // default: weekly
  const until = eventDetails.recurrenceRule?.endDate ? new Date(eventDetails.recurrenceRule.endDate) : undefined;
  const instStart = new Date(eventDetails.startDate);

  const rangeStart = addDays(instStart, -560); // 80 weeks back
  const rangeEnd = until ? addDays(until, 1) : addDays(instStart, 560); // 80 weeks forward or until endDate

  const list = await DeviceCalendar.getEventsAsync([calendarId], rangeStart, rangeEnd);
  const same = list.filter((e) => e.id === eventDetails.id); // filter by id to get all instances
  same.sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime()); // sort by startDate. arr.sort(): when positive, keeps order

  const firstStart = same[0] ? new Date(same[0].startDate) : instStart;
  const lastStart = same[same.length - 1] ? new Date(same[same.length - 1].startDate) : instStart;

  return { firstStart, lastStart, interval, until };
}

// create a weekly recurring event series
export async function createWeeklySeries(eventOptions: {
  calId: string;
  title: string;
  startDate: Date;
  endDate: Date;
  interval: number;
  until?: Date; // optional
  location?: string; // optional
  notes?: string; // optional
}) {
  const { calId, title, startDate, endDate, interval, until, location, notes } = eventOptions;
  return DeviceCalendar.createEventAsync(calId, {
    title,
    startDate,
    endDate,
    location: location || undefined,
    notes: notes || undefined,
    recurrenceRule: {
      frequency: DeviceCalendar.Frequency.WEEKLY,
      interval: Math.max(1, interval || 1), // at least 1 week
      endDate: until ? endOfDayYmd(isoDayLocal(until)) : undefined,
    },
  });
}

/** delete a recurring event with scope via split & recreate strategy
 *  Try delete with instanceStartDate first, if fails, try split & recreate
 *  expo-calendar does not support edit/delete with recurring event scope directly
 *  so we do a split & recreate strategy (same for editWithScope)
 */
export async function deleteWithScope(
  calId: string,
  eventInstance: DeviceCalendar.Event,
  scope: SeriesScope
) {
  if (!eventInstance.recurrenceRule || scope === "ALL") { // "ALL" is handled separately by calling deleteEventAsync without recreation
    await DeviceCalendar.deleteEventAsync(eventInstance.id);
    return; // if not recurring or ALL, just delete
  }

  // Try delete with instanceStartDate first
  try {
    await DeviceCalendar.deleteEventAsync(eventInstance.id, {
      instanceStartDate: new Date(eventInstance.startDate),
      futureEvents: scope !== "ONE", // futureEvents true for THIS_AND_FUTURE or ALL
    });
    return;
  } catch {
    // split & recreate
  }

  const instStart = new Date(eventInstance.startDate);
  const instEnd = new Date(eventInstance.endDate);
  const originalDurationMs = durationMs((instEnd.getTime() - instStart.getTime()) / 60000); // calculate end time from duration when making new events
  const { firstStart, until } = await getRecurringEventBounds(calId, eventInstance);
  const baseInterval = eventInstance.recurrenceRule?.interval ?? 1;
  const baseTitle = eventInstance.title || "";
  const baseLocation = eventInstance.location || "";
  const baseNotes = eventInstance.notes || "";

  await DeviceCalendar.deleteEventAsync(eventInstance.id); // delete original series

  if (scope === "ONE") { // recreate both the series before and after this event, removing this single event
    // head
    if (firstStart.getTime() < instStart.getTime()) { //when not first event, create head
      await createWeeklySeries({
        calId,
        title: baseTitle,
        startDate: firstStart,
        endDate: withEnd(firstStart, originalDurationMs).end,
        interval: baseInterval,
        until: addDays(instStart, -1), // until day before event
        location: baseLocation,
        notes: baseNotes,
      });
    }

    // tail
    const nextStart = addDays(instStart, weeksToDays(baseInterval));
    if (!until || nextStart.getTime() <= new Date(until).getTime()) {
      await createWeeklySeries({
        calId,
        title: baseTitle,
        startDate: nextStart,
        endDate: withEnd(nextStart, originalDurationMs).end,
        interval: baseInterval,
        until: until ? new Date(until) : undefined,
        location: baseLocation,
        notes: baseNotes,
      });
    }
  } else if (scope === "THIS_AND_FUTURE") {
    // head only
    // recreate only the series before this event, deleting all future events
    if (firstStart.getTime() < instStart.getTime()) {
      await createWeeklySeries({
        calId,
        title: baseTitle,
        startDate: firstStart,
        endDate: withEnd(firstStart, originalDurationMs).end,
        interval: baseInterval,
        until: addDays(instStart, -1),
        location: baseLocation,
        notes: baseNotes,
      });
    }
  }
}

//edit a recurring event with scope via split & recreate strategy

export async function editWithScope(eventEditOptions: {
  calId: string;
  original: DeviceCalendar.Event;
  scope: SeriesScope;
  editedStart: Date;
  editedEnd: Date;
  title?: string;
  location?: string;
  notes?: string;
  intervalOverride?: number; // if you want to override interval
}) {
  const { calId, original, scope, editedStart, editedEnd, title, location, notes, intervalOverride } = eventEditOptions;

  const instStart = new Date(original.startDate);
  const instEndOriginal = new Date(original.endDate);
  const originalDurationMs = durationMs((instEndOriginal.getTime() - instStart.getTime()) / 60000);

  const { firstStart, interval, until } = await getRecurringEventBounds(calId, original);
  const baseInterval = intervalOverride || original.recurrenceRule?.interval || interval || 1;
  // final interval gap is intervalOverride -> original recurrenceRule interval -> calculated interval -> default 1

  // delete original series
  await DeviceCalendar.deleteEventAsync(original.id); // After deleting original, recreate head/edited/tail as needed

  const baseTitle = title ?? original.title ?? "";
  const baseLocation = location ?? original.location ?? "";
  const baseNotes = notes ?? original.notes ?? "";

  if (scope === "ONE") {
    // head
    if (firstStart.getTime() < instStart.getTime()) {
      await createWeeklySeries({
        calId,
        title: baseTitle,
        startDate: firstStart,
        endDate: withEnd(firstStart, originalDurationMs).end,
        interval: baseInterval,
        until: addDays(instStart, -1),
        location: baseLocation,
        notes: baseNotes,
      });
    }
    // single edited
    await DeviceCalendar.createEventAsync(calId, {
      title: baseTitle,
      startDate: editedStart,
      endDate: editedEnd,
      location: baseLocation || undefined,
      notes: baseNotes || undefined,
    });
    // tail
    const nextStart = addDays(instStart, weeksToDays(baseInterval));
    if (!until || nextStart.getTime() <= new Date(until).getTime()) {
      await createWeeklySeries({
        calId,
        title: baseTitle,
        startDate: nextStart,
        endDate: withEnd(nextStart, originalDurationMs).end,
        interval: baseInterval,
        until: until ? new Date(until) : undefined,
        location: baseLocation,
        notes: baseNotes,
      });
    }
  } else if (scope === "THIS_AND_FUTURE") {
    // head only
    if (firstStart.getTime() < instStart.getTime()) {
      await createWeeklySeries({
        calId,
        title: baseTitle,
        startDate: firstStart,
        endDate: withEnd(firstStart, originalDurationMs).end,
        interval: baseInterval,
        until: addDays(instStart, -1),
        location: baseLocation,
        notes: baseNotes,
      });
    }
    // new series from edited instance
    await createWeeklySeries({
      calId,
      title: baseTitle,
      startDate: editedStart,
      endDate: editedEnd,
      interval: baseInterval,
      until: until ? new Date(until) : undefined,
      location: baseLocation,
      notes: baseNotes,
    });
  } else {
    // ALL: create a single new series with edits
    await createWeeklySeries({
      calId,
      title: baseTitle,
      startDate: editedStart,
      endDate: editedEnd,
      interval: baseInterval,
      until: until ? new Date(until) : undefined,
      location: baseLocation,
      notes: baseNotes,
    });
  }
}
