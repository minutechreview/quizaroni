import { describe, expect, it } from 'vite-plus/test';
import { mathToPlain, splitMath } from '@quizaroni/shared-types';

const text = (value: string) => ({ kind: 'text', value });
const inline = (value: string) => ({ kind: 'inline', value });
const display = (value: string) => ({ kind: 'display', value });

describe('splitMath', () => {
    it.each([
        ['', []],
        ['plain', [text('plain')]],
        ['a \\(x^2\\) b', [text('a '), inline('x^2'), text(' b')]],
        ['\\[ \\frac{1}{2} \\]', [display('\\frac{1}{2}')]],
        ['\\(a\\)\\(b\\)', [inline('a'), inline('b')]],
        // A matrix row ends in a backslash of its own.
        ['\\[a \\\\[2pt] b\\]', [display('a \\\\[2pt] b')]],
        ['\\(a\nb\\)', [inline('a\nb')]],
    ])('splits %j', (value, expected) => {
        expect(splitMath(value)).toEqual(expected);
    });

    it.each([
        'costs $5, sells for $10',
        'f(x) and [1]',
        '\\d+\\(',
        'open \\(x and never closed',
        'wrong pair \\(x\\]',
        '\\(\\) and \\[  \\]',
        '\\\\(',
    ])('leaves %j alone', (value) => {
        expect(splitMath(value)).toEqual([text(value)]);
    });

    it('shows an escaped formula as typed', () => {
        expect(splitMath('type \\\\(x\\) for \\(x\\)')).toEqual([
            text('type \\(x\\) for '),
            inline('x'),
        ]);
    });

    it('copes with many unclosed delimiters', () => {
        const value = '\\('.repeat(200_000);
        const start = performance.now();
        expect(splitMath(value)).toEqual([text(value)]);
        expect(performance.now() - start).toBeLessThan(1000);
    });
});

describe('mathToPlain', () => {
    it.each([
        ['no math (at all)', 'no math (at all)'],
        ['\\(x^2 + y_1\\)', 'x² + y₁'],
        ['\\(\\frac{a+b}{2}\\)', '(a+b)/2'],
        ['\\(\\frac12\\)', '1/2'],
        ['\\(2\\frac{1}{3}\\)', '2 1/3'],
        ['\\(\\frac{1}{2}^2\\)', '(1/2)²'],
        ['\\(\\frac{1}{2}x + x\\frac{a}{b}\\)', '(1/2)x + x(a/b)'],
        ['\\(\\frac{1}{2} \\le \\frac{\\frac{a}{b}}{c}\\)', '1/2 ≤ (a/b)/c'],
        ['\\[\\begin{array}{cc}1&2\\\\[2pt]3&4\\end{array}\\]', '1 2; 3 4'],
        ['\\(\\color{red}{x}\\)', 'x'],
        ['\\(\\sqrt{x+1} \\le \\sqrt[3]{8}\\)', '√(x+1) ≤ ³√8'],
        ['\\(e^{-x/2}\\)', 'e^(-x/2)'],
        ['\\(90^\\circ\\)', '90°'],
        ['\\(\\sin\\theta \\in \\mathbb{R}\\)', 'sin θ ∈ ℝ'],
        ['\\(\\left(a, b\\right)\\)', '(a, b)'],
        ['\\(x \\text{ if } y > 0\\)', 'x if y > 0'],
        ['\\[\\begin{cases} 1 & a \\\\ 0 & b \\end{cases}\\]', '1 a; 0 b'],
        ['\\(\\constructor{x}\\)', 'constructor x'],
        ['\\(\\frac{\\)', '()/()'],
    ])('writes %j on one line', (value, expected) => {
        expect(mathToPlain(value)).toBe(expected);
    });

    it('survives very deep nesting', () => {
        const value = '{'.repeat(100_000);
        expect(() => mathToPlain(`\\(${value}\\)`)).not.toThrow();
    });
});
