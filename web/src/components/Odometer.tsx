import { useEffect, useState } from "react";

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

// A score that rolls into place digit by digit, like an odometer. The real value is
// read out as text; the rolling columns are decoration. Transform only, so no layout shift.
export function Odometer({ value }: { value: string }) {
  const [shown, setShown] = useState(() => value.replace(/\d/g, "0"));
  useEffect(() => {
    const frame = requestAnimationFrame(() => setShown(value)); // start from zeros, then roll to the value
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return (
    <span className="tabular inline-flex">
      <span className="sr-only">{value}</span>
      {shown.split("").map((ch, i) =>
        /\d/.test(ch) ? (
          <span key={i} aria-hidden className="inline-block h-[1em] overflow-hidden leading-none">
            <span className="block transition-transform duration-700 ease-forge" style={{ transform: `translateY(-${Number(ch)}em)` }}>
              {DIGITS.map((d) => <span key={d} className="block h-[1em] leading-none">{d}</span>)}
            </span>
          </span>
        ) : (
          <span key={i} aria-hidden className="leading-none">{ch}</span>
        ),
      )}
    </span>
  );
}
