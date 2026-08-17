export interface IndicatorCondition {
  indicator: string;
  period?: number;
  offset?: number;
  comparison: string;
  target: string;
  value?: number;
  target_indicator?: string;
  target_period?: number;
  target_offset?: number;
}

export type StrategyType = 'custom' | 'orb_breakout';

export interface TimeframeConfig {
  opening_candle_tf: string;
  pre_1030_tf: string;
  post_1030_tf: string;
}

export interface PremiumFilter {
  premium_min: number;
  premium_max: number;
  shift_to_otm_if_exceeded: boolean;
}

export interface ORBConfig {
  strategy_type: 'orb_breakout';
  symbols: string[];
  timeframes: TimeframeConfig;
  opening_range: { candle_time: string };
  option_selection: PremiumFilter & { strike_selection: string };
  risk: { target_pct: number; stop_loss_pct: number };
  action: {
    instrument_type: string;
    quantity: number;
    expiry_type: string;
    paper_trade: boolean;
  };
  timeline: {
    start_time: string;
    end_time: string;
    days_of_week: number[];
  };
}

export interface Strategy {
  id: string;
  name: string;
  description?: string;
  strategy_type?: string;
  active: boolean;
  paper_trade: boolean;
  config_json: string;
  created_at: string;
}

export interface StrategyInstance {
  id: number;
  template_id: string;
  template_name: string;
  strategy_type: string;
  name: string;
  symbol: string;
  instrument_type: string;
  config: any;
  active: boolean;
  paper_trade: boolean;
  created_at?: string;
}

export interface Trade {
  id: number;
  strategy_id: string;
  instance_id?: number;
  strategy_name?: string;
  symbol: string;
  option_type?: string;
  strike_price?: number;
  expiry?: string;
  quantity: number;
  entry_price: number;
  exit_price?: number;
  entry_time: string;
  exit_time?: string;
  status: string;
  mode: string;
  pnl?: number;
  exit_reason?: string;
}

export interface OptionContract {
  price: number;
  delta: number;
  theta: number;
  vega: number;
}

export interface OptionChainItem {
  strike: number;
  ce: OptionContract;
  pe: OptionContract;
}

export interface AITechnicalAnalysis {
  trend: string;
  rsi: number;
  macd_signal: string;
  adx: number;
  bollinger_status: string;
  support_level: number;
  resistance_level: number;
}

export interface AINewsItem {
  title: string;
  link: string;
  sentiment: string; // "bullish", "bearish", "neutral"
  published_at: string;
}

export interface AISwingRecommendation {
  symbol: string;
  verdict: 'STRONG BUY CALL' | 'BUY CALL' | 'NEUTRAL' | 'BUY PUT' | 'STRONG BUY PUT';
  confidence_score: number; // 0-100
  thesis: string;
  catalysts: string[];
  invalidation_level: number;
  technical_analysis: AITechnicalAnalysis;
  news_sentiment: number; // -1 to 1
  recent_news: AINewsItem[];
  option_recommendation?: {
    instrument_type: string;
    strike: number;
    expiry: string;
    option_type: 'CE' | 'PE';
    estimated_premium: number;
    delta: number;
    target_1: number;
    target_2: number;
    stop_loss: number;
    lot_size: number;
    required_capital: number;
  };
}

export interface AISwingConfig {
  strategy_type: 'ai_swing_options';
  symbols: string[];
  option_recommendation: any;
  risk: any;
  action: any;
}
