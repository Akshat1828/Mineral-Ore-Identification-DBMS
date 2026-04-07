/*
Core file role:
- Purpose: Shared styled range input control.
- Behavior: Renders gradient-tracked slider used by numeric filter ranges.
- Cross references: src/app/page.tsx, src/components/DatasetPreviewModal.tsx.
*/

import React, { useCallback } from 'react';

interface StyledRangeProps {
    min: number;
    max: number;
    step: number;
    value: number;
    onChange: (value: number) => void;
    className?: string;
}

export default function StyledRange({ min, max, step, value, onChange, className = '' }: StyledRangeProps) {
    const percent = ((value - min) / (max - min)) * 100;

    const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        onChange(parseFloat(e.target.value));
    }, [onChange]);

    return (
        <input
            type="range"
            min={min}
            max={max}
            step={step}
            value={value}
            onChange={handleChange}
            className={`w-full cursor-pointer ${className}`}
            style={{
                background: `linear-gradient(to right, #8b5cf6 0%, #7c3aed ${percent}%, rgba(255,255,255,0.08) ${percent}%, rgba(255,255,255,0.08) 100%)`,
                borderRadius: '3px',
            }}
        />
    );
}
