// Original CSS-based visualizer — replaced by VisualizerGL.jsx (kept for reference)
/*
export function Visualizer({ isPlaying, frequency, accentColor }) {
  const duration = isPlaying ? `${(1000 / frequency).toFixed(0)}ms` : '0ms';

  return (
    <div className="visualizer">
      <div
        className={`visualizer__circle${isPlaying ? ' visualizer__circle--active' : ''}`}
        style={{
          '--accent': accentColor,
          '--duration': duration,
        }}
      >
        <div className="visualizer__inner" />
      </div>
      {isPlaying && (
        <p className="visualizer__hz">{frequency.toFixed(1)} Hz</p>
      )}
    </div>
  );
}
*/
