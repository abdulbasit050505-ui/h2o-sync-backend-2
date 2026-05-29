import React, { useState } from "react";
import { History, Heart, Zap, Trash2, MessageSquareCode, Check } from "lucide-react";
import { CircleActivity, WaterIntake } from "../types";

interface ActivityFeedProps {
  activities: CircleActivity[];
  intakes: WaterIntake[];
  currentUserId: string;
  onDeleteIntake: (intakeId: string) => void;
}

export default function ActivityFeed({
  activities,
  intakes,
  currentUserId,
  onDeleteIntake
}: ActivityFeedProps) {
  const [activeTab, setActiveTab] = useState<"circle" | "my-logs">("circle");

  // Format relative time e.g. "Just now", "3m ago", "1h ago"
  const formatTime = (isoString: string) => {
    try {
      const date = new Date(isoString);
      const diffMs = Date.now() - date.getTime();
      const diffS = Math.floor(diffMs / 1000);
      const diffM = Math.floor(diffS / 60);
      const diffH = Math.floor(diffM / 60);

      if (diffS < 60) return "just now";
      if (diffM < 60) return `${diffM}m ago`;
      if (diffH < 24) return `${diffH}h ago`;
      return date.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      });
    } catch (e) {
      return "some time ago";
    }
  };

  // Sort intakes descending to show latest logs first
  const sortedMyIntakes = [...intakes]
    .filter((it) => it.userId === currentUserId)
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  return (
    <div className="glass-panel rounded-3xl p-6 border border-white/10 shadow-2xl text-white relative overflow-hidden">
      {/* Decorative Atmosphere Bulb */}
      <div className="absolute top-0 left-0 w-24 h-24 bg-cyan-400/5 rounded-full blur-2xl pointer-events-none" />

      <div className="flex border-b border-white/5 pb-3 mb-5 justify-between items-center">
        <h3 className="text-xs font-bold tracking-wider uppercase text-slate-200 flex items-center gap-2">
          <History className="text-slate-400 w-5 h-5" />
          <span>Hydration Stream</span>
        </h3>

        {/* Tab filters */}
        <div className="flex bg-slate-950/40 p-0.5 rounded-lg text-xs font-bold uppercase tracking-wider">
          <button
            type="button"
            onClick={() => setActiveTab("circle")}
            className={`px-3 py-1.5 rounded-md cursor-pointer transition-all ${
              activeTab === "circle" ? "bg-cyan-400/10 text-cyan-300 border border-cyan-400/20 shadow-sm" : "text-slate-500 hover:text-slate-300 border border-transparent"
            }`}
          >
            Circle
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("my-logs")}
            className={`px-3 py-1.5 rounded-md cursor-pointer transition-all ${
              activeTab === "my-logs" ? "bg-cyan-400/10 text-cyan-300 border border-cyan-400/20 shadow-sm" : "text-slate-500 hover:text-slate-300 border border-transparent"
            }`}
          >
            My Entries
          </button>
        </div>
      </div>

      {activeTab === "circle" ? (
        <div className="space-y-4 max-h-[350px] overflow-y-auto pr-1">
          {activities.length === 0 ? (
            <div className="text-center py-10 text-slate-500 text-xs">
              <MessageSquareCode className="w-8 h-8 mx-auto mb-2.5 opacity-30 text-slate-400" />
              <span>No circle streams yet. invite team and start logging!</span>
            </div>
          ) : (
            activities.map((activity) => {
              const isCheer = activity.type === "cheer";
              const isNudge = activity.type === "nudge";
              const isJoin = activity.type === "join";

              return (
                <div key={activity.id} className="flex gap-3 text-xs leading-relaxed group animate-[fadeIn_0.2s_ease-out]">
                  {/* Bullet visual icon */}
                  <div className="flex-shrink-0 mt-0.5">
                    {isCheer ? (
                      <div className="w-6 h-6 rounded-full bg-rose-500/10 hover:scale-105 transition-all flex items-center justify-center border border-rose-500/25">
                        <Heart className="w-3.5 h-3.5 text-rose-450 fill-rose-500" />
                      </div>
                    ) : isNudge ? (
                      <div className="w-6 h-6 rounded-full bg-cyan-500/10 hover:scale-105 transition-all flex items-center justify-center border border-cyan-500/25">
                        <Zap className="w-3.5 h-3.5 text-cyan-350 fill-cyan-400 animate-[bounce_1s_infinite_linear]" />
                      </div>
                    ) : isJoin ? (
                      <div className="w-6 h-6 rounded-full bg-emerald-500/10 hover:scale-105 transition-all flex items-center justify-center border border-emerald-500/25">
                        <Check className="w-3.5 h-3.5 text-emerald-450 font-black" />
                      </div>
                    ) : (
                      <div className="w-6 h-6 rounded-full bg-white/5 hover:scale-105 transition-all flex items-center justify-center border border-white/10">
                        <span className="text-cyan-300 font-extrabold text-[10px]">💦</span>
                      </div>
                    )}
                  </div>

                  {/* Text details */}
                  <div className="flex-1">
                    <p className="text-slate-300">
                      <span className="font-bold text-white mr-1.5">{activity.userName}</span>
                      <span className="text-slate-350">{activity.content}</span>
                    </p>
                    <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block mt-0.5">
                      {formatTime(activity.timestamp)}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : (
        <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
          {sortedMyIntakes.length === 0 ? (
            <div className="text-center py-10 text-slate-500 text-xs">
              <span className="block mb-2 text-xl">🥤</span>
              <span>No beverage cups logged today yet.</span>
            </div>
          ) : (
            sortedMyIntakes.map((intake) => (
              <div
                key={intake.id}
                className="p-3.5 bg-slate-950/40 border border-white/5 hover:border-white/10 rounded-2xl flex items-center justify-between group text-xs animate-[fadeIn_0.2s_ease-out]"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-white text-sm">+{intake.amount}ml</span>
                    <span className="text-[9px] font-black bg-cyan-400/10 border border-cyan-400/20 text-cyan-300 px-2 py-0.5 rounded uppercase tracking-wider font-mono">
                      {intake.type}
                    </span>
                  </div>
                  {intake.notes && (
                    <p className="text-slate-400 italic text-[11px] mt-1">"{intake.notes}"</p>
                  )}
                  <span className="text-[9px] text-slate-500 block mt-1 uppercase tracking-wider font-bold">
                    {formatTime(intake.timestamp)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => onDeleteIntake(intake.id)}
                  title="Undo Log"
                  className="p-2.5 bg-white/5 hover:bg-rose-500/10 text-slate-400 hover:text-rose-400 rounded-xl active:scale-95 transition-all cursor-pointer opacity-100 sm:opacity-0 group-hover:opacity-100 border border-white/5"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
