import { translations } from "../const";
import { $ } from "../utils";

/**
 * 更新UI文本（按钮/面板静态文字）
 * Select 的 label 由 select-manager 根据语言重建 items 自动处理，不在这里改
 */
export function updateUILanguage(language: string) {
  const t = translations[language];
  if (!t) return;

  $(".logo")!.textContent = t.logo || '';
  $("#run-btn")!.textContent = t.run || '';
  $("#format-btn")!.textContent = t.format || '';
  $("#ts-check-btn")!.textContent = t.tsCheck || '';
  $("#download-btn")!.textContent = t.download || '';
  $("#new-window-btn")!.textContent = t.newWindow || '';

  // 依赖管理面板
  $("#dependency-manager .dependency-header h3")!.textContent = t.dependencies || '';
  $("#install-btn")!.textContent = t.install || '';
  $("#close-dependency-btn")!.textContent = t.close || '';
  $("#add-dependency-btn")!.textContent = t.dependencies || '';
  ($("#dependency-input") as HTMLInputElement)!.placeholder = t.dependencyPlaceholder || '';
}

/**
 * 设置选项卡切换
 */
export function setupTabSwitching(onTabChange: (tab: string) => void) {
  const tabButtons = document.querySelectorAll<HTMLElement>(".tab-btn");
  const editorPanes = document.querySelectorAll<HTMLElement>(".editor-pane");

  tabButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const tab = button.getAttribute("data-tab");
      if (!tab) return;

      tabButtons.forEach((btn) => btn.classList.remove("active"));
      button.classList.add("active");

      editorPanes.forEach((pane) => pane.classList.remove("active"));
      $(`#${tab}-editor`)?.classList.add("active");

      onTabChange(tab);
    });
  });
}

/**
 * 为预览框添加事件监听（目前只做 load 事件；旧 dropdown 关闭逻辑已移除，Select 插件自行处理外部点击关闭）
 */
export function setupPreviewFrameListeners() {
  const previewFrame = $<HTMLIFrameElement>("#preview-frame")!;
  previewFrame.addEventListener("load", () => {
    // 预留：iframe load 时可做初始化工作
  });
}
