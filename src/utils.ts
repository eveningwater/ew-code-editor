import {
  $ as $ew,
  on as onEw,
  off as offEw,
  createByTemplate,
  insertNode as insertNodeEw,
  isObject as isObjectEw,
  isString as isStringEw,
  isBoolean as isBooleanEw,
  colorHexToRgba,
  getContrastColor,
} from "@ew-color-picker/utils";
import {
  getFrameworkCDNs,
  getDependencyCDNs,
  getDependencyImportMap,
  getCurrentFramework,
} from "./modules/framework-manager";
import { compileSolid, isSolidFramework } from "./modules/solid-compiler";
import { ewSolidStyles } from "./modules/solid-cdn";

/* ========== 以下是 @ew-color-picker/utils 的重导出 / shim ========== */

/** $ 选择器（项目保留泛型签名） */
export const $ = <T extends HTMLElement>(
  selector: string,
  el: Document | HTMLElement = document
) => $ew<T>(selector, el);

/** $$ 选择器（返回空数组更友好） */
export const $$ = <T extends HTMLElement, U extends Document | HTMLElement>(
  selector: string,
  el?: U
) => {
  const list = (el || document).querySelectorAll<T>(selector);
  return list;
};

/** addClass：项目用 rest，utils 用 string | string[]，shim 一次 */
export const addClass = (el: HTMLElement, ...classNames: string[]) => {
  el.classList.add(...classNames);
};

/** removeClass：同上 shim */
export const removeClass = (el: HTMLElement, ...classNames: string[]) => {
  el.classList.remove(...classNames);
};

/** createElement 走 utils.createByTemplate，别名导出 */
export const createElement = (temp: string) => createByTemplate(temp);

export const insertNode = (
  el: HTMLElement,
  node: Node,
  oldNode?: Node
) => insertNodeEw(el, node, oldNode);

export const isObject = (value: unknown): value is Record<string, any> =>
  isObjectEw(value);
export const isString = (value: unknown): value is string => isStringEw(value);
export const isBoolean = (value: any): value is boolean => isBooleanEw(value);
export const handleClassName = (className?: string, status?: boolean) => {
  // utils 版本只接收 className，status 布尔开关语义保持
  const condition = typeof status === "boolean" ? status : !!className;
  return condition ? ` ${className}` : "";
};

export const on = onEw;
export const off = offEw;

/** 颜色换算：供 theme-manager 使用 */
export { colorHexToRgba, getContrastColor };


/**
 * 检测代码是否包含 ES 模块语法（静态 import/export）
 * 注意排除动态 import() 和 import.meta
 */
const hasModuleSyntax = (code: string) =>
  /^\s*(import\s+[\w*{]|import\s+['"]|export\s+[\w*{]|export\s+default)/m.test(
    code
  );

export const generateCombinedCode = (html: string, css: string, js: string) => {
  // 解析HTML以找到插入点
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, "text/html");

  // 确保有正确的字符集元标签
  let metaCharset = doc.querySelector("meta[charset]");
  if (!metaCharset) {
    metaCharset = doc.createElement("meta");
    metaCharset.setAttribute("charset", "UTF-8");
    if (doc.head.firstChild) {
      doc.head.insertBefore(metaCharset, doc.head.firstChild);
    } else {
      doc.head.appendChild(metaCharset);
    }
  }

  // 获取当前框架
  const currentFramework = getCurrentFramework();

  // 注入依赖的 import map，必须位于所有模块脚本加载之前
  const dependencyImportMap = getDependencyImportMap();
  const hasEsmDependencies = Object.keys(dependencyImportMap).length > 0;
  if (hasEsmDependencies) {
    const importMapScript = doc.createElement("script");
    importMapScript.type = "importmap";
    importMapScript.textContent = JSON.stringify(
      { imports: dependencyImportMap },
      null,
      2
    );
    doc.head.appendChild(importMapScript);
  }

  // 添加框架CDN
  const frameworkCDNs = getFrameworkCDNs();
  frameworkCDNs.forEach((cdn) => {
    const scriptElement = doc.createElement("script");
    scriptElement.src = cdn;
    doc.head.appendChild(scriptElement);
  });

  // 添加用户安装的依赖CDN
  const dependencyCDNs = getDependencyCDNs();
  dependencyCDNs.forEach((cdn) => {
    if (cdn.endsWith(".css")) {
      // 对于CSS文件，使用link标签
      const linkElement = doc.createElement("link");
      linkElement.rel = "stylesheet";
      linkElement.href = cdn;
      doc.head.appendChild(linkElement);
    } else {
      // 对于JS文件，使用script标签
      const scriptElement = doc.createElement("script");
      scriptElement.src = cdn;
      doc.head.appendChild(scriptElement);
    }
  });

  // Solid 预览引入组件库样式（令牌 + pro / bits / charts）
  if (isSolidFramework(currentFramework)) {
    ewSolidStyles.forEach((href) => {
      const linkElement = doc.createElement("link");
      linkElement.rel = "stylesheet";
      linkElement.href = href;
      doc.head.appendChild(linkElement);
    });
  }

  // 添加CSS
  if (css.trim()) {
    const styleElement = doc.createElement("style");
    styleElement.textContent = css;
    doc.head.appendChild(styleElement);
  }

  // 添加JavaScript
  if (js.trim()) {
    const scriptElement = doc.createElement("script");

    // Solid：先用 babel-preset-solid 编译，再以模块执行（import 由 import map 解析）
    if (isSolidFramework(currentFramework)) {
      try {
        scriptElement.type = "module";
        scriptElement.textContent = compileSolid(js);
      } catch (error) {
        scriptElement.textContent = `
          document.body.innerHTML = '<pre style="color:#c0392b;white-space:pre-wrap;padding:16px"></pre>';
          document.body.firstElementChild.textContent = ${JSON.stringify(
            `Solid 编译失败：${error instanceof Error ? error.message : String(error)}`
          )};
        `;
      }
      doc.body.appendChild(scriptElement);
    } else if (currentFramework.includes("ts") || currentFramework === "typescript") {
      // 添加TypeScript编译选项
      const tsConfigScript = doc.createElement("script");
      tsConfigScript.textContent = `
        // TypeScript编译选项
        window.ts = window.ts || {};
        window.ts.transpileModule = window.ts.transpileModule || function(code, options) { 
          return { outputText: code }; 
        };
        
        // 设置TypeScript编译选项
        var tsConfig = {
          compilerOptions: {
            target: "es2015",
            module: "esnext",
            jsx: "react",
            jsxFactory: "React.createElement",
            jsxFragmentFactory: "React.Fragment",
            strict: false,
            esModuleInterop: true,
            allowSyntheticDefaultImports: true,
            skipLibCheck: true
          }
        };

        // 添加Vue类型声明
        if (typeof Vue !== 'undefined') {
          window.Vue = Vue;
        }
      `;
      doc.head.appendChild(tsConfigScript);

      // 包装TypeScript代码，使其在运行前先编译
      const originalCode = js;
      if (currentFramework === "vue-ts" || currentFramework === "vue3-ts") {
        // 对于Vue TypeScript，直接使用原始代码，让Vue处理
        scriptElement.textContent = originalCode;
        // 有 ESM 依赖或模块语法时以模块方式运行，import 才能经 import map 解析
        if (hasEsmDependencies || hasModuleSyntax(originalCode)) {
          scriptElement.type = "module";
        }
      } else {
        // 对于其他TypeScript框架，转译为 ESM 后以模块脚本执行，
        // 这样代码中的 import 可以被 import map 正确解析
        const wrappedCode = `
          // 编译并执行TypeScript代码
          (function() {
            try {
              var tsResult = ts.transpileModule(${JSON.stringify(originalCode)}, tsConfig);
              var moduleScript = document.createElement("script");
              moduleScript.type = "module";
              moduleScript.textContent = tsResult.outputText;
              document.body.appendChild(moduleScript);
            } catch (error) {
              console.error('TypeScript编译错误:', error);
            }
          })();
        `;
        scriptElement.textContent = wrappedCode;
      }
    } else {
      // 非TypeScript框架，直接使用原始代码
      scriptElement.textContent = js;
      // 有 ESM 依赖或模块语法时以模块方式运行，import 才能经 import map 解析
      if (hasEsmDependencies || hasModuleSyntax(js)) {
        scriptElement.type = "module";
      }
    }

    doc.body.appendChild(scriptElement);
  }

  // 返回完整的HTML字符串，确保包含正确的DOCTYPE和字符集
  return "<!DOCTYPE html>\n" + doc.documentElement.outerHTML;
};

export const createWorkerUrl = (path: string, url = import.meta.url) =>
  new URL(path, url).href;

export const openNewWindow = (url: string) => {
  const a = document.createElement("a");
  a.href = url;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
};

/**
 * 显示加载效果
 * @param elementId 元素ID，如果不提供则显示所有编辑器的加载效果
 */
export const showLoading = (elementId?: string) => {
  if (elementId) {
    const loadingElement = $(`#${elementId}-loading`);
    if (loadingElement) {
      loadingElement.classList.add("active");
    }
  } else {
    ["html", "css", "js"].forEach((id) => {
      const loadingElement = $(`#${id}-loading`);
      if (loadingElement) {
        loadingElement.classList.add("active");
      }
    });
  }
};

/**
 * 隐藏加载效果
 * @param elementId 元素ID，如果不提供则隐藏所有编辑器的加载效果
 */
export const hideLoading = (elementId?: string) => {
  if (elementId) {
    const loadingElement = $(`#${elementId}-loading`);
    if (loadingElement) {
      loadingElement.classList.remove("active");
    }
  } else {
    ["html", "css", "js"].forEach((id) => {
      const loadingElement = $(`#${id}-loading`);
      if (loadingElement) {
        loadingElement.classList.remove("active");
      }
    });
  }
};

/**
 * 控制台信息主题系统
 */
class ConsoleTheme {
  private static styles = {
    success: 'color: #10b981; font-weight: bold;',
    info: 'color: #3b82f6; font-weight: bold;',
    warning: 'color: #f59e0b; font-weight: bold;',
    error: 'color: #ef4444; font-weight: bold;',
    debug: 'color: #8b5cf6; font-weight: bold;',
    title: 'color: #1f2937; font-weight: bold; font-size: 14px;',
    subtitle: 'color: #6b7280; font-weight: normal; font-size: 12px;',
    highlight: 'color: #059669; font-weight: bold; background: #d1fae5; padding: 2px 4px; border-radius: 3px;',
    code: 'color: #7c3aed; font-family: "Monaco", "Menlo", "Ubuntu Mono", monospace; background: #f3f4f6; padding: 1px 3px; border-radius: 2px;',
  };

  private static icons = {
    success: '✅',
    info: 'ℹ️',
    warning: '⚠️',
    error: '❌',
    debug: '🐛',
    title: '📋',
    subtitle: '📝',
    highlight: '✨',
    code: '💻',
  };

  static success(message: string, ...args: any[]) {
    console.log(`%c${this.icons.success} ${message}`, this.styles.success, ...args);
  }

  static info(message: string, ...args: any[]) {
    console.log(`%c${this.icons.info} ${message}`, this.styles.info, ...args);
  }

  static warning(message: string, ...args: any[]) {
    console.log(`%c${this.icons.warning} ${message}`, this.styles.warning, ...args);
  }

  static error(message: string, ...args: any[]) {
    console.log(`%c${this.icons.error} ${message}`, this.styles.error, ...args);
  }

  static debug(message: string, ...args: any[]) {
    console.log(`%c${this.icons.debug} ${message}`, this.styles.debug, ...args);
  }

  static title(message: string, ...args: any[]) {
    console.log(`%c${this.icons.title} ${message}`, this.styles.title, ...args);
  }

  static subtitle(message: string, ...args: any[]) {
    console.log(`%c${this.icons.subtitle} ${message}`, this.styles.subtitle, ...args);
  }

  static highlight(message: string, ...args: any[]) {
    console.log(`%c${this.icons.highlight} ${message}`, this.styles.highlight, ...args);
  }

  static code(message: string, ...args: any[]) {
    console.log(`%c${this.icons.code} ${message}`, this.styles.code, ...args);
  }

  static group(title: string, callback: () => void) {
    console.group(`%c${this.icons.title} ${title}`, this.styles.title);
    callback();
    console.groupEnd();
  }

  static table(data: any) {
    console.table(data);
  }

  static time(label: string) {
    console.time(label);
  }

  static timeEnd(label: string) {
    console.timeEnd(label);
  }
}

// 导出控制台主题
export const logger = ConsoleTheme;
