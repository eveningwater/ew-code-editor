/**
 * ew-solid-ui 通过 npm 提供给在线编辑器：
 * - JS 走 esm.sh（?bundle 打包依赖，external 复用同一份 solid-js / ew-solid-ui）
 * - CSS 走 unpkg 的 dist 产物
 * 版本固定在 VERSION，发版后同步修改即可；也可用 VITE_EW_SOLID_VERSION 覆盖。
 */
const ESMBASE = "https://esm.sh";
const UNPKG = "https://unpkg.com";
const VERSION = import.meta.env.VITE_EW_SOLID_VERSION || "0.0.1";
// 与 ew-solid-ui 构建时使用的 solid-js 版本保持一致（低版本缺少 setStyleProperty 等导出）
const SOLID_VERSION = "1.9.20";

const bundled = (pkg: string, external: string[]) =>
  `${ESMBASE}/${pkg}@${VERSION}?bundle&external=${external.join(",")}`;

/** Solid 模板的 import map 映射 */
export const ewSolidImportMap: Record<string, string> = {
  "solid-js": `${ESMBASE}/solid-js@${SOLID_VERSION}`,
  "solid-js/web": `${ESMBASE}/solid-js@${SOLID_VERSION}/web`,
  "ew-solid-ui": bundled("ew-solid-ui", ["solid-js", "solid-js/web"]),
  "ew-solid-ui/pro": `${ESMBASE}/ew-solid-ui@${VERSION}/pro?bundle&external=solid-js,solid-js/web,ew-solid-ui`,
  "ew-solid-ui/bits": `${ESMBASE}/ew-solid-ui@${VERSION}/bits?bundle&external=solid-js,solid-js/web`,
  "ew-solid-ui/charts": `${ESMBASE}/ew-solid-ui@${VERSION}/charts?bundle&external=solid-js,solid-js/web,echarts`,
  "ew-solid-pro": bundled("ew-solid-pro", ["solid-js", "solid-js/web", "ew-solid-ui"]),
  "ew-solid-bits": bundled("ew-solid-bits", ["solid-js", "solid-js/web"]),
  "ew-solid-charts": bundled("ew-solid-charts", [
    "solid-js",
    "solid-js/web",
    "echarts",
  ]),
  echarts: "https://esm.sh/echarts@6",
  "echarts/": "https://esm.sh/echarts@6/",
};

/** Solid 预览需要额外注入的样式（令牌 + 各扩展包） */
export const ewSolidStyles = [
  `${UNPKG}/ew-solid-ui@${VERSION}/dist/styles.css`,
  `${UNPKG}/ew-solid-pro@${VERSION}/dist/pro.css`,
  `${UNPKG}/ew-solid-bits@${VERSION}/dist/bits.css`,
  `${UNPKG}/ew-solid-charts@${VERSION}/dist/charts.css`,
];
