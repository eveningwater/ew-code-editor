/**
 * iframe 嵌入桥接：与父窗口通过 postMessage 双向同步代码。
 * Embed bridge: keep code in sync with the parent window through postMessage.
 */
import { getEditorsCode, onEditorsChange, setEditorsReadOnly, setEditorsContent } from "./editor-manager";
import { updateFramework } from "./framework-manager";

/** 编辑内容变化（子 → 父） */
const CHANGE = "ew-code-editor:change";
/** 主动请求当前代码（父 → 子） */
const GET = "ew-code-editor:get";
/** 返回当前代码（子 → 父） */
const VALUE = "ew-code-editor:value";
/** 切换只读（父 → 子） */
const READONLY = "ew-code-editor:readonly";

/**
 * 父窗口推送的代码消息格式（由 ew-iframe-editor SDK 发送）
 * 格式: [{ type: 'framework', content: 'solid-ts' }, { type: 'html', content: '...' }, ...]
 * 也兼容单条消息: { type: 'html' | 'css' | 'js' | 'framework', content: '...' }
 */
interface EditorMessage {
  type: "html" | "css" | "js" | "framework";
  content: string;
}

let disposeChange: (() => void) | undefined;
let timer: ReturnType<typeof setTimeout> | undefined;

const post = (payload: unknown) => {
  if (window.parent === window) return;
  window.parent.postMessage(payload, "*");
};

const postChange = () => post({ type: CHANGE, files: getEditorsCode() });

/**
 * 处理父窗口推送的代码消息（数组或单条）
 * Apply incoming editor messages: switch framework first, then set html/css/js
 */
function applyIncomingMessages(data: unknown) {
  if (!data || typeof data !== "object") return;

  // 兼容单条消息 { type, content }
  const messages: EditorMessage[] = Array.isArray(data)
    ? data as EditorMessage[]
    : [data as EditorMessage];

  // 先收集 framework（如有），切框架后再注入代码
  const frameworkMsg = messages.find((m) => m.type === "framework");
  if (frameworkMsg?.content) {
    updateFramework(frameworkMsg.content);
  }

  // 注入 html/css/js 代码
  const codeMessages = messages.filter(
    (m) => (m.type === "html" || m.type === "css" || m.type === "js") && m.content
  );
  if (codeMessages.length > 0) {
    setEditorsContent(codeMessages as unknown as Record<string, string>[]);
  }
}

/**
 * 仅在 iframe 内启用；父窗口需先发送代码数组，再监听 change / value 消息。
 * Only enabled inside an iframe; the parent sends the initial code array and
 * listens for change / value messages afterwards.
 */
export function setupEmbedBridge() {
  if (window.parent === window) return;

  window.addEventListener("message", (event) => {
    const data = event.data;

    // 父窗口推送代码（兼容数组和单条）
    if (data && typeof data === "object") {
      // 消息数组形式
      if (Array.isArray(data)) {
        applyIncomingMessages(data);
        return;
      }
      // 单条消息形式
      const msg = data as EditorMessage;
      if (msg.type && msg.content !== undefined) {
        applyIncomingMessages([msg]);
        return;
      }
    }

    if (data?.type === GET) {
      post({ type: VALUE, files: getEditorsCode() });
      return;
    }
    if (data?.type === READONLY) {
      setEditorsReadOnly(Boolean(data.value));
    }
  });

  disposeChange?.();
  disposeChange = onEditorsChange(() => {
    if (timer) clearTimeout(timer);
    // 合并连续输入，避免每次按键都跨窗口通信
    // Debounce keystrokes to avoid one message per input event
    timer = setTimeout(postChange, 150);
  });
}
