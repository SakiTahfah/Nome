import { useState, useEffect, useCallback } from 'react';
import './App.css';
import { useBinauralBeats } from './hooks/useBinauralBeats';
import { WaveSelector } from './components/WaveSelector';
import { FrequencyControl } from './components/FrequencyControl';
import { VisualizerGL } from './components/VisualizerGL';
import { VolumeControl } from './components/VolumeControl';

const WAVE_DEFAULTS = {
  delta: { frequency: 2, color: '#4a6fa5' },
  theta: { frequency: 6, color: '#7b5ea7' },
  alpha: { frequency: 10, color: '#5ea774' },
};

export default function App() {
  const [activeWave, setActiveWave] = useState('alpha');
  const [isPlaying, setIsPlaying] = useState(false);
  const [frequency, setFrequency] = useState(WAVE_DEFAULTS.alpha.frequency);
  const [volume, setVolume] = useState(50);

  const { start, stop, setVolume: setAudioVolume, setFrequency: setAudioFrequency } = useBinauralBeats();

  const accentColor = activeWave ? WAVE_DEFAULTS[activeWave].color : '#555';

  const handleWaveSelect = useCallback((waveId) => {
    if (isPlaying) {
      stop();
      setIsPlaying(false);
    }
    setActiveWave(waveId);
    setFrequency(WAVE_DEFAULTS[waveId].frequency);
  }, [isPlaying, stop]);

  const handlePlayToggle = useCallback(() => {
    if (isPlaying) {
      stop();
      setIsPlaying(false);
    } else {
      start(frequency);
      setAudioVolume(volume / 100);
      setIsPlaying(true);
    }
  }, [isPlaying, frequency, volume, start, stop, setAudioVolume]);

  const handleFrequencyChange = useCallback((hz) => {
    setFrequency(hz);
    setAudioFrequency(hz);
  }, [setAudioFrequency]);

  const handleVolumeChange = useCallback((pct) => {
    setVolume(pct);
    setAudioVolume(pct / 100);
  }, [setAudioVolume]);

  // Stop audio on unmount
  useEffect(() => () => stop(), [stop]);

  return (
    <div className="app">
      <WaveSelector activeWave={activeWave} onSelect={handleWaveSelect} />

      <div className="app__player">
        <VisualizerGL isPlaying={isPlaying} frequency={frequency} accentColor={accentColor} activeWave={activeWave} />

        <button
          className="play-btn"
          style={{ '--accent': accentColor }}
          onClick={handlePlayToggle}
        >
          {isPlaying ? 'Stop' : 'Play'}
        </button>

        <div className="app__controls">
          <FrequencyControl
            wave={activeWave}
            frequency={frequency}
            onChange={handleFrequencyChange}
            accentColor={accentColor}
          />
          <VolumeControl
            volume={volume}
            onChange={handleVolumeChange}
            accentColor={accentColor}
          />
        </div>
      </div>

    </div>
  );
}
