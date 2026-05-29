import React, { useState } from "react";
import { Sparkles, GlassWater, Loader2, ArrowRight, CornerDownLeft, Droplets, Info } from "lucide-react";
import { AIMeasureResponse } from "../types";

interface AIAnalystProps {
  onAddIntake: (amount: number, type: string, notes: string) => void;
  isLoading: boolean;
  onAnalyze: (query: string) => Promise<AIMeasureResponse | null>;
}

export default function AIAnalyst({ onAddIntake, onAnalyze }: AIAnalystProps) {
  const [query, setQuery] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<AIMeasureResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const chips = [
    "Matcha Green Tea",
    "Watermelon slice",
    "Soda can",
    "Bowl of chicken soup"
  ];

  const handleSearch = async (event?: React.FormEvent) => {
    if (event) event.preventDefault();
    if (!query.trim()) return;

    setAnalyzing(true);
    setErrorMsg(null);
    setResult(null);

    try {
      const parsedRes = await onAnalyze(query.trim());
      if (parsedRes) {
        setResult(parsedRes);
      } else {
        throw new Error("No data received or API Key missing.");
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Could not analyze. Make sure your GEMINI_API_KEY is configured."
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const handleLogIntake = () => {
    if (!result) return;
    
    // Determine type safely
    let parsedType = "water";
    const nameLower = result.beverageName.toLowerCase();
    if (nameLower.includes("tea")) parsedType = "tea";
    else if (nameLower.includes("coffee") || nameLower.includes("espresso")) parsedType = "coffee";
    else if (nameLower.includes("soda") || nameLower.includes("coke") || nameLower.includes("kola") || nameLower.includes("fizz")) parsedType = "soda";
    else if (nameLower.includes("juice") || nameLower.includes("smoothie") || nameLower.includes("nectar")) parsedType = "juice";
    else if (!nameLower.includes("water")) parsedType = "custom";

    onAddIntake(
      result.amount,
      parsedType,
      `${result.beverageName} (${Math.round(result.hydrationFactor * 100)}% Hydration)`
    );

    // Reset after success
    setResult(null);
    setQuery("");
  };

  return (
    <div className="glass-panel rounded-3xl p-6 border border-white/10 shadow-2xl relative overflow-hidden text-white">
      {/* Visual Ambient Blur Light Spot */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-400/10 rounded-full blur-2xl pointer-events-none" />

      {/* Header */}
      <div className="flex items-center gap-3.5 mb-5">
        <div className="p-2.5 bg-cyan-400/10 text-cyan-300 rounded-2xl border border-cyan-400/20 shadow-[0_0_15px_rgba(34,211,238,0.15)]">
          <Sparkles className="w-5 h-5 animate-pulse" />
        </div>
        <div>
          <h3 className="text-sm font-bold tracking-wider uppercase text-slate-200">Gemini beverage Parser</h3>
          <p className="text-slate-400 text-xs mt-0.5 leading-relaxed">
            Unsure of the volume? Type anything you drank, and AI will estimate and log your water intake instantly.
          </p>
        </div>
      </div>

      {/* Input Box */}
      <form onSubmit={handleSearch} className="relative mb-4">
        <div className="relative">
          <input
            type="text"
            value={query}
            disabled={analyzing}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g. 'can of energetic soda' or 'a ceramic bowl of broth'"
            className="w-full text-xs py-3.5 pl-4 pr-12 rounded-xl bg-slate-950/50 border border-white/5 text-white placeholder-slate-550 focus:outline-none focus:ring-1 focus:ring-cyan-400 focus:border-transparent transition-all disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={analyzing || !query.trim()}
            className="absolute right-2 top-2 p-2 bg-cyan-400/10 hover:bg-cyan-400/20 text-cyan-300 rounded-lg transition-all cursor-pointer disabled:bg-slate-900 disabled:text-slate-600 disabled:cursor-not-allowed flex items-center justify-center"
          >
            {analyzing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <CornerDownLeft className="w-4 h-4" />
            )}
          </button>
        </div>
      </form>

      {/* Suggestion Chips */}
      <div className="mb-5.5">
        <span className="text-[9px] font-bold text-slate-500 tracking-widest uppercase block mb-2">
          Or try typing:
        </span>
        <div className="flex flex-wrap gap-1.5">
          {chips.map((chip, index) => (
            <button
              key={index}
              type="button"
              disabled={analyzing}
              onClick={() => {
                setQuery(chip);
                setResult(null);
                setErrorMsg(null);
              }}
              className="text-slate-300 bg-white/5 border border-white/5 hover:bg-white/10 hover:border-white/15 text-[11px] font-bold py-1.5 px-3 rounded-lg transition-all active:scale-[98%] cursor-pointer"
            >
              {chip}
            </button>
          ))}
        </div>
      </div>

      {/* Error display */}
      {errorMsg && (
        <div className="p-4 bg-rose-500/10 border border-rose-500/20 rounded-2xl text-rose-300 text-xs font-semibold space-y-1">
          <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[10px]">
            <Info className="w-4 h-4 text-rose-400" />
            <span>AI Parsing Failed</span>
          </div>
          <p className="opacity-90 leading-relaxed text-[11px]">{errorMsg}</p>
        </div>
      )}

      {/* Result Card */}
      {result && (
        <div className="bg-slate-950/60 border border-white/10 p-5 rounded-2xl relative overflow-hidden animate-[fadeIn_0.3s_ease-out] shadow-xl">
          <div className="flex justify-between items-start gap-4 mb-4">
            <div>
              <span className="text-[9px] font-black tracking-widest bg-cyan-400/10 border border-cyan-400/20 text-cyan-300 px-3 py-1 rounded-full uppercase">
                AI MATCH FOUND
              </span>
              <h4 className="text-sm font-bold text-white mt-2.5 leading-tight">
                {result.beverageName}
              </h4>
            </div>

            {/* Estimated Milliliters */}
            <div className="text-right">
              <span className="text-[9px] font-bold text-slate-450 uppercase tracking-widest block">Estimated</span>
              <div className="text-2xl font-black text-cyan-300 tracking-tight leading-none mt-1 text-shadow-[0_0_15px_rgba(34,211,238,0.2)]">
                +{result.amount}
                <span className="text-xs font-semibold ml-0.5">ml</span>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {/* Hydration Scale */}
            <div className="bg-slate-950/40 p-3 rounded-xl border border-white/5">
              <div className="flex justify-between items-center text-[10px] font-bold text-slate-400 mb-2 uppercase tracking-wider">
                <span className="flex items-center gap-1">
                  <Droplets className="w-3.5 h-3.5 text-cyan-400" />
                  Hydration Efficiency
                </span>
                <span className="text-cyan-300">{Math.round(result.hydrationFactor * 100)}%</span>
              </div>
              
              {/* Progress Slider Track */}
              <div className="h-1.5 w-full bg-slate-900 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-sky-400 to-cyan-400 rounded-full" 
                  style={{ width: `${result.hydrationFactor * 100}%` }}
                />
              </div>
              <p className="text-[10px] text-slate-500 mt-2 font-medium">
                {result.hydrationFactor === 1 
                  ? "Perfect hydration structure matching core fresh water."
                  : result.hydrationFactor >= 0.8
                    ? "Great hydration output. Still supplies essential water content."
                    : "Low hydration value due to higher diuretic concentrations."}
              </p>
            </div>

            {/* Explanation text */}
            <p className="text-slate-350 text-xs italic leading-relaxed border-l-2 border-cyan-400/30 pl-3">
              "{result.explanation}"
            </p>

            {/* Confidence & Confirmation Action */}
            <div className="flex items-center justify-between pt-2 border-t border-white/5 mt-3">
              <div className="text-[10px] font-bold text-slate-450 uppercase tracking-widest">
                Confidence:{" "}
                <span className={`font-black uppercase tracking-wider ${
                  result.confidence === "high" ? "text-emerald-400" : result.confidence === "medium" ? "text-amber-400" : "text-rose-400"
                }`}>
                  {result.confidence}
                </span>
              </div>
              <button
                type="button"
                onClick={handleLogIntake}
                className="bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-[11px] font-extrabold tracking-wider uppercase px-4 py-2 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shadow-[0_0_15px_rgba(34,211,238,0.2)]"
              >
                <span>Commit</span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-950" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
