import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { splitMath } from '@quizaroni/shared-types';
import { useMathRenderer } from './useMathRenderer';

/** A formula on its own line. One that is too wide scrolls by itself. */
const DisplayMath = ({ html }: { html: string }) => {
    const { t } = useTranslation();
    const ref = useRef<HTMLSpanElement>(null);
    const [overflows, setOverflows] = useState(false);

    useEffect(() => {
        const box = ref.current;
        if (!box || typeof ResizeObserver === 'undefined') return;
        const measure = () => setOverflows(box.scrollWidth > box.clientWidth);
        // The formula as well: it grows when its fonts arrive.
        const observer = new ResizeObserver(measure);
        observer.observe(box);
        if (box.firstElementChild) observer.observe(box.firstElementChild);
        return () => observer.disconnect();
    }, [html]);

    useEffect(() => {
        const box = ref.current;
        if (!box || !overflows) return;
        // Scrolling the formula must not swipe the flashcard around it, or go
        // to another card. Native listeners, because the card has those too.
        let downAt = 0;
        const keepSwipe = (event: PointerEvent) => {
            downAt = event.clientX;
            event.stopPropagation();
        };
        // A tap still flips the card. The click that ends a drag doesn't.
        const keepDrag = (event: MouseEvent) => {
            if (event.detail && Math.abs(event.clientX - downAt) > 5) {
                event.stopPropagation();
            }
        };
        const keepArrows = (event: KeyboardEvent) => {
            if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
                event.stopPropagation();
            }
        };
        box.addEventListener('pointerdown', keepSwipe);
        box.addEventListener('click', keepDrag);
        box.addEventListener('keydown', keepArrows);
        return () => {
            box.removeEventListener('pointerdown', keepSwipe);
            box.removeEventListener('click', keepDrag);
            box.removeEventListener('keydown', keepArrows);
        };
    }, [overflows]);

    return (
        // The track may shrink to nothing, so a wide formula scrolls instead
        // of stretching the card, whatever layout the card uses.
        <span
            dir="ltr"
            style={{
                display: 'grid',
                gridTemplateColumns: 'minmax(0, max-content)',
                justifyContent: 'center',
            }}
        >
            <span
                ref={ref}
                style={{ overflowX: 'auto', overflowY: 'hidden' }}
                {...(overflows && {
                    tabIndex: 0,
                    role: 'group',
                    'aria-label': t('cardText.wideFormula'),
                })}
                dangerouslySetInnerHTML={{ __html: html }}
            />
        </span>
    );
};

/** One side of a card, with `\(…\)` and `\[…\]` shown as math. */
const CardText = ({ text }: { text: string | undefined }) => {
    // Cards are only loosely validated, so the text may be missing.
    const segments = useMemo(() => splitMath(text ?? ''), [text]);
    const hasMath = segments.some(({ kind }) => kind !== 'text');
    const render = useMathRenderer(hasMath);
    const shown = useMemo(
        () =>
            segments.map(({ kind, value }) => {
                if (kind === 'text') return { kind, value, html: null };
                const isDisplay = kind === 'display';
                return {
                    kind,
                    // As typed, until KaTeX is ready or if it can't read it.
                    value: isDisplay ? `\\[${value}\\]` : `\\(${value}\\)`,
                    html: render?.(value, isDisplay) ?? null,
                };
            }),
        [segments, render]
    );

    if (!shown.some(({ html }) => html !== null)) {
        return <>{shown.map(({ value }) => value)}</>;
    }
    return (
        // Sets come from strangers, and LaTeX can shift text and boxes any
        // distance, so nothing may paint outside the card's own text. The
        // padding leaves room for tall symbols.
        <span
            style={{
                display: 'block',
                contain: 'paint',
                padding: '0.25em',
                margin: '-0.25em',
            }}
        >
            {shown.map(({ kind, value, html }, index) => {
                if (html === null) return value;
                return kind === 'display' ? (
                    <DisplayMath key={index} html={html} />
                ) : (
                    <span
                        key={index}
                        dir="ltr"
                        dangerouslySetInnerHTML={{ __html: html }}
                    />
                );
            })}
        </span>
    );
};

export default CardText;
