import { useEffect, useRef, useState } from 'react';

/**
 * Tracks a value and returns properties to append a CSS class and data attribute
 * when the value changes, which can be cleaned up by a global interval.
 */
export function useHighlight<T>(value: T, durationMs: number = 5000) {
    const [highlightProps, setHighlightProps] = useState<{
        className?: string;
        'data-expires'?: string;
    }>({});

    const isFirstRender = useRef(true);

    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false;
            return;
        }

        // Value changed, set the highlight properties
        const expiresAt = new Date(Date.now() + durationMs).toISOString();
        setHighlightProps({
            className: 'changed',
            'data-expires': expiresAt,
        });
    }, [value, durationMs]);

    return highlightProps;
}
