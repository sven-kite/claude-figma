// Shared message types between plugin sandbox and UI

export interface FigmaNodeInfo {
  id: string;
  name: string;
  type: string;
  x: number;
  y: number;
  width: number;
  height: number;
  visible: boolean;
  children?: FigmaNodeInfo[];
  characters?: string; // for text nodes
  fills?: string; // serialized fills
  opacity?: number;
  cornerRadius?: number;
  strokeWeight?: number;
}

export interface FigmaPageInfo {
  id: string;
  name: string;
  children: FigmaNodeInfo[];
}

// Messages from UI -> Plugin
export type UIToPluginMessage =
  | { type: "get-selection" }
  | { type: "get-page-structure" }
  | { type: "execute-commands"; commands: FigmaCommand[] }
  | { type: "export-frame"; nodeId: string }
  | { type: "resize"; width: number; height: number };

// Messages from Plugin -> UI
export type PluginToUIMessage =
  | { type: "selection-data"; nodes: FigmaNodeInfo[] }
  | { type: "page-structure"; page: FigmaPageInfo }
  | { type: "command-result"; success: boolean; message: string; nodeId?: string }
  | { type: "export-result"; nodeId: string; imageBase64: string }
  | { type: "selection-changed"; nodes: FigmaNodeInfo[] }
  | { type: "error"; message: string };

// Commands that Claude can issue to manipulate Figma
export type FigmaCommand =
  | { action: "create-frame"; name: string; x: number; y: number; width: number; height: number; fillColor?: RGBA }
  | { action: "create-text"; parentId?: string; text: string; x: number; y: number; fontSize?: number; fillColor?: RGBA }
  | { action: "create-rectangle"; parentId?: string; x: number; y: number; width: number; height: number; fillColor?: RGBA; cornerRadius?: number }
  | { action: "create-ellipse"; parentId?: string; x: number; y: number; width: number; height: number; fillColor?: RGBA }
  | { action: "modify-node"; nodeId: string; properties: ModifiableProperties }
  | { action: "delete-node"; nodeId: string }
  | { action: "rename-node"; nodeId: string; name: string }
  | { action: "move-node"; nodeId: string; x: number; y: number }
  | { action: "resize-node"; nodeId: string; width: number; height: number }
  | { action: "set-fill"; nodeId: string; color: RGBA }
  | { action: "duplicate-node"; nodeId: string; offsetX?: number; offsetY?: number }
  | { action: "group-nodes"; nodeIds: string[]; name?: string }
  | { action: "create-auto-layout"; parentId?: string; name: string; direction: "HORIZONTAL" | "VERTICAL"; padding?: number; spacing?: number; x?: number; y?: number };

export interface RGBA {
  r: number;
  g: number;
  b: number;
  a?: number;
}

export interface ModifiableProperties {
  name?: string;
  visible?: boolean;
  opacity?: number;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  rotation?: number;
  cornerRadius?: number;
  fillColor?: RGBA;
  text?: string;
  fontSize?: number;
}
