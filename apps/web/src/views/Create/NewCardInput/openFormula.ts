/** Whether the text stops inside a formula: `\(` or `\[` without its end. */
export const endsInsideFormula = (text: string): boolean => {
    let open: { closer: string; isEscaped: boolean } | undefined;
    for (const { 1: escape, 2: bracket } of text.matchAll(
        /(\\?)\\([()[\]])/g
    )) {
        if (open) {
            if (bracket === open.closer) open = undefined;
        } else if (bracket === '(' || bracket === '[') {
            open = {
                closer: bracket === '(' ? ')' : ']',
                isEscaped: escape !== '',
            };
        }
    }
    return open !== undefined && !open.isEscaped;
};

/** Whether an equation added here would end up inside another, or around it. */
export const touchesFormula = (
    text: string,
    start: number,
    end: number
): boolean =>
    /\\[()[\]]/.test(text.slice(start, end)) ||
    (endsInsideFormula(text.slice(0, start)) &&
        /\\[)\]]/.test(text.slice(end)));
