import React, { useEffect, useState } from 'react';
import { useTimerStore } from '../../../store/timerStore';
import { Clock } from 'lucide-react';

export const Timer: React.FC = () => {
  const { elapsed } = useTimerStore();
  const [formatted, setFormatted] = useState('00:00:00');

  useEffect(() => {
    const hrs = Math.floor(elapsed / 3600);
    const mins = Math.floor((elapsed % 3600) / 60);
    const secs = elapsed % 60;
    setFormatted(
      `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
    );
  }, [elapsed]);

  return (
    <span className="vscode-timer">
      <Clock size={13} style={{ marginRight: 5, opacity: 0.8 }} />
      {formatted}
    </span>
  );
};
