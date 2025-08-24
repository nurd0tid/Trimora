// src/components/editor/MediaPanel.tsx
"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import {
  TbPhotoVideo,
  TbMusic,
  TbTextSize,
  TbSticker,
  TbStars,
  TbArrowsRightLeft,
  TbAdjustments,
  TbSettings2,
  TbUserStar,
  TbChevronDown,
  TbPlus,
  TbVideo,
} from "react-icons/tb";
import { PiSubtitlesDuotone } from "react-icons/pi";
import { LuPlus } from "react-icons/lu";
import { useEditor } from "@/components/editor/EditorContext";

/* util mini */
const cx = (...a: Array<string | false | null | undefined>) => a.filter(Boolean).join(" ");

export default function MediaPanel() {
  const { media, clips, addFromPaths, remove, setMediaDuration } = useEditor();

  // (opsional) tampilan grid/list — default grid
  const [view] = useState<"grid" | "list">("grid");

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  /* --- Import via dialog (Electron) / input (web) --- */
  const handleImportClick = useCallback(async () => {
    try {
      if (window.Desktop?.openFiles) {
        const paths = await window.Desktop.openFiles();
        if (paths?.length) addFromPaths(paths);
        return;
      }
    } catch {}
    fileInputRef.current?.click();
  }, [addFromPaths]);

  const onFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(e.target.files ?? []);
      if (!files.length) return;
      // Di web kita tidak punya path: kirim nama file (fake path) supaya tetap masuk Library.
      const fakePaths = files.map((f) => (f as any).path || f.name);
      addFromPaths(fakePaths);
      e.currentTarget.value = "";
    },
    [addFromPaths]
  );

  /* --- Drag & drop ke library (menambah media) --- */
  const prevent = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };
  const onDropToLibrary = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const files = Array.from(e.dataTransfer?.files ?? []);
      const paths = files.map((f: any) => f.path ?? f.name);
      if (paths.length) addFromPaths(paths);
    },
    [addFromPaths]
  );

  /* --- Hitung media yang sudah dipakai di timeline --- */
  const usedIds = useMemo(() => new Set(clips.map((c) => c.mediaId)), [clips]);

  return (
    <div className="h-full w-full text-slate-100">
      {/* TOP TABS (ikon vertikal, underline aktif) */}
      <div className="flex items-center gap-2 pb-2">
        <ToolTab icon={<TbPhotoVideo />} label="Media" active />
        <ToolTab icon={<TbMusic />} label="Audio" />
        <ToolTab icon={<TbTextSize />} label="Text" />
        <ToolTab icon={<TbSticker />} label="Stickers" />
        <ToolTab icon={<TbStars />} label="Effects" />
        <ToolTab icon={<TbArrowsRightLeft />} label="Transitions" />
        <ToolTab icon={<PiSubtitlesDuotone />} label="Captions" />
        <ToolTab icon={<TbAdjustments />} label="Filters" />
        <ToolTab icon={<TbSettings2 />} label="Adjustment" />
        <ToolTab icon={<TbUserStar />} label="AI avatar" />
      </div>

      {/* BODY: sidebar 240px + content; tinggi mengikuti container luar (p-2 sudah di parent) */}
      <div className="grid gap-3 pb-3" style={{ gridTemplateColumns: "240px 1fr", height: "calc(100% - 42px)" }}>
        {/* LEFT SIDEBAR */}
        <aside className="rounded-lg border border-white/10 bg-[#0f1319] p-2">
          <div className="space-y-2">
            <SideRow label="Import" active />
            <SideRow label="Media" active />
          </div>

          <div className="mt-4 text-[12px] text-slate-300/80">Subprojects</div>
          <div className="mt-2 space-y-2">
            <Accordion label="Yours" />
            <Accordion label="AI media" />
            <Accordion label="Spaces" />
            <Accordion label="Library" />
          </div>
        </aside>

        {/* RIGHT CONTENT */}
        <section
          className="rounded-lg border border-white/10 bg-[#0f1319] overflow-hidden flex flex-col"
          onDragEnter={prevent}
          onDragOver={prevent}
          onDrop={onDropToLibrary}
        >
          {media.length === 0 ? (
            /* ========= EMPTY (dropzone) ========= */
            <div className="px-4 pt-4 pb-3 overflow-auto">
              <div className="rounded-[12px] border border-dashed border-white/15 bg-[#151b22] text-center py-20">
                <button onClick={handleImportClick} className="inline-flex items-center gap-2 text-[14px] font-medium">
                  <span className="grid h-6 w-6 place-items-center rounded-full bg-cyan-500 text-black">
                    <LuPlus className="text-[16px]" />
                  </span>
                  <span>Import</span>
                </button>
                <div className="mt-2 text-xs text-slate-300/80">Drag and drop videos, photos, and audio files here</div>

                {/* hidden input (web fallback) */}
                <input ref={fileInputRef} type="file" hidden multiple accept="video/*,audio/*,image/*" onChange={onFileChange} />
              </div>

              <div className="flex items-center gap-4 my-4">
                <div className="h-px flex-1 bg-white/10" />
                <div className="text-xs text-slate-400">No media? Create with these tools</div>
                <div className="h-px flex-1 bg-white/10" />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <QuickCard label="AI media" />
                <QuickCard label="AI avatars" />
                <QuickCard label="Record" />
              </div>
            </div>
          ) : (
            /* ========= LIBRARY ========= */
            <div className="flex-1 min-h-0 flex flex-col">
              {/* Toolbar daftar */}
              <div className="px-4 pt-3">
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleImportClick}
                    className="h-8 px-3 rounded-md border border-white/12 bg-[#151b22] hover:bg-[#18222c] text-[13px] inline-flex items-center gap-2"
                  >
                    <TbPlus className="text-[16px]" />
                    Import
                  </button>
                  <button className="h-8 px-3 rounded-md border border-white/12 bg-[#151b22] hover:bg-[#18222c] text-[13px] inline-flex items-center gap-2">
                    <TbVideo className="text-[16px]" />
                    Record
                  </button>

                  <div className="flex-1" />
                  <input
                    placeholder="Search for file names, scenes, or dialogs"
                    className="h-8 w-[360px] rounded-md bg-[#0f1319] border border-white/12 px-3 text-[13px] outline-none placeholder:text-slate-400/70"
                  />
                  <div className="flex items-center gap-1 ml-2">
                    <span className="text-[12px] text-slate-400/80 px-2">All</span>
                  </div>
                </div>
              </div>

              {/* Grid/list items */}
              <div className="flex-1 min-h-0 px-4 pb-4 pt-3 overflow-auto">
                <div className={cx(view === "grid" ? "grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(180px,1fr))]" : "flex flex-col")}>
                  {media.map((m) => (
                    <MediaCard
                      key={m.id}
                      id={m.id}
                      name={m.name}
                      url={m.url}
                      kind={m.kind}
                      duration={m.duration}
                      added={usedIds.has(m.id)}
                      onLoadedDuration={(d) => setMediaDuration(m.id, d)}
                      onDelete={() => remove(m.id)}
                    />
                  ))}

                  {/* Tile dummy "Generate with AI" */}
                  <button
                    className="h-[120px] rounded-md border border-white/12 bg-[#151b22] hover:bg-[#1a2430] transition grid place-items-center"
                    title="Generate with AI"
                  >
                    <div className="flex flex-col items-center gap-2">
                      <div className="grid h-8 w-8 place-items-center rounded-md bg-white/12">
                        <LuPlus />
                      </div>
                      <span className="text-[12px] text-slate-300/90">Generate with AI</span>
                    </div>
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

/* ================= Subcomponents ================= */

function ToolTab({ icon, label, active }: { icon: React.ReactNode; label: string; active?: boolean }) {
  return (
    <button
      type="button"
      className={cx("h-10 px-1 flex flex-col items-center justify-end leading-none", active ? "text-[#2bd5e7]" : "text-slate-300/85 hover:text-slate-100")}
    >
      <span className="text-[16px] leading-none">{icon}</span>
      <span className="mt-1 text-[12px] leading-none">{label}</span>
      <span className={cx("mt-1 h-[2px] w-6 rounded-sm", active ? "bg-[#2bd5e7]" : "bg-transparent")} />
    </button>
  );
}

function SideRow({ label, active }: { label: string; active?: boolean }) {
  return (
    <div className={cx("h-10 w-full rounded-md px-3 border text-[13px]", active ? "bg-[#141a21] border-white/16" : "bg-[#0f1319] border-white/10")}>
      <div className="h-full flex items-center justify-between">
        <span>{label}</span>
        {active && <span className="text-[10px] px-2 py-0.5 rounded border border-emerald-400/30 text-emerald-300/90 bg-emerald-400/10">Active</span>}
      </div>
    </div>
  );
}

function Accordion({ label }: { label: string }) {
  return (
    <button
      type="button"
      className="h-9 w-full rounded-md px-3 border bg-[#0f1319] border-white/10 hover:bg-[#131922] text-left text-[13px] flex items-center justify-between"
    >
      <span>{label}</span>
      <TbChevronDown className="text-[16px] opacity-70" />
    </button>
  );
}

function QuickCard({ label }: { label: string }) {
  return (
    <button type="button" className="h-[70px] rounded-lg border border-white/12 bg-[#121821] hover:bg-[#151d27] transition">
      <div className="h-full w-full flex items-center justify-center">
        <div className="flex flex-col items-center gap-1">
          <div className="grid h-7 w-7 place-items-center rounded-md bg-white/12 text-white/90 text-[14px]">
            <LuPlus />
          </div>
          <span className="text-[12px] text-slate-200">{label}</span>
        </div>
      </div>
    </button>
  );
}

function MediaCard({
  id,
  name,
  url,
  kind,
  duration,
  added,
  onLoadedDuration,
  onDelete,
}: {
  id: string;
  name: string;
  url: string;
  kind: "video" | "audio" | "image";
  duration?: number;
  added?: boolean; // 🔹 prop baru
  onLoadedDuration?: (d: number) => void;
  onDelete?: () => void;
}) {
  const { select } = useEditor();

  const durTxt = useMemo(() => {
    if (!duration && duration !== 0) return null;
    const s = Math.floor(duration);
    const m = Math.floor(s / 60);
    const ss = String(s % 60).padStart(2, "0");
    return `${m}:${ss}`;
  }, [duration]);

  // drag ke Timeline → kirim id lewat dataTransfer
  const onDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData("application/x-media-id", id);
    e.dataTransfer.effectAllowed = "copy";
  };

  return (
    <div
      className="group rounded-md border border-cyan-500/20 bg-[#0f141b] hover:border-cyan-400/40 transition overflow-hidden"
      draggable
      onDragStart={onDragStart}
      onClick={() => select(id)}
      title={name}
    >
      <div className="relative h-[104px] bg-black/40">
        {/* Badge "Added" */}
        {added && (
          <span className="absolute left-1.5 top-1.5 z-10 text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/90 text-black border border-emerald-700/40">
            Added
          </span>
        )}

        {kind === "image" ? (
          <img src={url} alt={name} className="w-full h-full object-cover" />
        ) : kind === "video" ? (
          <video
            src={url}
            muted
            className="w-full h-full object-cover"
            onLoadedMetadata={(e) => onLoadedDuration?.((e.target as HTMLVideoElement).duration || 0)}
          />
        ) : (
          <div className="h-full w-full grid place-items-center text-slate-300/80">
            <TbVideo className="text-[28px]" />
          </div>
        )}

        {durTxt && <span className="absolute right-1.5 bottom-1.5 text-[11px] px-1.5 py-0.5 rounded bg-black/70 border border-white/10">{durTxt}</span>}
      </div>

      <div className="px-2.5 py-2 flex items-center justify-between gap-2">
        <div className="min-w-0 text-[12px]">
          <div className="truncate">{name}</div>
        </div>
        <button
          onClick={onDelete}
          className="opacity-0 group-hover:opacity-100 transition text-[11px] px-2 h-6 rounded border border-white/10 hover:bg-white/10"
          title="Delete"
        >
          Delete
        </button>
      </div>
    </div>
  );
}
