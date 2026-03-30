export default function ScaleInput({ left, right, value, onChange, hasError }) {
  return (
    <div className={`scale-item${hasError ? ' error' : ''}`}>
      <div className="scale-labels">
        <span className="scale-label">{left}</span>
        <span className="scale-label">{right}</span>
      </div>
      <div className="scale-row">
        {[1, 2, 3, 4, 5, 6, 7].map((n) => (
          <button
            key={n}
            type="button"
            className={`scale-dot${value === n ? ' selected' : ''}`}
            onClick={() => onChange(n)}
            aria-label={`${n} of 7, between ${left} and ${right}`}
          />
        ))}
      </div>
    </div>
  )
}
