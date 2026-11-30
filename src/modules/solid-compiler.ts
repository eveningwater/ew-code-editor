import Babel from "@babel/standalone";
import solidPreset from "babel-preset-solid";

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
    // @types/babel__standalone 对 preset 的类型声明比运行时更窄
    Babel.registerPreset("ew-solid-live", solidPreset as never);
    presetRegistered = true;
  }

  const result = Babel.transform(code, {
    filename: "app.tsx",
    presets: [
      ["typescript", { isTSX: true, allExtensions: true }],
      "ew-solid-live",
    ],
  });

  return result?.code ?? "";
};
