import type { Settings } from '../game/settings'
import type { AnimSpeed } from '../game/useChessGame'
import type { Quality } from '../game/quality'

/** A row of buttons where exactly one is chosen */
function Choice<T extends string | boolean>({ value, options, onChange }: { value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="choice">
      {options.map(([v, label]) => (
        <button key={String(v)} className={v === value ? 'active' : ''} onClick={() => onChange(v)}>
          {label}
        </button>
      ))}
    </div>
  )
}

/** Loudness slider, 0 – 100 % */
function Volume({ value, disabled, onChange, label }: { value: number; disabled: boolean; onChange: (v: number) => void; label: string }) {
  return (
    <input
      className="volume"
      type="range"
      min={0}
      max={100}
      step={5}
      value={Math.round(value * 100)}
      disabled={disabled}
      aria-label={label}
      onChange={(e) => onChange(Number(e.target.value) / 100)}
    />
  )
}

/**
 * All settings in one place: in the main menu ("Ustawienia") and during a game (the "Ustawienia" button).
 * Every change works at once and is remembered on the device.
 */
export function SettingsPanel({ settings, onChange }: { settings: Settings; onChange: (change: Partial<Settings>) => void }) {
  const onOff: [boolean, string][] = [
    [true, 'Wł.'],
    [false, 'Wył.'],
  ]
  return (
    <div className="settings">
      <div className="setting">
        <span className="setting-name">Muzyka</span>
        <Choice value={settings.music} options={onOff} onChange={(music) => onChange({ music })} />
        <Volume label="Głośność muzyki" value={settings.musicVolume} disabled={!settings.music} onChange={(musicVolume) => onChange({ musicVolume })} />
      </div>
      <div className="setting">
        <span className="setting-name">Dźwięki</span>
        <Choice value={settings.sound} options={onOff} onChange={(sound) => onChange({ sound })} />
        <Volume label="Głośność dźwięków" value={settings.soundVolume} disabled={!settings.sound} onChange={(soundVolume) => onChange({ soundVolume })} />
      </div>
      <div className="setting">
        <span className="setting-name">Animacje</span>
        <Choice<AnimSpeed>
          value={settings.anim}
          options={[
            ['normal', 'Normalne'],
            ['fast', 'Szybkie'],
            ['off', 'Wyłączone'],
          ]}
          onChange={(anim) => onChange({ anim })}
        />
      </div>
      <div className="setting">
        <span className="setting-name">Grafika</span>
        <Choice<Quality>
          value={settings.quality}
          options={[
            ['high', 'Wysoka'],
            ['low', 'Niska (szybsza)'],
          ]}
          onChange={(quality) => onChange({ quality })}
        />
      </div>
      <div className="setting">
        <span className="setting-name">Licznik klatek (FPS)</span>
        <Choice value={settings.showFps} options={onOff} onChange={(showFps) => onChange({ showFps })} />
      </div>
    </div>
  )
}
