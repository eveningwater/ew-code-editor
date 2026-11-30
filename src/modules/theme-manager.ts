/**
 * 主题色管理器：自定义主色 + 深浅色派生 + ew-responsive-store 持久化
 * 配合 ew-color-picker 使用
 */
import ewColorPicker from "ew-color-picker";
import { colorHexToRgba, setStyle } from "@ew-color-picker/utils";
import { useStorage } from "ew-responsive-store";

// 默认主色
export const DEFAULT_BRAND = "#4caf50";

// 持久化：裸字符串必须 parse: 'auto'
const brandColor = useStorage<string>("editor-brand-color", DEFAULT_BRAND, {
  parse: "auto",
});

let currentPicker: ewColorPicker | null = null;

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
 * 基于主色应用全套 CSS 变量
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

  // 通知 select-manager（自定义事件，避免循环依赖）
  window.dispatchEvent(new CustomEvent("editor:brand-changed", { detail: brand }));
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
