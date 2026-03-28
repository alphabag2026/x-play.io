import { useState, useEffect, useRef, useCallback } from "react";
import { ChevronUp, ChevronDown, ExternalLink, Pause, Play } from "lucide-react";

const PLANET_IMAGES = [
  { src: "https://d2xsxph8kpxj0f.cloudfront.net/310519663373200888/PXokMdspU6JqhQBBpgZpDu/planet-earth-KH8rFvH6ZT2gknTCRzc4gu.webp", name: "Matrix" },
  { src: "https://d2xsxph8kpxj0f.cloudfront.net/310519663373200888/PXokMdspU6JqhQBBpgZpDu/planet-purple-WZpNMmT9WjGeqQvsPyKH9r.webp", name: "Sprint" },
  { src: "https://d2xsxph8kpxj0f.cloudfront.net/310519663373200888/PXokMdspU6JqhQBBpgZpDu/planet-gold-BtgZ3piikaZLPXJ7ifmmmo.webp", name: "Quantum" },
  { src: "https://d2xsxph8kpxj0f.cloudfront.net/310519663373200888/PXokMdspU6JqhQBBpgZpDu/planet-red-GXaxYxxpJq9jg9Jtqs5vbh.webp", name: "Fusion" },
  { src: "https://d2xsxph8kpxj0f.cloudfront.net/310519663373200888/PXokMdspU6JqhQBBpgZpDu/planet-green-YcDQ5EKaiyPesqZLgdPr7y.webp", name: "Nova" },
];

function randomBscHash(): string {
  const chars = "0123456789abcdef";
  let h = "0x";
  for (let i = 0; i < 64; i++) h += chars[Math.floor(Math.random() * 16)];
  return h;
}

function maskHash(h: string): string {
  return h.startsWith("0x") ? h.slice(0, 14) + "****" + h.slice(-12) : h.slice(0, 12) + "****" + h.slice(-12);
}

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
  operationId: string;
  timestamp: string;
  sellToken: string;
  buyToken: string;
  fromProtocol: string;
  toProtocol: string;
}

export default function InlineTradingTerminal() {
  const [selectedPlanet, setSelectedPlanet] = useState(0);
  const [logs, setLogs] = useState<LogLine[]>([]);
  const [trades, setTrades] = useState<TradeResult[]>([]);
  const [expandedTrade, setExpandedTrade] = useState<number | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const logEndRef = useRef<HTMLDivElement>(null);
  const logIdRef = useRef(0);
  const tradeIdRef = useRef(0);

  const addLog = useCallback((text: string, type: LogLine["type"] = "info", color?: string) => {
    logIdRef.current++;
    setLogs(prev => [...prev.slice(-50), { id: logIdRef.current, text, type, color }]);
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
      fromProtocol: fromProto, toProtocol: toProto,
      operationId: `${Math.floor(Math.random() * 9000000 + 1000000)}-${Math.floor(Math.random() * 9000000 + 1000000)}-${Math.floor(Math.random() * 9000000 + 1000000)}-${Math.floor(Math.random() * 9)}`,
      timestamp: ts,
    };

    setTrades(prev => [trade, ...prev].slice(0, 15));

    addLog("", "separator");
    addLog(`[INFO] ${ts}`, "info");
    addLog(`[INFO] to ${toProto} (Sell ${pair.sell} - ${pair.buy}@${sellPrice})`, "info");
    addLog(`[INFO] from ${fromProto} (Buy ${pair.buy} - ${pair.sell}@${buyPrice})`, "info");
    addLog(`[INFO] Operation ID: ${trade.operationId}`, "info");

    return trade;
  }, [addLog, isPaused]);

  // Boot sequence
  useEffect(() => {
    const bootSequence = [
      { delay: 300, text: `[INFO] ${new Date().toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })} ${new Date().toLocaleTimeString("en-US")} +UTC ----Startup bot`, type: "info" as const },
      { delay: 800, text: "[INFO] Loading configuration from X Play config.json", type: "info" as const },
      { delay: 1400, text: "[INFO] Connecting to X Play Arbitrage Bot AI config", type: "info" as const },
      { delay: 2200, text: "[STATUS] Connected, reading last 5 min data", type: "status" as const, color: "#22c55e" },
      { delay: 3000, text: "[INFO] AI Capital Allocation in Progress", type: "info" as const },
      { delay: 3800, text: "[INFO] Waiting and starting work---", type: "info" as const },
    ];

    bootSequence.forEach(({ delay, text, type, color }) => {
      setTimeout(() => addLog(text, type, color), delay);
    });

    setTimeout(() => setIsInitialized(true), 4000);
  }, [addLog]);

  // Generate trades periodically
  useEffect(() => {
    if (!isInitialized || isPaused) return;
    const firstTimer = setTimeout(() => generateTrade(), 1000);
    const interval = setInterval(() => generateTrade(), Math.random() * 5000 + 5000);
    return () => { clearTimeout(firstTimer); clearInterval(interval); };
  }, [isInitialized, isPaused, generateTrade]);

  // Auto-scroll
  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [logs]);

  const latestTrade = trades[0];

  return (
    <div className="bg-[#060410] border border-gray-800/60 rounded-2xl overflow-hidden">
      {/* Planet Selector */}
      <div className="flex items-center gap-3 px-4 py-3 overflow-x-auto scrollbar-hide bg-gradient-to-b from-[#0a0818] to-[#060410]">
        {PLANET_IMAGES.map((planet, i) => (
          <button
            key={i}
            onClick={() => setSelectedPlanet(i)}
            className={`relative flex-shrink-0 transition-all duration-500 ${
              selectedPlanet === i
                ? "w-14 h-14 scale-110"
                : "w-10 h-10 opacity-50 hover:opacity-80 hover:scale-105"
            }`}
          >
            {selectedPlanet === i && (
              <div className="absolute inset-[-4px] rounded-full border-2 border-cyan-400/70 animate-spin-slow" style={{ animationDuration: '8s' }} />
            )}
            {selectedPlanet === i && (
              <div className="absolute inset-[-6px] rounded-full bg-cyan-400/10 animate-pulse" />
            )}
            <img
              src={planet.src}
              alt={planet.name}
              className="w-full h-full object-contain drop-shadow-lg"
              style={{ animation: selectedPlanet === i ? 'spin-slow 20s linear infinite' : 'spin-slow 30s linear infinite' }}
            />
            {selectedPlanet === i && (
              <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 text-[8px] text-cyan-400 font-medium whitespace-nowrap" style={{ fontFamily: "'Orbitron', sans-serif" }}>
                {planet.name}
              </div>
            )}
          </button>
        ))}
      </div>

      {/* Title */}
      <div className="px-4 pb-1 pt-2">
        <p className="text-gray-300 text-xs sm:text-sm font-medium tracking-wide">
          X Play'Bot Automated Trading Monitoring Platform
        </p>
      </div>

      {/* Log Terminal */}
      <div className="h-[280px] sm:h-[320px] overflow-y-auto px-4 pb-2 font-mono text-[10px] sm:text-[11px] leading-relaxed relative">
        <div className="sticky top-0 h-4 bg-gradient-to-b from-[#060410] to-transparent pointer-events-none z-10" />

        {logs.map((log) => {
          if (log.type === "separator") {
            return (
              <div key={log.id} className="my-2 relative">
                <div className="border-t border-dashed border-gray-700/40" />
                <div className="flex justify-center -mt-2.5">
                  <button
                    onClick={() => {
                      if (latestTrade) setExpandedTrade(expandedTrade === latestTrade.id ? null : latestTrade.id);
                    }}
                    className="bg-[#0d0d18] border border-gray-700/40 rounded-full px-2.5 py-0.5 hover:bg-gray-800/60 hover:border-cyan-500/30 transition-all duration-200"
                  >
                    {expandedTrade ? <ChevronUp className="w-3 h-3 text-cyan-400" /> : <ChevronDown className="w-3 h-3 text-gray-500" />}
                  </button>
                </div>
              </div>
            );
          }
          return (
            <div key={log.id} className="py-[1px] animate-slide-up" style={{ color: log.color || "#6b7280" }}>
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

        {/* Expanded trade result */}
        {expandedTrade && latestTrade && (() => {
          const t = trades.find(tr => tr.id === expandedTrade) || latestTrade;
          return (
            <div className="bg-[#0a0a18]/90 border border-gray-800/50 rounded-xl p-3 my-2 space-y-1.5 backdrop-blur-sm animate-slide-up text-[10px]">
              <div className="space-y-1">
                {[
                  { label: "Gross Profit", value: t.grossProfit, color: "text-white" },
                  { label: "Fees", value: t.fees, color: "text-white" },
                  { label: "Net profit", value: t.netProfit, color: "text-green-400 font-semibold" },
                  { label: "ROI", value: `${t.roi}%`, color: "text-green-400 font-semibold" },
                  { label: "Exec Size", value: t.execSize, color: "text-white" },
                ].map(row => (
                  <div key={row.label} className="flex items-center gap-2">
                    <span className="text-gray-600 w-1">|</span>
                    <span className="text-gray-500 w-24">{row.label} :</span>
                    <span className={row.color}>{row.value}</span>
                  </div>
                ))}
              </div>
              <div className="pt-1.5 border-t border-gray-800/30 space-y-1">
                {[t.txHash1, t.txHash2].filter(Boolean).map((hash, idx) => (
                  <div key={idx} className="flex items-start gap-2">
                    <span className="text-gray-600 w-1 mt-0.5">|</span>
                    <span className="text-gray-500 w-24 shrink-0">Tx Hash :</span>
                    <a
                      href={`https://bscscan.com/tx/${hash}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-yellow-500/90 hover:text-yellow-400 break-all transition-colors flex items-start gap-1 group"
                    >
                      <span className="underline underline-offset-2 decoration-yellow-500/30 group-hover:decoration-yellow-400/60">
                        {maskHash(hash)}
                      </span>
                      <ExternalLink className="w-2.5 h-2.5 mt-0.5 shrink-0 opacity-50 group-hover:opacity-100" />
                    </a>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}

        {/* Blinking cursor */}
        <div className="flex items-center gap-1 py-1">
          <span className="text-gray-700">---</span>
          <span className="w-1.5 h-3.5 bg-green-400/70 animate-pulse rounded-sm" />
        </div>
        <div ref={logEndRef} />
      </div>

      {/* Bottom Stats Bar */}
      <div className="px-4 py-2 bg-[#0a0818]/80 border-t border-gray-800/30 flex items-center justify-between">
        <div className="flex items-center gap-3 text-[9px] sm:text-[10px]">
          {trades.length > 0 && (
            <>
              <span className="text-gray-600">Trades: <span className="text-cyan-400 font-medium">{trades.length}</span></span>
              <span className="text-gray-600">Avg ROI: <span className="text-green-400 font-medium">{(trades.reduce((a, t) => a + t.roi, 0) / trades.length).toFixed(2)}%</span></span>
            </>
          )}
          <div className="flex items-center gap-1">
            <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
            <span className="text-green-400 font-medium text-[9px]">LIVE</span>
          </div>
        </div>
        <button
          onClick={() => setIsPaused(!isPaused)}
          className={`w-7 h-7 rounded-full flex items-center justify-center transition-all duration-200 active:scale-90 ${
            isPaused
              ? "bg-[#111118] border border-gray-800/50 text-gray-500 hover:bg-gray-800/60"
              : "bg-[#111118] border border-gray-600/50 text-white hover:bg-gray-800/80 hover:border-cyan-500/30"
          }`}
          title={isPaused ? "Resume" : "Pause"}
        >
          {isPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
        </button>
      </div>
    </div>
  );
}
