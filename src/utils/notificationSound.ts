let audioContext: AudioContext | null = null;
let listenersInstalled = false;

function getAudioContext() {
  if (typeof window === 'undefined' || !window.AudioContext) return null;
  audioContext ??= new window.AudioContext();
  return audioContext;
}

export function enableNotificationSound() {
  if (listenersInstalled || typeof document === 'undefined') return;
  listenersInstalled = true;

  const unlock = () => {
    const context = getAudioContext();
    if (context?.state === 'suspended') {
      void context.resume().catch(() => undefined);
    }
    document.removeEventListener('pointerdown', unlock);
    document.removeEventListener('keydown', unlock);
  };

  document.addEventListener('pointerdown', unlock, { passive: true });
  document.addEventListener('keydown', unlock);
}

export function playNotificationSound() {
  const context = getAudioContext();
  if (!context) return;

  void context.resume()
    .then(() => {
      const now = context.currentTime;
      const gain = context.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.12, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
      gain.connect(context.destination);

      [659.25, 880].forEach((frequency, index) => {
        const oscillator = context.createOscillator();
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(frequency, now);
        oscillator.connect(gain);
        oscillator.start(now + (index * 0.08));
        oscillator.stop(now + 0.34);
      });
    })
    .catch(() => undefined);
}
