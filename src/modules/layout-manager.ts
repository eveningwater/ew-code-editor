import Split from "split.js";
import { $ } from "../utils";
import { notifyEditorLayoutChange } from "./editor-manager";

// 布局实例
let splitInstance: Split.Instance;

/**
 * 布局类型
 */
export type LayoutType =
  | "horizontal"
  | "vertical"
  | "preview-right"
  | "preview-bottom";

/** 窄屏阈值：低于此宽度强制 vertical 布局 */
const MOBILE_BREAKPOINT = 768;

function isMobile(): boolean {
  return window.innerWidth < MOBILE_BREAKPOINT;
}

/**
 * 初始化布局
 * @param layout 布局类型
 */
export function initLayout(layout: LayoutType) {
  const main = $("main")!;

  // 移除之前的split实例
  if (splitInstance) {
    splitInstance.destroy();
    splitInstance = undefined as any;
  }

  // 移除所有布局类名
  main.classList.remove(
    "horizontal",
    "vertical",
    "preview-right",
    "preview-bottom"
  );

  // 窄屏强制 vertical（上下布局），避免 split.js minSize 挤死
  const effectiveLayout: LayoutType = isMobile() ? "vertical" : layout;

  // 根据布局设置方向和大小
  switch (effectiveLayout) {
    case "horizontal":
      main.classList.add("horizontal");
      splitInstance = Split(["#editor-container", "#preview-container"], {
        direction: "horizontal",
        sizes: [50, 50],
        minSize: 200,
        gutterSize: 8,
      });
      break;
    case "vertical":
      main.classList.add("vertical");
      splitInstance = Split(["#editor-container", "#preview-container"], {
        direction: "vertical",
        sizes: [50, 50],
        minSize: 100,
        gutterSize: 8,
      });
      break;
    case "preview-right":
      main.classList.add("preview-right");
      splitInstance = Split(["#editor-container", "#preview-container"], {
        direction: "horizontal",
        sizes: [70, 30],
        minSize: 200,
        gutterSize: 8,
      });
      break;
    case "preview-bottom":
      main.classList.add("preview-bottom");
      splitInstance = Split(["#editor-container", "#preview-container"], {
        direction: "vertical",
        sizes: [70, 30],
        minSize: 100,
        gutterSize: 8,
      });
      break;
  }

  // 通知编辑器布局已更改
  notifyEditorLayoutChange();
}

/**
 * 监听窗口尺寸变化，窄屏自动切 vertical，宽屏恢复用户选择的布局
 */
let resizeTimer: ReturnType<typeof setTimeout> | undefined;
export function setupResponsiveLayout() {
  // 记录用户选择的布局
  const originalInitLayout = initLayout;
  // 用闭包追踪当前布局
  const observer = new ResizeObserver(() => {
    if (resizeTimer) clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const main = $("main");
      if (!main) return;

      const wasMobile = main.dataset.wasMobile === "true";
      const nowMobile = isMobile();

      if (wasMobile !== nowMobile) {
        main.dataset.wasMobile = String(nowMobile);
        // 从宽屏切窄屏时自动切 vertical，反之恢复
        if (nowMobile) {
          // 记录当前布局以便恢复
          const current = main.classList.contains("vertical")
            ? "vertical"
            : main.classList.contains("preview-right")
              ? "preview-right"
              : main.classList.contains("preview-bottom")
                ? "preview-bottom"
                : "horizontal";
          main.dataset.userLayout = current;
          originalInitLayout("vertical");
        } else {
          // 恢复用户之前的布局
          const saved = (main.dataset.userLayout as LayoutType) || "horizontal";
          originalInitLayout(saved);
        }
      }
    }, 200);
  });

  const container = $(".container");
  if (container) observer.observe(container);
}
