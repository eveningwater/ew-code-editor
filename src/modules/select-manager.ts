/**
 * Select 插件统一管理：framework / theme / layout / language 四个 Select
 * Theme Select 内含 Custom Color 选项，点击时由主题色变化事件驱动刷新 label
 */
import { Select, type SelectOption } from "@ew-color-picker/select";
import { translations } from "../const";
import { getConfig } from "./config-manager";
import { updateTheme, updateLayout, updateLanguage, updateFrameworkConfig } from "./config-manager";
import { reapplyThemeColor, openThemePicker } from "./theme-manager";
import { useStorage } from "ew-responsive-store";

type Lang = "en" | "zh";

let frameworkSelect: Select | null = null;
let themeSelect: Select | null = null;
let layoutSelect: Select | null = null;
let languageSelect: Select | null = null;

// 主题色持久化引用
const brandColor = useStorage<string>("editor-brand-color", "#4caf50", { parse: "auto" });

/** 生成四个 Select 的 items（Custom Color 选项带当前色标） */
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

/** 监听主题色变化，刷新 Custom Color 选项 label */
function bindBrandChangeEvent() {
  window.addEventListener("editor:brand-changed", (e) => {
    const brand = (e as CustomEvent).detail;
    themeSelect?.updateOption("custom", {
      label: `🎨 Custom Color (${brand})`,
    });
  });
}

/** 创建 / 更新四个 Select 实例 */
export function initSelects(lang: Lang) {
  const { framework, theme, layout, language } = makeItems(lang);
  const config = getConfig();

  if (!frameworkSelect) {
    frameworkSelect = new Select({
      value: config.framework,
      items: framework,
      size: "default",
      className: "ew-code-editor-select",
      appendTo: document.body,
      onChange: (val) => updateFrameworkConfig(String(val)),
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
      onChange: (val) => {
        const value = String(val);
        if (value === "custom") {
          // 直接打开 picker，不改 data-theme
          const trigger = document.querySelector<HTMLElement>(
            "#theme-select .ew-select__trigger"
          );
          if (trigger) openThemePicker(trigger);
          // picker 关闭后恢复 Select 显示当前实际 data-theme
          setTimeout(() => {
            themeSelect?.setValue(document.body.getAttribute("data-theme") || "vs", false);
          }, 50);
          return;
        }
        updateTheme(value);
        setTimeout(reapplyThemeColor, 50);
      },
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
      onChange: (val) => {
        const newLang = String(val) as Lang;
        updateLanguage(newLang);
        const newItems = makeItems(newLang);
        frameworkSelect?.setItems(newItems.framework);
        themeSelect?.setItems(newItems.theme);
        layoutSelect?.setItems(newItems.layout);
      },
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
