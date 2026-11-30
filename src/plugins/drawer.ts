/**
 * 轻量右侧抽屉组件
 * 用法: new ewDrawer({ title, content, width, onClose })
 */
import { closeIcon } from "../const";
import { $, addClass, createElement, handleClassName, isString } from "../utils";
import { insertNode, on, removeClass } from "@ew-color-picker/utils";

export interface DrawerOptions {
  title?: string;
  content?: string | HTMLElement;
  width?: string;
  placement?: "right" | "left";
  showClose?: boolean;
  isClickMask?: boolean;
  onClose?: (drawer: DrawerInstance) => void;
  container?: HTMLElement;
  rootClassName?: string;
}

export type DrawerInstance = ReturnType<typeof ewDrawer>;

const styleId = "ew-drawer-style";

function injectStyles() {
  if ($(`#${styleId}`)) return;
  const style = document.createElement("style");
  style.id = styleId;
  style.textContent = `
.ew-drawer-mask{position:fixed;inset:0;background:rgba(0,0,0,.35);z-index:2000;opacity:0;transition:opacity .25s;pointer-events:none}
.ew-drawer-mask.show{opacity:1;pointer-events:auto}
.ew-drawer{position:fixed;top:0;bottom:0;z-index:2001;background:var(--surface-bg);box-shadow:-4px 0 16px rgba(0,0,0,.1);display:flex;flex-direction:column;transition:transform .28s cubic-bezier(.4,0,.2,1);will-change:transform}
.ew-drawer.right{right:0;transform:translateX(100%)}
.ew-drawer.left{left:0;transform:translateX(-100%)}
.ew-drawer.right.show,.ew-drawer.left.show{transform:translateX(0)}
.ew-drawer-header{display:flex;align-items:center;justify-content:space-between;padding:16px 20px;border-bottom:1px solid var(--border);font-size:16px;font-weight:600;flex-shrink:0;color:var(--text-primary)}
.ew-drawer-close{width:24px;height:24px;cursor:pointer;opacity:.6;transition:opacity .15s;border:none;background:none;color:var(--text-muted);display:flex;align-items:center;justify-content:center}
.ew-drawer-close:hover{opacity:1}
.ew-drawer-body{flex:1;overflow-y:auto;padding:20px;color:var(--text-primary)}
body[data-theme="vs-dark"] .ew-drawer,body[data-theme="hc-black"] .ew-drawer{background:var(--surface-bg);box-shadow:-4px 0 16px rgba(0,0,0,.5)}
body[data-theme="vs-dark"] .ew-drawer-header,body[data-theme="hc-black"] .ew-drawer-header{border-color:var(--border);color:var(--text-primary)}
`;
  insertNode(document.head, style, $(`#${styleId}`)!);
}

export function ewDrawer(options: string | DrawerOptions) {
  injectStyles();

  const cfg: DrawerOptions = isString(options)
    ? { content: options as string }
    : { ...options };

  const placement = cfg.placement || "right";
  const width = cfg.width || "340px";
  const title = cfg.title || "";
  const showClose = cfg.showClose !== false;
  const isClickMask = cfg.isClickMask !== false;
  const container = cfg.container || document.body;

  const host = createElement(`
    <div class="ew-drawer-wrapper">
      <div class="ew-drawer-mask"></div>
      <div class="ew-drawer ${placement}${handleClassName(cfg.rootClassName)}" style="width:${width}">
        ${title || showClose ? `<div class="ew-drawer-header">${title ? `<span>${title}</span>` : ""}${showClose ? `<button class="ew-drawer-close" aria-label="close">${closeIcon()}</button>` : ""}</div>` : ""}
        <div class="ew-drawer-body"></div>
      </div>
    </div>
  `);

  const body = host.querySelector(".ew-drawer-body") as HTMLElement;
  const mask = host.querySelector(".ew-drawer-mask") as HTMLElement;
  const drawer = host.querySelector(".ew-drawer") as HTMLElement;

  if (cfg.content) {
    if (isString(cfg.content)) {
      body.innerHTML = cfg.content;
    } else {
      body.appendChild(cfg.content);
    }
  }

  insertNode(container, host, null);

  const inst = {
    $el: drawer,
    $body: body,
    $mask: mask,
    open() {
      addClass(mask, "show");
      addClass(drawer, "show");
    },
    close() {
      removeClass(mask, "show");
      removeClass(drawer, "show");
      cfg.onClose?.(inst);
      setTimeout(() => {
        if (host.parentNode) host.parentNode.removeChild(host);
        // drawer 内可能有第三方组件 append 到 body 的残留 DOM（如 ew-color-picker panel）
        // 一并清掉，避免下次 reopen 时定位异常
        document.querySelectorAll(".ew-color-picker-host").forEach((n) => n.remove());
      }, 300);
    },
    setContent(content: string | HTMLElement) {
      body.innerHTML = "";
      if (isString(content)) body.innerHTML = content;
      else body.appendChild(content);
    },
    destroy() {
      if (host.parentNode) host.parentNode.removeChild(host);
    },
  };

  on(mask, "click", (e: Event) => {
    if (!isClickMask) return;
    if (e.target === mask) inst.close();
  });

  const closeBtn = drawer.querySelector(".ew-drawer-close") as HTMLElement | null;
  if (closeBtn) {
    on(closeBtn, "click", () => inst.close());
  }

  // ESC 关闭
  const escHandler = (e: Event) => {
    if ((e as KeyboardEvent).key === "Escape") inst.close();
  };
  on(document as any, "keydown", escHandler);

  inst.open();
  return inst;
}

export default ewDrawer;
