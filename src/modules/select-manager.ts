/**
 * Select 插件统一管理：framework / layout / language 三个 Select + theme Drawer
 *
 * Theme 不再用 Select dropdown，而是一个按钮触发右侧 Drawer：
 *   - 深浅色主题选项（Light / Dark / High Contrast）
 *   - Custom Color（ew-color-picker）
 */
import { Select, type SelectOption } from "@ew-color-picker/select";
import ewColorPicker from "ew-color-picker";
import { translations } from "../const";
import { $ } from "../utils";
import { getConfig, updateTheme, updateLayout, updateLanguage, updateFrameworkConfig } from "./config-manager";
import { applyThemeColor, reapplyThemeColor, closeThemePicker } from "./theme-manager";
import { updateUILanguage } from "./ui-manager";
import { ewDrawer, type DrawerInstance } from "../plugins/drawer";

type Lang = "en" | "zh";

let frameworkSelect: Select | null = null;
let layoutSelect: Select | null = null;
let languageSelect: Select | null = null;
let themeTrigger: HTMLButtonElement | null = null;
let currentDrawer: DrawerInstance | null = null;
let drawerPicker: ewColorPicker | null = null;

function makeItems(lang: Lang) {
  const t = translations[lang] || {};
  return {
    framework: [
      { label: "TypeScript", value: "typescript" },
      { label: "Vanilla", value: "vanilla" },
      { label: "React", value: "react" },
      { label: "React TypeScript", value: "react-ts" },
      { label: "Vue 2", value: "vue" },
      { label: "Vue 3", value: "vue3" },
      { label: "Vue 2 TypeScript", value: "vue-ts" },
      { label: "Vue 3 TypeScript", value: "vue3-ts" },
      { label: "Solid", value: "solid" },
      { label: "Solid TypeScript", value: "solid-ts" },
    ] as SelectOption[],
    layout: [
      { label: t.horizontal || "Horizontal", value: "horizontal" },
      { label: t.vertical || "Vertical", value: "vertical" },
      { label: t.previewRight || "Preview Right", value: "preview-right" },
      { label: t.previewBottom || "Preview Bottom", value: "preview-bottom" },
    ] as SelectOption[],
    language: [
      { label: "English", value: "en" },
      { label: "中文", value: "zh" },
    ] as SelectOption[],
  };
}

/**
 * Theme 名称映射（value → label）
 */
function themeLabel(value: string, lang: Lang): string {
  const t = translations[lang] || {};
  const map: Record<string, string> = {
    "vs": t.light || "Light",
    "vs-dark": t.dark || "Dark",
    "hc-black": t.highContrast || "High Contrast",
  };
  return map[value] || value;
}

/**
 * 创建 Theme 抽屉里的深浅色选项 UI
 */
function buildThemeSection(currentTheme: string, lang: Lang): HTMLElement {
  const t = translations[lang] || {};
  const wrap = document.createElement("div");
  wrap.className = "ew-theme-section";
  wrap.innerHTML = `
    <div class="ew-theme-section-title">${t.appearance || "Appearance"}</div>
    <div class="ew-theme-options">
      <button class="ew-theme-card" data-theme="vs" role="option" aria-checked="${currentTheme === "vs"}">
        <span class="ew-theme-preview ew-theme-preview--light"></span>
        <span class="ew-theme-label">${t.light || "Light"}</span>
      </button>
      <button class="ew-theme-card" data-theme="vs-dark" role="option" aria-checked="${currentTheme === "vs-dark"}">
        <span class="ew-theme-preview ew-theme-preview--dark"></span>
        <span class="ew-theme-label">${t.dark || "Dark"}</span>
      </button>
      <button class="ew-theme-card" data-theme="hc-black" role="option" aria-checked="${currentTheme === "hc-black"}">
        <span class="ew-theme-preview ew-theme-preview--hc"></span>
        <span class="ew-theme-label">${t.highContrast || "High Contrast"}</span>
      </button>
    </div>
  `;

  wrap.querySelectorAll(".ew-theme-card").forEach((card) => {
    card.addEventListener("click", () => {
      const value = card.getAttribute("data-theme")!;
      updateTheme(value);
      reapplyThemeColor();
      wrap.querySelectorAll(".ew-theme-card").forEach((c) => {
        c.setAttribute("aria-checked", c === card ? "true" : "false");
      });
      updateThemeTriggerText(lang);
    });
  });

  return wrap;
}

/**
 * 创建 Custom Color 区域 + ew-color-picker
 */
function buildCustomColorSection(lang: Lang): HTMLElement {
  const t = translations[lang] || {};
  const wrap = document.createElement("div");
  wrap.className = "ew-theme-section";
  wrap.innerHTML = `
    <div class="ew-theme-section-title">🎨 ${t.customColor || "Custom Color"}</div>
    <div class="ew-theme-picker-mount"></div>
  `;

  const mount = wrap.querySelector(".ew-theme-picker-mount")!;
  const current =
    localStorage.getItem("editor-brand-color") ||
    getComputedStyle(document.documentElement).getPropertyValue("--brand").trim() ||
    "#4caf50";

  drawerPicker?.destroy();
  drawerPicker = new ewColorPicker({
    el: mount as HTMLElement,
    defaultColor: current,
    predefineColor: [
      "#4caf50", "#2196f3", "#f44336", "#ff9800",
      "#9c27b0", "#00bcd4", "#607d8b", "#e91e63",
    ],
    showCopyColor: false,
    boundary: '.ew-drawer-body',
    autoPanelPosition: true,
    sure: (color: string) => applyThemeColor(color),
    clear: () => applyThemeColor("#4caf50"),
  });

  return wrap;
}

/**
 * 打开 Theme Drawer
 */
function openThemeDrawer(lang: Lang) {
  const config = getConfig();

  // 先清理：drawer.destroy 是同步 remove host DOM，但 panel 可能还残留 body 上
  currentDrawer?.destroy();
  drawerPicker?.destroy();
  drawerPicker = null;
  // 强制扫掉 body 上所有残留 picker host（panel 的 destroy 不清理 DOM）
  document.querySelectorAll(".ew-color-picker-host").forEach((n) => n.remove());

  const content = document.createElement("div");
  content.appendChild(buildThemeSection(config.theme, lang));

  const divider = document.createElement("div");
  divider.className = "ew-theme-divider";
  content.appendChild(divider);

  content.appendChild(buildCustomColorSection(lang));

  const t = translations[lang] || {};
  currentDrawer = ewDrawer({
    title: t.theme || "Theme",
    content,
    width: "360px",
    onClose: () => {
      drawerPicker?.destroy();
      drawerPicker = null;
      currentDrawer = null;
    },
  });
}

/**
 * 创建 / 更新 header 里的 theme 按钮
 */
function ensureThemeTrigger(lang: Lang, currentTheme: string) {
  const container = $("#theme-select");
  if (!container) return;

  if (!themeTrigger) {
    themeTrigger = document.createElement("button");
    themeTrigger.className = "btn ew-theme-trigger";
    themeTrigger.type = "button";
    container.appendChild(themeTrigger);

    themeTrigger.addEventListener("click", () => {
      openThemeDrawer(lang);
    });
  }
  updateThemeTriggerText(lang, currentTheme);
}

function updateThemeTriggerText(lang: Lang, currentTheme?: string) {
  if (!themeTrigger) return;
  const config = getConfig();
  const theme = currentTheme || config.theme;
  themeTrigger.textContent = `🎨 ${themeLabel(theme, lang)}`;
}

export function initSelects(lang: Lang) {
  const { framework, layout, language } = makeItems(lang);
  const config = getConfig();

  if (!frameworkSelect) {
    frameworkSelect = new Select({
      value: config.framework,
      items: framework,
      size: "default",
      className: "ew-code-editor-select",
      appendTo: document.body,
      clearable: false,
      onChange: (val) => updateFrameworkConfig(String(val)),
    });
    frameworkSelect.mount("#framework-select");
  } else {
    frameworkSelect.setItems(framework);
    frameworkSelect.setValue(config.framework, false);
  }

  // Theme: 按钮触发 Drawer
  ensureThemeTrigger(lang, config.theme);

  if (!layoutSelect) {
    layoutSelect = new Select({
      value: config.layout,
      items: layout,
      size: "default",
      className: "ew-code-editor-select",
      appendTo: document.body,
      clearable: false,
      onChange: (val) => updateLayout(String(val)),
    });
    layoutSelect.mount("#layout-select");
  } else {
    layoutSelect.setItems(layout);
    layoutSelect.setValue(config.layout, false);
  }

  if (!languageSelect) {
    languageSelect = new Select({
      value: config.language,
      items: language,
      size: "default",
      className: "ew-code-editor-select",
      appendTo: document.body,
      clearable: false,
      onChange: (val) => {
        const newLang = String(val) as Lang;
        updateLanguage(newLang);
        updateUILanguage(newLang);
        const newItems = makeItems(newLang);
        frameworkSelect?.setItems(newItems.framework);
        layoutSelect?.setItems(newItems.layout);
        updateThemeTriggerText(newLang);
        // Drawer 开着的话也刷新内容
        if (currentDrawer) {
          currentDrawer.destroy();
          openThemeDrawer(newLang);
        }
      },
    });
    languageSelect.mount("#language-select");
  } else {
    languageSelect.setItems(language);
    languageSelect.setValue(lang, false);
  }
}

export function setSelectValue(kind: "layout" | "language", value: string) {
  const map = { layout: layoutSelect, language: languageSelect };
  map[kind]?.setValue(value, false);
}

export function destroySelects() {
  frameworkSelect?.destroy();
  layoutSelect?.destroy();
  languageSelect?.destroy();
  currentDrawer?.destroy();
  drawerPicker?.destroy();
  frameworkSelect = null;
  layoutSelect = null;
  languageSelect = null;
  currentDrawer = null;
  drawerPicker = null;
  themeTrigger = null;
  closeThemePicker();
}
