// electron/preload.js
const { contextBridge, ipcRenderer } = require("electron");
const { pathToFileURL } = require("url");

contextBridge.exposeInMainWorld("Desktop", {
  // window
  minimize: () => ipcRenderer.send("window:minimize"),
  toggleMaximize: () => ipcRenderer.send("window:toggleMaximize"),
  close: () => ipcRenderer.send("window:close"),
  isMaximized: () => ipcRenderer.invoke("window:isMaximized"),
  onMaximizeChanged: (cb) => ipcRenderer.on("window:maximize-changed", (_ev, v) => cb(!!v)),
  maximize: () => ipcRenderer.send("window:maximize"),
  setBounds: (b) => ipcRenderer.invoke("window:setBounds", b),
  unmaximize: () => ipcRenderer.send("window:unmaximize"),
  getState: () => ipcRenderer.invoke("window:getState"),

  // file
  openFiles: () => ipcRenderer.invoke("dialog:openFiles"),
  toFileUrl: (p) => pathToFileURL(p).href,

  // project store
  projectPaths: () => ipcRenderer.invoke("project:paths"),
  projectNew: (name) => ipcRenderer.invoke("project:new", name),
  saveProject: (data) => ipcRenderer.invoke("project:save", data),
  loadProject: () => ipcRenderer.invoke("project:load"),
  projectList: () => ipcRenderer.invoke("project:list"),
  projectOpen: (id) => ipcRenderer.invoke("project:open", id),
  projectDelete: (id) => ipcRenderer.invoke("project:delete", id),
});
