import React from "react";
import { Droplet } from "lucide-react";

interface WaterWaveProps {
  percentage: number; // 0 to 100+
}

export default function WaterWave({ percentage }: WaterWaveProps) {
  const displayPercent = Math.min(Math.round(percentage), 100);

  return (
    <div className="relative w-64 h-64 sm:w-72 sm:h-72 mx-auto rounded-full bg-slate-950/40 border-2 border-cyan-400/50 shadow-[0_0_50px_rgba(34,211,238,0.25)] flex items-center justify-center overflow-hidden transition-all duration-300">
      
      {/* Immersive Animated Fluid Wave */}
      <div 
        className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-sky-650 via-cyan-500 to-cyan-400 transition-all duration-1000 ease-out"
        style={{ height: `${displayPercent}%`, opacity: 0.35 }}
      >
        {/* Animated wave SVGs */}
        <div className="absolute top-0 left-0 right-0 h-4 overflow-hidden -mt-3.5">
          <svg className="w-[200%] h-4 fill-cyan-400 opacity-90 animate-[wave_4s_infinite_linear]" viewBox="0 0 1200 120" preserveAspectRatio="none">
            <path d="M0,60 C150,110 350,10 500,60 C650,110 850,10 1000,60 C1150,110 1350,10 1500,60 L1500,120 L0,120 Z"></path>
          </svg>
        </div>
        <div className="absolute top-0 left-[-50%] right-0 h-4 overflow-hidden -mt-2.5">
          <svg className="w-[200%] h-4 fill-sky-400 opacity-60 animate-[wave_6s_infinite_linear]" viewBox="0 0 1200 120" preserveAspectRatio="none">
            <path d="M0,50 C150,90 350,10 500,50 C650,90 850,10 1000,50 C1150,90 1350,10 1500,50 L1500,120 L0,120 Z"></path>
          </svg>
        </div>
      </div>

      {/* Hologram ambient light glow */}
      <div className="absolute inset-0 bg-radial-gradient(circle_at_center,rgba(34,211,238,0.05)_0%,transparent_75%) pointer-events-none" />

      {/* Gloss reflection overlay simulating rounded sphere cover */}
      <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/5 to-white/10 pointer-events-none rounded-full" />
      <div className="absolute top-3 left-10 right-10 h-16 bg-gradient-to-b from-white/10 to-transparent rounded-full filter blur-[1px] opacity-70" />

      {/* Center percentage label readout */}
      <div className="relative z-10 text-center select-none pt-4">
        <div className="inline-flex p-2 bg-cyan-400/10 text-cyan-300 rounded-full mb-1.5 border border-cyan-400/20 shadow-[0_0_15px_rgba(34,211,238,0.1)]">
          <Droplet className="w-6 h-6 animate-pulse" />
        </div>
        <div className="text-6.5xl font-extralight tracking-tighter text-white text-shadow-[0_0_20px_rgba(255,255,255,0.35)] leading-none">
          {Math.round(percentage)}
          <span className="text-xl font-medium tracking-normal text-cyan-300/80 ml-0.5">%</span>
        </div>
        <div className="text-[10px] font-bold uppercase tracking-widest text-cyan-400/60 mt-2">
          OF DAILY TARGET
        </div>
      </div>

      <style>{`
        @keyframes wave {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
      `}</style>
    </div>
  );
}
