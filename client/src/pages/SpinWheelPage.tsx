import { useState, useRef, useEffect, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import { useAccount } from "wagmi";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Gift, Ticket, Trophy, ChevronLeft, Shield } from "lucide-react";
import { useLocation } from "wouter";

const PRIZES = [
  { id: 1, label: "XUSD 10",    color: "#6366f1", textColor: "#fff" },
  { id: 2, label: "USDT 5",     color: "#10b981", textColor: "#fff" },
  { id: 3, label: "XUSD 50",    color: "#8b5cf6", textColor: "#fff" },
  { id: 4, label: "꽝",          color: "#374151", textColor: "#9ca3af" },
  { id: 5, label: "채굴기 1개", color: "#f59e0b", textColor: "#000" },
  { id: 6, label: "USDT 20",    color: "#059669", textColor: "#fff" },
  { id: 7, label: "추가 스핀",  color: "#3b82f6", textColor: "#fff" },
  { id: 8, label: "XUSD 100",   color: "#a855f7", textColor: "#fff" },
];

const WHEEL_SIZE = 320;
const CENTER = WHEEL_SIZE / 2;
const RADIUS = CENTER - 10;
const SEGMENT_ANGLE = (2 * Math.PI) / PRIZES.length;

function SpinWheel({ spinning, targetIndex, onSpinEnd }: {
  spinning: boolean;
  targetIndex: number | null;
  onSpinEnd: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rotationRef = useRef(0);
  const animRef = useRef<number | null>(null);
  const [displayAngle, setDisplayAngle] = useState(0);

  const drawWheel = (angle: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, WHEEL_SIZE, WHEEL_SIZE);

    PRIZES.forEach((prize, i) => {
      const startAngle = angle + i * SEGMENT_ANGLE - Math.PI / 2;
      const endAngle = startAngle + SEGMENT_ANGLE;

      // 세그먼트
      ctx.beginPath();
      ctx.moveTo(CENTER, CENTER);
      ctx.arc(CENTER, CENTER, RADIUS, startAngle, endAngle);
      ctx.closePath();
      ctx.fillStyle = prize.color;
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.15)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // 텍스트
      ctx.save();
      ctx.translate(CENTER, CENTER);
      ctx.rotate(startAngle + SEGMENT_ANGLE / 2);
      ctx.textAlign = "right";
      ctx.fillStyle = prize.textColor;
      ctx.font = `bold ${prize.label.length > 6 ? 10 : 12}px sans-serif`;
      ctx.fillText(prize.label, RADIUS - 10, 4);
      ctx.restore();
    });

    // 중앙 원
    ctx.beginPath();
    ctx.arc(CENTER, CENTER, 22, 0, 2 * Math.PI);
    ctx.fillStyle = "#1a1a3e";
    ctx.fill();
    ctx.strokeStyle = "rgba(139,92,246,0.6)";
    ctx.lineWidth = 2;
    ctx.stroke();

    // 중앙 아이콘
    ctx.fillStyle = "#a78bfa";
    ctx.font = "bold 14px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("🎡", CENTER, CENTER);
  };

  useEffect(() => {
    drawWheel(displayAngle);
  }, [displayAngle]);

  useEffect(() => {
    if (!spinning || targetIndex === null) return;

    const targetAngle = -(targetIndex * SEGMENT_ANGLE + SEGMENT_ANGLE / 2);
    const extraSpins = 5 * 2 * Math.PI;
    const finalAngle = targetAngle - extraSpins;
    const startAngle = rotationRef.current;
    const totalDelta = finalAngle - startAngle;
    const duration = 4000;
    const startTime = performance.now();

    const animate = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(elapsed / duration, 1);
      // ease-out cubic
      const eased = 1 - Math.pow(1 - t, 3);
      const current = startAngle + totalDelta * eased;
      rotationRef.current = current;
      setDisplayAngle(current);
      drawWheel(current);

      if (t < 1) {
        animRef.current = requestAnimationFrame(animate);
      } else {
        onSpinEnd();
      }
    };
    animRef.current = requestAnimationFrame(animate);
    return () => { if (animRef.current) cancelAnimationFrame(animRef.current); };
  }, [spinning, targetIndex]);

  return (
    <div className="relative inline-block">
      {/* 포인터 */}
      <div className="absolute top-1/2 right-0 translate-x-1/2 -translate-y-1/2 z-10">
        <div className="w-0 h-0 border-t-[12px] border-b-[12px] border-r-[20px] border-t-transparent border-b-transparent border-r-yellow-400 drop-shadow-lg" />
      </div>
      <canvas ref={canvasRef} width={WHEEL_SIZE} height={WHEEL_SIZE} className="rounded-full border-4 border-purple-500/30 shadow-2xl shadow-purple-900/50" />
    </div>
  );
}

export default function SpinWheelPage() {
  const { address: walletAddress } = useAccount();
  const [, navigate] = useLocation();
  const [spinning, setSpinning] = useState(false);
  const [targetIndex, setTargetIndex] = useState<number | null>(null);
  const [lastPrize, setLastPrize] = useState<{ label: string; rewardType: string; rewardAmount: number; color: string } | null>(null);
  const [showResult, setShowResult] = useState(false);

  const walletInput = useMemo(() => ({ walletAddress: walletAddress ?? "" }), [walletAddress]);

  const { data: ticketData, refetch: refetchTickets } = trpc.kyc.getMySpinTickets.useQuery(
    walletInput,
    { enabled: !!walletAddress }
  );

  const spinMutation = trpc.kyc.spinWheel.useMutation({
    onSuccess: (data) => {
      const prize = data.prize;
      // 돌림판 인덱스 찾기
      const idx = PRIZES.findIndex(p => p.label === prize.label);
      setTargetIndex(idx >= 0 ? idx : 0);
      setLastPrize(prize);
    },
    onError: (err) => {
      toast.error(err.message);
      setSpinning(false);
    },
  });

  const handleSpin = () => {
    if (!walletAddress) { toast.error("지갑을 연결해주세요."); return; }
    if (spinning) return;
    if (!ticketData || ticketData.available <= 0) {
      toast.error("사용 가능한 티켓이 없습니다.");
      return;
    }
    setSpinning(true);
    setShowResult(false);
    setTargetIndex(null);
    spinMutation.mutate({ walletAddress });
  };

  const handleSpinEnd = () => {
    setSpinning(false);
    setShowResult(true);
    refetchTickets();
    if (lastPrize && lastPrize.rewardType !== "none") {
      toast.success(`🎉 ${lastPrize.label} 획득!`);
    } else {
      toast("아쉽게도 꽝입니다. 다음 기회를 노려보세요!");
    }
  };

  const available = ticketData?.available ?? 0;
  const history = ticketData?.history?.filter(t => t.isUsed) ?? [];

  return (
    <div className="min-h-screen bg-[#0a0a1a] text-white">
      {/* 헤더 */}
      <div className="bg-gradient-to-r from-purple-900/40 to-blue-900/40 border-b border-purple-900/30 px-4 py-5">
        <div className="max-w-2xl mx-auto flex items-center gap-3">
          <button onClick={() => navigate("/")} className="text-gray-400 hover:text-white">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <Gift className="w-6 h-6 text-yellow-400" />
            <h1 className="text-xl font-bold">돌림판 게임</h1>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Ticket className="w-4 h-4 text-yellow-400" />
            <span className="text-yellow-400 font-bold">{available}</span>
            <span className="text-gray-400 text-sm">티켓</span>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
        {/* 돌림판 */}
        <div className="flex flex-col items-center gap-6">
          <SpinWheel spinning={spinning} targetIndex={targetIndex} onSpinEnd={handleSpinEnd} />

          {/* 결과 표시 */}
          {showResult && lastPrize && (
            <div
              className="w-full rounded-xl p-4 text-center border animate-in fade-in slide-in-from-bottom-2"
              style={{ backgroundColor: lastPrize.color + "22", borderColor: lastPrize.color + "66" }}
            >
              <p className="text-2xl font-bold" style={{ color: lastPrize.color }}>
                {lastPrize.rewardType === "none" ? "😅 꽝!" : `🎉 ${lastPrize.label} 획득!`}
              </p>
              {lastPrize.rewardType !== "none" && (
                <p className="text-gray-300 text-sm mt-1">
                  {lastPrize.rewardType === "xusd" && `XUSD ${lastPrize.rewardAmount}이 지갑에 적립되었습니다.`}
                  {lastPrize.rewardType === "usdt" && `USDT ${lastPrize.rewardAmount}이 지급 처리됩니다.`}
                  {lastPrize.rewardType === "mining_machine" && `XP 채굴기 1개(10U)가 등록되었습니다.`}
                  {lastPrize.rewardType === "spin_bonus" && `추가 돌림판 티켓 1장이 지급되었습니다.`}
                </p>
              )}
            </div>
          )}

          <Button
            onClick={handleSpin}
            disabled={spinning || available <= 0 || !walletAddress}
            className="w-full max-w-xs bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-bold py-4 text-lg rounded-xl shadow-lg shadow-purple-900/40 disabled:opacity-50"
          >
            {spinning ? "돌리는 중..." : available > 0 ? `🎡 돌리기 (${available}장 남음)` : "티켓 없음"}
          </Button>
        </div>

        {/* 티켓 획득 방법 */}
        {!walletAddress || available === 0 ? (
          <Card className="bg-[#12122a] border-purple-900/30">
            <CardHeader className="pb-3">
              <CardTitle className="text-white text-base flex items-center gap-2">
                <Ticket className="w-4 h-4 text-yellow-400" />
                티켓 획득 방법
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {[
                { icon: "👥", text: "친구 초대 후 가입 완료 시", reward: "+1장" },
                { icon: "🛡️", text: "KYC 인증 완료 시", reward: "+2장" },
                { icon: "📄", text: "KYC 여권 추가 등록 시", reward: "+1장" },
              ].map((item, i) => (
                <div key={i} className="flex items-center justify-between bg-white/5 rounded-lg px-3 py-2">
                  <div className="flex items-center gap-2">
                    <span>{item.icon}</span>
                    <span className="text-gray-300 text-sm">{item.text}</span>
                  </div>
                  <Badge className="bg-yellow-400/10 text-yellow-400 border-yellow-400/30">{item.reward}</Badge>
                </div>
              ))}
              <div className="flex gap-2 mt-3">
                <Button
                  variant="outline"
                  className="flex-1 border-purple-500/30 text-purple-400 hover:bg-purple-500/10 text-sm"
                  onClick={() => navigate("/kyc")}
                >
                  <Shield className="w-4 h-4 mr-1" />
                  KYC 인증하기
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : null}

        {/* 상품 목록 */}
        <Card className="bg-[#12122a] border-purple-900/30">
          <CardHeader className="pb-3">
            <CardTitle className="text-white text-base flex items-center gap-2">
              <Trophy className="w-4 h-4 text-yellow-400" />
              상품 목록
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-2">
              {PRIZES.map((prize) => (
                <div key={prize.id} className="flex items-center gap-2 bg-white/5 rounded-lg px-3 py-2">
                  <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: prize.color }} />
                  <span className="text-gray-300 text-sm">{prize.label}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* 보상 내역 */}
        {history.length > 0 && (
          <Card className="bg-[#12122a] border-purple-900/30">
            <CardHeader className="pb-3">
              <CardTitle className="text-white text-base">보상 내역</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {history.slice(0, 20).map((ticket) => (
                  <div key={ticket.id} className="flex items-center justify-between text-sm">
                    <span className="text-gray-400">{new Date(ticket.createdAt).toLocaleDateString()}</span>
                    <span className={ticket.rewardType === "none" ? "text-gray-500" : "text-yellow-400 font-semibold"}>
                      {ticket.reward ?? "꽝"}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
