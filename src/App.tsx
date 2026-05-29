import React, { useState, useEffect, useCallback } from "react";
import {
  Users,
  Share2,
  Copy,
  Check,
  RefreshCw,
  LogOut,
  Sliders,
  Sparkles,
  Info,
  ChevronRight,
  Droplets,
  Award,
  CircleHelp,
  Plus,
  Compass,
  Coins
} from "lucide-react";
import WaterWave from "./components/WaterWave";
import CreateJoinCircle from "./components/CreateJoinCircle";
import AIAnalyst from "./components/AIAnalyst";
import Leaderboard from "./components/Leaderboard";
import ActivityFeed from "./components/ActivityFeed";
import { CircleGroup, WaterIntake, AIMeasureResponse, CircleActivity } from "./types";

export default function App() {
  // Client identifiers
  const [userId, setUserId] = useState<string>(() => {
    let id = localStorage.getItem("h2o_user_id");
    if (!id) {
      id = "user_" + Math.random().toString(36).substring(2, 9);
      localStorage.setItem("h2o_user_id", id);
    }
    return id;
  });

  const [userName, setUserName] = useState<string>(() => {
    return localStorage.getItem("h2o_user_name") || "";
  });

  const [dailyTarget, setDailyTarget] = useState<number>(() => {
    return Number(localStorage.getItem("h2o_daily_target")) || 2000;
  });

  // Group Circle data
  const [groupId, setGroupId] = useState<string | null>(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const paramGroup = urlParams.get("group");
    return paramGroup || localStorage.getItem("h2o_group_id") || null;
  });

  const [group, setGroup] = useState<CircleGroup | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // Quick custom intake addition states
  const [customAmount, setCustomAmount] = useState(250);
  const [customType, setCustomType] = useState("water");
  const [customNotes, setCustomNotes] = useState("");
  const [showGoalSettings, setShowGoalSettings] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);

  // Invite parameter in URL detection (for auto config join)
  const isUrlInvited = new URLSearchParams(window.location.search).has("group");

  // Save current profile parameters back to localStorage
  const saveProfile = (name: string, target: number) => {
    setUserName(name);
    setDailyTarget(target);
    localStorage.setItem("h2o_user_name", name);
    localStorage.setItem("h2o_daily_target", String(target));
  };

  // Fetch the current group circle state
  const fetchGroupState = useCallback(async (id: string, silent = false) => {
    if (!silent) setLoading(true);
    try {
      const response = await fetch(`/api/groups/${id}?t=${Date.now()}`);
      if (response.status === 404) {
        setGroupId(null);
        setGroup(null);
        localStorage.removeItem("h2o_group_id");

        // Clear Group parameter from URL safely
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.has("group")) {
          urlParams.delete("group");
          const append = urlParams.toString() ? `?${urlParams.toString()}` : "";
          const cleanUrl = `${window.location.origin}${window.location.pathname}${append}`;
          window.history.replaceState({ path: cleanUrl }, "", cleanUrl);
        }

        if (!silent) {
          setErrorMsg("The requested Circle does not exist or has expired. You have been redirected to the landing page.");
        }
        return;
      }

      if (!response.ok) {
        throw new Error("Could not retrieve Circle details. It may have been expired.");
      }
      const data = await response.json();
      setGroup(data);
      setErrorMsg(null);
    } catch (err) {
      console.error(err);
      if (!silent) setErrorMsg(err instanceof Error ? err.message : "Error syncing details.");
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  // Poll server state to stay in-sync in real-time
  useEffect(() => {
    if (!groupId) return;
    
    // Initial fetch
    fetchGroupState(groupId);

    // Continuous long timer polling every 3 seconds for snappy collaboration feel
    const interval = setInterval(() => {
      fetchGroupState(groupId, true);
    }, 3000);

    return () => clearInterval(interval);
  }, [groupId, fetchGroupState]);

  // Adjust URL to include group ID if shareable, without causing full page refresh
  useEffect(() => {
    if (groupId) {
      const newUrl = `${window.location.origin}${window.location.pathname}?group=${groupId}`;
      if (window.location.href !== newUrl) {
        window.history.replaceState({ path: newUrl }, "", newUrl);
      }
      localStorage.setItem("h2o_group_id", groupId);
    } else {
      const cleanUrl = `${window.location.origin}${window.location.pathname}`;
      if (window.location.href !== cleanUrl) {
        window.history.replaceState({ path: cleanUrl }, "", cleanUrl);
      }
      localStorage.removeItem("h2o_group_id");
    }
  }, [groupId]);

  // Handle Circle Creation
  const handleCreateCircle = async (circleName: string, target: number, creatorName: string) => {
    // Save locally
    saveProfile(creatorName, target);
    setLoading(true);
    setErrorMsg(null);

    try {
      const response = await fetch("/api/groups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: circleName,
          creatorName,
          creatorId: userId,
          dailyTarget: target
        })
      });

      if (!response.ok) {
        throw new Error("Unable to create circle.");
      }

      const newGroup = await response.json();
      setGroup(newGroup);
      setGroupId(newGroup.id);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Error creating shared circle workspace");
    } finally {
      setLoading(false);
    }
  };

  // Handle Circle Joining
  const handleJoinCircle = async (inviteCode: string, target: number, joinerName: string) => {
    // Save locally
    saveProfile(joinerName, target);
    setLoading(true);
    setErrorMsg(null);

    try {
      const response = await fetch("/api/groups/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          inviteCode,
          userId,
          userName: joinerName,
          dailyTarget: target
        })
      });

      if (!response.ok) {
        const errJson = await response.json();
        throw new Error(errJson.error || "Could not find a matching Circle.");
      }

      const joinedGroup = await response.json();
      setGroup(joinedGroup);
      setGroupId(joinedGroup.id);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Error joining Circle database.");
    } finally {
      setLoading(false);
    }
  };

  // Handle logging a new intake
  const handleAddIntake = async (amount: number, type: string, notes = "") => {
    if (!groupId) return;
    setActionLoading(true);
    try {
      const response = await fetch(`/api/groups/${groupId}/intake`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          amount,
          type,
          notes
        })
      });

      if (response.ok) {
        const data = await response.json();
        setGroup(data.group);
      }
    } catch (err) {
      console.error("Error logging intake value:", err);
    } finally {
      setActionLoading(false);
    }
  };

  // Handle deleting/undoing intake
  const handleDeleteIntake = async (intakeId: string) => {
    if (!groupId) return;
    try {
      const response = await fetch(`/api/groups/${groupId}/intake/${intakeId}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId })
      });

      if (response.ok) {
        const data = await response.json();
        setGroup(data.group);
      }
    } catch (err) {
      console.error("Error deleting intake:", err);
    }
  };

  // Handle sending a high-five cheer or nudge
  const handleInteraction = async (targetUserId: string, type: "cheer" | "nudge") => {
    if (!groupId) return;
    setActionLoading(true);
    try {
      const response = await fetch(`/api/groups/${groupId}/activity`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          userId,
          targetUserId
        })
      });

      if (response.ok) {
        const data = await response.json();
        setGroup(data);
      }
    } catch (err) {
      console.error("Error sending vibe interaction:", err);
    } finally {
      setActionLoading(false);
    }
  };

  // Handle beverage analyzer queries using Gemini API proxy
  const handleAnalyzeQuery = async (queryText: string): Promise<AIMeasureResponse | null> => {
    const response = await fetch("/api/ai/analyze-beverage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: queryText })
    });
    
    if (!response.ok) {
      const errPayload = await response.json();
      throw new Error(errPayload.error || "Failed searching beverage specs.");
    }

    return await response.json();
  };

  // Copy shareable link containing URL parameter
  const handleCopyLink = () => {
    if (!groupId) return;
    const shareableUrl = `${window.location.origin}${window.location.pathname}?group=${groupId}`;
    navigator.clipboard.writeText(shareableUrl);
    setCopiedInvite(true);
    setTimeout(() => setCopiedInvite(false), 2000);
  };

  // Leave active Circle
  const handleLeaveCircle = () => {
    if (!isLeaving) {
      setIsLeaving(true);
      // Auto-reset confirmation button status after 4 seconds
      setTimeout(() => {
        setIsLeaving(false);
      }, 4000);
    } else {
      setGroupId(null);
      setGroup(null);
      setIsLeaving(false);
    }
  };

  // Recalculates today's total progress (local standard day) for the active user
  const todayDateStr = new Date().toDateString();
  const todayUserIntake = group
    ? group.intakes
        .filter((it) => it.userId === userId && new Date(it.timestamp).toDateString() === todayDateStr)
        .reduce((sum, it) => sum + it.amount, 0)
    : 0;

  const currentPercent = Math.round((todayUserIntake / dailyTarget) * 100);
  
  // Track whether player enjoys official membership status in the active group
  const isJoined = !!(group && group.members && group.members[userId]);

  return (
    <div className="min-h-screen bg-[#030712] text-slate-100 antialiased font-sans relative pb-12">
      {/* Immersive background aura mapping */}
      <div className="immersive-atmosphere" />

      {/* Top Notification Toast of invite */}
      {isUrlInvited && !groupId && (
        <div className="bg-cyan-500/15 border-b border-cyan-400/20 text-cyan-300 text-xs px-4 py-3 font-bold text-center flex items-center justify-center gap-2 animate-[slideDown_0.3s_ease-out] tracking-wide">
          <Sparkles className="w-4 h-4 text-cyan-400 animate-pulse" />
          <span>You have been invited to join a Hydration Circle! Setup your parameters below to log in real-time.</span>
        </div>
      )}

      {/* Main Orchestrator */}
      {!isJoined ? (
        <div className="py-20 px-4 relative">
          <div className="text-center mb-10">
            <h1 className="text-4xl font-black text-white tracking-widest flex items-center justify-center gap-2 text-shadow-[0_0_20px_rgba(34,211,238,0.25)]">
              <span className="text-4xl text-cyan-300 animate-pulse">💧</span>
              <span>H2O SYNC</span>
            </h1>
            <p className="text-slate-400 text-xs font-bold uppercase tracking-wider mt-2.5">
              {group ? `You are invited to join "${group.name}"` : "Real-time collaborative hydration analytics"}
            </p>
          </div>
          
          <CreateJoinCircle
            onCircleCreated={handleCreateCircle}
            onCircleJoined={handleJoinCircle}
            isLoading={loading}
            errorMsg={errorMsg}
            initialUserName={userName}
            initialTarget={dailyTarget}
            presetInviteCode={group ? group.inviteCode : undefined}
            presetGroupName={group ? group.name : undefined}
          />
        </div>
      ) : (
        <div className="flex flex-col min-h-screen">
          {/* Main Top Header Navbar info */}
          <header className="sticky top-0 z-40 bg-slate-950/60 backdrop-blur-md border-b border-white/10 px-4 md:px-8 py-4.5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <span className="text-2xl pt-1">💧</span>
              <div>
                <h1 className="text-sm font-black text-cyan-300 tracking-widest leading-none uppercase">
                  H2O SYNC
                </h1>
                <span className="text-[10px] text-slate-400 font-bold block mt-1 uppercase tracking-widest">
                  Circle: {group.name}
                </span>
              </div>
            </div>

            {/* Middle Profile & Target Info */}
            <div className="flex items-center gap-4 flex-wrap">
              {/* Profile Pill */}
              <div className="flex items-center gap-3 bg-slate-950/50 border border-white/10 px-3.5 py-1.5 rounded-xl text-xs font-semibold">
                <div className="w-6 h-6 rounded-full bg-cyan-400/10 text-cyan-300 text-xs font-black flex items-center justify-center uppercase border border-cyan-400/20">
                  {userName.substring(0, 2) || "U"}
                </div>
                <div>
                  <div className="text-white font-bold max-w-[100px] truncate">{userName}</div>
                  <div className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Goal: {dailyTarget}ML</div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGoalSettings(!showGoalSettings)}
                  title="Adjust custom water target"
                  className="p-1 hover:bg-white/5 rounded text-slate-400 hover:text-white cursor-pointer transition-colors"
                >
                  <Sliders className="w-3.5 h-3.5 text-cyan-400" />
                </button>
              </div>

              {/* Invite Compartment Box */}
              <div className="flex items-center gap-2 bg-slate-950/50 border border-white/10 p-1 pl-3.5 pr-1.5 rounded-xl text-xs font-semibold">
                <span className="text-cyan-300 text-[10px] font-bold uppercase tracking-widest">Code: {group.inviteCode}</span>
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="px-3 py-1.5 bg-cyan-400 hover:bg-cyan-305 text-slate-950 rounded-lg font-black text-[10px] uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-all active:scale-95 shadow-[0_0_15px_rgba(34,211,238,0.2)]"
                >
                  {copiedInvite ? (
                    <>
                      <Check className="w-3 h-3 text-slate-950" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3 text-slate-950" />
                      <span>Share</span>
                    </>
                  )}
                </button>
              </div>

              {/* Leave Button */}
              <button
                type="button"
                onClick={handleLeaveCircle}
                title={isLeaving ? "Click once more to confirm leaving this dashboard" : "Leave Circle"}
                className={`p-2.5 rounded-xl active:scale-95 transition-all cursor-pointer flex items-center gap-1.5 border transition-all duration-300 ${
                  isLeaving
                    ? "bg-rose-500/20 border-rose-500 text-rose-400 px-3.5 shadow-[0_0_15px_rgba(239,68,68,0.3)] animate-pulse"
                    : "bg-slate-950/50 border-white/10 hover:bg-rose-500/10 hover:border-rose-500/25 hover:text-rose-450 text-slate-400"
                }`}
              >
                <LogOut className="w-4 h-4" />
                {isLeaving && (
                  <span className="text-[10px] font-black uppercase tracking-widest text-rose-400 animate-fade-in">
                    Confirm Leave?
                  </span>
                )}
              </button>
            </div>
          </header>

          {/* Goal Setting Form popover */}
          {showGoalSettings && (
            <div className="bg-slate-950 p-6 border-b border-white/10 flex flex-wrap items-center justify-between gap-4 text-xs font-semibold animate-[slideDown_0.2s_ease-out] text-white">
              <div className="flex items-center gap-2">
                <Info className="w-4 h-4 text-cyan-400" />
                <span className="text-slate-205">Update your Target Water Goal or Profile Name for this dashboard:</span>
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="text"
                  value={userName}
                  onChange={(e) => saveProfile(e.target.value, dailyTarget)}
                  placeholder="Your Name"
                  className="px-3 py-2 rounded-lg bg-slate-900 border border-white/10 text-xs focus:outline-none focus:ring-1 focus:ring-cyan-400 text-white"
                />
                <input
                  type="number"
                  min="500"
                  value={dailyTarget}
                  onChange={(e) => saveProfile(userName, Number(e.target.value))}
                  placeholder="Target ml"
                  className="w-24 px-3 py-2 rounded-lg bg-slate-900 border border-white/10 text-xs focus:outline-none focus:ring-1 focus:ring-cyan-400 text-white font-bold"
                />
                <button
                  type="button"
                  onClick={() => setShowGoalSettings(false)}
                  className="px-3.5 py-2 bg-cyan-400 text-slate-950 hover:bg-cyan-300 font-bold text-xs rounded-lg cursor-pointer"
                >
                  Apply
                </button>
              </div>
            </div>
          )}

          {/* Main Dashboard Layout Area */}
          <main className="flex-1 p-4 md:p-8 max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-6 items-start relative z-10">
            
            {/* LEFT SIDE: Intake Tracker, Wave, Quick Console (Columns 1-7) */}
            <section className="lg:col-span-7 space-y-6">
              
              {/* Core Wave Tracker Progress Dashboard */}
              <div className="glass-panel rounded-3xl border border-white/10 shadow-2xl p-8 text-center relative overflow-hidden">
                <div className="absolute top-4 left-4 bg-cyan-400/10 text-cyan-300 text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-md border border-cyan-400/20 shadow-sm">
                  TODAY'S SYSTEM STAT
                </div>

                <div className="py-6">
                  <WaterWave percentage={currentPercent} />
                </div>

                {/* Dashboard calculations indicators */}
                <div className="grid grid-cols-3 gap-4 border-t border-white/5 pt-6 mt-4.5">
                  <div>
                    <span className="text-[9px] font-bold text-slate-550 uppercase tracking-widest block">Intake Today</span>
                    <span className="text-2xl font-black text-white mt-1 block tracking-tight">
                      {todayUserIntake}
                      <span className="text-xs font-semibold text-cyan-300 ml-0.5">ml</span>
                    </span>
                  </div>
                  <div>
                    <span className="text-[9px] font-bold text-slate-550 uppercase tracking-widest block">Daily Goal</span>
                    <span className="text-2xl font-black text-white mt-1 block tracking-tight">
                      {dailyTarget}
                      <span className="text-xs font-semibold text-cyan-300 ml-0.5">ml</span>
                    </span>
                  </div>
                  <div>
                    <span className="text-[9px] font-bold text-slate-550 uppercase tracking-widest block">Remaining</span>
                    <span className="text-2xl font-black text-white mt-1 block tracking-tight">
                      {Math.max(0, dailyTarget - todayUserIntake)}
                      <span className="text-xs font-semibold text-cyan-300 ml-0.5">ml</span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Quick Drink addition options console panel */}
              <div className="glass-panel rounded-3xl border border-white/10 shadow-2xl p-6.5">
                <h3 className="text-xs font-extrabold text-slate-205 uppercase tracking-wider mb-4.5 flex items-center gap-1.5">
                  <Droplets className="w-4 h-4 text-cyan-400" />
                  Quick Drink Log
                </h3>

                {/* Grid of standard rapid add water cups */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6.5">
                  {[
                    { amount: 250, label: "Small Cup", emoji: "💧", type: "water" },
                    { amount: 350, label: "Regular Mug", emoji: "🥛", type: "water" },
                    { amount: 500, label: "Large Bottle", emoji: "🥤", type: "water" },
                    { amount: 750, label: "Sports Thermos", emoji: "🧉", type: "water" }
                  ].map((preset, index) => (
                    <button
                      key={index}
                      type="button"
                      disabled={actionLoading}
                      onClick={() => handleAddIntake(preset.amount, preset.type, preset.label)}
                      className="p-3 bg-slate-950/40 hover:bg-cyan-400/10 border border-white/5 hover:border-cyan-400/20 text-center rounded-2xl active:scale-[97%] transition-all cursor-pointer group disabled:opacity-50"
                    >
                      <span className="text-2.5xl block mb-1.5 transition-transform group-hover:scale-110">
                        {preset.emoji}
                      </span>
                      <span className="block text-white font-extrabold text-xs">
                        +{preset.amount}ml
                      </span>
                      <span className="block text-slate-450 text-[9px] font-semibold mt-0.5 uppercase tracking-wide">
                        {preset.label}
                      </span>
                    </button>
                  ))}
                </div>

                <hr className="border-white/5 mb-5" />

                {/* Custom Add Water Intake slider form */}
                <div className="space-y-4">
                  <h4 className="text-[9px] font-black tracking-widest text-slate-400 uppercase block mb-3">
                    Custom Log Parameters
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
                    {/* Size Selector Slider */}
                    <div className="sm:col-span-4 space-y-1.5">
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Volume (ml)</label>
                      <div className="relative">
                        <input
                          type="number"
                          min="50"
                          max="2000"
                          step="50"
                          value={customAmount}
                          onChange={(e) => setCustomAmount(Number(e.target.value))}
                          className="w-full text-xs px-3 py-2.5 rounded-xl bg-slate-950/60 border border-white/10 text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-cyan-305 font-bold"
                        />
                        <span className="absolute right-3.5 top-3 text-slate-500 text-[10px] font-bold">ML</span>
                      </div>
                    </div>

                    {/* Drink Type Selector */}
                    <div className="sm:col-span-4 space-y-1.5">
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Drink Type</label>
                      <select
                        value={customType}
                        onChange={(e) => setCustomType(e.target.value)}
                        className="w-full text-xs px-3 py-2.5 rounded-xl bg-slate-950/60 border border-white/10 text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-cyan-305 font-bold cursor-pointer"
                      >
                        <option value="water" className="bg-[#030712] text-white">Pure Water 💧</option>
                        <option value="tea" className="bg-[#030712] text-white">Herbal Tea 🍵</option>
                        <option value="coffee" className="bg-[#030712] text-white">Coffee ☕</option>
                        <option value="soda" className="bg-[#030712] text-white">Sweet Soda 🥤</option>
                        <option value="juice" className="bg-[#030712] text-white">Fresh Juice 🧃</option>
                        <option value="custom" className="bg-[#030712] text-white">Other Beverage 🍹</option>
                      </select>
                    </div>

                    {/* Short optional notes description */}
                    <div className="sm:col-span-4 space-y-1.5">
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Log Notes</label>
                      <input
                        type="text"
                        value={customNotes}
                        onChange={(e) => setCustomNotes(e.target.value)}
                        placeholder="e.g. morning workout"
                        className="w-full text-xs px-3 py-2.5 rounded-xl bg-slate-950/60 border border-white/10 text-white focus:outline-none focus:ring-1 focus:ring-cyan-305"
                      />
                    </div>
                  </div>

                  {/* Add Custom Submission Button */}
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => {
                      handleAddIntake(customAmount, customType, customNotes.trim() || "Custom drink");
                      setCustomNotes("");
                    }}
                    className="w-full py-3 mt-2 bg-cyan-400 hover:bg-cyan-300 text-slate-950 rounded-xl text-xs font-black uppercase tracking-wider active:scale-[99%] transition-all cursor-pointer disabled:bg-slate-300 disabled:text-slate-500 shadow-[0_0_15px_rgba(34,211,238,0.15)]"
                  >
                    Add Custom Log (+{customAmount}ml)
                  </button>
                </div>
              </div>

            </section>

            {/* RIGHT SIDE: Users Leaderboard, AI Helper, Activity Feed (Columns 8-12) */}
            <section className="lg:col-span-5 space-y-6">
              
              {/* Gemini AI Beverage recogniser */}
              <AIAnalyst
                onAddIntake={handleAddIntake}
                isLoading={actionLoading}
                onAnalyze={handleAnalyzeQuery}
              />

              {/* Real-time board leader list of shared users progress */}
              <Leaderboard
                members={group.members}
                intakes={group.intakes}
                currentUserId={userId}
                onCheer={(target) => handleInteraction(target, "cheer")}
                onNudge={(target) => handleInteraction(target, "nudge")}
                actionLoading={actionLoading}
              />

              {/* Scrollable Circle activity streams */}
              <ActivityFeed
                activities={group.activities}
                intakes={group.intakes}
                currentUserId={userId}
                onDeleteIntake={handleDeleteIntake}
              />

            </section>

          </main>

          {/* Collaborative interactive Footer */}
          <footer className="border-t border-white/5 mt-12 py-10 px-4 text-center text-xs text-slate-400 font-semibold flex flex-col items-center gap-1.5">
            <span className="flex items-center gap-1">
              <span>H2O SYNC Collaborative Shared Dashboard</span>
              <span>•</span>
              <span className="text-cyan-400 font-extrabold uppercase tracking-widest text-[10px]">Real-time Synced Loop</span>
            </span>
            <span className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">
              Pass your URL ending with ?group={group.id} to track co-hydrations live with anyone.
            </span>
          </footer>
        </div>
      )}
    </div>
  );
}
