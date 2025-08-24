"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { SiYoutube } from "react-icons/si";
import { LuMenu, LuShare2 } from "react-icons/lu";
import { TbDeviceDesktop, TbUpload } from "react-icons/tb";
import { cn } from "@/lib/cn";

type Props = { projectName?: string };

export default function EditorHeader({ projectName }: Props) {
  const pathname = usePathname();
  const router = useRouter();

  // nama proyek fallback (MMDD-xxxx)
  const fallbackName = useMemo(() => genProjectName(), []);
  const nameToShow = projectName ?? fallbackName;

  // status maximize (untuk toggle ikon kotak)
  const [isMax, setIsMax] = useState(false);
  useEffect(() => {
    let off: (() => void) | undefined;
    (async () => {
      try {
        const v = await window.Desktop?.isMaximized();
        if (typeof v === "boolean") setIsMax(v);
        window.Desktop?.onMaximizeChanged((m) => setIsMax(m));
        off = () => window.Desktop?.onMaximizeChanged(() => {});
      } catch {}
    })();
    return () => off?.();
  }, []);

  const btn =
    "no-drag inline-flex items-center gap-1 rounded-md px-2.5 h-7 text-[13px] font-medium " +
    "bg-[#13181e] hover:bg-[#161d24] text-slate-100 border border-[#20262d] transition";

  // close: editor -> home, home -> close app
  const handleClose = () => {
    if (pathname?.startsWith("/editor")) {
      router.push("/");
    } else {
      window.Desktop?.close();
    }
  };

  return (
    <div
      className={cn("drag h-10 w-full border-b border-[#1c232a]", "bg-[#0d1117]/90 backdrop-blur supports-[backdrop-filter]:bg-[#0d1117]/70", "relative z-50")}
    >
      {/* Grid = kiri | tengah (chip) | kanan */}
      <div className="grid h-10 grid-cols-[auto_1fr_auto] items-center gap-2 px-2">
        {/* LEFT */}
        <div className="no-drag flex items-center gap-2">
          <div className="flex items-center gap-2 text-slate-200">
            <SiYoutube className="text-[15px]" />
            <span className="text-[13px] opacity-90">Trimora</span>
          </div>

          <button className={btn}>
            <LuMenu className="text-[15px]" />
            <span>Menu</span>
          </button>

          {/* Auto saved -> flex items-center biar sejajar */}
          <div className="hidden sm:flex items-center text-[12px] text-slate-300/90 ml-1">
            <span className="flex items-center gap-1">
              <span className="inline-block h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#10b981]" />
              Auto saved
            </span>
          </div>
        </div>

        {/* CENTER (chip nama proyek) */}
        <div className="pointer-events-none flex justify-center">
          <div className="no-drag pointer-events-auto select-none px-3 py-1.5 text-[13px] text-slate-200/95">{nameToShow}</div>
        </div>

        {/* RIGHT */}
        <div className="no-drag flex items-center gap-2">
          <button className={btn} title="Preview device">
            <TbDeviceDesktop className="text-[16px]" />
          </button>
          <button className={btn} title="Pro">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-fuchsia-400 mr-1" />
            Pro
          </button>
          <button className={btn}>
            <LuShare2 className="text-[16px]" />
            Share
          </button>
          <button className={cn(btn, "bg-teal-500/15 border-teal-600/30 hover:bg-teal-500/25 text-teal-300")}>
            <TbUpload className="text-[16px]" />
            Export
          </button>

          {/* window controls */}
          <WinBtn label="—" onClick={() => window.Desktop?.minimize()} />
          <WinBtn label={isMax ? "▢" : "□"} onClick={() => window.Desktop?.toggleMaximize()} />
          <WinBtn label="×" danger onClick={handleClose} />
        </div>
      </div>
    </div>
  );
}

function WinBtn({ label, onClick, danger }: { label: string; onClick?: () => void; danger?: boolean }) {
  return (
    <button
      className={cn(
        "no-drag h-10 w-10 grid place-items-center text-[13px]",
        danger ? "hover:bg-[#e02424]/80 hover:text-white" : "hover:bg-[#151a20] text-slate-300"
      )}
      onClick={onClick}
      aria-label={label}
    >
      {label}
    </button>
  );
}

/** MMDD-xxxx (xxxx = 4 hex random) */
function genProjectName() {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  let rnd = "";
  if (typeof crypto !== "undefined" && "getRandomValues" in crypto) {
    const a = new Uint8Array(2);
    crypto.getRandomValues(a);
    rnd = Array.from(a)
      .map((n) => n.toString(16).padStart(2, "0"))
      .join("");
  } else {
    rnd = Math.floor(Math.random() * 0xffff)
      .toString(16)
      .padStart(4, "0");
  }
  return `${mm}${dd}-${rnd}`;
}
