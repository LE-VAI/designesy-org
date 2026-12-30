'use client';

import { useEffect, useId, useState } from 'react';
import { useSoundPreference } from './use-sound';
import { useHapticsPreference } from './use-haptics';
import './preference-switch.css';

/**
 * Preference switches for the labs' live artifacts (Poise, Acoustics).
 *
 * A switch you can read, in place of the bare 13px glyph the lab used to
 * show (sound-toggle.tsx): a 44px track whose thumb moves to the state, the
 * name beside it, and the state word after it. The whole row is one toggle
 * button (aria-pressed, named by the visible name), the senses panel's
 * pattern (senses-menu.tsx), so v04 still traces it by aria-pressed, and
 * [data-sound-toggle] marks the sound one for the same check.
 *
 * The state word is hidden from the accessible name (aria-pressed already
 * says it), so the name stays "Sound" while the word beside it changes.
 * Until the preference resolves on the client the switch reads Off, never a
 * state it has not checked. When that read turns it On, nobody pressed
 * anything, so the switch lands on the stored state without moving
 * (useSettled, below).
 */

/**
 * True two animation frames after `ready` first turns true, and from then
 * on. The switch's transitions are off until it is (preference-switch.css,
 * [data-settled]), so a preference read from storage is painted in place
 * and only a press moves the thumb. Two frames, not one: the frame that
 * paints the stored state has to end before the transitions come on,
 * whenever React commits this update.
 */
function useSettled(ready: boolean): boolean {
  const [settled, setSettled] = useState(false);

  useEffect(() => {
    if (!ready) return;
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => setSettled(true));
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, [ready]);

  return settled;
}

type SwitchProps = {
  name: string;
  on: boolean;
  settled: boolean;
  disabled?: boolean;
  describedBy?: string;
  onToggle?: () => void;
  sound?: boolean;
};

function Switch({ name, on, settled, disabled, describedBy, onToggle, sound }: SwitchProps) {
  return (
    <button
      type="button"
      className="pref-switch"
      aria-pressed={on}
      aria-describedby={describedBy}
      disabled={disabled}
      onClick={onToggle}
      data-sound-toggle={sound ? '' : undefined}
      data-settled={settled ? '' : undefined}
    >
      <span className="pref-switch-track" aria-hidden="true">
        <span className="pref-switch-thumb" />
      </span>
      <span className="pref-switch-name">{name}</span>
      <span className="pref-switch-state" aria-hidden="true">
        {on ? 'On' : 'Off'}
      </span>
    </button>
  );
}

/** The readout under a switch: an LED and one line of what the state means. */
function Readout({ id, on, children }: { id: string; on: boolean; children: React.ReactNode }) {
  return (
    <p className="pref-readout" id={id}>
      <i className="pref-led" data-on={on ? '' : undefined} aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}

export function SoundSwitch({ readout = false }: { readout?: boolean }) {
  const { enabled, toggle, ready } = useSoundPreference();
  const id = useId();
  const on = ready && enabled;
  const settled = useSettled(ready);

  return (
    <div className="pref">
      <Switch
        name="Sound"
        on={on}
        settled={settled}
        sound
        onToggle={toggle}
        describedBy={readout ? id : undefined}
      />
      {readout && (
        <Readout id={id} on={on}>
          {on ? 'Soft cues on press and toggle' : 'Muted'}
        </Readout>
      )}
    </div>
  );
}

/**
 * Haptics: a device without vibration hardware (every desktop: see
 * isHapticsSupported) gets the same switch, disabled, and says so, where the
 * old toggle rendered nothing and left the cell an empty pane.
 */
export function HapticsSwitch() {
  const { supported, enabled, toggle, ready } = useHapticsPreference();
  const id = useId();
  const usable = ready && supported;
  const on = usable && enabled;
  const settled = useSettled(ready);

  let line = 'Checking this device';
  if (ready) line = !supported ? 'Not available on this device' : on ? 'A light tap on press' : 'Off';

  return (
    <div className="pref">
      <Switch
        name="Haptics"
        on={on}
        settled={settled}
        disabled={!usable}
        onToggle={toggle}
        describedBy={id}
      />
      <Readout id={id} on={on}>
        {line}
      </Readout>
    </div>
  );
}
