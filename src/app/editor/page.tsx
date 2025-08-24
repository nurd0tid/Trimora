// src/app/editor/page.tsx
"use client";

import { useEffect, useRef } from "react";
import EditorHeader from "@/components/editor/EditorHeader";
import MediaPanel from "@/components/editor/MediaPanel";
import PlayerPanel from "@/components/editor/PlayerPanel";
import DetailsPanel from "@/components/editor/DetailsPanel";
import TimelinePanel from "@/components/editor/TimelinePanel";
import { EditorProvider, useEditor } from "@/components/editor/EditorContext";

export default function EditorPage() {
  // simpan state window sebelum kita maximize
  const prevStateRef = useRef<{
    isMax: boolean;
    bounds: { x: number; y: number; width: number; height: number };
  } | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const s = await window.Desktop?.getState?.();
        if (s) prevStateRef.current = { isMax: !!s.isMaximized, bounds: s.bounds };
        await window.Desktop?.maximize?.(); // buka editor selalu fullscreen
      } catch {}
    })();

    // saat LEAVE halaman editor → restore ke keadaan awal (kalau sebelumnya tidak maximized)
    return () => {
      const ps = prevStateRef.current;
      if (!ps) return;
      try {
        if (!ps.isMax) {
          // kembalikan ke ukuran sebelumnya
          window.Desktop?.unmaximize?.();
          window.Desktop?.setBounds?.(ps.bounds);
        } // kalau sebelumnya memang maximized, biarkan apa adanya
      } catch {}
    };
  }, []);

  return (
    <div className="h-screen w-screen bg-[#0D1217] text-white overflow-hidden">
      <EditorProvider>
        <EditorShell />
      </EditorProvider>
    </div>
  );
}

function EditorShell() {
  const { selected } = useEditor();

  return (
    <>
      <EditorHeader />
      <div className="grid grid-rows-[auto_1fr] h-[calc(100vh-40px)] gap-2">
        <div className="grid items-stretch gap-3 px-2 grid-cols-[2fr_2fr_1fr] auto-rows-[1fr] pt-2">
          <section className="overflow-hidden rounded-lg border border-white/10 bg-[#12161b] p-2">
            <MediaPanel />
          </section>

          <section className="overflow-hidden rounded-lg border border-white/10 bg-[#12161b] p-2">
            <PlayerPanel src={selected?.url ?? null} />
          </section>

          <section className="overflow-hidden rounded-lg border border-white/10 bg-[#12161b] p-2">
            <DetailsPanel />
          </section>
        </div>

        <section className="overflow-hidden rounded-lg border border-white/10 bg-[#12161b] m-2">
          <div className="px-2 pb-2">
            <TimelinePanel />
          </div>
        </section>
      </div>
    </>
  );
}
