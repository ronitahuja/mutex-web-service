import { create } from 'zustand';

interface TimerState {
  elapsed: number; // seconds
  isRunning: boolean;
  intervalId: number | null;
  start: () => void;
  pause: () => void;
  reset: () => void;
  setElapsed: (seconds: number) => void;
  tick: () => void;
}

export const useTimerStore = create<TimerState>((set, get) => ({
  elapsed: 0,
  isRunning: false,
  intervalId: null,
  start: () => {
    if (get().isRunning) return;
    const id = window.setInterval(() => get().tick(), 1000);
    set({ isRunning: true, intervalId: id });
  },
  pause: () => {
    const { intervalId } = get();
    if (intervalId) clearInterval(intervalId);
    set({ isRunning: false, intervalId: null });
  },
  reset: () => {
    const { intervalId } = get();
    if (intervalId) clearInterval(intervalId);
    set({ elapsed: 0, isRunning: false, intervalId: null });
  },
  setElapsed: (seconds) => set({ elapsed: seconds }),
  tick: () => set((state) => ({ elapsed: state.elapsed + 1 })),
}));
