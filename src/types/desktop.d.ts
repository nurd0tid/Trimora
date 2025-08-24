// types/desktop.d.ts
export {};

declare global {
  interface DesktopAPI {
    minimize(): void;
    toggleMaximize(): void;
    close(): void;
    isMaximized(): Promise<boolean>;
    onMaximizeChanged(cb: (v: boolean) => void): void;

    openFiles(): Promise<string[]>;
    toFileUrl(p: string): string;

    projectPaths(): Promise<{ root: string; last: string }>;
    // project store
    projectNew(name?: string): Promise<{ id: string }>;
    saveProject(data: unknown): Promise<boolean>;
    loadProject(): Promise<unknown>;
    projectList(): Promise<Array<{ id: string; name: string; duration: number; updatedAt: number }>>;
    projectOpen(id: string): Promise<boolean>;
    projectDelete(id: string): Promise<boolean>;

    // window bounds helpers
    getState(): Promise<{ isMaximized: boolean; bounds: { x: number; y: number; width: number; height: number } }>;
    maximize(): Promise<void>;
    unmaximize(): Promise<void>;
    setBounds(b: { x?: number; y?: number; width: number; height: number }): Promise<void>;
  }

  interface Window {
    Desktop: DesktopAPI;
    __requestProjectSave?: () => Promise<void>;
  }
}
