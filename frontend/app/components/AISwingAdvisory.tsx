import React, { useState, useEffect } from 'react';
import { 
  Brain, TrendingUp, TrendingDown, Activity, 
  Search, Filter, Play, Send, CheckCircle, 
  AlertTriangle, Crosshair, BarChart2, Zap 
} from 'lucide-react';
import { API_BASE } from '../config';
import { AISwingRecommendation } from '../types';

export default function AISwingAdvisory({ onDeploy }: { onDeploy?: (symbol: string) => void }) {
  const [loading, setLoading] = useState(false);
  const [recommendations, setRecommendations] = useState<AISwingRecommendation[]>([]);
  const [searchSymbol, setSearchSymbol] = useState('');
  const [selectedSector, setSelectedSector] = useState('');
  const [selectedStock, setSelectedStock] = useState<AISwingRecommendation | null>(null);

  const fetchRecommendations = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/ai-advisory/scan?sector=${selectedSector}`);
      if (res.ok) {
        const data = await res.json();
        setRecommendations(data.recommendations || []);
      }
    } catch (e) {
      console.error('Failed to fetch AI recommendations', e);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async () => {
    if (!searchSymbol.trim()) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/ai-advisory/stock/${searchSymbol.toUpperCase()}`);
      if (res.ok) {
        const data = await res.json();
        setSelectedStock(data);
      } else {
        alert('Could not analyze symbol');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecommendations();
  }, [selectedSector]);

  const deployStrategy = async (rec: AISwingRecommendation) => {
    try {
      const res = await fetch(`${API_BASE}/api/ai-advisory/deploy`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          symbol: rec.symbol,
          paper_trade: true
        })
      });
      if (res.ok) {
        alert(`Successfully deployed AI Swing strategy for ${rec.symbol}`);
        if (onDeploy) onDeploy(rec.symbol);
      } else {
        alert('Failed to deploy strategy');
      }
    } catch (e) {
      console.error(e);
      alert('Error deploying strategy');
    }
  };

  const sendToTelegram = async (rec: AISwingRecommendation) => {
    try {
      const res = await fetch(`${API_BASE}/api/ai-advisory/telegram-broadcast`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ symbol: rec.symbol })
      });
      if (res.ok) {
        alert('Telegram broadcast sent!');
      } else {
        alert('Failed to send broadcast');
      }
    } catch (e) {
      console.error(e);
    }
  };

  const getVerdictColor = (verdict: string) => {
    if (verdict.includes('STRONG BUY')) return 'var(--accent-green)';
    if (verdict.includes('BUY')) return 'var(--accent-green)';
    if (verdict.includes('PUT')) return 'var(--accent-red)';
    return 'var(--text-secondary)';
  };

  return (
    <div className="animate-slide-in" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h2 style={{ display: 'flex', alignItems: 'center', gap: '10px', margin: 0 }}>
              <Brain className="glow-green" size={28} />
              AI Swing Options Advisory
            </h2>
            <p style={{ color: 'var(--text-muted)', margin: '4px 0 0 0' }}>Multi-factor intelligence engine analyzing daily trends, momentum, and live news catalysts.</p>
          </div>
          <div style={{ display: 'flex', gap: '12px' }}>
            <select 
              className="input-glass"
              value={selectedSector}
              onChange={(e) => setSelectedSector(e.target.value)}
            >
              <option value="">All Sectors</option>
              <option value="IT">IT</option>
              <option value="FINANCIAL">Financials</option>
              <option value="AUTO">Auto</option>
              <option value="ENERGY">Energy</option>
            </select>
            <div style={{ display: 'flex', alignItems: 'center', background: 'var(--input-bg)', border: '1px solid var(--border-glass)', borderRadius: '8px', padding: '0 10px' }}>
              <Search size={16} color="var(--text-muted)" />
              <input 
                type="text" 
                placeholder="Search Symbol..."
                style={{ background: 'transparent', border: 'none', color: 'var(--text-primary)', padding: '10px', outline: 'none' }}
                value={searchSymbol}
                onChange={(e) => setSearchSymbol(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              />
            </div>
            <button className="btn-primary" style={{ padding: '0 16px' }} onClick={handleSearch} disabled={loading}>
              {loading ? 'Scanning...' : 'Analyze'}
            </button>
          </div>
        </div>
      </div>

      {selectedStock && (
        <div className="glass-panel" style={{ padding: '24px', border: '1px solid var(--accent-green)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px' }}>
            <div>
              <h3 style={{ fontSize: '24px', margin: 0 }}>{selectedStock.symbol} Deep Dive Analysis</h3>
              <span style={{ 
                background: 'rgba(16, 185, 129, 0.1)', 
                color: 'var(--accent-green)', 
                padding: '4px 12px', 
                borderRadius: '20px', 
                fontSize: '14px',
                fontWeight: 'bold',
                display: 'inline-block',
                marginTop: '10px'
              }}>
                {selectedStock.verdict} (Confidence: {selectedStock.confidence_score}%)
              </span>
            </div>
            <button className="btn-glass" style={{ padding: '6px 12px' }} onClick={() => setSelectedStock(null)}>Close</button>
          </div>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
            <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <h4 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}><Activity size={18}/> Technical Profile</h4>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Trend</span>
                <span style={{ fontWeight: 'bold' }}>{selectedStock.technical_analysis.trend}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>RSI (14)</span>
                <span style={{ fontWeight: 'bold' }}>{selectedStock.technical_analysis.rsi.toFixed(2)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>MACD</span>
                <span style={{ fontWeight: 'bold' }}>{selectedStock.technical_analysis.macd_signal}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Bollinger Bands</span>
                <span style={{ fontWeight: 'bold' }}>{selectedStock.technical_analysis.bollinger_status}</span>
              </div>
            </div>

            {selectedStock.option_recommendation && (
              <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '16px', background: 'rgba(99, 102, 241, 0.05)', borderColor: 'rgba(99, 102, 241, 0.3)' }}>
                <h4 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}><Crosshair size={18}/> Recommended Trade</h4>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Contract</span>
                  <span style={{ fontWeight: 'bold', color: 'var(--accent-green)' }}>{selectedStock.option_recommendation.strike} {selectedStock.option_recommendation.option_type} ({selectedStock.option_recommendation.expiry})</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Est. Premium</span>
                  <span style={{ fontWeight: 'bold' }}>₹{selectedStock.option_recommendation.estimated_premium}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Targets</span>
                  <span style={{ fontWeight: 'bold' }}>T1: {selectedStock.option_recommendation.target_1} | T2: {selectedStock.option_recommendation.target_2}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Stop Loss</span>
                  <span style={{ fontWeight: 'bold', color: 'var(--accent-red)' }}>{selectedStock.option_recommendation.stop_loss}</span>
                </div>
              </div>
            )}
          </div>
          
          <div className="glass-card" style={{ marginTop: '20px' }}>
            <h4 style={{ margin: '0 0 10px 0' }}>AI Thesis</h4>
            <p style={{ color: 'var(--text-secondary)', lineHeight: '1.6' }}>{selectedStock.thesis}</p>
          </div>

          <div style={{ display: 'flex', gap: '12px', marginTop: '20px', justifyContent: 'flex-end' }}>
            <button className="btn-glass" style={{ padding: '8px 16px', display: 'flex', alignItems: 'center', gap: '8px' }} onClick={() => sendToTelegram(selectedStock)}>
              <Send size={16} /> Broadcast
            </button>
            <button className="btn-primary" style={{ padding: '8px 24px', display: 'flex', alignItems: 'center', gap: '8px' }} onClick={() => deployStrategy(selectedStock)}>
              <Zap size={16} /> Deploy Strategy
            </button>
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '20px' }}>
        {loading && !selectedStock && (
          <div style={{ padding: '40px', textAlign: 'center', gridColumn: '1 / -1', color: 'var(--text-muted)' }}>
            <Activity className="pulse-slow glow-green" size={32} style={{ margin: '0 auto 10px auto' }} />
            <p>Scanning high-liquidity F&O universe...</p>
          </div>
        )}
        
        {!loading && recommendations.map((rec) => (
          <div key={rec.symbol} className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: '20px' }}>{rec.symbol}</h3>
              <span style={{ 
                background: 'var(--sub-panel-bg)', 
                padding: '4px 8px', 
                borderRadius: '8px',
                fontSize: '12px',
                fontWeight: 'bold',
                color: getVerdictColor(rec.verdict)
              }}>
                {rec.confidence_score}% CONFIDENCE
              </span>
            </div>
            
            <div style={{ display: 'flex', gap: '8px' }}>
              <span style={{ padding: '4px 10px', borderRadius: '12px', fontSize: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-glass)' }}>
                {rec.verdict}
              </span>
              <span style={{ padding: '4px 10px', borderRadius: '12px', fontSize: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-glass)' }}>
                Sentiment: {rec.news_sentiment > 0 ? '+' : ''}{rec.news_sentiment.toFixed(2)}
              </span>
            </div>
            
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px', margin: 0, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
              {rec.thesis}
            </p>

            <div style={{ borderTop: '1px solid var(--border-glass)', paddingTop: '16px', display: 'flex', justifyContent: 'space-between' }}>
              <button className="btn-glass" style={{ padding: '6px 12px', fontSize: '14px' }} onClick={() => setSelectedStock(rec)}>
                Deep Dive
              </button>
              <button className="btn-primary" style={{ padding: '6px 16px', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '6px' }} onClick={() => deployStrategy(rec)}>
                <Play size={14} /> Deploy
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
