/**
 * iframe 嵌入桥接：与父窗口通过 postMessage 双向同步代码。
 * Embed bridge: keep code in sync with the parent window through postMessage.
 */
import { getEditorsCode, onEditorsChange, setEditorsReadOnly } from "./editor-manager";

/** 编辑内容变化（子 → 父） */
const CHANGE = "ew-code-editor:change";
/** 主动请求当前代码（父 → 子） */
const GET = "ew-code-editor:get";
/** 返回当前代码（子 → 父） */
const VALUE = "ew-code-editor:value";
/** 切换只读（父 → 子） */
const READONLY = "ew-code-editor:readonly";

let disposeChange: (() => void) | undefined;
let timer: ReturnType<typeof setTimeout> | undefined;

const post = (payload: unknown) => {
  if (window.parent === window) return;
  window.parent.postMessage(payload, "*");
};

const postChange = () => post({ type: CHANGE, files: getEditorsCode() });

/**
 * 仅在 iframe 内启用；父窗口需先发送代码数组，再监听 change / value 消息。
 * Only enabled inside an iframe; the parent sends the initial code array and
 * listens for change / value messages afterwards.
 */
export function setupEmbedBridge() {
  if (window.parent === window) return;

  window.addEventListener("message", (event) => {
    if (event.data?.type === GET) {
      post({ type: VALUE, files: getEditorsCode() });
      return;
    }
    if (event.data?.type === READONLY) {
      setEditorsReadOnly(Boolean(event.data.value));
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