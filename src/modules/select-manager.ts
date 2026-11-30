/**
 * Select 插件统一管理：framework / theme / layout / language 四个 Select
 * Theme Select 内含 Custom Color 选项，点击时打开 ew-color-picker
 *
 * 注意：@ew-color-picker/select 在 appendTo: body 后，dropdown 被 teleport
 * 脱离 container，Select 内部 handleDropdownClick 用 event.target.closest
 * 找不到 option（可能被 close-on-outside-click 或 pointerdown 提前拦截），
 * 导致 onChange 不触发。patchDropdownClick 用 capture 阶段绑定绕过这个坑。
 */
import { Select, type SelectOption } from "@ew-color-picker/select";
import { translations } from "../const";
import { getConfig, updateTheme, updateLayout, updateLanguage, updateFrameworkConfig } from "./config-manager";
import { reapplyThemeColor, openThemePicker } from "./theme-manager";
import { useStorage } from "ew-responsive-store";

type Lang = "en" | "zh";

let frameworkSelect: Select | null = null;
let themeSelect: Select | null = null;
let layoutSelect: Select | null = null;
let languageSelect: Select | null = null;

const brandColor = useStorage<string>("editor-brand-color", "#4caf50", { parse: "auto" });

function makeItems(lang: Lang) {
  const t = translations[lang] || {};
  const currentBrand = brandColor.value || "#4caf50";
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
    theme: [
      { label: t.light || "Light", value: "vs" },
      { label: t.dark || "Dark", value: "vs-dark" },
      { label: t.highContrast || "High Contrast", value: "hc-black" },
      { label: `🎨 Custom Color (${currentBrand})`, value: "custom" },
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

function bindBrandChangeEvent() {
  window.addEventListener("editor:brand-changed", (e) => {
    const brand = (e as CustomEvent).detail;
    themeSelect?.updateOption("custom", {
      label: `🎨 Custom Color (${brand})`,
    });
  });
}

/**
 * 绕过 Select 内部 close-on-outside-click 的竞态：
 * 监听 pointerdown 而不是 click。Select 内部的 outside-click 一般
 * 绑在 click 上，pointerdown 先触发，此时 dropdown 还在 DOM 里，
 * 所以 e.target.closest('[data-select-index]') 一定能找到 option。
 */
function bindGlobalOptionClick() {
  if ((document as any).__ewSelectBound) return;
  (document as any).__ewSelectBound = true;

  const callbacks: Record<number, (v: string | number) => void> = {
    0: (v) => updateFrameworkConfig(String(v)),
    1: (v) => {
      const value = String(v);
      if (value === "custom") {
        const trigger = document.querySelector<HTMLElement>("#theme-select .ew-select__trigger");
        if (trigger) openThemePicker(trigger);
        setTimeout(() => {
          themeSelect?.setValue(document.body.getAttribute("data-theme") || "vs", false);
        }, 50);
        return;
      }
      updateTheme(value);
      setTimeout(reapplyThemeColor, 50);
    },
    2: (v) => updateLayout(String(v)),
    3: (v) => {
      const newLang = String(v) as Lang;
      updateLanguage(newLang);
      const newItems = makeItems(newLang);
      frameworkSelect?.setItems(newItems.framework);
      themeSelect?.setItems(newItems.theme);
      layoutSelect?.setItems(newItems.layout);
    },
  };

  const handler = (e: Event) => {
    const optEl = (e.target as HTMLElement).closest("[data-select-index]");
    if (!optEl) return;
    // pointerdown 和 mousedown 都会触发，用 flag 防重复
    if ((optEl as HTMLElement).dataset._handled === "1") return;
    (optEl as HTMLElement).dataset._handled = "1";
    setTimeout(() => {
      delete (optEl as HTMLElement).dataset._handled;
    }, 300);

    e.stopPropagation();
    e.preventDefault();

    const idx = Number(optEl.getAttribute("data-select-index"));
    const maps = [frameworkSelect, themeSelect, layoutSelect, languageSelect];
    for (let i = 0; i < maps.length; i++) {
      const sel = maps[i];
      if (!sel) continue;
      const selAny = sel as any;
      const optionNodes = selAny.optionNodes;
      if (optionNodes && optionNodes.includes(optEl)) {
        const item = selAny.items?.[idx];
        if (!item || item.disabled) return;
        selAny.currentValue = item.value;
        selAny.updateDisplayValue?.();
        selAny.updateOptionStates?.();
        selAny.close?.();
        callbacks[i]?.(item.value);
        return;
      }
    }
  };

  document.addEventListener("pointerdown", handler as EventListener, true);
  // 只监听 pointerdown（覆盖鼠标/触摸/笔），mousedown/click 让 Select 内部自己处理
}

export function initSelects(lang: Lang) {
  const { framework, theme, layout, language } = makeItems(lang);
  const config = getConfig();

  // document 级委托只绑一次
  bindGlobalOptionClick();

  if (!frameworkSelect) {
    frameworkSelect = new Select({
      value: config.framework,
      items: framework,
      size: "default",
      className: "ew-code-editor-select",
      appendTo: document.body,
    });
    frameworkSelect.mount("#framework-select");
  } else {
    frameworkSelect.setItems(framework);
    frameworkSelect.setValue(config.framework, false);
  }

  if (!themeSelect) {
    themeSelect = new Select({
      value: config.theme,
      items: theme,
      size: "default",
      className: "ew-code-editor-select",
      appendTo: document.body,
    });
    themeSelect.mount("#theme-select");
    bindBrandChangeEvent();
  } else {
    themeSelect.setItems(theme);
    themeSelect.setValue(config.theme, false);
  }

  if (!layoutSelect) {
    layoutSelect = new Select({
      value: config.layout,
      items: layout,
      size: "default",
      className: "ew-code-editor-select",
      appendTo: document.body,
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
    });
    languageSelect.mount("#language-select");
  } else {
    languageSelect.setItems(language);
    languageSelect.setValue(lang, false);
  }
}

export function setSelectValue(kind: "theme" | "layout" | "language", value: string) {
  const map = { theme: themeSelect, layout: layoutSelect, language: languageSelect };
  map[kind]?.setValue(value, false);
}

export function destroySelects() {
  frameworkSelect?.destroy();
  themeSelect?.destroy();
  layoutSelect?.destroy();
  languageSelect?.destroy();
  frameworkSelect = null;
  themeSelect = null;
  layoutSelect = null;
  languageSelect = null;
}
