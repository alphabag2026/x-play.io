import { useState, useEffect, useRef, useCallback } from "react";
import { ChevronUp, ChevronDown, ArrowLeft, Menu, ExternalLink, Volume2, VolumeX, Clock, MapPin, Pause, Play } from "lucide-react";

const PLANET_IMAGES = [
  { src: "https://d2xsxph8kpxj0f.cloudfront.net/310519663373200888/PXokMdspU6JqhQBBpgZpDu/planet-earth-KH8rFvH6ZT2gknTCRzc4gu.webp", name: "Matrix" },
  { src: "https://d2xsxph8kpxj0f.cloudfront.net/310519663373200888/PXokMdspU6JqhQBBpgZpDu/planet-purple-WZpNMmT9WjGeqQvsPyKH9r.webp", name: "Sprint" },
  { src: "https://d2xsxph8kpxj0f.cloudfront.net/310519663373200888/PXokMdspU6JqhQBBpgZpDu/planet-gold-BtgZ3piikaZLPXJ7ifmmmo.webp", name: "Quantum" },
  { src: "https://d2xsxph8kpxj0f.cloudfront.net/310519663373200888/PXokMdspU6JqhQBBpgZpDu/planet-red-GXaxYxxpJq9jg9Jtqs5vbh.webp", name: "Fusion" },
  { src: "https://d2xsxph8kpxj0f.cloudfront.net/310519663373200888/PXokMdspU6JqhQBBpgZpDu/planet-green-YcDQ5EKaiyPesqZLgdPr7y.webp", name: "Nova" },
];

// Generate BSC-style transaction hash (0x prefix + 64 hex chars)
function randomBscHash(): string {
  const chars = "0123456789abcdef";
  let h = "0x";
  for (let i = 0; i < 64; i++) h += chars[Math.floor(Math.random() * 16)];
  return h;
}

function maskHash(h: string): string {
  if (h.startsWith("0x")) {
    return h.slice(0, 14) + "****" + h.slice(-12);
  }
  return h.slice(0, 12) + "****" + h.slice(-12);
}

// DEX/Protocol names for BSC
const PROTOCOLS = ["PancakeSwap", "BiSwap", "DODO", "Venus", "Alpaca Finance", "BakerySwap"];
const TOKENS = ["BNB", "CAKE", "XVS", "BAKE", "ALPACA", "DODO", "TWT", "BTCB"];
const TOKEN_PAIRS = TOKENS.map(t => {
  const other = TOKENS.filter(x => x !== t)[Math.floor(Math.random() * (TOKENS.length - 1))];
  return { sell: t, buy: other };
});

interface LogLine {
  id: number;
  text: string;
  type: "info" | "status" | "trade" | "separator";
  color?: string;
}

interface TradeResult {
  id: number;
  netProfit: number;
  fees: number;
  grossProfit: number;
  execSize: number;
  roi: number;
  txHash1: string;
  txHash2: string;
  sellToken: string;
  buyToken: string;
  sellPrice: number;
  buyPrice: number;
  fromProtocol: string;
  toProtocol: string;
  operationId: string;
  timestamp: string;
}

interface BotTradingTerminalProps {
  botName: string;
  onClose: () => void;
}

export default function BotTradingTerminal({ botName, onClose }: BotTradingTerminalProps) {
  const [selectedPlanet, setSelectedPlanet] = useState(0);
  const [logs, setLogs] = useState<LogLine[]>([]);
  const [trades, setTrades] = useState<TradeResult[]>([]);
  const [expandedTrade, setExpandedTrade] = useState<number | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const logEndRef = useRef<HTMLDivElement>(null);
  const logIdRef = useRef(0);
  const tradeIdRef = useRef(0);

  const addLog = useCallback((text: string, type: LogLine["type"] = "info", color?: string) => {
    logIdRef.current++;
    setLogs(prev => [...prev.slice(-80), { id: logIdRef.current, text, type, color }]);
  }, []);

  const generateTrade = useCallback(() => {
    if (isPaused) return null;
    tradeIdRef.current++;
    const pair = TOKEN_PAIRS[Math.floor(Math.random() * TOKEN_PAIRS.length)];
    const fromProto = PROTOCOLS[Math.floor(Math.random() * PROTOCOLS.length)];
    let toProto = PROTOCOLS[Math.floor(Math.random() * PROTOCOLS.length)];
    while (toProto === fromProto) toProto = PROTOCOLS[Math.floor(Math.random() * PROTOCOLS.length)];

    const grossProfit = +(Math.random() * 3 + 0.05).toFixed(4);
    const fees = +(Math.random() * 0.005 + 0.0001).toFixed(7);
    const netProfit = +(grossProfit - fees).toFixed(4);
    const execSize = +(Math.random() * 2 + 0.1).toFixed(10);
    const roi = +(Math.random() * 25 + 0.5).toFixed(4);
    const sellPrice = +(Math.random() * 2 + 0.01).toFixed(4);
    const buyPrice = +(sellPrice * (1 - Math.random() * 0.15)).toFixed(4);

    const now = new Date();
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const ts = `${monthNames[now.getMonth()]}-${String(now.getDate()).padStart(2, "0")}-${now.getFullYear()} ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}:${String(now.getSeconds()).padStart(2, "0")}.${String(now.getMilliseconds()).padStart(2, "0").slice(0, 2)} PM +UTC`;

    const trade: TradeResult = {
      id: tradeIdRef.current,
      netProfit, fees, grossProfit, execSize, roi,
      txHash1: randomBscHash(),
      txHash2: randomBscHash(),
      sellToken: pair.sell, buyToken: pair.buy,
      sellPrice, buyPrice,
      fromProtocol: fromProto, toProtocol: toProto,
      operationId: `${Math.floor(Math.random() * 9000000 + 1000000)}-${Math.floor(Math.random() * 9000000 + 1000000)}-${Math.floor(Math.random() * 9000000 + 1000000)}-${Math.floor(Math.random() * 9)}`,
      timestamp: ts,
    };

    setTrades(prev => [trade, ...prev].slice(0, 20));

    // Add trade logs
    addLog("", "separator");
    addLog(`[INFO] ${ts}`, "info");
    addLog(`[INFO] to ${toProto} (Sell ${pair.sell} - ${pair.buy}@${sellPrice})`, "info");
    addLog(`[INFO] from ${fromProto} (Buy ${pair.buy} - ${pair.sell}@${buyPrice})`, "info");
    addLog(`[INFO] Operation ID: ${trade.operationId}`, "info");
    addLog(`[INFO] ${ts}`, "info");

    return trade;
  }, [addLog, isPaused]);

  // Boot sequence
  useEffect(() => {
    const walletId = Math.floor(Math.random() * 9e15 + 1e15).toString();
    const capitalPool = `$${(Math.random() * 80000000 + 10000000).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`;

    const bootSequence = [
      { delay: 300, text: `[INFO] ${new Date().toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })} ${new Date().toLocaleTimeString("en-US")} +UTC ----Startup bot`, type: "info" as const },
      { delay: 800, text: "[INFO] Loading configuration from X Play config.json", type: "info" as const },
      { delay: 1400, text: "[INFO] Connecting to X Play Arbitrage Bot AI config", type: "info" as const },
      { delay: 2200, text: "[STATUS] Connected, reading last 5 min data", type: "status" as const, color: "#22c55e" },
      { delay: 3000, text: `[INFO] Wallet loaded: ${walletId}`, type: "info" as const, color: "#eab308" },
      { delay: 3800, text: "[INFO] AI Capital Allocation in Progress", type: "info" as const },
      { delay: 4500, text: `[INFO] AI Capital pool ${capitalPool}`, type: "info" as const, color: "#22c55e" },
      { delay: 5200, text: "[INFO] Waiting and starting work---", type: "info" as const },
    ];

    bootSequence.forEach(({ delay, text, type, color }) => {
      setTimeout(() => addLog(text, type, color), delay);
    });

    setTimeout(() => setIsInitialized(true), 5500);

    return () => {};
  }, [addLog]);

  // Generate trades periodically
  useEffect(() => {
    if (!isInitialized || isPaused) return;

    // First trade quickly
    const firstTimer = setTimeout(() => generateTrade(), 1000);

    // Then every 4-8 seconds
    const interval = setInterval(() => {
      generateTrade();
    }, Math.random() * 4000 + 4000);

    return () => {
      clearTimeout(firstTimer);
      clearInterval(interval);
    };
  }, [isInitialized, isPaused, generateTrade]);

  // Auto-scroll logs
  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [logs]);

  const latestTrade = trades[0];

  return (
    <div className="fixed inset-0 z-[100] bg-[#060410] flex flex-col">
      {/* Scanline overlay */}
      <div className="fixed inset-0 pointer-events-none z-[101] opacity-[0.03]" style={{
        backgroundImage: "repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,255,0,0.1) 2px, rgba(0,255,0,0.1) 4px)",
      }} />

      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800/60 bg-[#0a0818]/95 backdrop-blur-md relative z-10">
        <button onClick={onClose} className="p-2 rounded-xl hover:bg-white/10 transition-all duration-200 active:scale-90">
          <ArrowLeft className="w-5 h-5 text-gray-400" />
        </button>
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
          <h1 className="text-white font-bold text-base tracking-wide" style={{ fontFamily: "'Orbitron', sans-serif" }}>
            {botName.replace(/ Bot$/i, '')} Bot
          </h1>
        </div>
        <button className="p-2 rounded-xl hover:bg-white/10 transition-all duration-200">
          <Menu className="w-5 h-5 text-gray-400" />
        </button>
      </div>

      {/* Planet Selector */}
      <div className="flex items-center gap-4 px-4 py-4 overflow-x-auto scrollbar-hide bg-gradient-to-b from-[#0a0818] to-transparent">
        {PLANET_IMAGES.map((planet, i) => (
          <button
            key={i}
            onClick={() => setSelectedPlanet(i)}
            className={`relative flex-shrink-0 transition-all duration-500 ${
              selectedPlanet === i
                ? "w-16 h-16 scale-110"
                : "w-12 h-12 opacity-50 hover:opacity-80 hover:scale-105"
            }`}
          >
            {/* Selection ring */}
            {selectedPlanet === i && (
              <div className="absolute inset-[-4px] rounded-full border-2 border-cyan-400/70 animate-spin-slow" style={{ animationDuration: '8s' }} />
            )}
            {/* Glow effect */}
            {selectedPlanet === i && (
              <div className="absolute inset-[-8px] rounded-full bg-cyan-400/10 animate-pulse" />
            )}
            <img
              src={planet.src}
              alt={planet.name}
              className="w-full h-full object-contain drop-shadow-lg"
              style={{ animation: selectedPlanet === i ? 'spin-slow 20s linear infinite' : 'spin-slow 30s linear infinite' }}
            />
            {selectedPlanet === i && (
              <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 text-[9px] text-cyan-400 font-medium whitespace-nowrap" style={{ fontFamily: "'Orbitron', sans-serif" }}>
                {planet.name}
              </div>
            )}
          </button>
        ))}
      </div>

      {/* Title */}
      <div className="px-4 pb-2 pt-1">
        <p className="text-gray-300 text-sm font-medium tracking-wide">
          X Play'Bot Automated Trading Monitoring Platform
        </p>
      </div>

      {/* Log Terminal */}
      <div className="flex-1 overflow-y-auto px-4 pb-2 font-mono text-[11px] sm:text-xs leading-relaxed relative">
        {/* Terminal glow effect at top */}
        <div className="sticky top-0 h-6 bg-gradient-to-b from-[#060410] to-transparent pointer-events-none z-10" />

        {logs.map((log) => {
          if (log.type === "separator") {
            return (
              <div key={log.id} className="my-3 relative">
                <div className="border-t border-dashed border-gray-700/40" />
                <div className="flex justify-center -mt-3">
                  <button
                    onClick={() => {
                      if (latestTrade) setExpandedTrade(expandedTrade === latestTrade.id ? null : latestTrade.id);
                    }}
                    className="bg-[#0d0d18] border border-gray-700/40 rounded-full px-3 py-1 hover:bg-gray-800/60 hover:border-cyan-500/30 transition-all duration-200"
                  >
                    {expandedTrade ? <ChevronUp className="w-3.5 h-3.5 text-cyan-400" /> : <ChevronDown className="w-3.5 h-3.5 text-gray-500" />}
                  </button>
                </div>
              </div>
            );
          }
          return (
            <div key={log.id} className="py-[2px] animate-slide-up" style={{ color: log.color || "#6b7280" }}>
              {log.text.includes("[STATUS]") ? (
                <span className="text-green-400">{log.text}</span>
              ) : log.text.includes("[INFO]") && log.color ? (
                <span style={{ color: log.color }}>{log.text}</span>
              ) : (
                log.text
              )}
            </div>
          );
        })}

        {/* Latest trade result (expanded) */}
        {expandedTrade && latestTrade && (() => {
          const t = trades.find(tr => tr.id === expandedTrade) || latestTrade;
          return (
            <div className="bg-[#0a0a18]/90 border border-gray-800/50 rounded-xl p-4 my-3 space-y-2 backdrop-blur-sm animate-slide-up">
              {/* Profit metrics */}
              <div className="space-y-1.5">
                <div className="flex items-center gap-3">
                  <span className="text-gray-600 w-1">|</span>
                  <span className="text-gray-500 w-28">Gross Profit :</span>
                  <span className="text-white font-medium">{t.grossProfit}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-gray-600 w-1">|</span>
                  <span className="text-gray-500 w-28">Fees :</span>
                  <span className="text-white">{t.fees}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-gray-600 w-1">|</span>
                  <span className="text-gray-500 w-28">Net profit :</span>
                  <span className="text-green-400 font-semibold">{t.netProfit}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-gray-600 w-1">|</span>
                  <span className="text-gray-500 w-28">ROI :</span>
                  <span className="text-green-400 font-semibold">{t.roi}%</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-gray-600 w-1">|</span>
                  <span className="text-gray-500 w-28">Exec Size :</span>
                  <span className="text-white">{t.execSize}</span>
                </div>
              </div>

              {/* Transaction Hashes with BSCScan links */}
              <div className="pt-2 border-t border-gray-800/30 space-y-1.5">
                <div className="flex items-start gap-3">
                  <span className="text-gray-600 w-1 mt-0.5">|</span>
                  <span className="text-gray-500 w-28 shrink-0">Tx Hash :</span>
                  <a
                    href={`https://bscscan.com/tx/${t.txHash1}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-yellow-500/90 hover:text-yellow-400 break-all transition-colors flex items-start gap-1 group"
                  >
                    <span className="underline underline-offset-2 decoration-yellow-500/30 group-hover:decoration-yellow-400/60">
                      {maskHash(t.txHash1)}
                    </span>
                    <ExternalLink className="w-3 h-3 mt-0.5 shrink-0 opacity-50 group-hover:opacity-100" />
                  </a>
                </div>
                {t.txHash2 && (
                  <div className="flex items-start gap-3">
                    <span className="text-gray-600 w-1 mt-0.5">|</span>
                    <span className="text-gray-500 w-28 shrink-0">Tx Hash :</span>
                    <a
                      href={`https://bscscan.com/tx/${t.txHash2}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-yellow-500/90 hover:text-yellow-400 break-all transition-colors flex items-start gap-1 group"
                    >
                      <span className="underline underline-offset-2 decoration-yellow-500/30 group-hover:decoration-yellow-400/60">
                        {maskHash(t.txHash2)}
                      </span>
                      <ExternalLink className="w-3 h-3 mt-0.5 shrink-0 opacity-50 group-hover:opacity-100" />
                    </a>
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        {/* Initialization status */}
        {isInitialized && trades.length > 0 && (
          <div className="py-1">
            <span className="text-green-400">[STATUS] Bot initialization complete...</span>
          </div>
        )}
        {isInitialized && trades.length > 0 && (
          <div className="py-1">
            <span className="text-gray-500">[INFO] Starting market monitoring and arbitrage detection...</span>
          </div>
        )}

        {/* Blinking cursor */}
        <div className="flex items-center gap-1 py-1">
          <span className="text-gray-700">---</span>
          <span className="w-2 h-4 bg-green-400/70 animate-pulse rounded-sm" />
        </div>
        <div ref={logEndRef} />
      </div>

      {/* Trade Stats Bar */}
      {trades.length > 0 && (
        <div className="px-4 py-2 bg-[#0a0818]/80 border-t border-gray-800/30">
          <div className="flex items-center justify-between text-[10px]">
            <div className="flex items-center gap-3">
              <span className="text-gray-600">Trades: <span className="text-cyan-400 font-medium">{trades.length}</span></span>
              <span className="text-gray-600">Avg ROI: <span className="text-green-400 font-medium">{(trades.reduce((a, t) => a + t.roi, 0) / trades.length).toFixed(2)}%</span></span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
              <span className="text-green-400 font-medium">LIVE</span>
            </div>
          </div>
        </div>
      )}

      {/* Bottom action bar */}
      <div className="px-4 py-3 border-t border-gray-800/60 bg-[#0a0818]/95 backdrop-blur-md">
        <div className="flex items-center justify-center gap-5">
          {[
            { icon: isMuted ? VolumeX : Volume2, label: "Sound", active: !isMuted, onClick: () => setIsMuted(!isMuted) },
            { icon: Clock, label: "Timer", active: false, onClick: () => {} },
            { icon: MapPin, label: "Pin", active: false, onClick: () => {} },
            { icon: isPaused ? Play : Pause, label: isPaused ? "Resume" : "Pause", active: !isPaused, onClick: () => setIsPaused(!isPaused) },
          ].map((action) => (
            <button
              key={action.label}
              onClick={action.onClick}
              className={`w-11 h-11 rounded-full flex items-center justify-center transition-all duration-200 active:scale-90 ${
                action.active
                  ? "bg-[#111118] border border-gray-600/50 text-white hover:bg-gray-800/80 hover:border-cyan-500/30"
                  : "bg-[#111118] border border-gray-800/50 text-gray-500 hover:bg-gray-800/60"
              }`}
              title={action.label}
            >
              <action.icon className="w-4.5 h-4.5" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
