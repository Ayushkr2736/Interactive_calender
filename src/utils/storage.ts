import { DateRange, Note, CalendarEvent } from '@/types/calendar';

export interface AppState {
  theme: 'light' | 'dark' | null;
  ranges: DateRange[];
  notes: Note[];
  monthNotes?: Record<string, string>;
  events?: CalendarEvent[];
}

const STORAGE_KEY = 'calendar_app_state';

const defaultState: AppState = {
  theme: null,
  ranges: [],
  notes: [],
  monthNotes: {},
  events: [],
};

export function getAppState(): AppState {
  if (typeof window === 'undefined') return defaultState;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState;
    const parsed = JSON.parse(raw);
    
    return {
      theme: parsed.theme || null,
      ranges: Array.isArray(parsed.ranges) ? parsed.ranges.map((r: any) => ({
        start: r.start ? new Date(r.start) : null,
        end: r.end ? new Date(r.end) : null
      })) : [],
      notes: Array.isArray(parsed.notes) ? parsed.notes.map((n: any) => ({
        ...n,
        date: new Date(n.date)
      })) : [],
      monthNotes: parsed.monthNotes || {},
      events: Array.isArray(parsed.events) ? parsed.events.map((e: any) => ({
        ...e,
        date: new Date(e.date),
        endDate: e.endDate ? new Date(e.endDate) : undefined,
      })) : [],
    };
  } catch (e) {
    console.error("Failed to parse app state", e);
    return defaultState;
  }
}

export function updateAppState(updates: Partial<AppState>) {
  if (typeof window === 'undefined') return;
  const current = getAppState();
  const nextState = { ...current, ...updates };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
  } catch (e) {
    console.error("Failed to save app state", e);
  }
}
