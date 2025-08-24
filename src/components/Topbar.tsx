"use client";
import { useEffect, useState } from "react";
import { FiHelpCircle, FiBell, FiSettings, FiMinus, FiSquare, FiX, FiCopy } from "react-icons/fi";

export default function Topbar() {
  const [maximized, setMaximized] = useState(false);
  useEffect(() => {
    // @ts-ignore
    window.Desktop?.isMaximized?.().then(setMaximized);
    // @ts-ignore
    window.Desktop?.onMaximizeChanged?.((v: boolean) => setMaximized(v));
  }, []);

  return (
    <div
      className="h-11 flex items-center justify-between
                 bg-transparent border-b border-transparent"
      style={{ WebkitAppRegion: "drag" } as any}
    >
      {/* brand (drag area) */}
      <div className="px-3 flex items-center gap-2 select-none">
        {/* <img src="/logo.svg" alt="" className="h-4 w-4 opacity-90" /> */}
        {/* <span className="text-sm text-white">Trimora</span> */}
      </div>

      {/* actions (no-drag) */}
      <div className="flex items-center gap-1 pr-2" style={{ WebkitAppRegion: "no-drag" } as any}>
        <IconBtn title="Help">
          <FiHelpCircle />
        </IconBtn>
        <IconBtn title="Notifications">
          <FiBell />
        </IconBtn>
        <IconBtn title="Settings">
          <FiSettings />
        </IconBtn>

        <div className="mx-1 h-5 w-px bg-white/15" />

        <IconBtn title="Minimize" onClick={() => (window as any).Desktop?.minimize?.()}>
          <FiMinus />
        </IconBtn>
        <IconBtn title={maximized ? "Restore" : "Maximize"} onClick={() => (window as any).Desktop?.toggleMaximize?.()}>
          {maximized ? <FiCopy /> : <FiSquare />}
        </IconBtn>
        <IconBtn title="Close" danger onClick={() => (window as any).Desktop?.close?.()}>
          <FiX />
        </IconBtn>
      </div>
    </div>
  );
}

function IconBtn({ children, title, onClick, danger = false }: { children: React.ReactNode; title?: string; onClick?: () => void; danger?: boolean }) {
  return (
    <button
      title={title}
      onClick={onClick}
      className={`h-8 w-8 grid place-items-center rounded-md border border-transparent
                  text-white
        ${danger ? "hover:bg-[#e5484d]" : "hover:bg-white/10 hover:border-white/10"}`}
    >
      {children}
    </button>
  );
}
