export function VolumeControl({ volume, onChange, accentColor }) {
  const handleChange = (e) => {
    onChange(parseInt(e.target.value, 10));
  };

  return (
    <div className="volume-control">
      <div className="volume-control__header">
        <span className="volume-control__label">Volume</span>
        <span className="volume-control__value" style={{ color: accentColor }}>
          {volume}%
        </span>
      </div>
      <input
        type="range"
        className="slider"
        min={0}
        max={100}
        step={1}
        value={volume}
        onChange={handleChange}
        style={{ '--pct': `${volume}%`, '--accent': accentColor }}
      />
    </div>
  );
}
