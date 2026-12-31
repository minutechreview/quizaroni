export type TextSegment = {
    kind: 'text' | 'inline' | 'display';
    /** Text as it should show, or LaTeX without its delimiters. */
    value: string;
};

const CLOSERS = { '(': '\\)', '[': '\\]' } as const;

/**
 * Splits card text into plain text and the LaTeX between `\(…\)` or `\[…\]`,
 * the delimiters Anki uses. `$` stays text, since it's mostly money. A
 * delimiter that is never closed, or has nothing in it, stays text too, and
 * one more backslash in front (`\\(x\)`) shows the formula as typed.
 */
export const splitMath = (text: string): TextSegment[] => {
    const segments: TextSegment[] = [];
    let plain = '';
    let from = 0;
    // So that many unclosed openers don't each search the rest of the text.
    const missing = new Set<string>();
    for (const { 0: match, 1: escape, 2: bracket, index } of text.matchAll(
        /(\\?)\\([([])/g
    )) {
        if (index < from) continue;
        const closer = CLOSERS[bracket as keyof typeof CLOSERS];
        const start = index + match.length;
        const end = missing.has(closer) ? -1 : text.indexOf(closer, start);
        if (end === -1) {
            missing.add(closer);
            continue;
        }
        const value = text.slice(start, end).trim();
        if (!value) continue;
        plain += text.slice(from, index);
        from = end + closer.length;
        if (escape) {
            plain += text.slice(index + 1, from);
            continue;
        }
        if (plain) segments.push({ kind: 'text', value: plain });
        plain = '';
        segments.push({ kind: bracket === '(' ? 'inline' : 'display', value });
    }
    plain += text.slice(from);
    if (plain) segments.push({ kind: 'text', value: plain });
    return segments;
};

const COMMANDS: Record<string, string> = {
    alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε',
    varepsilon: 'ε', zeta: 'ζ', eta: 'η', theta: 'θ', vartheta: 'ϑ',
    iota: 'ι', kappa: 'κ', lambda: 'λ', mu: 'μ', nu: 'ν', xi: 'ξ', pi: 'π',
    rho: 'ρ', sigma: 'σ', tau: 'τ', upsilon: 'υ', phi: 'φ', varphi: 'φ',
    chi: 'χ', psi: 'ψ', omega: 'ω', Gamma: 'Γ', Delta: 'Δ', Theta: 'Θ',
    Lambda: 'Λ', Xi: 'Ξ', Pi: 'Π', Sigma: 'Σ', Upsilon: 'Υ', Phi: 'Φ',
    Psi: 'Ψ', Omega: 'Ω', infty: '∞', partial: '∂', nabla: '∇', hbar: 'ħ',
    ell: 'ℓ', emptyset: '∅', varnothing: '∅', prime: '′', circ: '∘',
    degree: '°', angle: '∠', forall: '∀', exists: '∃', neg: '¬', lnot: '¬',
    cdot: '·', ldots: '…', cdots: '…', dots: '…', vdots: '…', ddots: '…',
    sum: '∑', prod: '∏', int: '∫', iint: '∬', oint: '∮', langle: '⟨',
    rangle: '⟩', lbrace: '{', rbrace: '}', backslash: '\\', '|': '‖',
    '{': '{', '}': '}', '%': '%', $: '$', '&': '&', '#': '#', _: '_',
    ',': ' ', ';': ' ', ':': ' ', ' ': ' ', '!': '',
    quad: ' ', qquad: ' ', left: '', right: '', big: '', Big: '', bigg: '',
    Bigg: '', bigl: '', bigr: '', displaystyle: '', textstyle: '', limits: '',
    nolimits: '', mathrm: '', mathbf: '', mathit: '', mathsf: '', mathtt: '',
    mathcal: '', mathfrak: '', boldsymbol: '', bm: '', operatorname: '',
    overline: '', underline: '', bar: '', hat: '', vec: '', dot: '',
    tilde: '', widehat: '', overrightarrow: '',
};
const SPACED: Record<string, string> = {
    times: '×', div: '÷', pm: '±', mp: '∓', le: '≤', leq: '≤', ge: '≥',
    geq: '≥', ne: '≠', neq: '≠', approx: '≈', equiv: '≡', sim: '∼',
    cong: '≅', propto: '∝', ll: '≪', gg: '≫', lt: '<', gt: '>', in: '∈',
    notin: '∉', subset: '⊂', subseteq: '⊆', supset: '⊃', supseteq: '⊇',
    cup: '∪', cap: '∩', setminus: '∖', land: '∧', wedge: '∧', lor: '∨',
    vee: '∨', oplus: '⊕', otimes: '⊗', perp: '⊥', parallel: '∥', mid: '|',
    to: '→', rightarrow: '→', leftarrow: '←', leftrightarrow: '↔',
    Rightarrow: '⇒', Leftarrow: '⇐', Leftrightarrow: '⇔', implies: '⇒',
    iff: '⇔', mapsto: '↦', rightleftharpoons: '⇌', longrightarrow: '→',
};
const BLACKBOARD: Record<string, string> = {
    N: 'ℕ', Z: 'ℤ', Q: 'ℚ', R: 'ℝ', C: 'ℂ', P: 'ℙ', H: 'ℍ',
};
const has = (table: object, key: string) =>
    Object.prototype.hasOwnProperty.call(table, key);
const table = (from: string, to: string) => {
    const target = Array.from(to);
    return new Map(Array.from(from, (char, i) => [char, target[i] ?? '']));
};
const RAISED = table(
    '0123456789+-−=()abcdefghijklmnoprstuvwxyz∘°′*',
    '⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁻⁼⁽⁾ᵃᵇᶜᵈᵉᶠᵍʰⁱʲᵏˡᵐⁿᵒᵖʳˢᵗᵘᵛʷˣʸᶻ°°′*'
);
const LOWERED = table(
    '0123456789+-−=()aehijklmnoprstuvx',
    '₀₁₂₃₄₅₆₇₈₉₊₋₋₌₍₎ₐₑₕᵢⱼₖₗₘₙₒₚᵣₛₜᵤᵥₓ'
);

const script = (mark: '^' | '_', text: string): string => {
    const chars = Array.from(text.replace(/\s+/g, ''));
    const marks = mark === '^' ? RAISED : LOWERED;
    if (chars.every((char) => marks.has(char))) {
        return chars.map((char) => marks.get(char)).join('');
    }
    return chars.length > 1 ? `${mark}(${text})` : mark + text;
};

/** Brackets around what a fraction or root would otherwise lose hold of. */
const grouped = (text: string): string =>
    /^([\p{L}\d.,]+|\p{L}\p{M}*[^\s\p{L}\d(]*)$/u.test(text) ? text : `(${text})`;

const texToPlain = (tex: string): string => {
    // One token at a time: a command, an escaped character or a character.
    const tokens: string[] = tex.match(/\\[a-zA-Z]+\s*|\\[\s\S]|[\s\S]/gu) ?? [];
    let at = 0;

    const skipSpace = () => {
        while (tokens[at]?.trim() === '') at += 1;
    };
    /** The next argument: a `{…}` group or a single token. */
    const argument = (): string => {
        skipSpace();
        return one();
    };
    const until = (end: string): string => {
        const text = sequence(end);
        at += 1;
        return text.trim();
    };
    const sequence = (end?: string): string => {
        let text = '';
        while (at < tokens.length && tokens[at] !== end) {
            const isFraction = /^\\[dt]?frac\s*$/.test(tokens[at]!);
            const piece = one();
            text += isFraction ? besideNeighbours(text, piece) : piece;
        }
        return text;
    };
    /** Keeps `2 1/3` from reading `21/3`, and `(1/2)²` from `1/2²`. */
    const besideNeighbours = (before: string, fraction: string): string => {
        let next = at;
        while (tokens[next]?.trim() === '') next += 1;
        if (/^[\p{L}\d^_({]|^\\(?![,;:! ]|right|end|\\)/u.test(tokens[next] ?? '')) {
            const name = tokens[next]!.slice(1).trim();
            if (tokens[next]![0] !== '\\' || !has(SPACED, name)) {
                return (/\d$/.test(before) ? ' ' : '') + `(${fraction})`;
            }
        }
        if (/\d$/.test(before)) return ` ${fraction}`;
        return /[\p{L})\]}⁰-₎²³¹]$/u.test(before) ? `(${fraction})` : fraction;
    };
    const one = (): string => {
        const token = tokens[at];
        at += 1;
        if (token === undefined) return '';
        if (token === '{') return until('}');
        if (token === '}') return '';
        if (token === '^' || token === '_') return script(token, argument());
        if (token === '&' || token === '~') return ' ';
        if (token[0] !== '\\' || token.length === 1) return token;

        const name = token.length > 2 ? token.slice(1).trim() : token[1]!;
        switch (name) {
            case 'frac':
            case 'dfrac':
            case 'tfrac': {
                const top = grouped(argument());
                return `${top}/${grouped(argument())}`;
            }
            case 'binom':
                return `C(${argument()}, ${argument()})`;
            case 'sqrt': {
                skipSpace();
                let degree = '';
                if (tokens[at] === '[') {
                    at += 1;
                    degree = script('^', until(']'));
                }
                return `${degree}√${grouped(argument())}`;
            }
            case 'mathbb': {
                const text = argument();
                return BLACKBOARD[text] ?? text;
            }
            // Spaces count in these.
            case 'text':
            case 'textbf':
            case 'textit':
            case 'textrm':
            case 'mbox': {
                skipSpace();
                const close = tokens.indexOf('}', at);
                const end = close === -1 ? tokens.length : close;
                const text = tokens.slice(at + 1, end).join('');
                at = end + 1;
                return text;
            }
            case 'color':
            case 'textcolor':
                argument();
                return '';
            case 'begin': {
                const environment = argument();
                // The columns of a table, such as {cc|c}.
                if (/^(array|darray)$/.test(environment)) argument();
                return ' ';
            }
            case 'end':
                argument();
                return ' ';
            case '\\':
                // The space after a row, such as [2pt].
                if (tokens[at] === '[') until(']');
                return '; ';
        }
        if (has(SPACED, name)) return ` ${SPACED[name]} `;
        if (has(COMMANDS, name)) return COMMANDS[name]!;
        return ` ${name} `;
    };

    return sequence()
        .replace(/\s+/g, ' ')
        .replace(/ (?=[),;\]}])|(?<=[([{]) /g, '')
        .trim();
};

/**
 * Card text with its formulas written on one line, such as `(a + b)/2`. For
 * places that can't show math: text that gets cut short, menus, labels and
 * reading aloud.
 */
export const mathToPlain = (text: string): string =>
    splitMath(text)
        .map(({ kind, value }) => {
            if (kind === 'text') return value;
            try {
                return texToPlain(value);
            } catch {
                // Thousands of nested braces run out of stack.
                return value;
            }
        })
        .join('');
