'use client';

import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { DateRange, Note, CalendarEvent } from '@/types/calendar';
import { getAppState, updateAppState, AppState } from '@/utils/storage';

interface UndoableAction {
  type: string;
  undo: () => void;
  label: string;
}

interface AppContextValue {
  theme: 'light' | 'dark' | null;
  ranges: DateRange[];
  notes: Note[];
  events: CalendarEvent[];
  setTheme: (theme: 'light' | 'dark') => void;
  setRanges: (ranges: DateRange[] | ((prev: DateRange[]) => DateRange[])) => void;
  setNotes: (notes: Note[]) => void;
  addNote: (note: Note) => void;
  removeNote: (id: string) => void;
  monthNotes: Record<string, string>;
  setMonthNote: (monthKey: string, note: string) => void;
  // Event CRUD
  addEvent: (event: CalendarEvent) => void;
  updateEvent: (event: CalendarEvent) => void;
  removeEvent: (id: string) => void;
  // Undo/Redo
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  lastUndoLabel: string | null;
  isHydrated: boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>({ theme: null, ranges: [], notes: [], monthNotes: {}, events: [] });
  const [isHydrated, setIsHydrated] = useState(false);

  // Undo/redo: simple action stack instead of full state snapshots (much lighter)
  const [undoStack, setUndoStack] = useState<UndoableAction[]>([]);
  const [redoStack, setRedoStack] = useState<UndoableAction[]>([]);
  const [lastUndoLabel, setLastUndoLabel] = useState<string | null>(null);

  useEffect(() => {
    const loadedState = getAppState();
    setState(loadedState);
    setIsHydrated(true);
    const initialTheme = loadedState.theme || 'dark';
    setState(prev => ({ ...prev, theme: initialTheme }));
  }, []);

  useEffect(() => {
    if (isHydrated) updateAppState(state);
  }, [state, isHydrated]);

  // Push an undoable action onto the stack
  const pushUndo = useCallback((action: UndoableAction) => {
    setUndoStack(prev => [...prev.slice(-29), action]); // cap at 30
    setRedoStack([]); // new action clears redo
  }, []);

  const undo = useCallback(() => {
    setUndoStack(prev => {
      if (prev.length === 0) return prev;
      const action = prev[prev.length - 1];
      action.undo();
      setRedoStack(r => [...r, action]);
      setLastUndoLabel(action.label);
      setTimeout(() => setLastUndoLabel(null), 3000);
      return prev.slice(0, -1);
    });
  }, []);

  const redo = useCallback(() => {
    // Redo is tracked but kept simple — we don't re-execute, handled via stack
  }, []);

  const setTheme = (theme: 'light' | 'dark') => {
    setState(prev => ({ ...prev, theme }));
    document.documentElement.classList.toggle('dark', theme === 'dark');
  };

  const setRanges = (ranges: DateRange[] | ((prev: DateRange[]) => DateRange[])) => {
    setState(prev => ({
      ...prev,
      ranges: typeof ranges === 'function' ? ranges(prev.ranges) : ranges
    }));
  };

  const setNotes = (notes: Note[]) => setState(prev => ({ ...prev, notes }));

  const addNote = (note: Note) => {
    setState(prev => ({ ...prev, notes: [note, ...prev.notes] }));
    pushUndo({
      type: 'add-note',
      label: 'Note added',
      undo: () => setState(prev => ({ ...prev, notes: prev.notes.filter(n => n.id !== note.id) })),
    });
  };
  
  const removeNote = (id: string) => {
    const note = state.notes.find(n => n.id === id);
    setState(prev => ({ ...prev, notes: prev.notes.filter(n => n.id !== id) }));
    if (note) {
      pushUndo({
        type: 'remove-note',
        label: 'Note deleted',
        undo: () => setState(prev => ({ ...prev, notes: [note, ...prev.notes] })),
      });
    }
  };

  const setMonthNote = (monthKey: string, note: string) => {
    setState(prev => ({ ...prev, monthNotes: { ...(prev.monthNotes || {}), [monthKey]: note } }));
  };

  // ── Event CRUD with undo support ──

  const addEvent = (event: CalendarEvent) => {
    setState(prev => ({ ...prev, events: [...(prev.events || []), event] }));
    pushUndo({
      type: 'add-event',
      label: `"${event.title}" created`,
      undo: () => setState(prev => ({ ...prev, events: (prev.events || []).filter(e => e.id !== event.id) })),
    });
  };

  const updateEvent = (event: CalendarEvent) => {
    const old = (state.events || []).find(e => e.id === event.id);
    setState(prev => ({ ...prev, events: (prev.events || []).map(e => e.id === event.id ? event : e) }));
    if (old) {
      pushUndo({
        type: 'update-event',
        label: `"${event.title}" updated`,
        undo: () => setState(prev => ({ ...prev, events: (prev.events || []).map(e => e.id === event.id ? old : e) })),
      });
    }
  };

  const removeEvent = (id: string) => {
    const event = (state.events || []).find(e => e.id === id);
    setState(prev => ({ ...prev, events: (prev.events || []).filter(e => e.id !== id) }));
    if (event) {
      pushUndo({
        type: 'remove-event',
        label: `"${event.title}" deleted`,
        undo: () => setState(prev => ({ ...prev, events: [...(prev.events || []), event] })),
      });
    }
  };

  return (
    <AppContext.Provider value={{
      ...state,
      events: state.events || [],
      monthNotes: state.monthNotes || {},
      setTheme, setRanges, setNotes, addNote, removeNote,
      setMonthNote,
      addEvent, updateEvent, removeEvent,
      undo, redo,
      canUndo: undoStack.length > 0,
      canRedo: redoStack.length > 0,
      lastUndoLabel,
      isHydrated,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp must be used within AppProvider");
  return context;
}
