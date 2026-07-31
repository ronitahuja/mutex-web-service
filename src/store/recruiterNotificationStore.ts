import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type RecruiterNotificationKind = 'approval' | 'chat';
export type RecruiterNotificationStatus = 'pending' | 'resolved';

export interface RecruiterNotification {
  id: string;
  accountKey: string;
  kind: RecruiterNotificationKind;
  projectId: string;
  projectName?: string;
  candidateEmail: string;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
  status?: RecruiterNotificationStatus;
  sessionId?: string;
}

interface RecruiterNotificationState {
  notifications: RecruiterNotification[];
  messageCursorByAccount: Record<string, string>;
  upsert: (notifications: RecruiterNotification[]) => void;
  markRead: (id: string) => void;
  markAllRead: (accountKey: string) => void;
  markResolved: (id: string) => void;
  resolveMissingApprovals: (
    accountKey: string,
    pendingIds: Set<string>,
  ) => void;
  setMessageCursor: (accountKey: string, cursor: string) => void;
}

const MAX_NOTIFICATIONS = 150;

export const useRecruiterNotificationStore = create<RecruiterNotificationState>()(
  persist(
    (set) => ({
      notifications: [],
      messageCursorByAccount: {},
      upsert: (incoming) => set((state) => {
        if (incoming.length === 0) return state;
        const byId = new Map(state.notifications.map(item => [item.id, item]));
        incoming.forEach((item) => {
          const existing = byId.get(item.id);
          byId.set(item.id, existing
            ? {
                ...item,
                read: existing.read,
                status: existing.status === 'resolved'
                  ? 'resolved'
                  : item.status,
              }
            : item);
        });
        const notifications = Array.from(byId.values())
          .sort((left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt))
          .slice(0, MAX_NOTIFICATIONS);
        return { notifications };
      }),
      markRead: (id) => set((state) => ({
        notifications: state.notifications.map(item => (
          item.id === id ? { ...item, read: true } : item
        )),
      })),
      markAllRead: (accountKey) => set((state) => ({
        notifications: state.notifications.map(item => (
          item.accountKey === accountKey ? { ...item, read: true } : item
        )),
      })),
      markResolved: (id) => set((state) => ({
        notifications: state.notifications.map(item => (
          item.id === id
            ? { ...item, status: 'resolved', read: true }
            : item
        )),
      })),
      resolveMissingApprovals: (accountKey, pendingIds) => set((state) => ({
        notifications: state.notifications.map(item => (
          item.accountKey === accountKey
            && item.kind === 'approval'
            && item.status === 'pending'
            && !pendingIds.has(item.id)
            ? { ...item, status: 'resolved' }
            : item
        )),
      })),
      setMessageCursor: (accountKey, cursor) => set((state) => ({
        messageCursorByAccount: {
          ...state.messageCursorByAccount,
          [accountKey]: cursor,
        },
      })),
    }),
    {
      name: 'mutex-recruiter-notifications',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        notifications: state.notifications,
        messageCursorByAccount: state.messageCursorByAccount,
      }),
    },
  ),
);
