/**
 * ew-solid-ui 的文档站产物地址。
 * 构建文档站时会额外产出 docs-dist/lib（含 ew-solid-ui / pro / bits / charts），
 * 部署后把此地址改成实际站点即可；本地调试可用 VITE_EW_SOLID_CDN 覆盖。
 */
export const ewSolidBase =
  import.meta.env.VITE_EW_SOLID_CDN ||
  "https://eveningwater.github.io/ew-solid-ui/lib";

/** Solid 预览需要额外注入的样式（令牌 + 各扩展包） */
export const ewSolidStyles = [
  `${ewSolidBase}/styles.css`,
  `${ewSolidBase}/pro/pro.css`,
  `${ewSolidBase}/bits/bits.css`,
  `${ewSolidBase}/charts/charts.css`,
];
