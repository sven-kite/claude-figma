/// <reference types="@figma/plugin-typings" />

import type {
  UIToPluginMessage,
  PluginToUIMessage,
  FigmaNodeInfo,
  FigmaPageInfo,
  FigmaCommand,
  RGBA,
  ModifiableProperties,
} from "./types";

figma.showUI(__html__, { width: 420, height: 600, themeColors: true });

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function serializeNode(node: SceneNode, depth = 0): FigmaNodeInfo {
  const info: FigmaNodeInfo = {
    id: node.id,
    name: node.name,
    type: node.type,
    x: node.x,
    y: node.y,
    width: node.width,
    height: node.height,
    visible: node.visible,
  };

  if ("opacity" in node) info.opacity = node.opacity as number;
  if ("cornerRadius" in node && typeof (node as any).cornerRadius === "number") {
    info.cornerRadius = (node as any).cornerRadius;
  }
  if ("strokeWeight" in node && typeof (node as any).strokeWeight === "number") {
    info.strokeWeight = (node as any).strokeWeight;
  }
  if ("characters" in node) info.characters = (node as TextNode).characters;
  if ("fills" in node) {
    try {
      info.fills = JSON.stringify((node as GeometryMixin).fills);
    } catch {
      // skip non-serializable fills
    }
  }

  if ("children" in node && depth < 4) {
    info.children = (node as ChildrenMixin).children.map((c) =>
      serializeNode(c as SceneNode, depth + 1)
    );
  }

  return info;
}

function serializePage(page: PageNode): FigmaPageInfo {
  return {
    id: page.id,
    name: page.name,
    children: page.children.map((c) => serializeNode(c)),
  };
}

function postToUI(msg: PluginToUIMessage) {
  figma.ui.postMessage(msg);
}

function rgbaToFigma(c: RGBA): RGB {
  return { r: c.r, g: c.g, b: c.b };
}

function makeSolidPaint(c: RGBA): SolidPaint {
  return { type: "SOLID", color: rgbaToFigma(c), opacity: c.a ?? 1 };
}

// ---------------------------------------------------------------------------
// Command execution
// ---------------------------------------------------------------------------

async function executeCommand(cmd: FigmaCommand): Promise<{ success: boolean; message: string; nodeId?: string }> {
  try {
    switch (cmd.action) {
      case "create-frame": {
        const frame = figma.createFrame();
        frame.name = cmd.name;
        frame.x = cmd.x;
        frame.y = cmd.y;
        frame.resize(cmd.width, cmd.height);
        if (cmd.fillColor) frame.fills = [makeSolidPaint(cmd.fillColor)];
        figma.currentPage.appendChild(frame);
        return { success: true, message: `Created frame "${cmd.name}"`, nodeId: frame.id };
      }

      case "create-text": {
        const text = figma.createText();
        await figma.loadFontAsync({ family: "Inter", style: "Regular" });
        text.characters = cmd.text;
        text.x = cmd.x;
        text.y = cmd.y;
        if (cmd.fontSize) text.fontSize = cmd.fontSize;
        if (cmd.fillColor) text.fills = [makeSolidPaint(cmd.fillColor)];
        if (cmd.parentId) {
          const parent = figma.getNodeById(cmd.parentId);
          if (parent && "appendChild" in parent) (parent as ChildrenMixin).appendChild(text);
        } else {
          figma.currentPage.appendChild(text);
        }
        return { success: true, message: `Created text "${cmd.text.slice(0, 30)}"`, nodeId: text.id };
      }

      case "create-rectangle": {
        const rect = figma.createRectangle();
        rect.x = cmd.x;
        rect.y = cmd.y;
        rect.resize(cmd.width, cmd.height);
        if (cmd.fillColor) rect.fills = [makeSolidPaint(cmd.fillColor)];
        if (cmd.cornerRadius) rect.cornerRadius = cmd.cornerRadius;
        if (cmd.parentId) {
          const parent = figma.getNodeById(cmd.parentId);
          if (parent && "appendChild" in parent) (parent as ChildrenMixin).appendChild(rect);
        } else {
          figma.currentPage.appendChild(rect);
        }
        return { success: true, message: `Created rectangle`, nodeId: rect.id };
      }

      case "create-ellipse": {
        const ellipse = figma.createEllipse();
        ellipse.x = cmd.x;
        ellipse.y = cmd.y;
        ellipse.resize(cmd.width, cmd.height);
        if (cmd.fillColor) ellipse.fills = [makeSolidPaint(cmd.fillColor)];
        if (cmd.parentId) {
          const parent = figma.getNodeById(cmd.parentId);
          if (parent && "appendChild" in parent) (parent as ChildrenMixin).appendChild(ellipse);
        } else {
          figma.currentPage.appendChild(ellipse);
        }
        return { success: true, message: `Created ellipse`, nodeId: ellipse.id };
      }

      case "modify-node": {
        const node = figma.getNodeById(cmd.nodeId) as SceneNode | null;
        if (!node) return { success: false, message: `Node ${cmd.nodeId} not found` };
        applyProperties(node, cmd.properties);
        return { success: true, message: `Modified node "${node.name}"`, nodeId: node.id };
      }

      case "delete-node": {
        const node = figma.getNodeById(cmd.nodeId) as SceneNode | null;
        if (!node) return { success: false, message: `Node ${cmd.nodeId} not found` };
        const name = node.name;
        node.remove();
        return { success: true, message: `Deleted node "${name}"` };
      }

      case "rename-node": {
        const node = figma.getNodeById(cmd.nodeId) as SceneNode | null;
        if (!node) return { success: false, message: `Node ${cmd.nodeId} not found` };
        node.name = cmd.name;
        return { success: true, message: `Renamed node to "${cmd.name}"`, nodeId: node.id };
      }

      case "move-node": {
        const node = figma.getNodeById(cmd.nodeId) as SceneNode | null;
        if (!node) return { success: false, message: `Node ${cmd.nodeId} not found` };
        node.x = cmd.x;
        node.y = cmd.y;
        return { success: true, message: `Moved node "${node.name}"`, nodeId: node.id };
      }

      case "resize-node": {
        const node = figma.getNodeById(cmd.nodeId) as SceneNode | null;
        if (!node) return { success: false, message: `Node ${cmd.nodeId} not found` };
        if ("resize" in node) (node as any).resize(cmd.width, cmd.height);
        return { success: true, message: `Resized node "${node.name}"`, nodeId: node.id };
      }

      case "set-fill": {
        const node = figma.getNodeById(cmd.nodeId) as SceneNode | null;
        if (!node) return { success: false, message: `Node ${cmd.nodeId} not found` };
        if ("fills" in node) (node as GeometryMixin).fills = [makeSolidPaint(cmd.color)];
        return { success: true, message: `Set fill on "${node.name}"`, nodeId: node.id };
      }

      case "duplicate-node": {
        const node = figma.getNodeById(cmd.nodeId) as SceneNode | null;
        if (!node) return { success: false, message: `Node ${cmd.nodeId} not found` };
        const clone = node.clone();
        clone.x += cmd.offsetX ?? 20;
        clone.y += cmd.offsetY ?? 20;
        return { success: true, message: `Duplicated node "${node.name}"`, nodeId: clone.id };
      }

      case "group-nodes": {
        const nodes = cmd.nodeIds
          .map((id) => figma.getNodeById(id) as SceneNode | null)
          .filter((n): n is SceneNode => n !== null);
        if (nodes.length === 0) return { success: false, message: "No valid nodes to group" };
        const group = figma.group(nodes, figma.currentPage);
        if (cmd.name) group.name = cmd.name;
        return { success: true, message: `Grouped ${nodes.length} nodes`, nodeId: group.id };
      }

      case "create-auto-layout": {
        const frame = figma.createFrame();
        frame.name = cmd.name;
        frame.layoutMode = cmd.direction;
        if (cmd.padding !== undefined) {
          frame.paddingTop = cmd.padding;
          frame.paddingBottom = cmd.padding;
          frame.paddingLeft = cmd.padding;
          frame.paddingRight = cmd.padding;
        }
        if (cmd.spacing !== undefined) frame.itemSpacing = cmd.spacing;
        frame.primaryAxisSizingMode = "AUTO";
        frame.counterAxisSizingMode = "AUTO";
        if (cmd.x !== undefined) frame.x = cmd.x;
        if (cmd.y !== undefined) frame.y = cmd.y;
        if (cmd.parentId) {
          const parent = figma.getNodeById(cmd.parentId);
          if (parent && "appendChild" in parent) (parent as ChildrenMixin).appendChild(frame);
        } else {
          figma.currentPage.appendChild(frame);
        }
        return { success: true, message: `Created auto-layout frame "${cmd.name}"`, nodeId: frame.id };
      }

      default:
        return { success: false, message: `Unknown action: ${(cmd as any).action}` };
    }
  } catch (err) {
    return { success: false, message: `Error: ${err}` };
  }
}

async function applyProperties(node: SceneNode, props: ModifiableProperties) {
  if (props.name !== undefined) node.name = props.name;
  if (props.visible !== undefined) node.visible = props.visible;
  if (props.opacity !== undefined && "opacity" in node) (node as any).opacity = props.opacity;
  if (props.x !== undefined) node.x = props.x;
  if (props.y !== undefined) node.y = props.y;
  if (props.width !== undefined && props.height !== undefined && "resize" in node) {
    (node as any).resize(props.width, props.height);
  } else if (props.width !== undefined && "resize" in node) {
    (node as any).resize(props.width, node.height);
  } else if (props.height !== undefined && "resize" in node) {
    (node as any).resize(node.width, props.height);
  }
  if (props.rotation !== undefined && "rotation" in node) (node as any).rotation = props.rotation;
  if (props.cornerRadius !== undefined && "cornerRadius" in node) {
    (node as any).cornerRadius = props.cornerRadius;
  }
  if (props.fillColor !== undefined && "fills" in node) {
    (node as GeometryMixin).fills = [makeSolidPaint(props.fillColor)];
  }
  if (props.text !== undefined && node.type === "TEXT") {
    await figma.loadFontAsync({ family: "Inter", style: "Regular" });
    (node as TextNode).characters = props.text;
  }
  if (props.fontSize !== undefined && node.type === "TEXT") {
    (node as TextNode).fontSize = props.fontSize;
  }
}

// ---------------------------------------------------------------------------
// Message handler
// ---------------------------------------------------------------------------

figma.ui.onmessage = async (msg: UIToPluginMessage) => {
  switch (msg.type) {
    case "get-selection": {
      const nodes = figma.currentPage.selection.map((n) => serializeNode(n));
      postToUI({ type: "selection-data", nodes });
      break;
    }

    case "get-page-structure": {
      const page = serializePage(figma.currentPage);
      postToUI({ type: "page-structure", page });
      break;
    }

    case "execute-commands": {
      for (const cmd of msg.commands) {
        const result = await executeCommand(cmd);
        postToUI({ type: "command-result", ...result });
      }
      break;
    }

    case "export-frame": {
      const node = figma.getNodeById(msg.nodeId);
      if (node && "exportAsync" in node) {
        try {
          const bytes = await (node as SceneNode).exportAsync({ format: "PNG", constraint: { type: "SCALE", value: 2 } });
          const base64 = figma.base64Encode(bytes);
          postToUI({ type: "export-result", nodeId: msg.nodeId, imageBase64: base64 });
        } catch (err) {
          postToUI({ type: "error", message: `Export failed: ${err}` });
        }
      } else {
        postToUI({ type: "error", message: `Node ${msg.nodeId} not found or cannot be exported` });
      }
      break;
    }

    case "resize": {
      figma.ui.resize(msg.width, msg.height);
      break;
    }
  }
};

// Listen for selection changes
figma.on("selectionchange", () => {
  const nodes = figma.currentPage.selection.map((n) => serializeNode(n));
  postToUI({ type: "selection-changed", nodes });
});
