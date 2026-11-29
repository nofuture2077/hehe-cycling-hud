import { createContext, useContext, useLayoutEffect, useRef, useState } from 'react';

// How the HUD's numbers look: rolling to a new value and with digits all as wide (the overlay theme's 'rolling' and
// 'evenDigits', HudLook); without a theme they don't roll and are as wide. The same as HeheChat's
// src/components/overlay/RollingDigits.tsx.
export const DigitsContext = createContext({ rolling: false, even: true });

const COLUMN = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
// The column's digits are GAP apart, so the one beside stays hidden while a digit shows beyond its line (inkOver)
const GAP = '0.6em';

// Even: each digit takes the width of a 0 (1ch) and sits in its middle, so a number keeps its width whatever digits it
// shows, also in a font whose digits differ in width
const evenPlace = (even: boolean) => (even ? { width: '1ch', textAlign: 'center' as const } : {});

// How far a digit's ink reaches above and below the line it sits on, in px: fonts draw beyond a tight line height (the
// HUD's ribbon by 0.2em), how far depends on the font and the layout, so it is measured, with the font's metrics
let measure: CanvasRenderingContext2D | null = null;
function inkOver(cell: HTMLElement, text: HTMLElement) {
  measure ??= document.createElement('canvas').getContext('2d');
  if (!measure) return { top: 0, bottom: 0 };
  const style = getComputedStyle(cell);
  measure.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  const metrics = measure.measureText('8');
  const baseline = text.offsetTop + metrics.fontBoundingBoxAscent;
  const limit = parseFloat(style.fontSize) * 0.5;
  return {
    top: Math.min(limit, Math.max(0, metrics.actualBoundingBoxAscent - baseline)),
    bottom: Math.min(limit, Math.max(0, baseline + metrics.actualBoundingBoxDescent - cell.offsetHeight)),
  };
}

// A rolling digit: the column 0 to 9 slides to it, one digit and a gap a step. The hidden digit gives the place its
// size and baseline; clip-path (unlike overflow) keeps that baseline, lets the text shadow out at the sides and the
// digit's ink out above and below as far as it reaches, measured again once the fonts are loaded.
function RollingDigit({ digit, even }: { digit: number; even: boolean }) {
  const cellRef = useRef<HTMLSpanElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const [over, setOver] = useState({ top: 0, bottom: 0 });
  useLayoutEffect(() => {
    const update = () => {
      if (!cellRef.current || !textRef.current) return;
      const next = inkOver(cellRef.current, textRef.current);
      setOver((current) => (current.top === next.top && current.bottom === next.bottom ? current : next));
    };
    update();
    document.fonts?.ready.then(update);
  });
  return (
    <span
      ref={cellRef}
      style={{
        position: 'relative',
        display: 'inline-block',
        clipPath: `inset(${-over.top}px -0.5em ${-over.bottom}px)`,
        fontVariantNumeric: 'tabular-nums',
        ...evenPlace(even),
      }}
    >
      <span ref={textRef} style={{ visibility: 'hidden' }}>
        {digit}
      </span>
      <span
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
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

// A number or a time ('1:23:45') whose digits roll to a new value and/or are all as wide; everything else in it is shown
// as it is. Places count from the end, so the ones stay the ones when the number gets longer. One box, so a parent that
// lays out its children (flex) keeps the digits in a row.
function Digits({ text, rolling, even }: { text: string; rolling: boolean; even: boolean }) {
  const chars = [...text];
  return (
    <span style={{ display: 'inline-flex', whiteSpace: 'pre' }}>
      {chars.map((char, i) => {
        const place = chars.length - i;
        if (!/\d/.test(char)) {
          return <span key={`${place}${char}`}>{char}</span>;
        }
        return rolling ? (
          <RollingDigit key={place} digit={Number(char)} even={even} />
        ) : (
          <span key={place} style={{ display: 'inline-block', ...evenPlace(even) }}>
            {char}
          </span>
        );
      })}
    </span>
  );
}

// A number of the HUD as the theme shows numbers
export function Rolling({ text }: { text: string | number }) {
  const { rolling, even } = useContext(DigitsContext);
  return rolling || even ? <Digits text={String(text)} rolling={rolling} even={even} /> : <>{text}</>;
}
