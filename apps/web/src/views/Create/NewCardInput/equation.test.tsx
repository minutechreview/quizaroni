// @vitest-environment jsdom
import { afterEach, beforeAll, expect, it, vi } from 'vite-plus/test';
import {
    cleanup,
    fireEvent,
    render,
    screen,
    waitFor,
} from '@testing-library/react';
import { useState } from 'react';
import MathPreview from './MathPreview';
import { useInsertEquation } from './useInsertEquation';

vi.mock('react-i18next', () => ({
    useTranslation: () => ({ t: (k: string) => k }),
}));

// The first load is slow, and shouldn't count against a test's time limit.
beforeAll(() => import('components/CardText/renderMath'), 30_000);
afterEach(cleanup);

const Field = ({ initial }: { initial: string }) => {
    const [value, setValue] = useState(initial);
    const { fieldRef, insert, onFocus } = useInsertEquation(value, setValue);
    return (
        <>
            <textarea
                ref={fieldRef}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                onFocus={onFocus}
            />
            <button onClick={insert}>insert</button>
            <MathPreview text={value} color={undefined} />
        </>
    );
};
const field = () => screen.getByRole<HTMLTextAreaElement>('textbox');
const insert = () => fireEvent.click(screen.getByText('insert'));

it('adds an equation at the end of a field not visited yet', () => {
    render(<Field initial="Area: " />);
    field().setSelectionRange(0, 0);
    insert();
    expect(field().value).toBe('Area: \\(\\)');
    expect(field().selectionStart).toBe('Area: \\('.length);
    expect(document.activeElement).toBe(field());
});

it('puts the selected text inside', () => {
    render(<Field initial="so x^2 grows" />);
    field().focus();
    field().setSelectionRange(3, 6);
    insert();
    expect(field().value).toBe('so \\(x^2\\) grows');
    expect(field().selectionStart).toBe('so \\(x^2'.length);
});

it.each([
    ['inside a formula', 4, 4],
    ['around a formula', 0, 7],
])('adds nothing %s', (_, start, end) => {
    render(<Field initial={'\\(x+\\) y'} />);
    field().focus();
    field().setSelectionRange(start, end);
    insert();
    expect(field().value).toBe('\\(x+\\) y');
});

it('says when a formula has no end, but not when it is escaped', async () => {
    render(<Field initial={'\\(a\\) and \\(b'} />);
    await screen.findByText('create.mathMistake');
    cleanup();
    render(<Field initial={'Type \\\\( to start'} />);
    expect(screen.queryByText('create.mathMistake')).toBeNull();
});

it('takes a card without a side', () => {
    render(<MathPreview text={undefined} color={undefined} />);
    expect(screen.queryByText('create.mathPreview')).toBeNull();
});

it('previews math, and says when a formula has a mistake', async () => {
    const { container } = render(<Field initial="plain" />);
    expect(screen.queryByText('create.mathPreview')).toBeNull();
    fireEvent.change(field(), { target: { value: '\\(x^2\\)' } });
    await waitFor(() =>
        expect(container.querySelector('.katex')).not.toBeNull()
    );
    expect(screen.queryByText('create.mathMistake')).toBeNull();
    fireEvent.change(field(), { target: { value: '\\(\\frac{1}\\)' } });
    await screen.findByText('create.mathMistake');
});
