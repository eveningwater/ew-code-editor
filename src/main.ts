import "./style.css";
import "@ew-color-picker/style/dist/all.css";
import { $ } from "./utils";
import { createElement } from "./utils";
import { pageTemplate } from "./page-template";
import { createEditors, formatEditorsCode, setEditorsContent } from "./modules/editor-manager";
import { initLayout, LayoutType, setupResponsiveLayout } from "./modules/layout-manager";
import { setupEventListeners } from "./modules/event-manager";
import { updateUILanguage } from "./modules/ui-manager";
import { getConfig } from "./modules/config-manager";
import { runCode } from "./modules/preview-manager";
import { updateFramework } from "./modules/framework-manager";
import { logger } from "./utils";
import { initTheme } from "./modules/theme-manager";
import { initSelects } from "./modules/select-manager";
import { setupEmbedBridge } from "./modules/bridge";
type Lang = "en" | "zh";

/**
 * 解析 URL hash 中携带的代码消息（新窗口模式）
 * 格式: #{"framework":"solid-ts","html":"...","css":"...","js":"..."}
 * 或数组: #[{"type":"framework","content":"solid-ts"},{"type":"html","content":"..."}]
 */
function applyHashMessages() {
  const hash = window.location.hash.slice(1);
  if (!hash) return;

  let messages: unknown;
  try {
    messages = JSON.parse(decodeURIComponent(hash));
  } catch {
    return;
  }

  if (!messages) return;

  // 统一转成数组形式处理
  const arr = Array.isArray(messages)
    ? messages
    : Object.entries(messages as Record<string, string>).map(([type, content]) => ({ type, content }));

  // 先切框架
  const frameworkMsg = arr.find((m: any) => m.type === "framework");
  if (frameworkMsg?.content) {
    updateFramework(frameworkMsg.content);
  }

  // 注入代码
  const codeMsgs = arr.filter(
    (m: any) => (m.type === "html" || m.type === "css" || m.type === "js") && m.content
  );
  if (codeMsgs.length > 0) {
    setEditorsContent(codeMsgs as unknown as Record<string, string>[]);
  }
}

/**
 * 初始化应用
 */
async function init() {
  // 检测嵌入模式：被 iframe 包裹 或 URL 带 ?embed=true
  const urlParams = new URLSearchParams(window.location.search);
  const isEmbed =
    window.parent !== window.self || urlParams.get("embed") === "true";
  document.body.setAttribute("data-embed", isEmbed ? "true" : "false");

  // 创建DOM结构
  const app = $("#app")!;
  app.appendChild(createElement(pageTemplate));

  // 获取当前配置
  const config = getConfig();

  // 创建编辑器
  await createEditors(config.theme);

  // iframe 嵌入时启用与父窗口的双向同步
  setupEmbedBridge();

  // 初始化 Select 插件（framework / theme / layout / language）
  initSelects((config.language || "en") as Lang);

  // 初始化布局
  initLayout(config.layout as LayoutType);

  // 窄屏自动切换布局
  setupResponsiveLayout();

  // 设置事件监听
  setupEventListeners();

  // 应用语言设置
  updateUILanguage(config.language);

  // 设置初始主题
  document.body.setAttribute("data-theme", config.theme);

  // 恢复自定义主色（如果有），否则用默认
  initTheme();

  // 设置初始框架
  updateFramework(config.framework);

  // 新窗口模式：从 URL hash 注入代码（对接外部 editor.html 承载页）
  applyHashMessages();

  // 运行初始代码
  runCode();

  // 格式化代码
  try {
    await formatEditorsCode();
  } catch (error) {
    logger.error("Initial format error:", error);
  }

  // 通知父窗口编辑器已就绪（握手协议）
  // SDK（ew-iframe-editor）收到 ready 消息后会发送初始代码
  if (window.parent !== window) {
    window.parent.postMessage({ type: "ready" }, "*");
  }
}

// 启动应用
init();
