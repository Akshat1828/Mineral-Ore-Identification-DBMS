/*
Core file role:
- Purpose: Generic debounce utility for high-frequency UI inputs.
- Behavior: Delays updates until user input stabilizes.
- Cross references: src/hooks/useMineralSearch.ts, src/app/page.tsx.
*/

import { useState, useEffect } from 'react';

export function useDebounce<T>(value: T, delay: number): T {
    const [debouncedValue, setDebouncedValue] = useState<T>(value);

    useEffect(() => {
        const handler = setTimeout(() => {
            setDebouncedValue(value);
        }, delay);

        return () => {
            clearTimeout(handler);
        };
    }, [value, delay]);

    return debouncedValue;
}
