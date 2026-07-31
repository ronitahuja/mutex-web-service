import React, { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Modal } from '../../../components/ui/Modal';
import { Button } from '../../../components/ui/Button';

interface FinishTestModalProps {
  remainingSeconds: number;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

function formatRemainingTime(totalSeconds: number) {
  const safeSeconds = Math.max(0, totalSeconds);
  const days = Math.floor(safeSeconds / 86_400);
  const hours = Math.floor((safeSeconds % 86_400) / 3_600);
  const minutes = Math.floor((safeSeconds % 3_600) / 60);
  const seconds = safeSeconds % 60;
  const clock = [hours, minutes, seconds]
    .map(value => value.toString().padStart(2, '0'))
    .join(':');
  return days > 0 ? `${days}d ${clock}` : clock;
}

export const FinishTestModal: React.FC<FinishTestModalProps> = ({
  remainingSeconds,
  onClose,
  onConfirm,
}) => {
  const [acknowledged, setAcknowledged] = useState(false);
  const [finishing, setFinishing] = useState(false);

  const finish = async () => {
    if (!acknowledged || finishing) return;
    setFinishing(true);
    try {
      await onConfirm();
    } finally {
      setFinishing(false);
    }
  };

  return (
    <Modal
      isOpen
      onClose={finishing ? () => undefined : onClose}
      title="Finish Test?"
      hideCloseButton={finishing}
    >
      <div className="p-5">
        <div className="flex items-start gap-3">
          <AlertTriangle
            size={24}
            className="mt-0.5 shrink-0"
            style={{ color: 'var(--workspace-primary, #f97316)' }}
          />
          <div>
            <p className="font-semibold text-gray-900">
              You still have {formatRemainingTime(remainingSeconds)} to edit
              your code and submit more test runs.
            </p>
            <p className="mt-2 text-sm leading-6 text-gray-600">
              Finishing will end this test, close the terminal and screen
              sharing, and sign you out. You will not be able to return to the
              workspace from this invitation.
            </p>
          </div>
        </div>

        <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-lg border border-gray-200 p-3 text-sm text-gray-700">
          <input
            type="checkbox"
            className="mt-0.5"
            checked={acknowledged}
            onChange={event => setAcknowledged(event.target.checked)}
            disabled={finishing}
          />
          <span>
            I understand that Finish Test ends my assessment and logs me out.
          </span>
        </label>

        <div className="mt-6 flex justify-end gap-3">
          <Button
            variant="secondary"
            onClick={onClose}
            disabled={finishing}
          >
            Continue Test
          </Button>
          <Button
            variant="primary"
            onClick={() => void finish()}
            disabled={!acknowledged || finishing}
          >
            {finishing ? 'Finishing…' : 'Finish and Log Out'}
          </Button>
        </div>
      </div>
    </Modal>
  );
};
