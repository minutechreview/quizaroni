import katex from 'katex';
import 'katex/dist/katex.min.css';

/** KaTeX's HTML for a formula, or null when it isn't valid LaTeX. */
export const renderMath = (
    latex: string,
    displayMode: boolean
): string | null => {
    try {
        return katex.renderToString(latex, {
            displayMode,
            output: 'htmlAndMathml',
            throwOnError: true,
            strict: 'ignore',
            // Sets come from strangers: no links, images or styles, no
            // macros that expand forever and no giant boxes.
            trust: false,
            maxExpand: 100,
            maxSize: 10,
        });
    } catch {
        // Not only ParseError: deep nesting runs out of stack.
        return null;
    }
};
