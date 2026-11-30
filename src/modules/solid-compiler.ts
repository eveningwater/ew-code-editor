import * as BabelNamespace from "@babel/standalone";
import * as solidPresetNamespace from "babel-preset-solid";

interface BabelApi {
  registerPreset(name: string, preset: unknown): void;
  transform(
    code: string,
    options: Record<string, unknown>
  ): { code?: string | null } | null;
}

/** 兼容 Vite 对 CJS 包的 default / namespace 两种导出形态 */
const Babel = ((BabelNamespace as unknown as { default?: BabelApi }).default ??
  BabelNamespace) as BabelApi;
const solidPreset =
  (solidPresetNamespace as unknown as { default?: unknown }).default ??
  solidPresetNamespace;

/** Solid 相关框架（使用 babel-preset-solid 编译 TSX/JSX） */
export const isSolidFramework = (framework: string) =>
  framework === "solid" || framework === "solid-ts";

let presetRegistered = false;

/**
 * 编译 Solid 代码：TypeScript 预设先去掉类型，再由 babel-preset-solid 生成细粒度 DOM 代码。
 * 输出为 ESM，配合预览页的 import map 解析 solid-js / ew-solid-ui。
 */
export const compileSolid = (code: string): string => {
  if (!presetRegistered) {
    Babel.registerPreset("ew-solid-live", solidPreset as never);
    presetRegistered = true;
  }

  const result = Babel.transform(code, {
    filename: "app.tsx",
    // Babel 8 已移除 preset-typescript 的 isTSX / allExtensions，
    // 交给 .tsx 文件名自动启用 TSX 解析（Babel 7 同样适用）。
    presets: ["typescript", "ew-solid-live"],
  });

  return result?.code ?? "";
};
