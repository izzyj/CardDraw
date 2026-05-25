import { useState, useEffect } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { parseEther } from "viem";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ABI = [
  { name: "draw", type: "function", stateMutability: "payable", inputs: [], outputs: [{ name: "cardIdx", type: "uint8" }, { name: "cardName", type: "string" }] },
  { name: "getHand", type: "function", stateMutability: "view", inputs: [{ name: "addr", type: "address" }], outputs: [{ name: "", type: "uint8[]" }] },
  { name: "getCardName", type: "function", stateMutability: "view", inputs: [{ name: "idx", type: "uint8" }], outputs: [{ name: "", type: "string" }] },
  { name: "collected", type: "function", stateMutability: "view", inputs: [{ name: "", type: "address" }, { name: "", type: "uint8" }], outputs: [{ name: "", type: "bool" }] },
  { name: "totalDraws", type: "function", stateMutability: "view", inputs: [{ name: "", type: "address" }], outputs: [{ name: "", type: "uint256" }] },
  { name: "totalDrawsAll", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
] as const;

const ACCENT = "#34d399";
const SUITS = ["♠","♥","♦","♣"];
const RANKS = ["A","2","3","4","5","6","7","8","9","10","J","Q","K"];
const SUIT_COLORS = ["#e2e8f0","#ef4444","#ef4444","#e2e8f0"];

function CardDisplay({ cardName, small }: { cardName: string; small?: boolean }) {
  const isRed = cardName?.includes("♥") || cardName?.includes("♦");
  return (
    <div style={{ width: small ? 36 : 70, height: small ? 52 : 100, background: "#1e293b", borderRadius: small ? 4 : 8, border: "1px solid #334155", display: "flex", alignItems: "center", justifyContent: "center", fontSize: small ? 10 : 18, color: isRed ? "#ef4444" : "#e2e8f0", fontWeight: 700, flexShrink: 0 }}>
      {cardName || "?"}
    </div>
  );
}

export default function App() {
  const { address } = useAccount();
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();
  const [lastCard, setLastCard] = useState<string | null>(null);
  const [drawing, setDrawing] = useState(false);

  const { writeContract, isPending } = useWriteContract();
  const { isSuccess } = useWaitForTransactionReceipt({ hash: txHash });
  const { data: totalAll } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalDrawsAll" });
  const { data: myDraws } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalDraws", args: address ? [address] : undefined, query: { enabled: !!address } });
  const { data: hand, refetch: refetchHand } = useReadContract({ address: ADDR, abi: ABI, functionName: "getHand", args: address ? [address] : undefined, query: { enabled: !!address } });

  useEffect(() => { if (isSuccess) { refetchHand(); setDrawing(false); setTxHash(undefined); } }, [isSuccess]);

  const handCards = (hand as number[]) ?? [];

  // Get unique collected cards
  const uniqueCards = [...new Set(handCards)];

  const doDraw = () => {
    setDrawing(true);
    writeContract({ address: ADDR, abi: ABI, functionName: "draw", value: parseEther("0.001") }, {
      onSuccess: h => setTxHash(h),
    });
  };

  // Map card index to name
  const cardIdxToName = (idx: number) => {
    const suit = Math.floor(idx / 13);
    const rank = idx % 13;
    return RANKS[rank] + SUITS[suit];
  };

  return (
    <div style={{ minHeight: "100vh", background: "#080b14" }}>
      <div style={{ maxWidth: 600, margin: "0 auto", padding: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, color: ACCENT }}>🃏 CardDraw</div>
            <div style={{ fontSize: 12, color: "#64748b" }}>{totalAll?.toString() ?? "0"} draws total{address ? ` • You drew ${myDraws?.toString() ?? "0"}` : ""}</div>
          </div>
          <ConnectButton />
        </div>

        {/* Draw area */}
        <div style={{ background: "#1e293b", borderRadius: 16, padding: 32, textAlign: "center", marginBottom: 20 }}>
          <div style={{ fontSize: 80, marginBottom: 16 }}>{drawing ? "🔀" : lastCard ? "" : "🃏"}</div>
          {lastCard && !drawing && (
            <div style={{ display: "flex", justifyContent: "center", marginBottom: 20 }}>
              <CardDisplay cardName={lastCard} />
            </div>
          )}
          {!address ? (
            <div style={{ color: "#64748b" }}>Connect wallet to draw cards</div>
          ) : (
            <button onClick={doDraw} disabled={isPending || drawing} style={{ padding: "14px 40px", background: ACCENT, color: "#000", border: "none", borderRadius: 12, cursor: (isPending || drawing) ? "not-allowed" : "pointer", fontWeight: 700, fontSize: 16 }}>
              {drawing ? "Drawing..." : "🃏 Draw Card (0.001 USDC)"}
            </button>
          )}
        </div>

        {/* Collection */}
        {address && handCards.length > 0 && (
          <div style={{ background: "#1e293b", borderRadius: 12, padding: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}>
              <span style={{ color: "#94a3b8", fontSize: 13, fontWeight: 600 }}>My Collection</span>
              <span style={{ color: ACCENT, fontSize: 13 }}>{uniqueCards.length} / 52 unique</span>
            </div>
            {/* Progress bar */}
            <div style={{ background: "#334155", borderRadius: 4, height: 6, marginBottom: 14 }}>
              <div style={{ width: `${(uniqueCards.length / 52) * 100}%`, height: "100%", background: ACCENT, borderRadius: 4, transition: "width 0.3s" }} />
            </div>
            {/* Suits grid */}
            {SUITS.map((suit, si) => {
              const suitCards = RANKS.map((rank, ri) => ({ rank, name: rank + suit, idx: si * 13 + ri }));
              return (
                <div key={suit} style={{ marginBottom: 10 }}>
                  <div style={{ color: SUIT_COLORS[si], fontSize: 12, marginBottom: 4 }}>{suit}</div>
                  <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                    {suitCards.map(({ rank, name, idx }) => {
                      const has = uniqueCards.includes(idx);
                      return (
                        <div key={name} style={{ width: 32, height: 44, background: has ? (si < 2 ? "#ef444422" : "#1e3a5f") : "#0f172a", borderRadius: 4, border: `1px solid ${has ? SUIT_COLORS[si] : "#1e293b"}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9, color: has ? SUIT_COLORS[si] : "#334155", fontWeight: has ? 700 : 400 }}>
                          {rank}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
