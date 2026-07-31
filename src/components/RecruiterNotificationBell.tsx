import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  Check,
  CheckCheck,
  ChevronRight,
  Clock3,
  MessageCircle,
  ShieldAlert,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import {
  useRecruiterNotificationStore,
  type RecruiterNotification,
} from '../store/recruiterNotificationStore';
import { recruiterService } from '../services/recruiterService';
import { interviewChatService } from '../services/chatService';
import {
  terminalApprovalService,
  type CommandApprovalRequest,
} from '../services/terminalApprovalService';
import {
  enableNotificationSound,
  playNotificationSound,
} from '../utils/notificationSound';
import { getApiErrorMessage } from '../utils/apiError';
import toast from 'react-hot-toast';

interface RecruiterNotificationBellProps {
  dark?: boolean;
  className?: string;
  onOpenNotification?: (notification: RecruiterNotification) => boolean;
}

const POLL_INTERVAL_MS = 3_000;

function displayTime(timestamp: string) {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function accountKeyForUser(user: ReturnType<typeof useAuthStore.getState>['user']) {
  if (!user) return '';
  if ('companyEmail' in user && user.companyEmail) return user.companyEmail;
  return 'email' in user && user.email ? user.email : user.id;
}

function approvalNotification(
  accountKey: string,
  request: CommandApprovalRequest,
  projectName?: string,
): RecruiterNotification {
  return {
    id: `approval:${request.sessionId}:${request.requestedAt}`,
    accountKey,
    kind: 'approval',
    projectId: request.projectId,
    projectName,
    candidateEmail: request.candidateEmail,
    title: 'Command approval required',
    body: request.command,
    createdAt: request.requestedAt,
    read: false,
    status: 'pending',
    sessionId: request.sessionId,
  };
}

export function RecruiterNotificationBell({
  dark = false,
  className = '',
  onOpenNotification,
}: RecruiterNotificationBellProps) {
  const navigate = useNavigate();
  const user = useAuthStore(state => state.user);
  const accountKey = accountKeyForUser(user);
  const [open, setOpen] = useState(false);
  const [decidingId, setDecidingId] = useState<string | null>(null);
  const [projectNames, setProjectNames] = useState<Record<string, string>>({});
  const rootRef = useRef<HTMLDivElement>(null);

  const allNotifications = useRecruiterNotificationStore(
    state => state.notifications,
  );
  const upsert = useRecruiterNotificationStore(state => state.upsert);
  const markRead = useRecruiterNotificationStore(state => state.markRead);
  const markAllRead = useRecruiterNotificationStore(state => state.markAllRead);
  const markResolved = useRecruiterNotificationStore(state => state.markResolved);
  const resolveMissingApprovals = useRecruiterNotificationStore(
    state => state.resolveMissingApprovals,
  );
  const cursor = useRecruiterNotificationStore(
    state => state.messageCursorByAccount[accountKey],
  );
  const cursorRef = useRef(cursor);
  const setMessageCursor = useRecruiterNotificationStore(
    state => state.setMessageCursor,
  );

  const notifications = useMemo(
    () => allNotifications.filter(item => item.accountKey === accountKey),
    [accountKey, allNotifications],
  );
  const unreadCount = useMemo(
    () => notifications.filter(item => !item.read).length,
    [notifications],
  );

  useEffect(() => {
    enableNotificationSound();
  }, []);

  useEffect(() => {
    cursorRef.current = cursor;
  }, [cursor]);

  useEffect(() => {
    if (!open) return;
    const closeOnOutside = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', closeOnOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('mousedown', closeOnOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [open]);

  useEffect(() => {
    if (!accountKey || user?.role !== 'RECRUITER') return;
    let cancelled = false;
    recruiterService.getMyProjects({
      page: 0,
      size: 100,
      sortBy: 'updatedAt',
      sortDirection: 'desc',
    })
      .then(projectsPage => {
        if (cancelled) return;
        setProjectNames(Object.fromEntries(
          projectsPage.items.map(project => [project.id, project.name]),
        ));
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [accountKey, user?.role]);

  const poll = useCallback(async () => {
    if (!accountKey || user?.role !== 'RECRUITER') return;
    const pollStartedAt = new Date().toISOString();
    const after = cursorRef.current || new Date(Date.now() - 5_000).toISOString();
    const existingIds = new Set(
      useRecruiterNotificationStore.getState().notifications.map(item => item.id),
    );

    const [approvalResult, chatResult] = await Promise.allSettled([
      terminalApprovalService.getAllPending(),
      interviewChatService.getRecruiterNotifications(after),
    ]);
    const incoming: RecruiterNotification[] = [];

    if (approvalResult.status === 'fulfilled') {
      const approvals = approvalResult.value.items.map(request => (
        approvalNotification(accountKey, request, projectNames[request.projectId])
      ));
      incoming.push(...approvals);
      resolveMissingApprovals(
        accountKey,
        new Set(approvals.map(item => item.id)),
      );
    }

    if (chatResult.status === 'fulfilled') {
      incoming.push(...chatResult.value.map(message => ({
        id: `chat:${message.id || `${message.projectId}:${message.candidateEmail}:${message.timestamp}:${message.message}`}`,
        accountKey,
        kind: 'chat' as const,
        projectId: message.projectId,
        projectName: projectNames[message.projectId],
        candidateEmail: message.candidateEmail,
        title: `Message from ${message.candidateEmail}`,
        body: message.message,
        createdAt: message.timestamp || pollStartedAt,
        read: false,
      })));
      const newestReturnedTimestamp = chatResult.value.reduce(
        (latest, message) => Math.max(
          latest,
          Date.parse(message.timestamp || '') || 0,
        ),
        0,
      );
      const nextCursorMillis = chatResult.value.length >= 100
        && newestReturnedTimestamp > 0
        ? newestReturnedTimestamp - 1
        : Date.parse(pollStartedAt) - 1;
      const nextCursor = new Date(nextCursorMillis).toISOString();
      setMessageCursor(accountKey, nextCursor);
      cursorRef.current = nextCursor;
    }

    const hasNewNotification = incoming.some(item => !existingIds.has(item.id));
    upsert(incoming);
    if (hasNewNotification) playNotificationSound();
  }, [
    accountKey,
    projectNames,
    resolveMissingApprovals,
    setMessageCursor,
    upsert,
    user?.role,
  ]);

  useEffect(() => {
    if (!accountKey || user?.role !== 'RECRUITER') return;
    let cancelled = false;
    let timer: number | undefined;
    const run = async () => {
      await poll().catch(() => undefined);
      if (!cancelled) timer = window.setTimeout(run, POLL_INTERVAL_MS);
    };
    void run();
    return () => {
      cancelled = true;
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [accountKey, poll, user?.role]);

  const openNotification = (notification: RecruiterNotification) => {
    markRead(notification.id);
    setOpen(false);
    if (onOpenNotification?.(notification)) return;
    const query = new URLSearchParams({
      tab: 'candidates',
      candidate: notification.candidateEmail,
    });
    if (notification.kind === 'chat') query.set('chat', '1');
    navigate(`/recruiter/projects/${notification.projectId}/settings?${query}`);
  };

  const decideApproval = async (
    notification: RecruiterNotification,
    approved: boolean,
  ) => {
    if (!notification.sessionId || decidingId) return;
    setDecidingId(notification.id);
    try {
      await terminalApprovalService.respond(notification.sessionId, approved);
      markResolved(notification.id);
      toast.success(approved ? 'Command approved' : 'Command rejected');
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(
        error,
        'The command decision could not be applied.',
      ));
    } finally {
      setDecidingId(null);
    }
  };

  return (
    <div
      ref={rootRef}
      className={`recruiter-notifications${dark ? ' recruiter-notifications--dark' : ''}${className ? ` ${className}` : ''}`}
    >
      <button
        type="button"
        className="recruiter-notifications__trigger"
        aria-label={unreadCount > 0
          ? `Notifications, ${unreadCount} unread`
          : 'Notifications'}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(current => !current)}
      >
        <Bell size={19} aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="recruiter-notifications__badge">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <section
          className="recruiter-notifications__panel"
          role="dialog"
          aria-label="Recruiter notifications"
        >
          <header className="recruiter-notifications__header">
            <div>
              <strong>Notifications</strong>
              <span>{unreadCount > 0 ? `${unreadCount} unread` : 'You are all caught up'}</span>
            </div>
            <div className="recruiter-notifications__header-actions">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => markAllRead(accountKey)}
                  title="Mark all as read"
                  aria-label="Mark all notifications as read"
                >
                  <CheckCheck size={18} />
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close notifications"
              >
                <X size={18} />
              </button>
            </div>
          </header>

          <div className="recruiter-notifications__list" aria-live="polite">
            {notifications.length === 0 ? (
              <div className="recruiter-notifications__empty">
                <Bell size={24} />
                <strong>No notifications yet</strong>
                <span>Messages and command approvals will appear here.</span>
              </div>
            ) : notifications.map(notification => (
              <article
                key={notification.id}
                className={`recruiter-notification-item${notification.read ? '' : ' recruiter-notification-item--unread'}`}
              >
                <button
                  type="button"
                  className="recruiter-notification-item__main"
                  onClick={() => openNotification(notification)}
                >
                  <span className={`recruiter-notification-item__icon recruiter-notification-item__icon--${notification.kind}`}>
                    {notification.kind === 'approval'
                      ? <ShieldAlert size={18} />
                      : <MessageCircle size={18} />}
                  </span>
                  <span className="recruiter-notification-item__copy">
                    <strong>{notification.title}</strong>
                    <span>{notification.body}</span>
                    <small>
                      <Clock3 size={12} />
                      {displayTime(notification.createdAt)}
                      {notification.projectName && ` · ${notification.projectName}`}
                    </small>
                  </span>
                  <ChevronRight size={17} aria-hidden="true" />
                </button>

                {notification.kind === 'approval' && (
                  <div className="recruiter-notification-item__decision">
                    {notification.status === 'pending' ? (
                      <>
                        <button
                          type="button"
                          disabled={decidingId === notification.id}
                          onClick={() => void decideApproval(notification, false)}
                        >
                          Reject
                        </button>
                        <button
                          type="button"
                          className="recruiter-notification-item__approve"
                          disabled={decidingId === notification.id}
                          onClick={() => void decideApproval(notification, true)}
                        >
                          <Check size={15} /> Approve
                        </button>
                      </>
                    ) : (
                      <span><Check size={14} /> Decision completed</span>
                    )}
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
