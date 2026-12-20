const CATEGORIES = [
  ['all', 'All'], ['strength', 'Strength'], ['cardio', 'Cardio'], ['mobility', 'Mobility'],
  ['hiit', 'HIIT'], ['yoga', 'Yoga'], ['calisthenics', 'Calisthenics'], ['coaching', 'Coaching'], ['trending', 'Trending'],
];

export default function CategoryFilter({ selected, onSelect }) {
  return (
    <div className="flex flex-wrap gap-2" aria-label="Exercise categories">
      {CATEGORIES.map(([value, label]) => (
        <button key={value} type="button" aria-pressed={selected === value} className="fit-chip" onClick={() => onSelect(value)}>
          {label}
        </button>
      ))}
    </div>
  );
}
