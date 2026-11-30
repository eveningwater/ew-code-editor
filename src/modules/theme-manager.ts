/**
 * 主题色管理器：自定义主色 + 深浅色派生 + ew-responsive-store 持久化
 * 配合 ew-color-picker 使用
 */
import ewColorPicker from "@ew-color-picker/core";
import HuePlugin from "@ew-color-picker/hue";
import AlphaPlugin from "@ew-color-picker/alpha";
import PredefinePlugin from "@ew-color-picker/predefine";
import PanelPlugin from "@ew-color-picker/panel";
import BoxPlugin from "@ew-color-picker/box";
import InputPlugin from "@ew-color-picker/input";
import ButtonPlugin from "@ew-color-picker/button";
import { colorHexToRgba, setStyle } from "@ew-color-picker/utils";
import { useStorage } from "ew-responsive-store";

// picker 插件注册（必须 new 之前 .use）
ewColorPicker.use(BoxPlugin);
ewColorPicker.use(PanelPlugin);
ewColorPicker.use(HuePlugin);
ewColorPicker.use(AlphaPlugin);
ewColorPicker.use(InputPlugin);
ewColorPicker.use(ButtonPlugin);
ewColorPicker.use(PredefinePlugin);

// 默认主色
export const DEFAULT_BRAND = "#4caf50";

// 持久化：裸字符串必须 parse: 'auto'
const brandColor = useStorage<string>("editor-brand-color", DEFAULT_BRAND, {
  parse: "auto",
});

let currentPicker: ewColorPicker | null = null;
let _lastBrandTheme: string | null = null;

/**
 * 判断深浅色模式（基于 Monaco data-theme）
 */
function isDarkTheme(): boolean {
  const theme = document.body.getAttribute("data-theme");
  return theme === "vs-dark" || theme === "hc-black";
}

/**
 * 计算一个加深的颜色，用于 hover / 主按钮边界
 * 简单做 HEX → RGB → 每通道 ×factor
 */
function darken(hex: string, factor = 0.92): string {
  const h = hex.replace("#", "");
  const n = parseInt(
    h.length === 3
      ? h
          .split("")
          .map((c) => c + c)
          .join("")
      : h,
    16
  );
  const r = Math.round(((n >> 16) & 255) * factor);
  const g = Math.round(((n >> 8) & 255) * factor);
  const b = Math.round((n & 255) * factor);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

/**
 * 基于主色应用全套 CSS 变量 + Monaco 编辑器主题
 * 用 utils.setStyle 批量写入，比逐个 setProperty 更干净
 */
export function applyThemeColor(brand: string) {
  const hover = darken(brand, 0.92);
  const soft = colorHexToRgba(brand, isDarkTheme() ? 0.2 : 0.12);
  const ring = colorHexToRgba(brand, isDarkTheme() ? 0.3 : 0.18);

  setStyle(document.documentElement, [
    { prop: "--brand", value: brand },
    { prop: "--brand-hover", value: hover },
    { prop: "--brand-soft", value: soft },
    { prop: "--brand-ring", value: ring },
    { prop: "--brand-text", value: darken(brand, 0.78) },
    { prop: "--brand-item-bg", value: colorHexToRgba(brand, 0.08) },
    { prop: "--brand-item-border", value: colorHexToRgba(brand, 0.3) },
  ]);

  // ew-responsive-store 自动持久化
  brandColor.setValue(brand);

  // 同步 Monaco 编辑器主题（把 brand 色注入到编辑器的高亮/选中/搜索背景）
  applyMonacoBrand(brand);

  // 通知 select-manager（自定义事件，避免循环依赖）
  window.dispatchEvent(new CustomEvent("editor:brand-changed", { detail: brand }));
}

/**
 * 给 Monaco 编辑器注入 brand 色相关的配色项。
 * Monaco 内置主题（vs / vs-dark / hc-black）不会读我们的 CSS 变量，
 * 所以必须 defineTheme 注册一套自定义主题再 setTheme。
 */
function applyMonacoBrand(brand: string) {
  const monaco = (window as any).monaco;
  if (!monaco?.editor) return;

  const dark = isDarkTheme();
  // 从 brand 派生 Monaco 要用的颜色
  const brandSoft = colorHexToRgba(brand, dark ? 0.25 : 0.15);
  const brandSelection = colorHexToRgba(brand, dark ? 0.35 : 0.22);
  const brandFindMatch = colorHexToRgba(brand, dark ? 0.3 : 0.2);

  const baseTheme = dark ? "vs-dark" : "vs";
  const customThemeName = `vs-brand-${brand.replace("#", "")}`;

  try {
    // 先清掉上一个自定义主题（如果存在）
    (monaco.editor as any).deleteTheme?.(_lastBrandTheme);

    monaco.editor.defineTheme(customThemeName, {
      base: baseTheme,
      inherit: true,
      rules: [],
      colors: {
        // 选中高亮背景
        "editor.selectionBackground": brandSelection,
        "editor.selectionHighlightBackground": brandSoft,
        // 当前行高亮：用户选择不覆盖，保留 Monaco 默认
        // "editor.lineHighlightBackground": ...,
        // "editor.lineHighlightBorder": ...,
        // 搜索匹配
        "editor.findMatchBackground": brandFindMatch,
        "editor.findMatchHighlightBackground": brandSoft,
        // 链接/引用
        "editorLink.activeForeground": brand,
        // 选中单词高亮
        "editor.wordHighlightBackground": brandSoft,
        "editor.wordHighlightStrongBackground": brandSelection,
        // ===== error / warning / info 全套 marker 颜色 =====
        "editorError.foreground": colorHexToRgba(brand, 0.7),
        "editorError.border": colorHexToRgba(brand, 0.4),
        "editorError.background": colorHexToRgba(brand, dark ? 0.18 : 0.1),
        "editorWarning.foreground": colorHexToRgba(brand, 0.6),
        "editorWarning.border": colorHexToRgba(brand, 0.35),
        "editorWarning.background": colorHexToRgba(brand, dark ? 0.12 : 0.08),
        "editorInfo.foreground": colorHexToRgba(brand, 0.5),
        "editorInfo.border": colorHexToRgba(brand, 0.3),
        "editorInfo.background": colorHexToRgba(brand, dark ? 0.1 : 0.06),
        // ===== hover widget / peek view =====
        "editorHoverWidget.errorForeground": colorHexToRgba(brand, 0.85),
        "editorHoverWidget.warningForeground": colorHexToRgba(brand, 0.75),
        "peekViewError.foreground": colorHexToRgba(brand, 0.8),
        "peekViewError.background": colorHexToRgba(brand, dark ? 0.2 : 0.12),
        "peekViewTitle.pathForeground": colorHexToRgba(brand, 0.7),
        // ===== problems panel icon =====
        "problemsErrorIcon.foreground": colorHexToRgba(brand, 0.8),
        "problemsWarningIcon.foreground": colorHexToRgba(brand, 0.7),
        "problemsInfoIcon.foreground": colorHexToRgba(brand, 0.6),
        // ===== diff editor =====
        "diffEditor.insertedTextBackground": colorHexToRgba(brand, 0.15),
        "diffEditor.removedTextBackground": colorHexToRgba(brand, 0.15),
        // ===== debug =====
        "debugExceptionWidget.background": colorHexToRgba(brand, dark ? 0.2 : 0.12),
        "debugExceptionWidget.border": colorHexToRgba(brand, 0.5),
        "debugEditorInlineUnemphasized.foreground": colorHexToRgba(brand, 0.6),
        // ===== selected stack frame =====
        "editorStackFrame1.background": colorHexToRgba(brand, 0.15),
        "editorStackFrame2.background": colorHexToRgba(brand, 0.1),
        // ===== minimap =====
        "minimap.errorHighlight": colorHexToRgba(brand, 0.7),
        "minimap.warningHighlight": colorHexToRgba(brand, 0.6),
      },
    });
    monaco.editor.setTheme(customThemeName);
    _lastBrandTheme = customThemeName;
  } catch {
    // defineTheme 已注册过或 Monaco 还没 ready，忽略
  }
}

/**
 * 初始化：从 ew-responsive-store 恢复自定义色，否则用默认
 */
export function initTheme() {
  applyThemeColor(brandColor.value || DEFAULT_BRAND);
}

/**
 * 打开 ew-color-picker 让用户自定义主色
 * @param trigger 触发按钮元素，picker 面板会贴在此处弹出
 */
export function openThemePicker(trigger: HTMLElement) {
  closeThemePicker();

  const host = document.createElement("div");
  host.style.position = "absolute";
  host.style.zIndex = "9999";
  document.body.appendChild(host);

  currentPicker = new ewColorPicker({
    el: host,
    defaultColor: brandColor.value || DEFAULT_BRAND,
    predefineColor: [
      "#4caf50",
      "#2196f3",
      "#f44336",
      "#ff9800",
      "#9c27b0",
      "#00bcd4",
      "#607d8b",
      "#e91e63",
    ],
    autoPanelPosition: true,
    showCopyColor: false,
    sure: (color: string) => {
      applyThemeColor(color);
      closeThemePicker();
    },
    clear: () => {
      applyThemeColor(DEFAULT_BRAND);
      closeThemePicker();
    },
  });

  const rect = trigger.getBoundingClientRect();
  host.style.top = `${window.scrollY + rect.bottom + 4}px`;
  host.style.left = `${window.scrollX + rect.left}px`;
}

export function closeThemePicker() {
  if (currentPicker) {
    currentPicker.destroy();
    currentPicker = null;
  }
  document.querySelectorAll(".ew-color-picker-host").forEach((n) => n.remove());
}

/**
 * 主题切换后（比如 Light ↔ Dark）重新应用当前主色
 * 因为深浅色不同，soft/ring 派生值不同
 */
export function reapplyThemeColor() {
  applyThemeColor(brandColor.value || DEFAULT_BRAND);
}
