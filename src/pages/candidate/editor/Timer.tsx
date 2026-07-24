import React, { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';

export const Timer: React.FC<{ initialRemainingSeconds?: number }> = ({ initialRemainingSeconds }) => {
  const [remaining, setRemaining] = useState(Math.max(0, initialRemainingSeconds ?? 0));

  useEffect(() => {
    if (initialRemainingSeconds === undefined) return;
    const interval = window.setInterval(() => {
      setRemaining(current => {
        if (current <= 1) {
          window.clearInterval(interval);
          window.location.reload();
          return 0;
        }
        return current - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [initialRemainingSeconds]);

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
