import React from "react";
import { Award, Flame, Heart, Zap, Star } from "lucide-react";
import { UserProgress, WaterIntake } from "../types";

interface LeaderboardProps {
  members: { [userId: string]: UserProgress };
  intakes: WaterIntake[];
  currentUserId: string;
  onCheer: (targetUserId: string) => void;
  onNudge: (targetUserId: string) => void;
  actionLoading: boolean;
}

export default function Leaderboard({
  members,
  intakes,
  currentUserId,
  onCheer,
  onNudge,
  actionLoading
}: LeaderboardProps) {
  const currentDateStr = new Date().toDateString();

  // Helper to calculate total intake today (local standard day) for a user
  const getUserIntakeToday = (userId: string) => {
    return intakes
      .filter(
        (it) =>
          it.userId === userId &&
          new Date(it.timestamp).toDateString() === currentDateStr
      )
      .reduce((sum, it) => sum + it.amount, 0);
  };

  // Convert member profiles, map their today's dynamic totals, and rank them
  const memberList = Object.values(members).map((member) => {
    const todayTotal = getUserIntakeToday(member.userId);
    const percent = Math.min(Math.round((todayTotal / member.dailyTarget) * 100), 150); // cap visual % at 150
    return {
      ...member,
      todayTotal,
      percent
    };
  });

  // Sort by percent progress descending
  const sortedMembers = [...memberList].sort((a, b) => b.percent - a.percent);

  return (
    <div className="glass-panel rounded-3xl p-6 border border-white/10 shadow-2xl text-white relative overflow-hidden">
      {/* Decorative Blur Spot */}
      <div className="absolute bottom-0 left-0 w-24 h-24 bg-sky-500/5 rounded-full blur-2xl pointer-events-none" />

      <div className="flex justify-between items-center mb-5.5 border-b border-white/5 pb-3.5">
        <div>
          <h3 className="text-xs font-bold tracking-wider uppercase text-slate-250 flex items-center gap-2">
            <Award className="w-5 h-5 text-amber-400" />
            <span>Circle Hydration Board</span>
          </h3>
          <p className="text-slate-400 text-[11px] mt-0.5">Ranked by daily objective completion</p>
        </div>
        <span className="text-[9px] font-black tracking-widest text-cyan-300 bg-cyan-400/10 px-2.5 py-1 rounded-md uppercase border border-cyan-400/15">
          {sortedMembers.length} STATUS
        </span>
      </div>

      <div className="space-y-4">
        {sortedMembers.map((member, index) => {
          const isCurrentUser = member.userId === currentUserId;
          const isTopRank = index === 0 && member.percent > 0;

          return (
            <div
              key={member.userId}
              className={`p-4 rounded-2xl border transition-all ${
                isCurrentUser
                  ? "bg-cyan-500/10 border-cyan-400/30 shadow-[0_0_15px_rgba(34,211,238,0.07)]"
                  : "bg-slate-950/20 border-white/5 hover:border-white/10 hover:bg-slate-950/30"
              }`}
            >
              <div className="flex items-center gap-3">
                {/* Ranking Emblem */}
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-white/5 text-slate-200 text-xs font-black flex items-center justify-center relative border border-white/10 shadow-sm">
                  {isTopRank ? (
                    <div className="absolute -top-1.5 -right-1 px-1 bg-amber-400 text-slate-950 rounded-full scale-100 transform flex items-center justify-center animate-bounce shadow-md">
                      <Star className="w-2.5 h-2.5 fill-slate-950" />
                    </div>
                  ) : null}
                  <span>#{index + 1}</span>
                </div>

                {/* Profile Meta */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs font-bold text-white tracking-wide truncate max-w-[120px]">
                      {member.userName}
                    </span>
                    {isCurrentUser && (
                      <span className="text-[8px] font-black bg-cyan-400 text-slate-950 px-2 py-0.5 rounded-full uppercase leading-none tracking-wider">
                        YOU
                      </span>
                    )}
                    {member.streakDays > 1 && (
                      <span className="text-[10px] font-bold text-orange-400 bg-orange-500/10 border border-orange-500/20 px-1.5 py-0.5 rounded-lg flex items-center gap-0.5 shadow-sm">
                        <Flame className="w-3 h-3 fill-orange-500 text-orange-500" />
                        <span>{member.streakDays} Days</span>
                      </span>
                    )}
                  </div>

                  <div className="flex items-baseline gap-1 mt-1 text-[11px] font-semibold text-slate-400">
                    <span className="text-cyan-300 font-extrabold">{member.todayTotal}</span>
                    <span className="text-slate-500">/ {member.dailyTarget} ml</span>
                  </div>
                </div>

                {/* Completed % */}
                <div className="text-right flex-shrink-0">
                  <span className={`text-base font-black tracking-tight ${
                    member.percent >= 100 ? "text-cyan-300" : member.percent >= 50 ? "text-sky-400" : "text-amber-400"
                  }`}>
                    {member.percent}%
                  </span>
                </div>
              </div>

              {/* Progress Slider Bar */}
              <div className="h-1.5 w-full bg-slate-950/60 rounded-full mt-3 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-1000 ease-out ${
                    member.percent >= 100 
                      ? "bg-gradient-to-r from-cyan-400 to-sky-400" 
                      : member.percent >= 50
                        ? "bg-gradient-to-r from-sky-450 to-indigo-505"
                        : "bg-gradient-to-r from-amber-450 to-orange-505"
                  }`}
                  style={{ width: `${Math.min(member.percent, 100)}%` }}
                />
              </div>

              {/* Action Board (Only show social actions for other members) */}
              {!isCurrentUser && (
                <div className="flex gap-2 mt-3.5 border-t border-white/5 pt-3 justify-end items-center">
                  <span className="text-[9px] font-bold text-slate-500 mr-auto uppercase tracking-wider">Send Vibes</span>
                  
                  {/* High Five */}
                  <button
                    type="button"
                    onClick={() => onCheer(member.userId)}
                    disabled={actionLoading}
                    className="px-2.5 py-1.5 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white border border-white/5 hover:border-white/10 text-[11px] font-bold rounded-lg flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer disabled:opacity-50"
                  >
                    <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-500" />
                    <span>High-Five</span>
                  </button>

                  {/* Nudge */}
                  <button
                    type="button"
                    onClick={() => onNudge(member.userId)}
                    disabled={actionLoading}
                    className="px-2.5 py-1.5 bg-cyan-400/10 text-cyan-300 hover:bg-cyan-400/20 text-[11px] font-bold rounded-lg flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer border border-cyan-400/20 disabled:opacity-50"
                  >
                    <Zap className="w-3.5 h-3.5 fill-cyan-400 text-cyan-400 animate-pulse" />
                    <span>Nudge</span>
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
