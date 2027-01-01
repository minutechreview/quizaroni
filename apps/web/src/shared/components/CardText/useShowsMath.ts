import { useMemo } from 'react';
import { splitMath } from '@quizaroni/shared-types';
import { useMathRenderer } from './useMathRenderer';

/**
 * Whether the text has a formula that CardText shows as math. Until KaTeX has
 * loaded, or if it can't, any formula counts.
 */
export const useShowsMath = (text: string): boolean => {
    const formulas = useMemo(
        () => splitMath(text).filter(({ kind }) => kind !== 'text'),
        [text]
    );
    const render = useMathRenderer(formulas.length > 0);
    return useMemo(
        () =>
            formulas.some(
                ({ kind, value }) =>
                    !render || render(value, kind === 'display') !== null
            ),
        [formulas, render]
    );
};
