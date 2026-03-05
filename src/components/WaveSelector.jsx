const WAVES = [
  {
    id: 'alpha',
    label: 'Alpha',
    description: 'Relaxed focus, calm alertness',
    color: '#5ea774',
  },
  {
    id: 'theta',
    label: 'Theta',
    description: 'Deep meditation, creativity',
    color: '#7b5ea7',
  },
  {
    id: 'delta',
    label: 'Delta',
    description: 'Deep sleep, healing, pain relief',
    color: '#4a6fa5',
  },
];

export function WaveSelector({ activeWave, onSelect }) {
  return (
    <div className="wave-selector">
      <div className="wave-selector__brand">
        <span className="wave-selector__brand-name">Nome</span>
      </div>

      {WAVES.map((wave) => {
        const isActive = activeWave === wave.id;
        return (
          <button
            key={wave.id}
            className={`wave-tab${isActive ? ' wave-tab--active' : ''}`}
            style={{ '--accent': wave.color }}
            onClick={() => onSelect(wave.id)}
          >
            <span className="wave-tab__name">{wave.label}</span>
            <span className="wave-tab__desc">{wave.description}</span>
          </button>
        );
      })}
    </div>
  );
}
