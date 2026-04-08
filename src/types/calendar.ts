export interface DateRange {
  start: Date | null;
  end: Date | null;
}

export interface Note {
  id: string;
  date: Date;
  content: string;
}

/* ── Event System ── */

export type EventCategory = 'work' | 'personal' | 'health' | 'education' | 'other';
export type EventPriority = 'low' | 'medium' | 'high';

export interface CalendarEvent {
  id: string;
  title: string;
  description?: string;
  date: Date;
  endDate?: Date;
  category: EventCategory;
  priority: EventPriority;
}

/** Color mapping per category — used by EventCard and calendar dots */
export const CATEGORY_COLORS: Record<EventCategory, string> = {
  work: '#6366f1',      // indigo
  personal: '#ec4899',  // pink
  health: '#10b981',    // emerald
  education: '#f59e0b', // amber
  other: '#8b5cf6',     // violet
};

export type ViewMode = 'month' | 'week';
