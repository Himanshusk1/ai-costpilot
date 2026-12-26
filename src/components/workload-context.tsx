"use client";

import * as React from "react";
import { SAMPLE_SCENARIOS } from "@/lib/sample-workloads";
import type { WorkloadLine } from "@/lib/types";

const STORAGE_KEY = "meterline_workloads_v1";
const COMMITTED_KEY = "meterline_include_committed_v1";
const INTAKE_NOTE_KEY = "meterline_intake_note_v1";

interface WorkloadContextValue {
  workloads: WorkloadLine[];
  includeCommittedCapacity: boolean;
  intakeSummaryNote: string;
  hydrated: boolean;
  setWorkloads: (lines: WorkloadLine[]) => void;
  setIncludeCommittedCapacity: (value: boolean) => void;
  setIntakeSummaryNote: (note: string) => void;
  addWorkload: (line: WorkloadLine) => void;
  updateWorkload: (id: string, patch: Partial<WorkloadLine>) => void;
  removeWorkload: (id: string) => void;
  loadScenario: (scenarioId: string) => void;
  resetToDefault: () => void;
}

const WorkloadContext = React.createContext<WorkloadContextValue | null>(null);

const DEFAULT_WORKLOADS = SAMPLE_SCENARIOS[0].workloads;

export function WorkloadProvider({ children }: { children: React.ReactNode }) {
  const [workloads, setWorkloadsState] = React.useState<WorkloadLine[]>(DEFAULT_WORKLOADS);
  const [includeCommittedCapacity, setCommittedState] = React.useState(true);
  const [intakeSummaryNote, setIntakeNoteState] = React.useState("");
  const hydrated = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const didLoadRef = React.useRef(false);

  React.useEffect(() => {
    if (didLoadRef.current) return;
    didLoadRef.current = true;
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          // Defer state sync out of the synchronous effect body to avoid cascading renders
          queueMicrotask(() => setWorkloadsState(parsed));
        }
      }
      const savedCommitted = window.localStorage.getItem(COMMITTED_KEY);
      if (savedCommitted !== null) {
        queueMicrotask(() => setCommittedState(savedCommitted === "true"));
      }
      const savedNote = window.localStorage.getItem(INTAKE_NOTE_KEY);
      if (savedNote) {
        queueMicrotask(() => setIntakeNoteState(savedNote));
      }
    } catch {
      // Ignore corrupt localStorage entries
    }
  }, []);

  React.useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(workloads));
    } catch {
      // Ignore storage quota errors
    }
  }, [workloads, hydrated]);

  React.useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(COMMITTED_KEY, String(includeCommittedCapacity));
    } catch {
      // Ignore storage quota errors
    }
  }, [includeCommittedCapacity, hydrated]);

  React.useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(INTAKE_NOTE_KEY, intakeSummaryNote);
    } catch {
      // Ignore storage quota errors
    }
  }, [intakeSummaryNote, hydrated]);

  const setWorkloads = React.useCallback((lines: WorkloadLine[]) => {
    setWorkloadsState(lines);
  }, []);

  const addWorkload = React.useCallback((line: WorkloadLine) => {
    setWorkloadsState((prev) => [...prev, line]);
  }, []);

  const updateWorkload = React.useCallback((id: string, patch: Partial<WorkloadLine>) => {
    setWorkloadsState((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  }, []);

  const removeWorkload = React.useCallback((id: string) => {
    setWorkloadsState((prev) => (prev.length > 1 ? prev.filter((item) => item.id !== id) : prev));
  }, []);

  const loadScenario = React.useCallback((scenarioId: string) => {
    const scenario = SAMPLE_SCENARIOS.find((s) => s.id === scenarioId);
    if (scenario) {
      setWorkloadsState(scenario.workloads.map((w) => ({ ...w })));
      setIntakeNoteState("");
    }
  }, []);

  const resetToDefault = React.useCallback(() => {
    setWorkloadsState(DEFAULT_WORKLOADS.map((w) => ({ ...w })));
    setCommittedState(true);
    setIntakeNoteState("");
  }, []);

  const value = React.useMemo(
    () => ({
      workloads,
      includeCommittedCapacity,
      intakeSummaryNote,
      hydrated,
      setWorkloads,
      setIncludeCommittedCapacity: setCommittedState,
      setIntakeSummaryNote: setIntakeNoteState,
      addWorkload,
      updateWorkload,
      removeWorkload,
      loadScenario,
      resetToDefault,
    }),
    [
      workloads,
      includeCommittedCapacity,
      intakeSummaryNote,
      hydrated,
      setWorkloads,
      addWorkload,
      updateWorkload,
      removeWorkload,
      loadScenario,
      resetToDefault,
    ]
  );

  return <WorkloadContext.Provider value={value}>{children}</WorkloadContext.Provider>;
}

export function useWorkloads() {
  const ctx = React.useContext(WorkloadContext);
  if (!ctx) {
    throw new Error("useWorkloads must be used within a WorkloadProvider");
  }
  return ctx;
}
