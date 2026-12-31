// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import CardText from './CardText';

vi.mock('react-i18next', () => ({
    useTranslation: () => ({ t: (key: string) => key }),
}));

const show = (text: string) => render(<CardText text={text} />).container;
/** After KaTeX has loaded. */
const showMath = async (text: string) => {
    const container = show(text);
    await waitFor(() =>
        expect(container.querySelector('.katex')).not.toBeNull()
    );
    return container;
};

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

describe('CardText', () => {
    it('shows the source until KaTeX has loaded, then the formula', async () => {
        const container = show('half: \\(\\frac{1}{2}\\)!');
        expect(container.innerHTML).toBe('half: \\(\\frac{1}{2}\\)!');
        await waitFor(() =>
            expect(container.querySelector('mfrac')).not.toBeNull()
        );
        expect(container.querySelector('[dir="ltr"]')).not.toBeNull();
        expect(container.textContent).toMatch(/^half: .*!$/);
    });

    it.each(['costs $5, sells for $10', '<b>f(x)</b>', ''])(
        'adds nothing around %j',
        (text) => {
            const container = show(text);
            expect(container.childElementCount).toBe(0);
            expect(container.textContent).toBe(text);
        }
    );

    it('shows LaTeX that is wrong as typed', async () => {
        const text = '\\(\\frac{1}\\) and \\(\\nope\\) and \\(x\\)';
        const container = await showMath(text);
        expect(container.textContent).toContain('\\(\\frac{1}\\)');
        expect(container.textContent).toContain('\\(\\nope\\)');
        expect(container.querySelectorAll('.katex')).toHaveLength(1);
    });

    it('lets no link, image, attribute or markup through', async () => {
        const container = await showMath(
            [
                '\\(\\href{javascript:alert(1)}{x}\\)',
                '\\(\\includegraphics{https://example.com/a.png}\\)',
                '\\(\\htmlStyle{position:fixed}{x}\\)',
                '\\(\\text{<img src=x onerror=alert(1)>}\\)',
            ].join(' ')
        );
        expect(
            container.querySelector('a, img, [onerror], [style*="position"]')
        ).toBeNull();
    });

    it('keeps a formula from painting over the page', async () => {
        const container = await showMath(
            '\\(\\kern-30em\\raisebox{20em}{\\colorbox{white}{Sign in}}\\)'
        );
        const box = container.firstElementChild as HTMLElement;
        expect(box.style.contain).toBe('paint');
        expect(box.contains(container.querySelector('.katex'))).toBe(true);
    });

    it('survives a formula that never ends', async () => {
        const container = await showMath(
            '\\(\\def\\a{\\a\\a}\\a\\) then \\(x\\)'
        );
        expect(container.querySelectorAll('.katex')).toHaveLength(1);
    });

    it('scrolls a wide formula without telling the card', async () => {
        vi.stubGlobal(
            'ResizeObserver',
            class {
                constructor(private readonly run: () => void) {}
                observe() {
                    this.run();
                }
                disconnect() {}
            }
        );
        vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockReturnValue(900);
        const onCard = vi.fn();
        const container = await showMath('\\[a + b\\]');
        const box = await waitFor(() => {
            const found = container.querySelector('[role="group"]');
            expect(found).not.toBeNull();
            return found!;
        });
        expect(box.getAttribute('tabindex')).toBe('0');
        expect(box.getAttribute('aria-label')).toBe('cardText.wideFormula');
        container.addEventListener('pointerdown', onCard);
        container.addEventListener('keydown', onCard);
        fireEvent.pointerDown(box);
        fireEvent.keyDown(box, { key: 'ArrowRight' });
        expect(onCard).not.toHaveBeenCalled();
        fireEvent.keyDown(box, { key: ' ' });
        expect(onCard).toHaveBeenCalledOnce();

        const onClick = vi.fn();
        container.addEventListener('click', onClick);
        fireEvent.pointerDown(box, { clientX: 100 });
        fireEvent.click(box, { clientX: 20, detail: 1 });
        expect(onClick).not.toHaveBeenCalled();
        fireEvent.click(box, { clientX: 100, detail: 1 });
        expect(onClick).toHaveBeenCalledOnce();
        vi.restoreAllMocks();
    });
});
