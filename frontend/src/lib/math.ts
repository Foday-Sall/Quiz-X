import katex from "katex";

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character] ?? character);
}

function toSuperscript(value: string): string {
  const superscripts: Record<string, string> = {
    "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴",
    "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹",
    "-": "⁻", "−": "⁻", "–": "⁻", "+": "⁺",
  };
  return value.split("").map((character) => superscripts[character] ?? character).join("");
}

function toSubscript(value: string): string {
  const subscripts: Record<string, string> = {
    "0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄",
    "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉",
    "-": "₋", "+": "₊",
  };
  return value.split("").map((character) => subscripts[character] ?? character).join("");
}

function normalizeChemistryText(value: string): string {
  let text = value.replace(/\r\n?/g, "\n");
  let previous = "";

  // Imported source text can split one formula over several lines. Repeat the
  // collapse until stable because `(NH\n4)\n2\nSO\n4` needs multiple passes.
  while (text !== previous) {
    previous = text;
    text = text
      // Charges with a numeric magnitude: SO₃\n2- → SO₃²⁻.
      .replace(/([A-Za-z₀-₉)])\s*\n\s*(\d+)\s*([+-])/g, (_, base: string, digits: string, sign: string) => `${base}${toSuperscript(digits + sign)}`)
      // Formula digits on their own line: SO\n2, NH\n4, or )\n2.
      .replace(/([A-Za-z)])\s*\n\s*(\d+)/g, (_, base: string, digits: string) => `${base}${toSubscript(digits)}`)
      // Charge-only line breaks: Na\n+\nCl → Na⁺ Cl.
      .replace(/([A-Za-z₀-₉])\s*\n\s*([+-])\s*(?=\n|[A-Z(])/g, (_, base: string, sign: string) => `${base}${toSuperscript(sign)}`)
      .replace(/([⁺⁻])\s*\n\s*(?=[A-Za-z(])/g, "$1 ")
      // A plus after a state symbol is an equation operator, not a charge.
      .replace(/(\))\s*\n\s*([+-])\s*(?=[A-Z(])/g, "$1 $2 ")
      .replace(/([⁺⁻])\s*\n\s*([+-])\s*/g, "$1 $2 ")
      .replace(/([A-Za-z₀-₉)])\s*\n\s*(?=[→⇌=])/g, "$1 ")
      // Keep hydrate coefficients, closing brackets, and adjacent formula elements compact.
      .replace(/([₀-₉])\s*\n\s*(?=[)\]])/g, "$1")
      .replace(/([₀-₉])\s*\n\s*(?=\d?[A-Z(])/g, "$1 ")
      .replace(/([A-Za-z₀-₉)])\s*\n\s*(?=[A-Z(])/g, "$1 ")
      .replace(/([₀-₉])\s+(?=[A-Z])/g, "$1");
  }

  return text
    // Numeric Chemistry answers such as `91\n234` are one answer pair, not two lines.
    .replace(/^\s*(\d{1,3})\s*[\r\n]+\s*(\d{1,3})\s*$/g, "$1 $2")
    .replace(/([A-Za-z₀-₉)])\s+(\d+)\s*([+-])\b/g, (_, base: string, digits: string, sign: string) => `${base}${toSuperscript(digits + sign)}`)
    .replace(/\^\s*(\d+)\s*([+-])/g, (_, digits: string, sign: string) => toSuperscript(digits + sign))
    // Convert inline chemical subscripts without changing leading coefficients such as 7H₂O.
    .replace(/(?<=[A-Za-z)])(\d+)/g, (digits: string) => toSubscript(digits))
    // Nuclear notation commonly arrives as 234Th; preserve it as a superscript mass number.
    .replace(/(^|[^A-Za-z0-9])([0-9]{2,3})(?=\s*[A-Z][a-z]?)/g, (_, prefix: string, mass: string) => `${prefix}${toSuperscript(mass)}`);
}

/** Return true for short formula-like answers that should remain a single visual span. */
export function isCompactFormula(value: string | null | undefined): boolean {
  const raw = String(value ?? "");
  const normalized = (looksLikeChemistryText(raw) ? normalizeChemistryText(raw) : normalizeScientificNotation(raw))
    .replace(/\s+/g, " ")
    .trim();
  if (!normalized || normalized.length > 96) return false;
  if (/^\d{1,3}\s+\d{1,3}$/.test(normalized)) return true;
  return /[A-Za-z]/.test(normalized)
    && (/[₀-₉⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]/.test(normalized) || /[()[\]{}]|\b(?:aq|s|l|g)\b|[→⇌=×÷±]/.test(normalized));
}

/** Return true when a compact formula answer needs the wider single-column grid. */
export function isLongCompactFormula(value: string | null | undefined): boolean {
  const raw = String(value ?? "");
  const normalized = (looksLikeChemistryText(raw) ? normalizeChemistryText(raw) : raw).replace(/\s+/g, " ").trim();
  return isCompactFormula(value) && normalized.length > 32;
}

const SCIENTIFIC_UNIT_PATTERN = "(?:[QRYZEPTGMkhdcmunpfazyqµμ]?(?:mol|kg|Hz|Pa|Wb|lm|lx|Bq|Gy|Sv|kat|eV|cd|s|m|g|A|K|N|J|W|C|V|F|T|H|Ω|Ω))";

function normalizePlainMathNotation(value: string): string {
  return value
    // Make common ASCII multiplication in numeric expressions explicit without
    // touching ordinary words that happen to contain the letter x.
    .replace(/(\d(?:[\d.,]*)?)\s*[x×]\s*(?=\d)/g, "$1 × ")
    // Normalize caret powers and numeric subscripts when imports omit TeX
    // delimiters: x^2, 10^-4, T_1, and log_4.
    .replace(/([A-Za-z0-9)\]])\s*\^\s*(?:\{\s*(-?\d+)\s*\}|(-?\d+))/g, (_, base: string, bracedExponent: string | undefined, plainExponent: string | undefined) => `${base}${toSuperscript(bracedExponent ?? plainExponent ?? "")}`)
    // Turn common plain logarithm notation into TeX before tokenization: log_10(n) → \\log_{10}(n).
    .replace(/\b(log|ln)\s*_\s*(?:\{\s*(\d+)\s*\}|(\d+))/gi, (_, command: string, bracedSubscript: string | undefined, plainSubscript: string | undefined) => `\\${command.toLowerCase()}_{${bracedSubscript ?? plainSubscript ?? ""}}`)
    .replace(/(?<![A-Za-z])([A-Za-z])\s*_\s*(?:\{\s*(\d+)\s*\}|(\d+))/g, (_, base: string, bracedSubscript: string | undefined, plainSubscript: string | undefined) => `${base}${toSubscript(bracedSubscript ?? plainSubscript ?? "")}`)
    // Scientific notation may arrive as 4.2E-10 or 4.2 x 10^-10.
    .replace(/(\b\d+(?:\.\d+)?)[eE](-?\d+)\b/g, (_, base: string, exponent: string) => `${base} × 10${toSuperscript(exponent)}`);
}

function normalizeScientificNotation(value: string): string {
  const unit = `(${SCIENTIFIC_UNIT_PATTERN})`;
  return normalizePlainMathNotation(value)
    // Some imported Physics answers split `1.00 x 10`, `-4`, `K`, `-1`
    // across source lines. Keep the complete value as one inline expression.
    .replace(new RegExp(`\\b10\\s*[\\r\\n]+\\s*(-?\\d+)\\s*[\\r\\n]+\\s*${unit}\\s*[\\r\\n]+\\s*(-?\\d+)\\b`, "gi"), (_, exponent: string, unitName: string, unitExponent: string) => `10${toSuperscript(exponent)} ${unitName}${toSuperscript(unitExponent)}`)
    .replace(new RegExp(`\\b10\\s*[\\r\\n]+\\s*(-?\\d+)\\s*[\\r\\n]+\\s*${unit}\\b`, "gi"), (_, exponent: string, unitName: string) => `10${toSuperscript(exponent)} ${unitName}`)
    // Also repair inline variants such as `10-4 K-1` and `10^-4 K^-1`.
    .replace(new RegExp(`\\b10\\s*\\^?\\s*(-?\\d+)\\s*${unit}\\s*\\^?\\s*(-?\\d+)\\b`, "gi"), (_, exponent: string, unitName: string, unitExponent: string) => `10${toSuperscript(exponent)} ${unitName}${toSuperscript(unitExponent)}`);
}

function looksLikeChemistryText(value: string): boolean {
  const compact = value.replace(/[\r\n]+/g, " ");
  return (
    // Formulae with at least two element-like components and a number/charge.
    /(?:[A-Z][a-z]?\d*){2,}[0-9⁺⁻+-]/.test(compact) ||
    // Imported formulae often put the subscript or charge on the next line.
    /(?:[A-Z]{2}|[A-Z][a-z])\s*[\r\n]+\s*(?:\d+|[+-])/.test(value) ||
    // States, reaction arrows, and common formula markers are strong signals.
    /\b(?:aq|s|l|g)\b/.test(compact) ||
    /[⇌↔⇄]|\\(?:ce|rightleftharpoons|xrightarrow)\b/.test(value)
  );
}

function normalizeMathText(value: string): string {
  return normalizeScientificNotation(value)
    // API/database payloads can contain double-escaped delimiters such as \\\\(x^2\\\\).
    .replaceAll("\\\\(", "\\(")
    .replaceAll("\\\\)", "\\)")
    .replaceAll("\\\\[", "\\[")
    .replaceAll("\\\\]", "\\]")
    // Repair a source typo where the closing inline delimiter is written as `)\\ `.
    .replace(/\\\(([^\\\n]*?)\)\\\s+(?=[A-Za-z])/g, "\\($1\\) ")
    // A lowercase `o` between a base and a following unit is a zero exponent,
    // not a degree marker: `10\\no\\nH` becomes `10⁰ H`.
    .replace(/(\b\d+(?:\.\d+)?)\s*[\r\n]+\s*o\s*[\r\n]+\s*([A-Za-zΩΩ]+)\b/gi, (_, base: string, unit: string) => `${base}${toSuperscript("0")} ${unit}`)
    .replace(/∆/g, "Δ")
    // mySchool frequently stores a degree symbol after a number or variable on the next line.
    .replace(/([0-9A-Za-z)])\s*[\r\n]+\s*o\s*(?=[\r\n]|$)/gi, "$1°")
    .replace(/(^|[\r\n])\s*o\s*(?=[\r\n]|$)/gi, "$1°")
    .replace(/(\d)[ \t]+o(?=$|[.,;:!?])/gi, "$1°")
    .replace(/(\d)\s*\^\s*o\b/gi, "$1°")
    .replace(/(\d)o\b/gi, "$1°")
    // mySchool sometimes stores powers on separate lines, e.g. `10\\n2\\nW` or `ms\\n-1`.
    // Convert only recognized scientific/unit patterns so ordinary prose line breaks remain intact.
    .replace(/(\b10)\s*[\r\n]+\s*(-?\d+)\s*[\r\n]+\s*(W|N|J|Pa|Hz|m|s|H)\b/gi, (_, base: string, exponent: string, unit: string) => `${base}${toSuperscript(exponent)} ${unit}`)
    .replace(new RegExp(`(${SCIENTIFIC_UNIT_PATTERN})\\s*[\\r\\n]+\\s*(-?\\d+)`, "gi"), (_, unit: string, exponent: string) => `${unit}${toSuperscript(exponent)}`)
    .replace(/([⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+)\s*[\r\n]+\s*(?=[A-Za-z])/g, "$1 ")
    .replace(/([⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+)\s*[\r\n]+\s*(?=[.,;:!?])/g, "$1")
    .replace(/(\d)\.(?=(?:ms|mol|kg|cm|mm|km|Hz|Pa|N|J|W|m|s)\b)/gi, "$1 ")
    // Source extraction can place a closing bracket or punctuation on a new
    // line even when there is room. Keep punctuation attached to its phrase.
    .replace(/[ \t]*[\r\n]+[ \t]*([)\]}>,.;:!?])/g, "$1")
    // Preserve currencies as readable symbols without changing algebraic N variables.
    .replace(/\bN(?=\s*[\d,])/g, "₦")
    .replace(/\bnaira\b/gi, "₦")
    .replace(/\bGMD\b/gi, "D")
    // Diagram and measurement imports sometimes split square/cubic units across lines.
    .replace(/(cm|mm|km|m|kg|g|hr|hrs|sec)\s*[\r\n]+\s*2\b/gi, "$1²")
    .replace(/(cm|mm|km|m|kg|g|hr|hrs|sec)\s*[\r\n]+\s*3\b/gi, "$1³")
    .replace(/(cm|mm|km|m|kg|g|hr|hrs|sec)\s*\^\s*2\b/gi, "$1²")
    .replace(/(cm|mm|km|m|kg|g|hr|hrs|sec)\s*\^\s*3\b/gi, "$1³");
}

function normalizeLatexExpression(expression: string): string {
  return expression.replace(/\\begin\{matrix\}([\s\S]*?)\\end\{matrix\}/g, (_, body: string) => {
    const rows = body.split(/\\\\/).map((row) => row.trim()).filter(Boolean);
    const columnCount = Math.max(1, ...rows.map((row) => row.split("&").length));
    const spec = Array.from({ length: columnCount }, () => "c").join(" ");
    const paddedRows = rows.map((row) => {
      const missing = columnCount - row.split("&").length;
      return row + "&".repeat(Math.max(0, missing));
    });
    return `\\begin{array}{${spec}}${paddedRows.join("\\\\")}\\end{array}`;
  });
}

function renderKatex(expression: string, displayMode = false): string {
  try {
    return katex.renderToString(normalizeLatexExpression(expression.trim()), {
      displayMode,
      throwOnError: false,
      output: "html",
    });
  } catch {
    return `<span class="math-fallback">${escapeHtml(expression)}</span>`;
  }
}

function restoreAllowedInlineHtml(value: string): string {
  // Source imports sometimes contain simple emphasis/line-break tags. Restore
  // only an explicit allow-list after escaping everything else; never pass
  // source attributes, scripts, or arbitrary elements through {@html}.
  return value.replace(/&lt;(\/?)((?:strong|b|em|i|u|sup|sub|br))&gt;/gi, (_, closing: string, tag: string) => `<${closing}${tag.toLowerCase()}>`);
}

function escapePlainSegment(segment: string): string {
  return restoreAllowedInlineHtml(escapeHtml(segment).replace(/\r?\n/g, "<br>"));
}

function renderPlainMath(segment: string): string {
  const fractionPattern = /(?<![\w])(-?\d+(?:\.\d+)?)\s*\/\s*(-?\d+(?:\.\d+)?)(?![\w])/g;
  const parts: string[] = [];
  let cursor = 0;
  let match: RegExpExecArray | null;
  while ((match = fractionPattern.exec(segment))) {
    parts.push(markCompactMath(escapePlainSegment(segment.slice(cursor, match.index))));
    parts.push(renderKatex(`\\frac{${match[1]}}{${match[2]}}`));
    cursor = match.index + match[0].length;
  }
  parts.push(markCompactMath(escapePlainSegment(segment.slice(cursor))));
  return parts.join("");
}

/** Keep imported scientific values together while allowing surrounding prose to wrap normally. */
function markCompactMath(html: string): string {
  return html.replace(/(\b\d+(?:\.\d+)?\s*[x×]\s*10[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺-]+\s*[A-Za-zΩΩ]+[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺-]*)/g, '<span class="math-inline-compact">$1</span>');
}

function skipTexWhitespace(value: string, index: number): number {
  while (index < value.length && /\s/.test(value[index] ?? "")) index += 1;
  return index;
}

function balancedTexGroupEnd(value: string, start: number, opening: string, closing: string): number {
  if (value[start] !== opening) return -1;
  let depth = 0;
  for (let index = start; index < value.length; index += 1) {
    if (value[index] === opening) depth += 1;
    if (value[index] === closing) {
      depth -= 1;
      if (depth === 0) return index + 1;
    }
  }
  return -1;
}

function consumeTexArgument(value: string, start: number, opening: string, closing: string): number {
  const index = skipTexWhitespace(value, start);
  if (value[index] === opening) return balancedTexGroupEnd(value, index, opening, closing);
  return -1;
}

/** Return the end of one un-delimited TeX command, including nested arguments. */
function bareTexExpressionEnd(value: string, start: number): number {
  const commandMatch = /^\\(frac|dfrac|tfrac|sqrt|log|ln|sin|cos|tan|cot|sec|csc|pi|theta|alpha|beta|gamma|delta|lambda|mu|sigma|omega|Delta|leq|geq|neq|times|cdot|pm|infty)/.exec(value.slice(start));
  if (!commandMatch) return -1;

  const command = commandMatch[1];
  let index = start + commandMatch[0].length;
  if (command === "frac" || command === "dfrac" || command === "tfrac") {
    index = consumeTexArgument(value, index, "{", "}");
    if (index < 0) return -1;
    index = consumeTexArgument(value, index, "{", "}");
    return index;
  }
  if (command === "sqrt") {
    index = skipTexWhitespace(value, index);
    if (value[index] === "[") {
      index = balancedTexGroupEnd(value, index, "[", "]");
      if (index < 0) return -1;
    }
    return consumeTexArgument(value, index, "{", "}");
  }

  index = skipTexWhitespace(value, index);
  if (value[index] === "_" || value[index] === "^") {
    index = skipTexWhitespace(value, index + 1);
    if (value[index] === "{" || value[index] === "[") {
      index = balancedTexGroupEnd(value, index, value[index], value[index] === "{" ? "}" : "]");
    } else if (index < value.length) {
      index += 1;
    }
  }
  index = skipTexWhitespace(value, index);
  if (value[index] === "(") {
    index = balancedTexGroupEnd(value, index, "(", ")");
  }
  return index;
}

function expandTexExpressionBounds(value: string, start: number, end: number): { start: number; end: number } {
  let expressionStart = start;
  let expressionEnd = end;

  // If a TeX command sits inside parentheses, render the whole parenthesized
  // expression so a following power applies to the fraction/root correctly.
  if (value[start - 1] === "(") {
    const parenthesizedEnd = balancedTexGroupEnd(value, start - 1, "(", ")");
    if (parenthesizedEnd > expressionEnd) {
      expressionStart = start - 1;
      expressionEnd = parenthesizedEnd;
    }
  }

  // Include adjacent superscript/subscript groups such as `^{-\\frac{3}{4}}`.
  let suffixIndex = skipTexWhitespace(value, expressionEnd);
  while (value[suffixIndex] === "^" || value[suffixIndex] === "_") {
    const argumentStart = skipTexWhitespace(value, suffixIndex + 1);
    const argumentEnd = value[argumentStart] === "{" || value[argumentStart] === "["
      ? balancedTexGroupEnd(value, argumentStart, value[argumentStart], value[argumentStart] === "{" ? "}" : "]")
      : argumentStart + 1;
    if (argumentEnd < 0) break;
    expressionEnd = argumentEnd;
    suffixIndex = skipTexWhitespace(value, expressionEnd);
  }

  return { start: expressionStart, end: expressionEnd };
}

/** Render imported question text while preserving ordinary prose and line breaks. */
export function renderMathText(value: string | null | undefined, options: { chemistry?: boolean; compact?: boolean } = {}): string {
  // Remove only outer whitespace from imported fields; internal line breaks remain
  // available for intentional paragraph or equation formatting.
  const raw = String(value ?? "").trim();
  const chemistryText = options.chemistry || looksLikeChemistryText(raw)
    ? normalizeChemistryText(raw)
    : raw;
  const normalized = normalizeMathText(chemistryText)
    .replace(options.compact ? /\r?\n+/g : /$^/g, options.compact ? " " : "");
  // Support delimited math and bare TeX commands. Bare expressions are found
  // separately so nested groups such as `\\frac{1}{\\sqrt{5}}` stay intact.
  const delimitedPattern = /\\\(([^\n]*?)\\\)|\\\[([\s\S]*?)\\\]|\$\$([\s\S]*?)\$\$|\$([^$\n]+)\$/g;
  // Recognized commands may follow a coefficient or variable, e.g. `b\\sqrt{2}`.
  // Restricting the command names prevents ordinary prose from being treated as math.
  const bareCommandPattern = /\\(?:frac|dfrac|tfrac|sqrt|log|ln|sin|cos|tan|cot|sec|csc|pi|theta|alpha|beta|gamma|delta|lambda|mu|sigma|omega|Delta|leq|geq|neq|times|cdot|pm|infty)/g;
  const chunks: string[] = [];
  let cursor = 0;
  while (cursor < normalized.length) {
    delimitedPattern.lastIndex = cursor;
    bareCommandPattern.lastIndex = cursor;
    const delimited = delimitedPattern.exec(normalized);
    const bare = bareCommandPattern.exec(normalized);
    const useBare = Boolean(bare && (!delimited || bare.index < delimited.index));
    const token = useBare ? bare : delimited;
    if (!token) break;
    let tokenStart = token.index;
    let tokenEnd = tokenStart + token[0].length;
    if (useBare) {
      const expressionEnd = bareTexExpressionEnd(normalized, tokenStart);
      if (expressionEnd < 0) {
        chunks.push(renderPlainMath(normalized.slice(tokenStart, tokenEnd)));
        cursor = tokenEnd;
        continue;
      }
      const bounds = expandTexExpressionBounds(normalized, tokenStart, expressionEnd);
      tokenStart = bounds.start;
      tokenEnd = bounds.end;
    }
    if (tokenStart > cursor) chunks.push(renderPlainMath(normalized.slice(cursor, tokenStart)));

    if (useBare) {
      chunks.push(renderKatex(normalized.slice(tokenStart, tokenEnd)));
      cursor = tokenEnd;
    } else {
      const expression = token[1] ?? token[2] ?? token[3] ?? token[4] ?? "";
      chunks.push(renderKatex(expression, Boolean(token[2] || token[3])));
      cursor = tokenEnd;
    }
  }
  chunks.push(renderPlainMath(normalized.slice(cursor)));
  return chunks.join("");
}
