type Props = { value: string; onChange: (value: string) => void; disabled?: boolean };

export default function PasscodeInput({ value, onChange, disabled = false }: Props) {
  return <label className="passcode-field">Mã passcode 5 chữ số
    <input
      aria-label="Mã passcode 5 chữ số"
      inputMode="numeric"
      autoComplete="one-time-code"
      pattern="[0-9]{5}"
      maxLength={5}
      value={value}
      disabled={disabled}
      placeholder="•••••"
      onChange={event => onChange(event.target.value.replace(/\D/g, '').slice(0, 5))}
    />
  </label>;
}
