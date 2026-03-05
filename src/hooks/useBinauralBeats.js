import { useRef, useCallback } from 'react';

const CARRIER_FREQ = 200;

export function useBinauralBeats() {
  const ctxRef = useRef(null);
  const leftOscRef = useRef(null);
  const rightOscRef = useRef(null);
  const gainRef = useRef(null);
  const isPlayingRef = useRef(false);

  const ensureContext = () => {
    if (!ctxRef.current || ctxRef.current.state === 'closed') {
      ctxRef.current = new AudioContext();
    }
    if (ctxRef.current.state === 'suspended') {
      ctxRef.current.resume();
    }
    return ctxRef.current;
  };

  const start = useCallback((beatHz) => {
    if (isPlayingRef.current) return;

    const ctx = ensureContext();

    const merger = ctx.createChannelMerger(2);
    gainRef.current = ctx.createGain();
    gainRef.current.gain.value = 0.5;

    // Left channel: carrier frequency
    leftOscRef.current = ctx.createOscillator();
    leftOscRef.current.type = 'sine';
    leftOscRef.current.frequency.value = CARRIER_FREQ;

    // Right channel: carrier + beat frequency
    rightOscRef.current = ctx.createOscillator();
    rightOscRef.current.type = 'sine';
    rightOscRef.current.frequency.value = CARRIER_FREQ + beatHz;

    // Route each oscillator to its own channel in the merger
    const leftSplit = ctx.createGain();
    const rightSplit = ctx.createGain();

    leftOscRef.current.connect(leftSplit);
    rightOscRef.current.connect(rightSplit);

    leftSplit.connect(merger, 0, 0);
    rightSplit.connect(merger, 0, 1);

    merger.connect(gainRef.current);
    gainRef.current.connect(ctx.destination);

    // Fade in to avoid click
    gainRef.current.gain.setValueAtTime(0, ctx.currentTime);
    gainRef.current.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 0.1);

    leftOscRef.current.start();
    rightOscRef.current.start();
    isPlayingRef.current = true;
  }, []);

  const stop = useCallback(() => {
    if (!isPlayingRef.current) return;

    const ctx = ctxRef.current;
    if (!ctx) return;

    // Fade out to avoid click
    const stopTime = ctx.currentTime + 0.1;
    gainRef.current.gain.linearRampToValueAtTime(0, stopTime);

    leftOscRef.current?.stop(stopTime);
    rightOscRef.current?.stop(stopTime);

    leftOscRef.current = null;
    rightOscRef.current = null;
    gainRef.current = null;
    isPlayingRef.current = false;
  }, []);

  const setVolume = useCallback((value) => {
    if (gainRef.current && ctxRef.current) {
      gainRef.current.gain.setTargetAtTime(value, ctxRef.current.currentTime, 0.05);
    }
  }, []);

  const setFrequency = useCallback((beatHz) => {
    if (!isPlayingRef.current || !ctxRef.current) return;
    if (rightOscRef.current) {
      rightOscRef.current.frequency.setTargetAtTime(
        CARRIER_FREQ + beatHz,
        ctxRef.current.currentTime,
        0.05
      );
    }
  }, []);

  return { start, stop, setVolume, setFrequency };
}
