// Read-only local UI fixture. Never connects to OKX, Telegram or a database.
// node tests/mock-api.mjs
// PUBLIC_API_BASE=http://127.0.0.1:5190 npm run dev -- --host 127.0.0.1 --port 5191 --strictPort
import { createServer } from 'node:http';

const user = {id: 123, telegram_id: 123, name: 'ДЕМО — тестовые данные', Status: false, settings: {
    TradingSettings: {okx_api_key: '', okx_api_secret: '', okx_passphrase: '', leverage: 3, max_open_positions: 4, max_long_positions: 2, max_short_positions: 2, position_pct: 1, risk_pct: 1, stop_pct: 3, take_profit_rr: 2, confirm_timeout: '30s', cooldown_per_symbol: '10m'},
    TrailingConfig: {be_trigger_r: 1, be_offset_r: .1, lock_trigger_r: 1.5, lock_offset_r: .5, time_stop_bars: 16, time_stop_min_current_r: .2, early_time_stop_bars: 8, early_time_stop_min_mfe_r: .3, partial_enabled: true, partial_trigger_r: 1, partial_close_frac: .5},
    FeatureFlags: {near_tp_protect_enabled: false, simulate_before_entry: false, deal_chart_enabled: false, auto_recommend_enabled: false, pro_mode: false}
}};
let state = 'ready';
let statsUnavailable = false;
const delays = {};
const requests = {};
const stats = {...Object.fromEntries(['total_r','avg_r','median_r','avg_duration_sec','avg_mfe_r','avg_mae_r','tp_count','sl_count','break_even_count','lock_profit_count','partial_exit_count','time_stop_early_count','time_stop_stale_count','manual_close_count','recovery_close_count','force_close_count','unknown_close_count','partial_trades','best_trade_r','worst_trade_r'].map(key => [key, 0])),total_trades:1205,closed_trades:1205,open_trades:0,total_pnl:-51.93,avg_pnl:-.0431,wins:617,losses:582,breakeven_trades:6,win_rate:51.2,profit_factor:.9};
const started = new Date().toISOString();
createServer((req, res) => {
    res.setHeader('Access-Control-Allow-Origin', 'http://127.0.0.1:5191');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Tg-Init-Data');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-store');
    if (req.method === 'OPTIONS') {res.writeHead(204); res.end(); return;}
    const url = new URL(req.url, 'http://127.0.0.1:5190');
    const now = new Date().toISOString();
    if (url.pathname === '/__test/requests') {res.end(JSON.stringify(requests)); return;}
    if (url.pathname === '/__test/delay' && req.method === 'POST') {
        delays[url.searchParams.get('path')] = Number(url.searchParams.get('ms')) || 0;
        res.end('{}'); return;
    }
    requests[url.pathname] = (requests[url.pathname] ?? 0) + 1;
    if (url.pathname === '/__test/state' && req.method === 'POST') {
        state = url.searchParams.get('value') ?? 'ready';
        res.end('{}'); return;
    }
    if (url.pathname === '/__test/stats' && req.method === 'POST') {statsUnavailable = url.searchParams.get('value') === 'error'; res.end('{}'); return;}
    if (url.pathname === '/api/stats' && statsUnavailable) {res.writeHead(503);res.end(JSON.stringify({error:'Статистика временно недоступна'}));return;}
    if (url.pathname === '/api/dev/session') {res.end(JSON.stringify({token: 'local-fixture-not-a-real-token'})); return;}
    if (req.method !== 'GET') {res.writeHead(409); res.end(JSON.stringify({error: 'Демо: изменение настроек и торговые действия отключены'})); return;}
    const fixtures = {
        '/api/me': {tg_user_id: 123, username: 'local_demo', is_admin: true},
        '/api/settings': {setting: user, connection:{configured:true}},
        '/api/service/status': {state, checked_at: now, started_at: started, version: 'demo-fixture', warmup_done: state !== 'preparing', progress: state === 'preparing' ? 42 : 100, instruments: 77, market_updated_at: state === 'degraded' ? started : now, market_fresh: state !== 'degraded', database_ok: true, events: [{state:'preparing', at: started}, {state:'ready', at: now}]},
        '/api/status': {bot_running: false, account: {TotalEquity: 58.23, AvailableBalance: 58.23, FrozenBalance: 0, UnrealizedPnL: 0, RealizedPnL: 0, UpdatedAt: now}, open_trades: [], last_signal: {symbol: 'ETH-USDT-SWAP', side: 'buy', price: 2500, created_at: now}},
        '/api/open_trades': {trades: []}, '/api/trades': {trades: []}, '/api/positions': {positions: []}, '/api/stats': {stats},
        '/api/strategy/runtime': {runtime: {}, warmup_done: true}, '/api/strategy/rejects': {total: 0, top: [], from: started, to: now}, '/api/strategy/tune/mode': {mode: 2},
        '/api/strategy/execution': {scope:'current_process',counts:{signals_received:12,account_candidates:12,position_limit:8,order_attempts:4,order_error:1,opened:3}}
    };
    if (!(url.pathname in fixtures)) {res.writeHead(404); res.end('{}'); return;}
    if (url.pathname === '/api/service/status') {
        fixtures[url.pathname].constraints = {strategy:'donchian_v3_smart',ltf:'15m',htf:'1h',max_risk_pct:.2,max_open_positions:3,allow_shorts:false};
        fixtures[url.pathname].instruments = 2;
        fixtures[url.pathname].universe = {total_limit:40,retained_streams:3,dynamic_requested:0,core_count:0,selected_count:2,fresh_count:state === 'degraded' ? 1 : 2,symbols:['BTC-USDT-SWAP','ETH-USDT-SWAP']};
        fixtures[url.pathname].journal_persistent = true;
    }
    const body = JSON.stringify(fixtures[url.pathname]);
    const delay = delays[url.pathname] ?? 0;
    if (delay > 0) {
        const timer = setTimeout(() => res.end(body), delay);
        res.on('close', () => clearTimeout(timer));
    } else res.end(body);
}).listen(5190, '127.0.0.1', () => console.log('Read-only fixture API: http://127.0.0.1:5190 — no real trading'));
