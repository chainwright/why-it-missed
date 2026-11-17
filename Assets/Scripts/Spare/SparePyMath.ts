// Python-compatible rounding, so the port gives the reference's numbers.
//
// Python's round(x) and round(x, n) and f"{x:.0f}" all round the EXACT
// binary value of the double, half to even. JavaScript's Math.round rounds
// half up and toFixed rounds ties up, so they differ on ties (2.5 -> 2 in
// Python, 3 in JS). These helpers work on the exact decimal expansion of the
// double (toFixed(100) is exact for the magnitudes used here) and round it
// half-to-even, like CPython does.
//
// Plain module, no Lens API.

/** Exact decimal digits of |x|: [integerPart, fractionDigits(100)]. */
function exactDigits(x: number): [string, string] {
  const s = Math.abs(x).toFixed(100);
  const dot = s.indexOf(".");
  return [s.substring(0, dot), s.substring(dot + 1)];
}

/** Add one unit in the last place to a string of decimal digits. */
function incrementDigits(d: string): string {
  const a = d.split("");
  let i = a.length - 1;
  while (i >= 0) {
    if (a[i] === "9") {
      a[i] = "0";
      i--;
    } else {
      a[i] = String.fromCharCode(a[i].charCodeAt(0) + 1);
      return a.join("");
    }
  }
  return "1" + a.join("");
}

/** Python's round-half-even of x to nd decimals, as a decimal string. */
export function pyRoundString(x: number, nd: number): string {
  if (!isFinite(x)) return String(x);
  const [ip, fp] = exactDigits(x);
  const kept = ip + fp.substring(0, nd);
  const rest = fp.substring(nd);
  let roundUp = false;
  const first = rest.charAt(0);
  if (first > "5") roundUp = true;
  else if (first === "5") {
    const tail = rest.substring(1);
    if (/[1-9]/.test(tail)) roundUp = true;
    else {
      const last = kept.charCodeAt(kept.length - 1) - 48;
      roundUp = last % 2 === 1; // exact tie: to even
    }
  }
  let digits = roundUp ? incrementDigits(kept) : kept;
  const intLen = digits.length - nd;
  let out = nd > 0 ? digits.substring(0, intLen) + "." + digits.substring(intLen) : digits;
  out = out.replace(/^0+(?=\d)/, "");
  if (out.charAt(0) === ".") out = "0" + out;
  return x < 0 || Object.is(x, -0) ? "-" + out : out;
}

/** Python round(x, nd) for floats: the double nearest the rounded decimal. */
export function pyRound(x: number, nd: number): number {
  return Number(pyRoundString(x, nd));
}

/** Python round(x) with no ndigits: banker's rounding to an integer. */
export function pyRoundInt(x: number): number {
  const f = Math.floor(x);
  const diff = x - f; // exact for the magnitudes used here
  if (diff > 0.5) return f + 1;
  if (diff < 0.5) return f;
  return f % 2 === 0 ? f : f + 1;
}

/** Python f"{x:.0f}" for a non-negative float. */
export function pyFormat0f(x: number): string {
  const s = pyRoundString(x, 0);
  return s === "-0" ? "-0" : s;
}
