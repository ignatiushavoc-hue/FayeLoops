type TileOption = { value: string; label: string };

export function StudioTiles({ label, name, value, options, onChange }: {
  label: string; name: string; value: string; options: TileOption[]; onChange: (value: string) => void;
}) {
  return <fieldset className="studio-tiles">
    <legend>{label}</legend>
    <div className="tile-grid">
      {options.map(option => <label className="studio-tile" key={option.value}>
        <input type="radio" name={name} value={option.value} checked={value === option.value}
          onChange={() => onChange(option.value)} />
        <span>{option.label}</span>
      </label>)}
    </div>
  </fieldset>;
}
