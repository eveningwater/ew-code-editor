import { defineConfig } from "vite";
import { resolve } from "path";

export default defineConfig({
  base: "./",
  define: {
    // 浏览器环境下 polyfill Node.js 的 process 全局变量
    // 某些 npm 包内部会引用 process.env.NODE_ENV 等属性
    process: {
      env: {
        NODE_ENV: JSON.stringify(process.env.NODE_ENV ?? "development"),
      },
    },
  },
  resolve: {
    alias: {
      // 为Monaco编辑器的worker文件提供别名
      "monaco-editor": resolve(__dirname, "node_modules/monaco-editor"),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          // 将Monaco编辑器的代码分离到单独的chunk中
          "monaco-editor": ["monaco-editor"],
        },
      },
    },
  },
  optimizeDeps: {
    // monaco 的 ?worker 深导入与依赖预构建不兼容，需排除
    exclude: ["monaco-editor"],
  },
  server: {
    // 确保开发服务器正确处理worker文件的MIME类型
    fs: {
      strict: false,
    },
  },
});
