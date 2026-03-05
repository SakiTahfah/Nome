const WAVE_RANGES = {
  delta: { min: 0.5, max: 4 },
  theta: { min: 4, max: 8 },
  alpha: { min: 8, max: 14 },
};

export function FrequencyControl({ wave, frequency, onChange, accentColor }) {
  const range = WAVE_RANGES[wave];

  const handleChange = (e) => {
    onChange(parseFloat(e.target.value));
  };

  const pct = ((frequency - range.min) / (range.max - range.min)) * 100;

  return (
    <div className="frequency-control">
      <div className="frequency-control__header">
        <span className="frequency-control__label">Beat Frequency</span>
        <span className="frequency-control__value" style={{ color: accentColor }}>
          {frequency.toFixed(1)} Hz
        </span>
      </div>
      <input
        type="range"
        className="slider"
        min={range.min}
        max={range.max}
        step={0.1}
        value={frequency}
        onChange={handleChange}
        style={{ '--pct': `${pct}%`, '--accent': accentColor }}
      />
      <div className="frequency-control__range">
        <span>{range.min} Hz</span>
        <span>{range.max} Hz</span>
      </div>
    </div>
  );
}
