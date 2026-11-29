import { createContext, useContext } from 'react';

// Whether the HUD's numbers roll: the overlay theme's 'rolling' (HudLook), off without a theme. The same component as
// HeheChat's src/components/overlay/RollingDigits.tsx.
export const RollingContext = createContext(false);

const COLUMN = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const GAP = '0.6em';

// One digit: the column 0 to 9 slides to it, one digit and a gap a step. The hidden digit gives the place its size and baseline, clip-path (unlike
// overflow) keeps that baseline, and lets the text shadow out at the sides.
function Digit({ digit }: { digit: number }) {
  return (
    <span
      style={{
        position: 'relative',
        display: 'inline-block',
        clipPath: 'inset(0 -0.5em)',
        fontVariantNumeric: 'tabular-nums',
      }}
    >
      <span style={{ visibility: 'hidden' }}>{digit}</span>
      <span
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          display: 'flex',
          flexDirection: 'column',
          // Apart by GAP, so no digit's glyph reaches into the place of the one beside it (fonts draw beyond their line)
          gap: GAP,
          transform: `translateY(calc((100% + ${GAP}) * ${-digit / 10}))`,
          transition: 'transform 500ms cubic-bezier(0.2, 0.8, 0.2, 1)',
        }}
      >
        {COLUMN.map((n) => (
          <span key={n}>{n}</span>
        ))}
      </span>
    </span>
  );
}

// Digits that roll to a new value; everything else is shown as it is. Places count from the end, so the ones stay the
// ones when the number gets longer.
function RollingDigits({ text }: { text: string }) {
  const chars = [...text];
  // One box, so a parent that lays out its children (flex) keeps the digits in a row
  return (
    <span style={{ display: 'inline-flex', whiteSpace: 'pre' }}>
      {chars.map((char, i) => {
        const place = chars.length - i;
        return /\d/.test(char) ? (
          <Digit key={place} digit={Number(char)} />
        ) : (
          <span key={`${place}${char}`}>{char}</span>
        );
      })}
    </span>
  );
}

// A number of the HUD as it is, or rolling when the theme says so
export function Rolling({ text }: { text: string | number }) {
  return useContext(RollingContext) ? <RollingDigits text={String(text)} /> : <>{text}</>;
}
