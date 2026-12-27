/** Hàng ô tròn chọn điểm như tô phiếu trả lời. */
export function ScorePicker({ label, name, values, value, disabledBelow = 0, onChange }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-3 font-bold text-ice-navy">{label}</legend>
      <div className="flex flex-wrap gap-1 sm:gap-2.5">
        {values.map((score) => {
          const disabled = score <= disabledBelow
          return (
            <label
              className={`bubble has-checked:border-ice-gold has-checked:bg-ice-gold has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-ice-blue ${disabled ? 'opacity-35' : 'hover:bg-ice-gold-100'}`}
              key={score}
              style={{ '--bubble': 'clamp(2.1rem, 10vw, 2.9rem)' }}
            >
              <input
                checked={score === value}
                className="sr-only"
                disabled={disabled}
                name={name}
                onChange={() => onChange(score)}
                type="radio"
                value={score}
              />
              {score}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
