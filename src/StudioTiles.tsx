type TileOption = { value: string; label: string; image: string };

export function StudioTiles({ label, name, value, options, variant, onChange }: {
  label: string; name: string; value: string; options: TileOption[];
  variant: 'pieces' | 'weights' | 'shades'; onChange: (value: string) => void;
}) {
  return <fieldset className={'studio-tiles tiles-' + variant}>
    <legend>{label}</legend>
    <div className="tile-grid">
      {options.map(option => <label className="studio-tile" key={option.value}>
        <input type="radio" name={name} value={option.value} checked={value === option.value}
          onChange={() => onChange(option.value)} />
        <img src={option.image} alt="" width="240" height="240" loading="lazy" decoding="async" />
        <span>{option.label}</span>
      </label>)}
    </div>
  </fieldset>;
}
