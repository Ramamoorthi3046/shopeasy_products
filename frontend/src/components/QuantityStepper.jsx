// A − / + control bounded by `min` and `max`. The number is read-only text so it can never go out of range.
export default function QuantityStepper({ value, min = 1, max, onChange, label = 'Quantity' }) {
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button type="button" aria-label="Decrease quantity" onClick={() => onChange(value - 1)} disabled={value <= min}>−</button>
      <output aria-live="polite">{value}</output>
      <button type="button" aria-label="Increase quantity" onClick={() => onChange(value + 1)} disabled={value >= max}>+</button>
    </div>
  );
}
