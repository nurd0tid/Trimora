// src/components/editor/PlayerPanel.tsx
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { TbPlayerPlay, TbPlayerPause, TbArrowsMaximize, TbArrowsDiagonal, TbDots } from "react-icons/tb";
import { useEditor } from "@/components/editor/EditorContext";

type Props = {
  initialScale?: "fit" | "full";
  initialRatio?: "original" | "16:9" | "9:16" | "1:1" | "4:3";
};

function cx(...a: Array<string | false | null | undefined>) {
  return a.filter(Boolean).join(" ");
}
const fmt = (s: number) => {
  if (!isFinite(s)) return "00:00:00";
  const h = Math.floor(s / 3600),
    m = Math.floor((s % 3600) / 60),
    sec = Math.floor(s % 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
};

export default function PlayerPanel({ initialScale = "fit", initialRatio = "original" }: Props) {
  const {
    isPlaying,
    play,
    pause,
    playhead,
    setPlayhead,
    currentClip,
    currentMedia,
    currentClipLocalTime,
    activeOverlays,
    selectedOverlayId,
    selectOverlay,
    updateOverlay,
    muted,
    mediaMap,
  } = useEditor() as any;

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  const [scale, setScale] = useState<"fit" | "full">(initialScale);
  const [ratio, setRatio] = useState<"original" | "16:9" | "9:16" | "1:1" | "4:3">(initialRatio);

  const src = currentMedia?.url ?? null;

  // sinkronisasi audio/video halus
  useEffect(() => {
    const v = videoRef.current;
    if (!v || !src || !currentClip) return;

    if (v.src !== src) v.src = src;
    v.volume = muted || currentClip.muted ? 0 : Math.max(0, Math.min(1, currentClip.volume));
    if (Math.abs(v.currentTime - currentClipLocalTime) > 0.2) v.currentTime = currentClipLocalTime;
    if (isPlaying) v.play().catch(() => {});
    else v.pause();
  }, [src, currentClip?.id, currentClipLocalTime, isPlaying, muted, currentClip?.muted, currentClip?.volume]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const onTime = () => {
      if (!currentClip) return;
      setPlayhead(currentClip.start + v.currentTime);
    };
    const onEnded = () => pause();
    v.addEventListener("timeupdate", onTime);
    v.addEventListener("ended", onEnded);
    return () => {
      v.removeEventListener("timeupdate", onTime);
      v.removeEventListener("ended", onEnded);
    };
  }, [currentClip?.id, setPlayhead, pause]);

  const toggleFullscreen = async () => {
    const el = wrapRef.current;
    if (!el) return;
    if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});
    else await el.requestFullscreen().catch(() => {});
  };

  const aspectStyle = useMemo(() => {
    if (ratio === "original") return undefined;
    const map: Record<"original" | "16:9" | "9:16" | "1:1" | "4:3", string> = {
      "16:9": "aspect-[16/9]",
      "9:16": "aspect-[9/16]",
      "1:1": "aspect-square",
      "4:3": "aspect-[4/3]",
      original: "",
    };
    return map[ratio];
  }, [ratio]);

  // drag overlay di preview
  type DragState = { id: string; startX: number; startY: number; baseX: number; baseY: number; kind: "text" | "image" } | null;
  const dragRef = useRef<DragState>(null);
  const toNorm = (e: MouseEvent | React.MouseEvent) => {
    const w = wrapRef.current!;
    const rect = w.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    return { x, y };
  };
  const onOverlayDown = (id: string, baseX: number, baseY: number, kind: "text" | "image") => (e: React.MouseEvent) => {
    e.stopPropagation();
    selectOverlay(id);
    const { x, y } = toNorm(e);
    dragRef.current = { id, startX: x, startY: y, baseX, baseY, kind };
    window.addEventListener("mousemove", onOverlayMove);
    window.addEventListener("mouseup", onOverlayUp);
  };
  const onOverlayMove = (e: MouseEvent) => {
    const d = dragRef.current;
    if (!d) return;
    const { x, y } = toNorm(e);
    const nx = Math.max(0, Math.min(1, d.baseX + (x - d.startX)));
    const ny = Math.max(0, Math.min(1, d.baseY + (y - d.startY)));
    if (d.kind === "text") updateOverlay(d.id, { kind: "text", props: { x: nx, y: ny } } as any);
    else updateOverlay(d.id, { kind: "image", props: { x: nx, y: ny } } as any);
  };
  const onOverlayUp = () => {
    dragRef.current = null;
    window.removeEventListener("mousemove", onOverlayMove);
    window.removeEventListener("mouseup", onOverlayUp);
  };

  const dis = (disabled: boolean, base: string) => cx(base, disabled && "opacity-40 cursor-not-allowed pointer-events-none");
  const hasVideo = !!src && !!currentClip;

  return (
    <div ref={wrapRef} className="h-full w-full overflow-hidden">
      {/* header */}
      <div className="h-8 flex items-center justify-between px-3">
        <span className="text-[13px] text-slate-200">{hasVideo ? "Previewing — video" : "Player"}</span>
        <TbDots className="text-[16px] text-cyan-300/80" />
      </div>

      {/* video area */}
      <div className="relative h-[calc(100%-32px)]">
        <div className="absolute inset-0 grid place-items-center px-2 pt-2 pb-12">
          <div
            className={cx("relative w-full h-full max-h-full max-w-full grid place-items-center overflow-hidden", aspectStyle)}
            style={ratio === "original" ? { aspectRatio: "auto" } : undefined}
          >
            <div className="relative w-full h-full">
              <video
                ref={videoRef}
                src={src ?? undefined}
                className={cx(scale === "fit" ? "object-contain" : "object-cover", "w-full h-full")}
                playsInline
                preload="auto"
              />
              {/* overlays */}
              {activeOverlays.map((o: any) => {
                const left = `${(o.props.x ?? 0.5) * 100}%`;
                const top = `${(o.props.y ?? 0.5) * 100}%`;
                const common =
                  "absolute -translate-x-1/2 -translate-y-1/2 select-none cursor-move outline outline-1 outline-transparent hover:outline-white/30";
                if (o.kind === "text") {
                  return (
                    <div
                      key={o.id}
                      className={cx(common)}
                      style={{ left, top }}
                      onMouseDown={onOverlayDown(o.id, o.props.x ?? 0.5, o.props.y ?? 0.5, "text")}
                      title="Drag to move"
                    >
                      <div
                        className={cx("px-2 py-1 rounded bg-black/30", o.id === selectedOverlayId ? "ring-2 ring-cyan-300/70" : "")}
                        style={{ fontSize: `${o.props.fontSize ?? 28}px`, color: o.props.color ?? "#fff" }}
                      >
                        {o.props.text ?? "Text"}
                      </div>
                    </div>
                  );
                }
                // image overlay
                const imgMedia = mediaMap[o.props.mediaId];
                const url = imgMedia?.url;
                if (!url) return null;
                return (
                  <img
                    key={o.id}
                    src={url}
                    alt=""
                    className={cx(common, o.id === selectedOverlayId ? "ring-2 ring-cyan-300/70" : "")}
                    style={{ left, top, opacity: o.props.alpha ?? 1, width: "auto", height: "auto", maxWidth: "60%", maxHeight: "60%" }}
                    onMouseDown={onOverlayDown(o.id, o.props.x ?? 0.5, o.props.y ?? 0.5, "image")}
                    draggable={false}
                  />
                );
              })}
            </div>
          </div>
        </div>

        {/* controls */}
        <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between pointer-events-auto select-none">
          <div className="text-[11px] text-slate-300/60">
            {fmt(currentClipLocalTime)} / {fmt((videoRef.current?.duration ?? 0) || 0)}
          </div>

          <button
            onClick={() => (isPlaying ? pause() : play())}
            className={dis(!hasVideo, "grid h-7 w-7 place-items-center rounded bg-white/5 hover:bg-white/10 text-slate-100 border border-white/10")}
            aria-label={isPlaying ? "Pause" : "Play"}
            disabled={!hasVideo}
          >
            {isPlaying ? <TbPlayerPause className="text-[16px]" /> : <TbPlayerPlay className="text-[16px]" />}
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={() => hasVideo && setScale((p) => (p === "full" ? "fit" : "full"))}
              className={dis(!hasVideo, "h-6 px-2 rounded border text-[11px] border-white/20 bg-white/8 text-slate-100")}
              disabled={!hasVideo}
            >
              {scale === "full" ? "Full" : "Fit"}
            </button>

            <RatioChip value={ratio} onChange={setRatio} disabled={!hasVideo} />

            <button
              onClick={toggleFullscreen}
              className={dis(!hasVideo, "grid h-6 w-6 place-items-center rounded border border-white/15 text-slate-200/80 hover:bg-white/10")}
              title="Fullscreen"
              disabled={!hasVideo}
            >
              <TbArrowsMaximize className="text-[14px]" />
            </button>
            <button
              onClick={() => hasVideo && setScale("fit")}
              className={dis(!hasVideo, "grid h-6 w-6 place-items-center rounded border border-white/15 text-slate-200/80 hover:bg-white/10")}
              title="Fit"
              disabled={!hasVideo}
            >
              <TbArrowsDiagonal className="text-[14px]" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function RatioChip({ value, onChange, disabled }: { value: "original" | "16:9" | "9:16" | "1:1" | "4:3"; onChange: (v: any) => void; disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  const items = [
    { k: "original", t: "Original" },
    { k: "16:9", t: "16:9" },
    { k: "9:16", t: "9:16" },
    { k: "1:1", t: "1:1" },
    { k: "4:3", t: "4:3" },
  ] as const;
  useEffect(() => {
    const f = () => setOpen(false);
    if (open) document.addEventListener("click", f);
    return () => document.removeEventListener("click", f);
  }, [open]);
  return (
    <div className="relative">
      <button
        onClick={(e) => {
          e.stopPropagation();
          if (!disabled) setOpen((v) => !v);
        }}
        className={cx(
          "h-6 px-2 rounded border border-white/15 text-[11px] text-slate-200/90 hover:bg-white/10",
          disabled && "opacity-40 cursor-not-allowed pointer-events-none"
        )}
        disabled={disabled}
      >
        {items.find((i) => i.k === value)?.t ?? "Original"}
      </button>
      {open && (
        <div className="absolute right-0 mt-1 w-28 rounded border border-white/10 bg-[#0f1319] shadow-lg z-10">
          {items.map((it) => (
            <button
              key={it.k as string}
              className={`w-full text-left px-3 py-1.5 text-[12px] ${value === it.k ? "bg-white/10 text-white" : "hover:bg-white/5 text-slate-200/90"}`}
              onClick={(e) => {
                e.stopPropagation();
                onChange(it.k);
                setOpen(false);
              }}
            >
              {it.t}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
