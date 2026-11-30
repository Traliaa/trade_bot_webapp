import { writable } from 'svelte/store';
import { trade, type ExchangePositionSnapshot, type StatusResponse } from '$lib/api/tradeApi';
import { mapTradeRecordsToUiTrades } from '$lib/mappers/trades';
import { mapTradeStatsToUi } from '$lib/mappers/tradeStats';
import type { UiTrade } from '$lib/types/trade';
import type { UiTradeStats } from '$lib/types/tradeStats';
import {mapAccountSnapshot} from "$lib/mappers/history";
import type {UiAccountSnapshot} from "$lib/types/ui";

type Section = 'status' | 'trades' | 'stats';
type LoadState = 'idle' | 'loading' | 'ready' | 'error';

export type HistoryState = {
    lastSignal: StatusResponse['last_signal'];
    loading: boolean;
    error: string | null;
    loadState: Record<Section, LoadState>;
    errors: Record<Section, string | null>;

    botRunning: boolean;
    account: UiAccountSnapshot | null;

    openTrades: UiTrade[];
    exchangePositions: ExchangePositionSnapshot | null;
    trades: UiTrade[];
    stats: UiTradeStats | null;

    lastUpdatedAt: string | null;
};

const initialState: HistoryState = {
    lastSignal: null,
    loading: false,
    error: null,
    loadState: { status: 'idle', trades: 'idle', stats: 'idle' },
    errors: { status: null, trades: null, stats: null },

    botRunning: false,
    account: null,

    openTrades: [],
    exchangePositions: null,
    trades: [],
    stats: null,

    lastUpdatedAt: null
};

function createHistoryStore() {
    const { subscribe, update, set } = writable<HistoryState>(initialState);
    let requestVersion = 0;
    let inFlight: Promise<void> | null = null;

    return {
        subscribe,

        reset: () => {
            requestVersion += 1;
            inFlight = null;
            set(initialState);
        },

        loadAll: (limit = 20, { fresh = false }: { fresh?: boolean } = {}) => {
            // Initial load, polling and manual refresh share the same batch.
            // A completed mutation invalidates pre-mutation responses instead.
            if (inFlight && !fresh) return inFlight;
            const version = ++requestVersion;
            update((state) => ({
                ...state,
                loading: true,
                error: null,
                loadState: { status: 'loading', trades: 'loading', stats: 'loading' },
                errors: { status: null, trades: null, stats: null }
            }));
            function publish(section: Section, patch: Partial<HistoryState>, error: string | null = null) {
                if (version !== requestVersion) return;
                update(state => {
                    const errors = { ...state.errors, [section]: error };
                    const loadState = { ...state.loadState, [section]: error ? 'error' as const : 'ready' as const };
                    return { ...state, ...patch, errors, loadState,
                        loading: Object.values(loadState).includes('loading'),
                        error: Object.values(errors).filter(Boolean).join('; ') || null,
                        lastUpdatedAt: error ? state.lastUpdatedAt : new Date().toISOString() };
                });
            }
            function load<T>(section: Section, request: () => Promise<T>, map: (value: T) => Partial<HistoryState>) {
                return Promise.resolve().then(request).then(value => publish(section, map(value))).catch(cause => {
                    const labels = { status: 'Аккаунт', trades: 'История сделок', stats: 'Статистика' };
                    const message = cause instanceof Error ? cause.message : 'Не удалось загрузить данные';
                    const cleared = section === 'stats' ? { stats: null } : section === 'status'
                        ? { account: null, openTrades: [], exchangePositions: null, lastSignal: null } : { trades: [] };
                    publish(section, cleared, `${labels[section]}: ${message}`);
                });
            }
            inFlight = Promise.all([
                load('status', () => trade.status(), status => ({
                    botRunning: status.bot_running,
                    lastSignal: status.last_signal ?? null,
                    account: mapAccountSnapshot(status.account),
                    openTrades: mapTradeRecordsToUiTrades(status.open_trades ?? []),
                    exchangePositions: status.exchange_positions ?? null
                })),
                load('trades', () => trade.getRecentTrades(limit), result => ({ trades: mapTradeRecordsToUiTrades(result.trades ?? []) })),
                load('stats', () => trade.tradeStats(), result => ({ stats: result.stats ? mapTradeStatsToUi(result.stats) : null }))
            ]).then(() => undefined).finally(() => {
                if (version === requestVersion) inFlight = null;
            });
            return inFlight;
        }
    };
}

export const historyStore = createHistoryStore();
