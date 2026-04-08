'use client';

import { useState, useCallback, useRef } from 'react';
import { CalendarContainer, CalendarContainerRef } from '@/components/CalendarContainer';
import { MonthNotesSidebar } from '@/components/MonthNotesSidebar';
import { InspectorPanel } from '@/components/InspectorPanel';
import { SearchBar } from '@/components/SearchBar';
import { SummaryPanel } from '@/components/SummaryPanel';
import { ThemeToggle } from '@/components/ThemeToggle';
import { useSearch, SearchResult } from '@/hooks/use-search';
import { useApp } from '@/providers/AppProvider';
import { useKeyboardShortcuts } from '@/hooks/use-keyboard-shortcuts';
import { motion, AnimatePresence } from 'framer-motion';

export default function Home() {
  const { notes, monthNotes, ranges } = useApp();

  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [currentMonth, setCurrentMonth] = useState(new Date());

  // Ref to control the calendar's internal month from outside (e.g. "Today" button)
  const calendarRef = useRef<CalendarContainerRef>(null);

  const {
    query,
    setQuery,
    results,
    highlightedDates,
    clearSearch,
    isSearching,
  } = useSearch(notes, monthNotes);

  const handleDateSelect = useCallback((date: Date | null) => {
    setSelectedDate(date);
  }, []);

  const handleClearSelect = useCallback(() => {
    setSelectedDate(null);
  }, []);

  const handleSearchResultClick = useCallback((result: SearchResult) => {
    setCurrentMonth(result.targetDate);
    calendarRef.current?.goToMonth(result.targetDate);
    if (result.type === 'date-note') {
      setSelectedDate(result.targetDate);
    }
    clearSearch();
  }, [clearSearch]);

  // Jump the actual calendar grid to today's month
  const handleGoToToday = useCallback(() => {
    const today = new Date();
    setCurrentMonth(today);
    calendarRef.current?.goToMonth(today);
  }, []);

  useKeyboardShortcuts({
    onPrevMonth: () => {
      const prev = new Date(currentMonth);
      prev.setMonth(prev.getMonth() - 1);
      setCurrentMonth(prev);
      calendarRef.current?.goToMonth(prev);
    },
    onNextMonth: () => {
      const next = new Date(currentMonth);
      next.setMonth(next.getMonth() + 1);
      setCurrentMonth(next);
      calendarRef.current?.goToMonth(next);
    },
    onGoToToday: handleGoToToday,
    onFocusSearch: () => {
      document.getElementById('calendar-search-input')?.focus();
    },
    onOpenSidebar: () => {
      // Create a custom event to tell the sidebar to open/toggle, or manage state here
      window.dispatchEvent(new CustomEvent('toggle-notes-sidebar'));
    },
    onClosePanels: () => {
      handleClearSelect();
      window.dispatchEvent(new CustomEvent('close-panels'));
    }
  });

  return (
    <main className="min-h-screen w-full relative overflow-x-hidden bg-background pb-12">
      {/* Background Ambient Gradient */}
      <div className="fixed inset-0 z-[-1] animate-ambient bg-gradient-to-br from-primary/10 via-background to-secondary/10 dark:from-slate-900 dark:via-blue-950/20 dark:to-slate-900 opacity-60" />

      {/* ── Fixed Controls ── */}
      <MonthNotesSidebar
        currentMonth={currentMonth}
        onGoToToday={handleGoToToday}
        onDateClick={(date) => {
          setCurrentMonth(date);
          calendarRef.current?.goToMonth(date);
          handleDateSelect(date);
        }}
      />

      <div className="fixed top-4 right-4 md:top-8 md:right-8 z-50">
        <ThemeToggle />
      </div>

      {/* ── Top Search Bar ── */}
      <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[90%] max-w-md md:top-8">
        <SearchBar
          query={query}
          onQueryChange={setQuery}
          results={results}
          onResultClick={handleSearchResultClick}
          onClear={clearSearch}
          isSearching={isSearching}
        />
      </div>

      {/* ── Main Content ── */}
      <div className="flex h-full w-full max-w-container mx-auto items-center justify-center p-4 pt-20 md:p-8 md:pt-24 relative">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="w-full max-w-5xl"
        >
          <CalendarContainer
            ref={calendarRef}
            onDateSelect={handleDateSelect}
            onClearSelect={handleClearSelect}
            onMonthChange={setCurrentMonth}
            highlightedDates={highlightedDates}
          />

          {/* Summary Panel — compact insight cards below the calendar */}
          <SummaryPanel currentMonth={currentMonth} />
        </motion.div>
      </div>

      {/* ── Unified Inspector Panel ── */}
      <AnimatePresence>
        {selectedDate && (
          <InspectorPanel
            selectedDate={selectedDate}
            ranges={ranges}
            onClose={handleClearSelect}
          />
        )}
      </AnimatePresence>
    </main>
  );
}
