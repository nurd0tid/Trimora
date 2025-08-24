export type MediaKind = "video" | "audio" | "image" | "other";

export interface Media {
  id: string;
  path: string;
  url: string;
  name: string;
  kind: MediaKind;
  /** detik; diisi setelah metadata ke-load */
  duration?: number;
}

export interface Clip {
  id: string;
  mediaId: string;
  /** detik (timeline) */
  start: number;
  end: number;
  /** contoh: 'V1','V2','A1' */
  track: string;
}

export interface ProjectSnapshot {
  media: Media[];
  clips: Clip[];
}
