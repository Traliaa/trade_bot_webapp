import { api } from './client';
export type ServiceStatus = {
    journal_persistent?: boolean;
    constraints?: {strategy: string; ltf: string; htf: string; max_risk_pct: number; max_open_positions: number; allow_shorts: boolean};
    universe?: {total_limit?: number; refresh_at?: string; refresh_error?: string; retained_streams?: number; dynamic_requested: number; core_count: number; selected_count: number; fresh_count: number; symbols: string[]};
    state: 'preparing' | 'ready' | 'degraded';
    checked_at: string;
    started_at: string;
    version: string;
    warmup_done: boolean;
    progress: number;
    instruments: number;
    market_updated_at: string | null;
    market_fresh: boolean;
    database_ok: boolean;
    events: {state: string; at: string}[];
};
export const getServiceStatus = () => api<ServiceStatus>('/api/service/status', {signal: AbortSignal.timeout(6000)});
