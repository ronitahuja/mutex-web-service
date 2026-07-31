import React, { useEffect, useRef, useState } from 'react';
import { Clock } from 'lucide-react';

interface TimerProps {
  initialRemainingSeconds?: number;
  onExpire?: () => void;
  onRemainingChange?: (remainingSeconds: number) => void;
  paused?: boolean;
}

export const Timer: React.FC<TimerProps> = ({
  initialRemainingSeconds,
  onExpire,
  onRemainingChange,
  paused = false,
}) => {
  const initialRemaining = Math.max(0, initialRemainingSeconds ?? 0);
  const [remaining, setRemaining] = useState(initialRemaining);
  const remainingRef = useRef(initialRemaining);
  const onExpireRef = useRef(onExpire);
  const onRemainingChangeRef = useRef(onRemainingChange);
  const expirationReportedRef = useRef(false);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    onRemainingChangeRef.current = onRemainingChange;
  }, [onRemainingChange]);

  useEffect(() => {
    if (paused) return;
    const deadlineMs = Date.now() + remainingRef.current * 1000;

    const updateRemaining = () => {
      const nextRemaining = Math.max(
        0,
        Math.ceil((deadlineMs - Date.now()) / 1000),
      );
      remainingRef.current = nextRemaining;
      setRemaining(nextRemaining);
      onRemainingChangeRef.current?.(nextRemaining);
      if (nextRemaining === 0 && !expirationReportedRef.current) {
        expirationReportedRef.current = true;
        onExpireRef.current?.();
      }
    };

    updateRemaining();
    const interval = window.setInterval(() => {
      updateRemaining();
    }, 1000);
    return () => window.clearInterval(interval);
  }, [paused]);

  const hours = Math.floor(remaining / 3600);
  const minutes = Math.floor((remaining % 3600) / 60);
  const seconds = remaining % 60;
  const formatted = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

  return (
    <span className="vscode-timer" title="Challenge time remaining">
      <Clock size={13} style={{ marginRight: 5, opacity: 0.8 }} />
      {formatted} left
    </span>
  );
};
