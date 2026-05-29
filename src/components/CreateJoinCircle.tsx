import React, { useState, useEffect } from "react";
import { Users, Plus, ChevronRight, Sparkles, Droplet } from "lucide-react";

interface CreateJoinCircleProps {
  onCircleCreated: (name: string, dailyTarget: number, userName: string) => void;
  onCircleJoined: (inviteCode: string, dailyTarget: number, userName: string) => void;
  isLoading: boolean;
  errorMsg: string | null;
  initialUserName: string;
  initialTarget: number;
  presetInviteCode?: string;
  presetGroupName?: string;
}

export default function CreateJoinCircle({
  onCircleCreated,
  onCircleJoined,
  isLoading,
  errorMsg,
  initialUserName,
  initialTarget,
  presetInviteCode,
  presetGroupName
}: CreateJoinCircleProps) {
  const [activeTab, setActiveTab] = useState<"create" | "join">("create");
  const [userName, setUserName] = useState(initialUserName || "");
  const [dailyTarget, setDailyTarget] = useState(initialTarget || 2000);
  const [circleName, setCircleName] = useState("");
  const [inviteCode, setInviteCode] = useState(presetInviteCode || "");

  useEffect(() => {
    if (presetInviteCode) {
      setActiveTab("join");
      setInviteCode(presetInviteCode);
    }
  }, [presetInviteCode]);

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userName.trim()) return;
    if (!circleName.trim()) return;
    onCircleCreated(circleName.trim(), Number(dailyTarget), userName.trim());
  };

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userName.trim()) return;
    if (!inviteCode.trim()) return;
    onCircleJoined(inviteCode.trim(), Number(dailyTarget), userName.trim());
  };

  return (
    <div className="w-full max-w-md mx-auto glass-panel rounded-3xl border border-white/10 shadow-2xl overflow-hidden text-white relative">
      {/* Visual Ambient Light Spot */}
      <div className="absolute top-0 right-0 w-24 h-24 bg-cyan-500/10 rounded-full blur-2xl pointer-events-none" />

      {/* Visual Header Banner */}
      <div className="bg-slate-950/40 p-8 border-b border-white/5 relative overflow-hidden">
        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-2 bg-cyan-500/15 border border-cyan-500/25 w-fit px-3 py-1 rounded-full text-[10px] font-bold tracking-widest uppercase text-cyan-300">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span>Co-Hydrate Live</span>
          </div>
          <h2 className="text-xl font-bold uppercase tracking-wider text-slate-100 mt-2">
            {presetInviteCode 
              ? (presetGroupName ? `Join ${presetGroupName}` : "Accept Invitation!")
              : "Track Water Together"}
          </h2>
          <p className="text-slate-400 text-xs mt-1 leading-relaxed">
            {presetInviteCode 
              ? (presetGroupName 
                  ? `You have been invited to align with "${presetGroupName}"! Type your name and hydration goal below to complete setting up.`
                  : "You have been invited to enter this collaborative circle! Specify your preferred name and hydration goal to complete joining.")
              : "Create or join a Shared Hydration Circle to track daily water intakes in real-time, send cheer-ups, and co-motivate your friends."}
          </p>
        </div>
      </div>

      {/* Tabs Switcher */}
      <div className="flex border-b border-white/5 bg-slate-950/20">
        <button
          type="button"
          onClick={() => setActiveTab("create")}
          className={`flex-1 py-4 text-center text-xs font-bold uppercase tracking-wider transition-all duration-300 border-b-2 ${
            activeTab === "create"
              ? "border-cyan-400 text-cyan-300 bg-cyan-400/5"
              : "border-transparent text-slate-450 hover:text-slate-200"
          } cursor-pointer`}
        >
          <div className="flex items-center justify-center gap-2">
            <Plus className="w-4 h-4" />
            <span>Create Circle</span>
          </div>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("join")}
          className={`flex-1 py-4 text-center text-xs font-bold uppercase tracking-wider transition-all duration-300 border-b-2 ${
            activeTab === "join"
              ? "border-cyan-400 text-cyan-300 bg-cyan-400/5"
              : "border-transparent text-slate-450 hover:text-slate-200"
          } cursor-pointer`}
        >
          <div className="flex items-center justify-center gap-2">
            <Users className="w-4 h-4" />
            <span>Join Circle</span>
          </div>
        </button>
      </div>

      <div className="p-6.5 space-y-4">
        {errorMsg && (
          <div className="p-3.5 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-300 text-xs font-bold flex items-center gap-2 animate-[pulse_2s_infinite]">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={activeTab === "create" ? handleCreateSubmit : handleJoinSubmit} className="space-y-4">
          
          {/* User Information Profile Box */}
          <div className="space-y-4 bg-slate-950/30 p-4 rounded-2xl border border-white/5">
            <h3 className="text-[10px] font-bold text-slate-40 tracking-widest uppercase flex items-center gap-1.5 text-cyan-400/80">
              <Droplet className="w-3.5 h-3.5" />
              Your Profile Input
            </h3>
            
            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Your Name</label>
              <input
                type="text"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                placeholder="e.g. Maya Chen"
                required
                className="w-full text-xs px-3.5 py-2.5 rounded-xl bg-slate-950/60 border border-white/10 text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-cyan-400 focus:border-transparent transition-all"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                Daily Goal (ml)
              </label>
              <div className="relative">
                <input
                  type="number"
                  min="500"
                  max="10000"
                  value={dailyTarget}
                  onChange={(e) => setDailyTarget(Number(e.target.value))}
                  required
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl bg-slate-950/60 border border-white/10 text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-cyan-400 focus:border-transparent transition-all pr-12 font-bold"
                />
                <span className="absolute right-3.5 top-3.5 text-slate-450 text-[10px] font-bold">ML</span>
              </div>
            </div>
          </div>

          {/* Action Specific Input Field */}
          {activeTab === "create" ? (
            <div className="space-y-1 bg-slate-950/10 p-4 rounded-2xl border border-white/5 space-y-2">
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">New Circle Name</label>
              <input
                type="text"
                value={circleName}
                onChange={(e) => setCircleName(e.target.value)}
                placeholder="e.g. Office Coffee Dodgers"
                required={activeTab === "create"}
                className="w-full text-xs px-3.5 py-2.5 rounded-xl bg-slate-950/60 border border-white/10 text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-cyan-400 focus:border-transparent transition-all"
              />
              <p className="text-[10px] text-slate-400 font-medium">Any friends with this circle ID can log collaboratively.</p>
            </div>
          ) : (
            <div className="space-y-1 bg-slate-950/10 p-4 rounded-2xl border border-white/5 space-y-2">
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Circle Invite Code</label>
              <input
                type="text"
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value)}
                placeholder="e.g. WTR-1234"
                required={activeTab === "join"}
                className="w-full text-xs px-3.5 py-2.5 rounded-xl bg-slate-950/60 border border-white/10 text-cyan-300 font-mono font-bold tracking-widest placeholder:font-normal placeholder:tracking-normal focus:outline-none focus:ring-1 focus:ring-cyan-400 focus:border-transparent transition-all uppercase"
              />
              <p className="text-[10px] text-slate-400 font-medium">Verify code and synchronize with other users.</p>
            </div>
          )}

          {/* Submit Action button with neon background */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full mt-2 bg-gradient-to-r from-sky-500 to-cyan-500 hover:from-sky-400 hover:to-cyan-400 text-slate-950 font-bold uppercase tracking-wider py-3 px-4 rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-all shadow-[0_0_20px_rgba(34,211,238,0.15)] active:scale-98 disabled:opacity-50 disabled:cursor-not-allowed text-xs group"
          >
            <span>{isLoading ? "Synchronizing database..." : activeTab === "create" ? "Establish Circle" : "Align to Invitation"}</span>
            <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 text-slate-950" />
          </button>
        </form>
      </div>

      <div className="bg-slate-950/40 border-t border-white/5 px-6 py-4.5 flex items-center justify-between text-[10px] text-slate-500 font-bold uppercase tracking-widest">
        <span>Instant stream peer link</span>
        <span>Secure & Safe</span>
      </div>
    </div>
  );
}
