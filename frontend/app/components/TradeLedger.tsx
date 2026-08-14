'use client';

import React, { useState, useMemo } from 'react';
import { Trash2, ShieldAlert, Filter, ListFilter, Send, ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';
import { Trade } from '../types';

interface TradeLedgerProps {
  tradeHistory: Trade[];
  onClear: () => void;
  onSendTelegramLedger?: (filteredTrades: Trade[]) => void;
}

type SortField =
  | 'id'
  | 'strategy'
  | 'symbol'
  | 'option_type'
  | 'quantity'
  | 'entry_price'
  | 'entry_time'
  | 'exit_price'
  | 'exit_time'
  | 'lot_value'
  | 'gain_pct'
  | 'pnl'
  | 'status'
  | 'mode'
  | 'exit_reason';

type SortOrder = 'asc' | 'desc';

const SELECT_STYLE: React.CSSProperties = {
  background: 'var(--sub-panel-bg)',
  border: '1px solid var(--border-glass)',
  borderRadius: '6px',
  color: 'var(--text-primary)',
  padding: '6px 12px',
  fontSize: '12px',
  outline: 'none',
  minWidth: '120px',
};

export default function TradeLedger({ tradeHistory, onClear, onSendTelegramLedger }: TradeLedgerProps) {
  const [strategyFilter, setStrategyFilter] = useState('ALL');
  const [symbolFilter, setSymbolFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [modeFilter, setModeFilter] = useState('ALL');
  const [sortKey, setSortKey] = useState<SortField>('id');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');

  // Resolve unique filter options dynamically from data
  const uniqueStrategies = useMemo(() => {
    const names = new Set<string>();
    tradeHistory.forEach((t) => {
      if (t.strategy_name) names.add(t.strategy_name);
      else if (t.strategy_id) names.add(t.strategy_id);
    });
    return Array.from(names);
  }, [tradeHistory]);

  const uniqueSymbols = useMemo(() => {
    const symbols = new Set<string>();
    tradeHistory.forEach((t) => symbols.add(t.symbol));
    return Array.from(symbols);
  }, [tradeHistory]);

  // Filter logic
  const filteredTrades = useMemo(() => {
    return tradeHistory.filter((t) => {
      const name = t.strategy_name || t.strategy_id;
      if (strategyFilter !== 'ALL' && name !== strategyFilter) return false;
      if (symbolFilter !== 'ALL' && t.symbol !== symbolFilter) return false;
      if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
      if (modeFilter !== 'ALL' && t.mode !== modeFilter) return false;
      return true;
    });
  }, [tradeHistory, strategyFilter, symbolFilter, statusFilter, modeFilter]);

  // Sorting logic
  const sortedTrades = useMemo(() => {
    const list = [...filteredTrades];
    return list.sort((a, b) => {
      let valA: any;
      let valB: any;

      switch (sortKey) {
        case 'id':
          valA = a.id ?? 0;
          valB = b.id ?? 0;
          break;
        case 'strategy':
          valA = (a.strategy_name || a.strategy_id || '').toLowerCase();
          valB = (b.strategy_name || b.strategy_id || '').toLowerCase();
          break;
        case 'symbol':
          valA = (a.symbol || '').toLowerCase();
          valB = (b.symbol || '').toLowerCase();
          break;
        case 'option_type':
          valA = (a.option_type || 'EQUITY').toLowerCase();
          valB = (b.option_type || 'EQUITY').toLowerCase();
          break;
        case 'quantity':
          valA = a.quantity ?? 0;
          valB = b.quantity ?? 0;
          break;
        case 'entry_price':
          valA = a.entry_price ?? 0;
          valB = b.entry_price ?? 0;
          break;
        case 'entry_time':
          valA = a.entry_time ? new Date(a.entry_time).getTime() : 0;
          valB = b.entry_time ? new Date(b.entry_time).getTime() : 0;
          break;
        case 'exit_price':
          valA = a.exit_price ?? (sortOrder === 'asc' ? Infinity : -Infinity);
          valB = b.exit_price ?? (sortOrder === 'asc' ? Infinity : -Infinity);
          break;
        case 'exit_time':
          valA = a.exit_time ? new Date(a.exit_time).getTime() : 0;
          valB = b.exit_time ? new Date(b.exit_time).getTime() : 0;
          break;
        case 'lot_value':
          valA = (a.quantity ?? 0) * (a.entry_price ?? 0);
          valB = (b.quantity ?? 0) * (b.entry_price ?? 0);
          break;
        case 'gain_pct': {
          const lotA = (a.quantity ?? 0) * (a.entry_price ?? 0);
          valA = lotA > 0 && a.pnl != null ? (a.pnl / lotA) * 100 : (sortOrder === 'asc' ? Infinity : -Infinity);
          const lotB = (b.quantity ?? 0) * (b.entry_price ?? 0);
          valB = lotB > 0 && b.pnl != null ? (b.pnl / lotB) * 100 : (sortOrder === 'asc' ? Infinity : -Infinity);
          break;
        }
        case 'pnl':
          valA = a.pnl ?? (sortOrder === 'asc' ? Infinity : -Infinity);
          valB = b.pnl ?? (sortOrder === 'asc' ? Infinity : -Infinity);
          break;
        case 'status':
          valA = (a.status || '').toLowerCase();
          valB = (b.status || '').toLowerCase();
          break;
        case 'mode':
          valA = (a.mode || '').toLowerCase();
          valB = (b.mode || '').toLowerCase();
          break;
        case 'exit_reason':
          valA = (a.exit_reason || '').toLowerCase();
          valB = (b.exit_reason || '').toLowerCase();
          break;
        default:
          valA = a.id ?? 0;
          valB = b.id ?? 0;
      }

      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
  }, [filteredTrades, sortKey, sortOrder]);

  const handleSort = (field: SortField) => {
    if (sortKey === field) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(field);
      const defaultDescFields: SortField[] = ['id', 'quantity', 'entry_price', 'entry_time', 'exit_price', 'exit_time', 'lot_value', 'gain_pct', 'pnl'];
      setSortOrder(defaultDescFields.includes(field) ? 'desc' : 'asc');
    }
  };

  const renderSortHeader = (label: string, field: SortField, align: 'left' | 'center' | 'right' = 'center') => {
    const isActive = sortKey === field;
    return (
      <th
        onClick={() => handleSort(field)}
        style={{
          cursor: 'pointer',
          userSelect: 'none',
          textAlign: align,
          padding: '12px 10px',
          color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
          background: isActive ? 'rgba(139, 92, 246, 0.08)' : 'transparent',
          transition: 'all 0.15s ease',
          whiteSpace: 'nowrap',
        }}
        title={`Sort by ${label} (${isActive && sortOrder === 'asc' ? 'descending' : 'ascending'})`}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            justifyContent: align === 'left' ? 'flex-start' : align === 'right' ? 'flex-end' : 'center',
          }}
        >
          <span style={{ fontWeight: isActive ? 700 : 500 }}>{label}</span>
          {isActive ? (
            sortOrder === 'asc' ? (
              <ArrowUp size={13} style={{ color: '#8B5CF6', strokeWidth: 2.5 }} />
            ) : (
              <ArrowDown size={13} style={{ color: '#8B5CF6', strokeWidth: 2.5 }} />
            )
          ) : (
            <ArrowUpDown size={12} style={{ opacity: 0.35 }} />
          )}
        </div>
      </th>
    );
  };

  const fmtTime = (t?: string) => {
    if (!t) return '--';
    try {
      const d = new Date(t);
      return d.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
      });
    } catch {
      return t;
    }
  };

  return (
    <div className="glass-panel responsive-container animate-slide-in" style={{ padding: '24px' }}>
      
      {/* Header Row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h2 style={{ fontSize: '18px', fontWeight: 700 }}>
              Trade Ledger ({filteredTrades.length} {filteredTrades.length === 1 ? 'trade' : 'trades'})
            </h2>
            {tradeHistory.length > 0 && (
              <span
                style={{
                  padding: '2px 8px',
                  fontSize: '11px',
                  fontWeight: 600,
                  borderRadius: '12px',
                  background: 'rgba(139, 92, 246, 0.15)',
                  color: '#A78BFA',
                  border: '1px solid rgba(139, 92, 246, 0.3)',
                }}
              >
                {filteredTrades.length} / {tradeHistory.length}
              </span>
            )}
          </div>
          <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
            Lists closed and active options/equity positions • Click column headers to sort
          </p>
        </div>

        <div style={{ display: 'flex', gap: '12px' }}>
          {onSendTelegramLedger && tradeHistory.length > 0 && (
            <button
              onClick={() => onSendTelegramLedger(sortedTrades)}
              className="btn-glass"
              style={{
                padding: '8px 16px',
                color: '#10B981',
                border: '1px solid rgba(16, 185, 129, 0.2)',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '13px',
              }}
            >
              <Send size={14} /> Send to Telegram
            </button>
          )}

          <button
            onClick={onClear}
            className="btn-glass"
            style={{
              padding: '8px 16px',
              color: 'var(--accent-red)',
              border: '1px solid rgba(244, 63, 94, 0.2)',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '13px',
            }}
          >
            <Trash2 size={14} /> Clear Ledger Records
          </button>
        </div>
      </div>

      {/* Sleek Filter Bar */}
      {tradeHistory.length > 0 && (
        <div
          style={{
            display: 'flex',
            gap: '12px',
            alignItems: 'center',
            marginBottom: '20px',
            padding: '12px 16px',
            background: 'var(--card-bg)',
            border: '1px solid var(--border-glass)',
            borderRadius: '8px',
            flexWrap: 'wrap',
          }}
        >
          <span style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600 }}>
            <ListFilter size={14} style={{ color: '#8B5CF6' }} /> Filter Ledger:
          </span>

          {/* Strategy filter */}
          <select value={strategyFilter} onChange={(e) => setStrategyFilter(e.target.value)} style={SELECT_STYLE}>
            <option value="ALL">All Strategies</option>
            {uniqueStrategies.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>

          {/* Symbol filter */}
          <select value={symbolFilter} onChange={(e) => setSymbolFilter(e.target.value)} style={SELECT_STYLE}>
            <option value="ALL">All Symbols</option>
            {uniqueSymbols.map((sym) => (
              <option key={sym} value={sym}>
                {sym}
              </option>
            ))}
          </select>

          {/* Status filter */}
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={SELECT_STYLE}>
            <option value="ALL">All Statuses</option>
            <option value="OPEN">OPEN</option>
            <option value="CLOSED">CLOSED</option>
          </select>

          {/* Mode filter */}
          <select value={modeFilter} onChange={(e) => setModeFilter(e.target.value)} style={SELECT_STYLE}>
            <option value="ALL">All Modes</option>
            <option value="PAPER">PAPER (Sandbox)</option>
            <option value="LIVE">LIVE (Kite)</option>
          </select>
        </div>
      )}

      {tradeHistory.length === 0 ? (
        <div style={{ padding: '60px 0', textAlign: 'center', color: 'var(--text-muted)' }}>
          <ShieldAlert size={48} style={{ margin: '0 auto 16px auto', display: 'block', opacity: 0.3 }} />
          <p style={{ fontSize: '14px' }}>No completed trade records found in the database ledger.</p>
        </div>
      ) : filteredTrades.length === 0 ? (
        <div style={{ padding: '40px 0', textAlign: 'center', color: 'var(--text-muted)', border: '1px dashed var(--border-glass)', borderRadius: '8px' }}>
          <Filter size={32} style={{ margin: '0 auto 12px auto', display: 'block', opacity: 0.3 }} />
          <p style={{ fontSize: '13px' }}>No trade ledger rows match the selected filters.</p>
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table className="options-table" style={{ fontSize: '12px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-glass)' }}>
                {renderSortHeader('ID', 'id', 'center')}
                {renderSortHeader('Strategy / Instance', 'strategy', 'left')}
                {renderSortHeader('Symbol', 'symbol', 'left')}
                {renderSortHeader('Option Type', 'option_type', 'center')}
                {renderSortHeader('Qty', 'quantity', 'center')}
                {renderSortHeader('Entry Price', 'entry_price', 'center')}
                {renderSortHeader('Entry Time', 'entry_time', 'center')}
                {renderSortHeader('Exit Price', 'exit_price', 'center')}
                {renderSortHeader('Exit Time', 'exit_time', 'center')}
                {renderSortHeader('Lot Value (₹)', 'lot_value', 'center')}
                {renderSortHeader('Gain (%)', 'gain_pct', 'center')}
                {renderSortHeader('P&L (₹)', 'pnl', 'center')}
                {renderSortHeader('Status', 'status', 'center')}
                {renderSortHeader('Execution', 'mode', 'center')}
                {renderSortHeader('Exit Reason', 'exit_reason', 'center')}
                <th style={{ padding: '12px 10px', color: 'var(--text-secondary)', fontWeight: 500 }}>Report</th>
              </tr>
            </thead>
            <tbody>
              {sortedTrades.map((trade) => {
                const isGain = (trade.pnl || 0) >= 0;
                return (
                  <tr key={trade.id} style={{ borderBottom: '1px solid var(--border-glass-subtle)' }}>
                    <td>#{trade.id}</td>
                    <td style={{ fontWeight: 600, textAlign: 'left' }}>{trade.strategy_name || trade.strategy_id}</td>
                    <td style={{ fontWeight: 700, fontFamily: 'monospace', textAlign: 'left' }}>{trade.symbol}</td>
                    <td>{trade.option_type || 'EQUITY'}</td>
                    <td>{trade.quantity}</td>
                    <td>₹{trade.entry_price.toFixed(2)}</td>
                    <td style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>{fmtTime(trade.entry_time)}</td>
                    <td>{trade.exit_price ? `₹${trade.exit_price.toFixed(2)}` : '--'}</td>
                    <td style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>{fmtTime(trade.exit_time)}</td>
                    <td style={{ fontWeight: 600 }}>₹{(trade.quantity * trade.entry_price).toFixed(2)}</td>
                    <td style={{ fontWeight: 700 }} className={isGain ? 'glow-green' : 'glow-red'}>
                      {trade.pnl ? `${((trade.pnl / (trade.quantity * trade.entry_price)) * 100).toFixed(2)}%` : '--'}
                    </td>
                    <td style={{ fontWeight: 700 }} className={isGain ? 'glow-green' : 'glow-red'}>
                      {trade.pnl ? `₹${trade.pnl.toFixed(2)}` : '--'}
                    </td>
                    <td>
                      <span
                        style={{
                          padding: '2px 6px',
                          borderRadius: '4px',
                          fontSize: '10px',
                          fontWeight: 600,
                          background: trade.status === 'OPEN' ? 'rgba(245, 158, 11, 0.15)' : 'var(--glass-bg-medium)',
                          color: trade.status === 'OPEN' ? 'var(--accent-yellow)' : 'var(--text-secondary)',
                        }}
                      >
                        {trade.status}
                      </span>
                    </td>
                    <td>
                      <span
                        style={{
                          fontSize: '10px',
                          color: trade.mode === 'LIVE' ? 'var(--accent-green)' : '#8B5CF6',
                          fontWeight: 600,
                        }}
                      >
                        {trade.mode}
                      </span>
                    </td>
                    <td>
                      <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
                        {trade.exit_reason || '--'}
                      </span>
                    </td>
                    <td>
                      {onSendTelegramLedger && (
                        <button
                          onClick={() => onSendTelegramLedger([trade])}
                          className="btn-glass"
                          title="Send individual trade report to Telegram"
                          style={{
                            padding: '4px 8px',
                            color: '#10B981',
                            border: '1px solid rgba(16, 185, 129, 0.2)',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            margin: '0 auto',
                          }}
                        >
                          <Send size={12} />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

