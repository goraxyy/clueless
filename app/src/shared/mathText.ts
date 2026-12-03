// Turns what students type (or paste) into math.js syntax. Shared by the answer checker
// (main process) and the live math preview (UI).
import { parse } from 'mathjs'

const FUNCTIONS = new Set([
  'sin', 'cos', 'tan', 'sec', 'csc', 'cot', 'asin', 'acos', 'atan', 'atan2', 'sinh', 'cosh', 'tanh',
  'log', 'log10', 'log2', 'exp', 'sqrt', 'cbrt', 'abs', 'floor', 'ceil', 'round', 'sign',
  'min', 'max', 'pow', 'mod', 'nthRoot', 'factorial', 'gcd', 'lcm'
])

/** For checking an answer: "y = ...", "a = ...", "answer: ..." -> just the right-hand side, in math.js syntax. */
export function normalize(input: string): string {
  let s = stripAnswerLabel(input)
  if (s.includes('=') && !s.includes('==')) s = s.slice(s.lastIndexOf('=') + 1)
  return normalizeExpression(s)
}

const stripAnswerLabel = (input: string): string => input.trim().replace(/^[a-z ]*answer\s*[:=]\s*/i, '')

/** For showing what the student typed: all of it, as TeX. "u = x, dv = e^x dx" stays two equations
 *  (the checker only looks at the last right-hand side, but the student wrote both). Null if any
 *  part doesn't read as math. */
export function mathToTex(input: string): string | null {
  const text = stripAnswerLabel(input)
  if (!text) return null
  try {
    const groups = splitTopLevel(text, /[,;]/).map((group) =>
      group
        .split(/(?<![=<>!])=(?!=)/) // "a = b", but not "==", "<=", ">=" or "!="
        .map((side) => {
          const expression = normalizeExpression(side)
          if (!expression) throw new Error('an empty side') // "x = " while still typing
          return parse(expression).toTex({ implicit: 'hide', parenthesis: 'auto' })
        })
        .join(' = ')
    )
    return groups.join(',\\; ')
  } catch {
    return null
  }
}

/** Split on separators outside brackets, so "atan2(y, x)" and "[1, 2]" stay whole. */
function splitTopLevel(text: string, separator: RegExp): string[] {
  const parts: string[] = []
  let depth = 0
  let start = 0
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (c === '(' || c === '[' || c === '{') depth++
    else if (c === ')' || c === ']' || c === '}') depth = Math.max(0, depth - 1)
    else if (depth === 0 && separator.test(c)) {
      parts.push(text.slice(start, i))
      start = i + 1
    }
  }
  parts.push(text.slice(start))
  return parts.filter((p) => p.trim())
}

/** One expression, in math.js syntax: Unicode signs, ², √, ln, "x (x + 1)" and so on. */
export function normalizeExpression(input: string): string {
  const s = input
    .trim()
    .replace(/[−–—]/g, '-')
    .replace(/[×·⋅∙]/g, '*')
    .replace(/÷/g, '/')
    .replace(/π/g, 'pi')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/eˣ/g, 'e^x')
    .replace(/ˣ/g, '^x')
    .replace(/√\s*\(/g, 'sqrt(')
    .replace(/√\s*([a-z0-9.]+)/gi, 'sqrt($1)')
    .replace(/°/g, ' deg')
    .replace(/\*\*/g, '^')
    .replace(/\bln\s*\(/g, 'log(') // math.js calls the natural log log()
    .replace(/\$/g, '')
    // "x (x + 1)" means multiply, but math.js would read x(...) as a function call
    .replace(/([a-zA-Z_]\w*|\d|\))\s*\(/g, (whole, before: string) =>
      FUNCTIONS.has(before) ? whole : `${before}*(`
    )
  return s.trim()
}
