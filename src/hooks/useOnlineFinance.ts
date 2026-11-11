import { useState, useEffect, useCallback } from 'react';
import { useAppState } from '../contexts/AppStateContext';
import { DEFAULT_ONLINE_FINANCE_SETTINGS } from '../types/appState';
import { FinancialData, fetchOnlineFinancialData } from '../utils/onlineFinance';

export type { FinancialData };

const CACHE_KEY = 'jws_online_finance_cache_v1';

function loadCachedOnlineData(): FinancialData | null {
    try {
        const raw = localStorage.getItem(CACHE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.balance === 'number') {
            return parsed as FinancialData;
        }
    } catch {
        // ignore cache read error
    }
    return null;
}

function saveCachedOnlineData(data: FinancialData): void {
    try {
        localStorage.setItem(CACHE_KEY, JSON.stringify(data));
    } catch {
        // ignore cache write error
    }
}

export const useOnlineFinance = () => {
    const { settings } = useAppState();
    const { onlineFinance, jumat } = settings;
    const [data, setData] = useState<FinancialData | null>(() => loadCachedOnlineData());
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isLocal, setIsLocal] = useState(false);

    const fetchLocalData = useCallback((): FinancialData => {
        const keu = jumat.keuangan;
        const selectedDate = keu.selectedDate || new Date().toISOString().split('T')[0];
        const selected = keu.records[selectedDate] || { pemasukan: 0, pengeluaran: 0, entries: [] };

        return {
            balance: (keu.saldoAwal || 0) + (selected.pemasukan - selected.pengeluaran),
            income: selected.pemasukan,
            expense: selected.pengeluaran,
            lastUpdated: selectedDate,
            recentTransactions: (selected.entries || []).map(e => ({
                date: selectedDate,
                description: e.description,
                amount: e.amount,
                type: e.type
            })).slice(-5).reverse()
        };
    }, [jumat.keuangan]);

    const fetchData = useCallback(async () => {
        const targetUrl = (onlineFinance?.url || '').trim() || DEFAULT_ONLINE_FINANCE_SETTINGS.url;

        if (onlineFinance?.enabled === false && !onlineFinance?.url) {
            const cached = loadCachedOnlineData();
            setData(cached || fetchLocalData());
            setIsLocal(!cached);
            setError(null);
            return;
        }

        if (!loadCachedOnlineData()) {
            setLoading(true);
        }

        try {
            const onlineData = await fetchOnlineFinancialData(targetUrl);
            saveCachedOnlineData(onlineData);
            setData(onlineData);
            setIsLocal(false);
            setError(null);
        } catch (err: any) {
            console.error('Online Finance Error, checking cache/local fallback:', err);
            const cached = loadCachedOnlineData();
            if (cached) {
                setData(cached);
                setIsLocal(false);
            } else {
                setData(fetchLocalData());
                setIsLocal(true);
            }
            setError(err?.message || 'Gagal memuat data keuangan online');
        } finally {
            setLoading(false);
        }
    }, [onlineFinance?.enabled, onlineFinance?.url, fetchLocalData]);

    useEffect(() => {
        fetchData();

        const refreshMinutes = onlineFinance?.refreshInterval > 0 ? onlineFinance.refreshInterval : 15;
        // If currently in fallback/offline mode or errored, retry every 15 seconds until online sync succeeds
        const intervalMs = (isLocal || error) ? 15 * 1000 : refreshMinutes * 60 * 1000;
        const interval = setInterval(fetchData, intervalMs);

        const handleOnline = () => {
            fetchData();
        };
        window.addEventListener('online', handleOnline);

        return () => {
            clearInterval(interval);
            window.removeEventListener('online', handleOnline);
        };
    }, [fetchData, onlineFinance?.refreshInterval, isLocal, error]);

    return { data, loading, error, isLocal, refetch: fetchData };
};
