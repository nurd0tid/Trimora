// src/components/MoreTools.tsx
"use client";
import { useState } from "react";
import { FiScissors, FiType, FiMessageCircle, FiUser, FiCpu, FiImage, FiMonitor } from "react-icons/fi";

type T = { label: string; ai?: boolean; Icon: React.ElementType };
const BASE: T[] = [
  { label: "Long video to shorts", ai: true, Icon: FiScissors },
  { label: "Video translator", ai: true, Icon: FiType },
  { label: "Text to speech", ai: true, Icon: FiMessageCircle },
  { label: "AI dialogue scene", ai: true, Icon: FiMessageCircle },
  { label: "AI fashion model", ai: true, Icon: FiUser },
  { label: "Enhance quality", ai: true, Icon: FiCpu },
  { label: "Auto cutout", ai: true, Icon: FiImage },
  { label: "AI video", ai: true, Icon: FiMonitor },
];
const EXTRA: T[] = [{ label: "AI image", ai: true, Icon: FiImage }];

export default function MoreTools() {
  const [open, setOpen] = useState(false);
  const items = open ? [...BASE, ...EXTRA] : BASE;

  return (
    <section className="mt-6">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-base font-semibold">More tools</h3>
        <button onClick={() => setOpen((v) => !v)} className="text-sm text-white/70 hover:text-white">
          {open ? "Show less ▴" : "Show more ▾"}
        </button>
      </div>

      {/* background gradien tipis di belakang ikon */}
      <div className="rounded-xl">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-8 gap-x-8 gap-y-6">
          {items.map((t, i) => (
            <Tool key={i} {...t} />
          ))}
        </div>
      </div>
    </section>
  );
}

function Tool({ label, ai, Icon }: T) {
  return (
    <button className="group flex flex-col items-center gap-2 text-center">
      <div className="relative">
        {ai && (
          <span className="absolute -top-2 right-1 translate-x-1/2 text-[10px] font-semibold px-4 py-[4px] rounded bg-cyan-500 text-black shadow-sm">AI</span>
        )}
        <div className="h-12 w-12 rounded-xl bg-[#141A21] border border-white/10 grid place-items-center text-xl text-white/85 shadow-[inset_0_1px_0_rgba(255,255,255,.06)] group-hover:bg-white/[0.1] transition-colors">
          <Icon />
        </div>
      </div>
      <div className="text-[13px] leading-tight text-white/90">{label}</div>
    </button>
  );
}
