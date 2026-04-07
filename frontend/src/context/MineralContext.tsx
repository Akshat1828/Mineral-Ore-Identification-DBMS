/*
Core file role:
- Purpose: Global mineral dataset cache provider.
- Behavior: Performs paginated Supabase fetch once, then exposes allMinerals/loading/error to the app.
- Cross references: src/lib/supabase.ts, src/hooks/useMineralSearch.ts, src/app/layout.tsx.
*/

'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Mineral } from '@/types/mineral';

interface MineralContextProps {
    allMinerals: Mineral[];
    loading: boolean;
    error: string | null;
}

const MineralContext = createContext<MineralContextProps | undefined>(undefined);

export function MineralProvider({ children }: { children: React.ReactNode }) {
    const [allMinerals, setAllMinerals] = useState<Mineral[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        async function fetchEntireDataset() {
            try {
                setLoading(true);
                // Supabase REST limits to 1000 by default, so we must paginate internally once to build the cache
                let allData: any[] = [];
                let from = 0;
                let to = 999;
                let hasMore = true;

                while (hasMore) {
                    const { data, error } = await supabase
                        .from('minerals')
                        .select('*')
                        .range(from, to)
                        .order('name', { ascending: true });

                    if (error) {
                        throw error;
                    }

                    if (data && data.length > 0) {
                        allData = [...allData, ...data];
                        from += 1000;
                        to += 1000;
                    } else {
                        hasMore = false;
                    }
                }

                setAllMinerals(allData as Mineral[]);
            } catch (err: any) {
                console.error("Failed to cache mineral dataset:", err);
                setError(err.message || 'Failed to load dataset');
            } finally {
                setLoading(false);
            }
        }

        fetchEntireDataset();
    }, []);

    return (
        <MineralContext.Provider value={{ allMinerals, loading, error }}>
            {children}
        </MineralContext.Provider>
    );
}

export function useMineralCache() {
    const context = useContext(MineralContext);
    if (context === undefined) {
        throw new Error('useMineralCache must be used within a MineralProvider');
    }
    return context;
}
