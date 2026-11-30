/**
 * Select 插件统一管理：framework / theme / layout / language 四个 Select
 * + Custom Color 触发按钮
 * 所有 item 都走 const.ts 的 translations，支持国际化
 */
import { Select, type SelectOption } from "@ew-color-picker/select";
import { translations } from "../const";
import { getConfig } from "./config-manager";
import { updateTheme, updateLayout, updateLanguage, updateFrameworkConfig } from "./config-manager";
import { reapplyThemeColor } from "./theme-manager";

type Lang = "en" | "zh";

let frameworkSelect: Select | null = null;
let themeSelect: Select | null = null;
let layoutSelect: Select | null = null;
let languageSelect: Select | null = null;

/** 生成四个 Select 的 items */
function makeItems(lang: Lang) {
  const t = translations[lang] || {};
  return {
    framework: [
      { label: "Vanilla", value: "vanilla" },
      { label: "TypeScript", value: "typescript" },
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
      onChange: (val) => {
        updateTheme(String(val));
        setTimeout(reapplyThemeColor, 50);
      },
    });
    themeSelect.mount("#theme-select");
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
