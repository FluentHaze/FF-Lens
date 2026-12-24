# FF Lens 配套官网
- [x] 核对项目结构、安装说明、扩展版本与现有 ZIP。
- [x] 使用独立的 React、TypeScript、shadcn/ui 和 Tailwind CSS 子项目制作官网，交互展示样式检查与复制。
- [x] 构建并验证下载包、键盘交互、响应式布局和明暗主题。
键盘切换测试需要等待新标签选中后再读取文本。复核旧安装包与当前源码的差异。

## Review

官网使用独立 React、shadcn/ui 和 Tailwind CSS 项目，提供可交互的元素检查示例、CSS 和 Tailwind CSS 复制、主题切换及安装指南。官网演示展示固定示例，安装包仍为原有 v1.2.2。

通过 TypeScript、Vite 构建与 Chromium 自动化测试，复核 1440、820、375、320px 视口，明暗主题、减少动效、键盘选择和切换、复制、下载均可用。ZIP 完整性检查通过，下载文件与仓库原包逐字节一致。Vite 对客户端组件的 use client 指令给出忽略提示，不影响本次纯客户端构建。
