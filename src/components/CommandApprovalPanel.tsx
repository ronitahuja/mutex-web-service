import React from 'react';
import {
  Check,
  LoaderCircle,
  ShieldAlert,
  X,
} from 'lucide-react';
import type { CommandApprovalRequest } from '../services/terminalApprovalService';

interface CommandApprovalPanelProps {
  requests: CommandApprovalRequest[];
  decidingSessionId: string | null;
  onDecision: (sessionId: string, approved: boolean) => void;
  dark?: boolean;
}

export const CommandApprovalPanel: React.FC<CommandApprovalPanelProps> = ({
  requests,
  decidingSessionId,
  onDecision,
  dark = false,
}) => {
  if (requests.length === 0) return null;

  return (
    <section
      className={`command-approval-panel${dark ? ' command-approval-panel--dark' : ''}`}
      aria-label="Pending terminal command approvals"
    >
      <div className="command-approval-panel__header">
        <span className="command-approval-panel__icon" aria-hidden="true">
          <ShieldAlert size={17} />
        </span>
        <div>
          <strong>Command approval required</strong>
          <span>
            {requests.length} candidate {requests.length === 1 ? 'is' : 'are'} waiting
          </span>
        </div>
      </div>

      <div className="command-approval-panel__list">
        {requests.map((request) => {
          const isDeciding = decidingSessionId === request.sessionId;
          return (
            <article className="command-approval-card" key={request.sessionId}>
              <div className="command-approval-card__candidate">
                {request.candidateEmail}
              </div>
              <code title={request.command}>{request.command}</code>
              <div className="command-approval-card__actions">
                <button
                  type="button"
                  className="command-approval-card__approve"
                  onClick={() => onDecision(request.sessionId, true)}
                  disabled={isDeciding}
                  aria-label={`Approve command from ${request.candidateEmail}`}
                >
                  {isDeciding
                    ? <LoaderCircle className="ps-spin" size={14} />
                    : <Check size={14} />}
                  Approve
                </button>
                <button
                  type="button"
                  className="command-approval-card__reject"
                  onClick={() => onDecision(request.sessionId, false)}
                  disabled={isDeciding}
                  aria-label={`Reject command from ${request.candidateEmail}`}
                >
                  <X size={14} />
                  Reject
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
