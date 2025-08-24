// src/components/SidebarMain.tsx
"use client";
import { useState } from "react";
import { LuScissors, LuCloud, LuImage, LuSparkles, LuMegaphone, LuChevronDown } from "react-icons/lu";

type Props = {
  active: "home" | "spaces";
  onSelect: (v: "home" | "spaces") => void;
};

export default function SidebarMain({ active, onSelect }: Props) {
  const [openSpaces, setOpenSpaces] = useState(true);

  return (
    <aside className="w-[248px] shrink-0 h-screen bg-transparent border-r border-white/5 flex flex-col">
      {/* brand + card sign in */}
      <div className="px-4 pt-3 pb-2">
        <div className="text-[12px] text-white/35 select-none mb-2">Trimora</div>

        <div className="rounded-xl bg-[#131922] p-3 border border-white/10">
          <div className="flex items-center gap-2 text-sm text-white/80 mb-2">
            <span className="h-6 w-6 rounded-full bg-white/10 grid place-items-center">✦</span>
            <span>Sign in</span>
          </div>
          <button className="w-full h-8 rounded-md text-sm font-medium text-black bg-[linear-gradient(90deg,#B48DFF_0%,#69C0FF_100%)]">Join Pro</button>
        </div>
      </div>

      {/* NAV */}
      <nav className="px-2 flex-1 overflow-auto">
        <Section title="Video editing" />

        {/* Home */}
        <Item icon={<LuScissors className="text-lg" />} active={active === "home"} onClick={() => onSelect("home")}>
          Home
        </Item>

        {/* Spaces dropdown */}
        <button
          className="w-full flex items-center justify-between h-9 px-3 rounded-md text-left text-white/80 hover:bg-white/10"
          onClick={() => setOpenSpaces((v) => !v)}
        >
          <span className="flex items-center gap-2">
            <LuCloud className="text-lg" />
            <span className="text-sm">Spaces</span>
          </span>
          <LuChevronDown className={`transition ${openSpaces ? "rotate-180" : ""}`} />
        </button>

        {/* My Space (sub item) */}
        {openSpaces && (
          <Item
            inset
            icon={<span className="inline-grid place-items-center text-[11px] font-bold bg-[#3DA1FF] text-black h-4 w-4 rounded-[3px]">M</span>}
            active={active === "spaces"}
            onClick={() => onSelect("spaces")}
          >
            My Space
          </Item>
        )}

        <Divider />

        {/* Image editing */}
        <Section title="Image editing" />
        <Item icon={<LuImage className="text-lg" />}>Image editing</Item>

        {/* Create with AI */}
        <Section title="Create with AI" />
        <Item icon={<LuSparkles className="text-lg" />}>Create with AI</Item>

        {/* Marketing tools */}
        <Section title="Marketing tools" />
        <Item icon={<LuMegaphone className="text-lg" />}>Marketing tools</Item>
      </nav>

      {/* bottom badge */}
      <div className="p-3">
        <div className="rounded-xl overflow-hidden bg-[#151a21] border border-white/10 p-3">
          <div className="text-sm font-medium">Trimora</div>
          <div className="text-xs text-white/70">Professional video editor</div>
        </div>
      </div>
    </aside>
  );
}

/* ---------- small helpers ---------- */

function Section({ title }: { title: string }) {
  return <div className="px-3 py-2 text-[11px] uppercase tracking-wide text-white/40">{title}</div>;
}
function Divider() {
  return <div className="mx-3 my-2 h-px bg-white/10" />;
}

function Item({
  children,
  icon,
  active,
  onClick,
  inset = false,
}: {
  children: React.ReactNode;
  icon?: React.ReactNode;
  active?: boolean;
  onClick?: () => void;
  inset?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={`w-full h-9 px-3 rounded-md flex items-center gap-2 text-sm
        ${inset ? "pl-9" : ""} 
        ${active ? "bg-white/10 text-white" : "text-white/80 hover:bg-white/10"}`}
    >
      {icon}
      {children}
    </button>
  );
}
