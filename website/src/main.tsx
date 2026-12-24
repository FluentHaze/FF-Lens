import { createRoot } from "react-dom/client";
import { useState } from "react";
import {
  ArrowUpRight,
  Download,
  Moon,
  Sun,
  SwatchBook,
  Scan,
  Braces,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import Inspector from "./Inspector";
import "./style.css";

const repo = "https://github.com/FluentHaze/FF-Lens";
const download = "./downloads/ff-lens-1.2.2.zip";
const features = [
  {
    icon: Scan,
    title: "从元素看到布局",
    body: "点选页面元素，查看字体、间距和盒模型。切换到父元素，继续检查 Flex 或 Grid 布局。",
  },
  {
    icon: Braces,
    title: "复制可用的代码",
    body: "选择要导出的属性，合并 CSS 简写，或生成 Tailwind CSS v3.4 和 v4 类名。",
  },
  {
    icon: SwatchBook,
    title: "整理整页的视觉资源",
    body: "统计颜色、字体、字号与字重的使用次数。把配色导出成 CSS 变量，或用 JSON 留存。",
  },
];
function App() {
  const [dark, setDark] = useState(
    () => window.matchMedia("(prefers-color-scheme: dark)").matches,
  );
  return (
    <div className={dark ? "site dark" : "site"}>
      <header>
        <nav className="wrap flex items-center" aria-label="主导航">
          <a href="#top" className="brand">
            <img src="./logo.svg" alt="" width="33" height="33" />
            FF Lens
          </a>
          <a href="#features" className="nav-feature">
            功能
          </a>
          <a href="#install">安装</a>
          <a href={repo}>
            GitHub <ArrowUpRight size={15} />
          </a>
          <Button
            variant="ghost"
            size="icon"
            aria-label={dark ? "切换浅色" : "切换深色"}
            onClick={() => setDark(!dark)}
          >
            {dark ? <Sun /> : <Moon />}
          </Button>
        </nav>
      </header>
      <main id="top" className="wrap">
        <section className="hero">
          <h1>
            点选元素，<span>看清样式</span>
          </h1>
          <p>
            在 Chrome 中查看字体、配色和布局，
            <wbr />
            一键复制 CSS 或 Tailwind CSS。
          </p>
          <div className="actions">
            <Button asChild size="lg">
              <a href={download} download>
                <Download />
                下载扩展
              </a>
            </Button>
            <Button asChild variant="outline" size="lg">
              <a href="#install">安装指南</a>
            </Button>
          </div>
          <small>v1.2.2　·　Chrome 116+　·　免费开源</small>
        </section>
        <Inspector />
        <section id="features" className="features" aria-label="功能">
          {features.map(({ icon: Icon, title, body }) => (
            <article key={title}>
              <Icon size={25} />
              <h2>{title}</h2>
              <p>{body}</p>
            </article>
          ))}
        </section>
        <section id="install" className="install">
          <div>
            <h2>安装 FF Lens</h2>
            <p>分析在本机完成，无需注册账号。</p>
            <Button asChild variant="outline">
              <a download href={download}>
                <Download />
                下载 ZIP · v1.2.2
              </a>
            </Button>
          </div>
          <ol>
            <li>
              解压安装包，在 Chrome 地址栏打开 <code>chrome://extensions</code>
              。
            </li>
            <li>
              开启「开发者模式」，点击「加载已解压的扩展程序」，选择包含{" "}
              <code>manifest.json</code> 的文件夹。
            </li>
            <li>
              打开普通网页，点击工具栏中的 FF Lens
              图标，在侧边栏点击「选择页面元素」。
            </li>
          </ol>
        </section>
      </main>
      <footer className="wrap flex items-center gap-5 flex-wrap">
        <span className="mr-auto">FF Lens · FluentHaze</span>
        <a href={repo + "/blob/main/PRIVACY.md"}>隐私说明</a>
        <a href={repo + "/issues"}>反馈问题</a>
      </footer>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
