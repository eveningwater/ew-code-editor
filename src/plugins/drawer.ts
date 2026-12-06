/**
 * 轻量右侧抽屉组件
 * 用法: new ewDrawer({ title, content, width, onClose })
 */
import { closeIcon } from "../const";
import { addClass, createElement, handleClassName, isString } from "../utils";
import { insertNode, on, off, removeClass } from "@ew-color-picker/utils";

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

export function ewDrawer(options: string | DrawerOptions) {

  const cfg: DrawerOptions = isString(options)
    ? { content: options as string }
    : { ...options };

  const placement = cfg.placement || "right";
  const width = cfg.width || "340px";
  const title = cfg.title || "";
  const showClose = cfg.showClose !== false;
  const isClickMask = cfg.isClickMask !== false;
  const container = cfg.container || document.body;

  // createElement(createByTemplate) 返回 DocumentFragment
  // 倾倒到 DOM 后 frag 自身不在 DOM 树里，所以用 firstElementChild 拿到真正的 wrapper
  const frag = createElement(`
    <div class="ew-drawer-wrapper">
      <div class="ew-drawer-mask"></div>
      <div class="ew-drawer ${placement}${handleClassName(cfg.rootClassName)}" style="width:${width}">
        ${title || showClose ? `<div class="ew-drawer-header">${title ? `<span>${title}</span>` : ""}${showClose ? `<button class="ew-drawer-close" aria-label="close">${closeIcon()}</button>` : ""}</div>` : ""}
        <div class="ew-drawer-body"></div>
      </div>
    </div>
  `);

  // DocumentFragment 倾倒后自身脱离 DOM，必须拿 firstElementChild 当真正的 host
  const host = frag.firstElementChild as HTMLElement;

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

  insertNode(container, frag, null);

  // ---------- 事件处理器（全部存引用，destroy 时能全部 off 掉） ----------
  let isDestroyed = false;
  let isClosing = false;
  let animationTimer: number | null = null;

  const maskClickHandler = (e: Event) => {
    if (!isClickMask) return;
    if (e.target === mask) inst.close();
  };

  const closeBtnClickHandler = () => inst.close();

  const escHandler = (e: Event) => {
    if ((e as KeyboardEvent).key === "Escape") inst.close();
  };

  on(mask, "click", maskClickHandler);
  const closeBtn = drawer.querySelector(".ew-drawer-close") as HTMLElement | null;
  if (closeBtn) on(closeBtn, "click", closeBtnClickHandler);
  on(document as any, "keydown", escHandler);

  function _cleanupAllListeners() {
    off(mask, "click", maskClickHandler);
    if (closeBtn) off(closeBtn, "click", closeBtnClickHandler);
    off(document as any, "keydown", escHandler);
  }

  const inst = {
    $el: drawer,
    $body: body,
    $mask: mask,
    open() {
      if (isDestroyed || isClosing) return;
      addClass(mask, "show");
      addClass(drawer, "show");
    },
    close() {
      if (isDestroyed || isClosing) return;
      isClosing = true;
      removeClass(mask, "show");
      removeClass(drawer, "show");
      // 动画结束后统一调 destroy（会调 onClose、remove host、清事件）
      animationTimer = window.setTimeout(() => {
        animationTimer = null;
        inst.destroy();
      }, 300);
    },
    setContent(content: string | HTMLElement) {
      if (isString(content)) body.innerHTML = content;
      else {
        body.innerHTML = "";
        body.appendChild(content);
      }
    },
    destroy() {
      if (isDestroyed) return;
      isDestroyed = true;
      // 1) 调 onClose 让外部 destroy 内嵌组件
      cfg.onClose?.(inst);
      // 2) 清所有事件
      _cleanupAllListeners();
      // 3) 取消可能在跑的动画定时器
      if (animationTimer !== null) {
        clearTimeout(animationTimer);
        animationTimer = null;
      }
      // 4) 同步移除宿主
      if (host.parentNode) host.parentNode.removeChild(host);
    },
  };

  inst.open();
  return inst;
}

export default ewDrawer;
