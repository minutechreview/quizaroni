import { useEffect, useSyncExternalStore } from 'react';

type Renderer = (typeof import('./renderMath'))['renderMath'];

// Shared by every card, so a set full of formulas loads KaTeX once.
let renderer: Renderer | null = null;
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
};

const load = () => {
    loading ??= import('./renderMath')
        .then((module) => {
            renderer = module.renderMath;
            listeners.forEach((listener) => listener());
        })
        .catch(() => {
            // Offline, say. The next card with math tries again.
            loading = null;
        });
    return loading;
};

/** Null until KaTeX and its styles have loaded, which `wanted` starts. */
export const useMathRenderer = (wanted: boolean): Renderer | null => {
    const current = useSyncExternalStore(subscribe, () => renderer);
    useEffect(() => {
        if (wanted && !renderer) void load();
    }, [wanted]);
    return current;
};
