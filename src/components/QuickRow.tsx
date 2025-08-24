// src/components/QuickRow.tsx
import { FiRadio } from "react-icons/fi";

export default function QuickRow() {
  return (
    <div className="grid grid-cols-12 gap-4">
      {/* AI video maker */}
      <div className="col-span-12 md:col-span-7">
        <div className="rounded-[14px] border border-white/10 bg-[linear-gradient(180deg,rgba(35,132,182,.55),rgba(13,33,45,.35))] p-3">
          <div className="text-sm text-white/90 mb-2 flex items-center gap-2">
            <span className="inline-block text-[10px] font-semibold px-2 py-[2px] rounded bg-cyan-500/90 text-black">AI</span>
            AI video maker
          </div>
          <div className="relative h-24 rounded-lg bg-white/10 border border-white/10 overflow-hidden">
            {/* placeholder thumbs kiri & kanan biar nuansanya mirip */}
            <div className="absolute left-3 bottom-3 h-10 w-16 rounded-md bg-white/15" />
            <div className="absolute right-3 bottom-3 h-10 w-16 rounded-md bg-white/15" />
          </div>
        </div>
      </div>

      {/* Record screen */}
      <div className="col-span-12 md:col-span-5">
        <div className="rounded-[14px] border border-white/10 bg-[linear-gradient(180deg,rgba(35,132,182,.55),rgba(13,33,45,.35))] p-3">
          <div className="text-sm text-white/90 mb-2 flex items-center gap-2">
            <span className="inline-grid h-3.5 w-3.5 place-items-center rounded-full border border-white/50">
              <FiRadio className="text-[10px] opacity-70" />
            </span>
            Record screen
          </div>
          <div className="relative h-24 rounded-lg bg-white/10 border border-white/10 overflow-hidden">
            <div className="absolute right-3 bottom-3 h-10 w-16 rounded-md bg-white/15" />
          </div>
        </div>
      </div>
    </div>
  );
}
