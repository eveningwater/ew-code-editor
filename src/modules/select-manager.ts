/**
 * Select 插件统一管理：framework / theme / layout / language 四个 Select
 * Theme Select 内含 Custom Color 选项，点击时在 dropdown 底部内嵌 ew-color-picker
 *
 * @ew-color-picker/select ≥ 2.0.19 已修复 appendTo: body 后的 outside-click bug
 * （handleDocumentMousedown 现在同时检查 container.contains 和 dropdown.contains），
 * 也修复了 handleDropdownClick 找不到 option 的问题，无需再 patch。
 */
import { Select, type SelectOption } from "@ew-color-picker/select";
import ewColorPicker from "ew-color-picker";
import { translations } from "../const";
import { getConfig, updateTheme, updateLayout, updateLanguage, updateFrameworkConfig } from "./config-manager";
import { reapplyThemeColor, closeThemePicker } from "./theme-manager";

type Lang = "en" | "zh";

let frameworkSelect: Select | null = null;
let themeSelect: Select | null = null;
let layoutSelect: Select | null = null;
let languageSelect: Select | null = null;
let mountedPicker: ewColorPicker | null = null;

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
    theme: [
      { label: t.light || "Light", value: "vs" },
      { label: t.dark || "Dark", value: "vs-dark" },
      { label: t.highContrast || "High Contrast", value: "hc-black" },
      { label: `🎨 ${t.customColor || "Custom Color"}`, value: "custom" },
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
 * 把 color picker 直接插到 Theme Select dropdown 底部
 */
function mountPickerInThemeDropdown() {
  closeThemePicker();
  if (!themeSelect) return;
  const selAny = themeSelect as any;
  const dropdown = selAny.dropdown;
  if (!dropdown) return;

  let mount = dropdown.querySelector("#ew-select-picker-mount") as HTMLElement | null;
  if (mount) {
    mount.style.display = mount.style.display === "none" ? "" : "none";
    if (mount.style.display === "none") {
      mountedPicker?.destroy();
      mountedPicker = null;
    }
    return;
  }

  mount = document.createElement("div");
  mount.id = "ew-select-picker-mount";
  dropdown.appendChild(mount);

  const current =
    localStorage.getItem("editor-brand-color") ||
    getComputedStyle(document.documentElement).getPropertyValue("--brand").trim() ||
    "#4caf50";

  mountedPicker = new ewColorPicker({
    el: mount,
    defaultColor: current,
    predefineColor: [
      "#4caf50", "#2196f3", "#f44336", "#ff9800",
      "#9c27b0", "#00bcd4", "#607d8b", "#e91e63",
    ],
    showCopyColor: false,
    sure: () => {
      selAny.close?.();
      setTimeout(() => {
        mountedPicker?.destroy();
        mountedPicker = null;
        mount?.remove();
      }, 200);
    },
    clear: () => {
      selAny.close?.();
      setTimeout(() => {
        mountedPicker?.destroy();
        mountedPicker = null;
        mount?.remove();
      }, 200);
    },
  });
}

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
          mountPickerInThemeDropdown();
          return;
        }
        updateTheme(value);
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
