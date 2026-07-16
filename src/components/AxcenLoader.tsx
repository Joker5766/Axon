'use client';

import React from 'react';

interface AxcenLoaderProps {
  text?: string;
}

export default function AxcenLoader({ text = 'Loading Axcen...' }: AxcenLoaderProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 select-none">
      <div className="relative flex items-center justify-center h-16 w-32 shrink-0">
        <style dangerouslySetInnerHTML={{ __html: `
          @keyframes axcen-flow-main {
            0% {
              stroke-dashoffset: 200;
            }
            100% {
              stroke-dashoffset: 0;
            }
          }
          @keyframes axcen-flow-branch {
            0% {
              stroke-dashoffset: 120;
            }
            100% {
              stroke-dashoffset: 0;
            }
          }
          @keyframes axcen-node-pulse {
            0%, 100% {
              transform: scale(1);
              opacity: 0.9;
            }
            50% {
              transform: scale(1.25);
              opacity: 1;
              filter: brightness(1.1) drop-shadow(0 0 3px currentColor);
            }
          }
          .animate-flow-main {
            stroke-dasharray: 45 155;
            animation: axcen-flow-main 2s linear infinite;
          }
          .animate-flow-branch {
            stroke-dasharray: 25 95;
            animation: axcen-flow-branch 2s linear infinite;
          }
          .animate-node-1 {
            transform-origin: 16px 32px;
            animation: axcen-node-pulse 2s ease-in-out infinite;
          }
          .animate-node-2 {
            transform-origin: 40px 32px;
            animation: axcen-node-pulse 2s ease-in-out infinite 0.35s;
          }
          .animate-node-3 {
            transform-origin: 64px 16px;
            animation: axcen-node-pulse 2s ease-in-out infinite 0.7s;
          }
          .animate-node-4 {
            transform-origin: 88px 32px;
            animation: axcen-node-pulse 2s ease-in-out infinite 1.05s;
          }
          .animate-node-5 {
            transform-origin: 112px 32px;
            animation: axcen-node-pulse 2s ease-in-out infinite 1.4s;
          }
        `}} />
        
        <svg className="w-full h-full overflow-visible" viewBox="0 0 128 64" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Base Background Lines */}
          <path d="M 16,32 L 112,32" stroke="#F1F5F9" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M 40,32 C 48,16 56,16 64,16 C 72,16 80,32 88,32" stroke="#F1F5F9" strokeWidth="4.5" strokeLinecap="round" />
          
          {/* Inner Rail Lines for Contrast */}
          <path d="M 16,32 L 112,32" stroke="#E2E8F0" strokeWidth="2" strokeLinecap="round" />
          <path d="M 40,32 C 48,16 56,16 64,16 C 72,16 80,32 88,32" stroke="#E2E8F0" strokeWidth="2" strokeLinecap="round" />

          {/* Animated Glow Flow Lines */}
          <path 
            d="M 16,32 L 112,32" 
            stroke="url(#mainGlow)" 
            strokeWidth="2.5" 
            strokeLinecap="round"
            className="animate-flow-main"
          />
          <path 
            d="M 40,32 C 48,16 56,16 64,16 C 72,16 80,32 88,32" 
            stroke="url(#branchGlow)" 
            strokeWidth="2.5" 
            strokeLinecap="round"
            className="animate-flow-branch"
          />

          {/* Nodes */}
          {/* Node 1 - Root Node */}
          <circle cx="16" cy="32" r="5" fill="#0F172A" stroke="#FFFFFF" strokeWidth="2" className="animate-node-1 text-slate-800" />
          
          {/* Node 2 - Split Node */}
          <circle cx="40" cy="32" r="4.5" fill="#6366F1" stroke="#FFFFFF" strokeWidth="2" className="animate-node-2 text-indigo-500" />
          
          {/* Node 3 - Branch Commit */}
          <circle cx="64" cy="16" r="4.5" fill="#A855F7" stroke="#FFFFFF" strokeWidth="2" className="animate-node-3 text-purple-500" />
          
          {/* Node 4 - Merge Node */}
          <circle cx="88" cy="32" r="4.5" fill="#6366F1" stroke="#FFFFFF" strokeWidth="2" className="animate-node-4 text-indigo-500" />
          
          {/* Node 5 - Leaf Node */}
          <circle cx="112" cy="32" r="5" fill="#10B981" stroke="#FFFFFF" strokeWidth="2" className="animate-node-5 text-emerald-500" />

          {/* Definitions */}
          <defs>
            <linearGradient id="mainGlow" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#6366F1" />
              <stop offset="50%" stopColor="#A855F7" />
              <stop offset="100%" stopColor="#10B981" />
            </linearGradient>
            <linearGradient id="branchGlow" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#6366F1" />
              <stop offset="100%" stopColor="#A855F7" />
            </linearGradient>
          </defs>
        </svg>
      </div>
      
      <p className="text-[10px] text-slate-400 font-extrabold tracking-widest uppercase animate-pulse font-sans mt-0.5">
        {text}
      </p>
    </div>
  );
}
