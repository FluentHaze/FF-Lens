import { createRoot } from "react-dom/client";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  ArrowDown,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Braces,
  Check,
  ChevronRight,
  CircleHelp,
  Code2,
  Download,
  Fingerprint,
  GitBranch,
  Layers3,
  Moon,
  MousePointer2,
  ScanLine,
  ShieldCheck,
  Sun,
  SwatchBook,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import Inspector from "./Inspector";
import Magnet from "./bits/Magnet";
import SpotlightCard from "./bits/SpotlightCard";
import "./style.css";

const repo = "https://github.com/FluentHaze/FF-Lens";
const download = "./downloads/ff-lens-1.2.2.zip";

function useMedia(query: string) {
  const [matches, setMatches] = useState(() => matchMedia(query).matches);
  useEffect(() => {
    const media = matchMedia(query);
    const update = () => setMatches(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [query]);
  return matches;
}

function Reveal({
  children,
  className = "",
  motion,
}: {
  children: ReactNode;
  className?: string;
  motion: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [entered, setEntered] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || !motion || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setEntered(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [motion]);
  return (
    <div
      ref={ref}
      className={
        className +
        (motion && "IntersectionObserver" in window
          ? " reveal" + (entered ? " is-visible" : "")
          : "")
      }
      onFocusCapture={() => setEntered(true)}
    >
      {children}
    </div>
  );
}

const features = [
  {
    id: "inspect",
    icon: ScanLine,
    label: "01 / INSPECT",
    title: "从元素看到布局",
    body: "点选页面元素，查看字体、间距和盒模型。切换到父元素，继续检查 Flex 或 Grid 布局。",
    visual: (
      <div className="mini-box" aria-hidden="true">
        <span>
          margin <b>16</b>
        </span>
        <div>
          <span>
            padding <b>24</b>
          </span>
          <div className="mini-content">
            <b>320 × 48</b>
            <span>content</span>
          </div>
        </div>
        <span className="mini-measure">← 16 px →</span>
      </div>
    ),
  },
  {
    id: "export",
    icon: Braces,
    label: "02 / EXPORT",
    title: "复制可用的代码",
    body: "选择要导出的属性，合并 CSS 简写，或生成 Tailwind CSS v3.4 与 v4 类名。",
    visual: (
      <div className="mini-code" aria-hidden="true">
        <div className="mini-code-top">
          <span>
            <i /> CSS
          </span>
          <span>Tailwind CSS</span>
        </div>
        <code>
          <span>.element</span> {"{"}
          <br />
          &nbsp; border-radius: <b>16px</b>;<br />
          &nbsp; color: <b>#6043de</b>;<br />
          {"}"}
        </code>
      </div>
    ),
  },
  {
    id: "resources",
    icon: SwatchBook,
    label: "03 / RESOURCES",
    title: "整理整页视觉资源",
    body: "统计颜色、字体、字号与字重的使用次数。把配色导出成 CSS 变量，或用 JSON 留存。",
    visual: (
      <div className="mini-palette" aria-hidden="true">
        {["#6043de", "#a5a1e9", "#edeaff", "#181a32"].map((color) => (
          <div key={color}>
            <i style={{ background: color }} />
            <code>{color.toUpperCase()}</code>
          </div>
        ))}
      </div>
    ),
  },
];

const workflow = [
  {
    icon: MousePointer2,
    number: "01",
    title: "点选网站元素",
    text: "在网页中悬停预览边框，再点击锁定选中。",
  },
  {
    icon: Layers3,
    number: "02",
    title: "理解计算样式",
    text: "检查盒模型、字体、Flex、Grid 与视觉效果。",
  },
  {
    icon: Code2,
    number: "03",
    title: "带回你的项目",
    text: "复制精简 CSS 或 Tailwind 类名，继续还原或调试。",
  },
];

function App() {
  const [dark, setDark] = useState(
    () => matchMedia("(prefers-color-scheme: dark)").matches,
  );
  const reducedMotion = useMedia("(prefers-reduced-motion: reduce)");
  const mouse = useMedia("(hover: hover) and (pointer: fine)");
  const progress = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = progress.current;
    if (!el) return;
    let frame = 0;
    const paint = () => {
      frame = 0;
      const available = document.documentElement.scrollHeight - innerHeight;
      el.style.transform =
        "scaleX(" +
        (available > 0 ? Math.max(0, Math.min(1, scrollY / available)) : 0) +
        ")";
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(paint);
    };
    paint();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  return (
    <div className={dark ? "site dark" : "site"}>
      <a className="skip-link" href="#top">
        跳转到正文
      </a>
      <header className="topbar">
        <nav className="wrap nav" aria-label="主导航">
          <a href="#top" className="brand">
            <img src="./logo.svg" alt="" width="34" height="34" />
            <span>
              FF Lens<span className="brand-dot">.</span>
              <small>VISUAL INSPECTOR</small>
            </span>
          </a>
          <div className="nav-links">
            <a href="#demo">交互演示</a>
            <a href="#features">功能</a>
            <a href="#install">安装</a>
          </div>
          <div className="nav-end">
            <a className="nav-github" href={repo} aria-label="GitHub 源码">
              <GitBranch size={17} />
              <span>GitHub</span>
              <ArrowUpRight size={14} />
            </a>
            <Button
              variant="ghost"
              size="icon"
              aria-label={dark ? "切换浅色" : "切换深色"}
              onClick={() => setDark(!dark)}
            >
              {dark ? <Sun size={19} /> : <Moon size={19} />}
            </Button>
          </div>
        </nav>
        <div ref={progress} className="scroll-progress" aria-hidden="true" />
      </header>
      <main id="top" className="wrap">
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-grid-wash" aria-hidden="true" />
          <div className="hero-copy">
            <div className="eyebrow">
              <span className="live-dot" /> 浏览器样式检查器
            </div>
            <h1 id="hero-title">
              点选元素，
              <br />
              <span>看清样式</span>
            </h1>
            <p className="headline-note">把网页变成你的设计参考。</p>
            <p className="hero-description">
              在 Chrome
              侧边栏查看字体、配色、尺寸与布局。一键将样式变成可以复用的 CSS 或
              Tailwind CSS。
            </p>
            <div className="actions">
              <Magnet
                disabled={reducedMotion || !mouse}
                padding={18}
                magnetStrength={10}
                maxOffset={4}
                spring={{ stiffness: 200, damping: 28 }}
                wrapperClassName="magnet-cta"
              >
                <Button asChild size="lg">
                  <a href={download} download>
                    <Download /> 下载扩展 <ArrowDownRight />
                  </a>
                </Button>
              </Magnet>
              <Button asChild variant="outline" size="lg">
                <a href="#install">
                  安装指南 <ArrowRight size={16} />
                </a>
              </Button>
            </div>
            <div className="hero-meta">
              <span>
                <span className="badge-version">v1.2.2</span> 安装包
              </span>
              <span>Chrome 116+</span>
              <span>
                <ShieldCheck size={14} /> 本地分析
              </span>
            </div>
            <a href="#features" className="hero-scroll">
              <ArrowDown size={14} /> 探索功能
            </a>
          </div>
          <div id="demo" className="hero-demo">
            <div className="demo-label">
              <span>
                <span className="live-dot" /> LIVE DEMO
              </span>
              <span>无需安装 · 立即体验</span>
            </div>
            <Inspector />
            <div className="hero-demo-foot">
              <span>
                选择元素 <ChevronRight size={13} /> 查看属性{" "}
                <ChevronRight size={13} /> 导出代码
              </span>
              <span>01 — 03</span>
            </div>
          </div>
        </section>

        <div className="product-strip" aria-label="产品特点">
          <div>
            <Fingerprint />
            <div>
              <strong>本地优先</strong>
              <small>页面数据不上传</small>
            </div>
          </div>
          <div>
            <ScanLine />
            <div>
              <strong>实时检查</strong>
              <small>从页面到计算样式</small>
            </div>
          </div>
          <div>
            <Braces />
            <div>
              <strong>双格式导出</strong>
              <small>CSS / Tailwind CSS</small>
            </div>
          </div>
        </div>

        <section id="features" className="section-block">
          <Reveal motion={!reducedMotion} className="section-heading">
            <div className="section-kicker">
              <span>01</span> FEATURES / 核心功能
            </div>
            <h2>
              从观察到复用，<span>少一点猜测。</span>
            </h2>
            <p>
              真正来自开发工作流的三个能力，把网页里分散的视觉细节整理为明确的数值。
            </p>
          </Reveal>
          <div className="features">
            {features.map(({ id, icon: Icon, label, title, body, visual }) => (
              <Reveal
                key={id}
                motion={!reducedMotion}
                className="feature-reveal"
              >
                <article aria-labelledby={id + "-heading"}>
                  {reducedMotion || !mouse ? (
                    <div className="feature-card static-card">
                      <div className="feature-top">
                        <span className="feature-icon">
                          <Icon size={22} />
                        </span>
                        <span>{label}</span>
                      </div>
                      {visual}
                      <h3 id={id + "-heading"}>{title}</h3>
                      <p>{body}</p>
                    </div>
                  ) : (
                    <SpotlightCard
                      className="feature-card"
                      theme={dark ? "dark" : "light"}
                      intensity={dark ? 0.23 : 0.45}
                      spotlightColor={dark ? "#a998ff" : "#6043de"}
                      spotlightSize={220}
                      borderGlow={0.38}
                      proximity={16}
                      flare={false}
                      style={
                        {
                          "--spotlight-card-surface": "var(--surface)",
                          "--spotlight-card-border": "var(--line)",
                        } as CSSProperties
                      }
                    >
                      <div className="feature-top">
                        <span className="feature-icon">
                          <Icon size={22} />
                        </span>
                        <span>{label}</span>
                      </div>
                      {visual}
                      <h3 id={id + "-heading"}>{title}</h3>
                      <p>{body}</p>
                    </SpotlightCard>
                  )}
                </article>
              </Reveal>
            ))}
          </div>
        </section>

        <section
          className="section-block workflow-block"
          aria-labelledby="workflow-title"
        >
          <Reveal motion={!reducedMotion} className="section-heading">
            <div className="section-kicker">
              <span>02</span> WORKFLOW / 使用流程
            </div>
            <h2 id="workflow-title">
              三步，<span>找到想要的样式。</span>
            </h2>
            <p>不需要在 DevTools 的面板间反复切换。</p>
          </Reveal>
          <div className="workflow-grid">
            {workflow.map(({ icon: Icon, number, title, text }) => (
              <Reveal key={number} motion={!reducedMotion}>
                <div className="workflow-step">
                  <div className="workflow-step-top">
                    <span className="step-icon">
                      <Icon size={23} />
                    </span>
                    <span>{number}</span>
                  </div>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
              </Reveal>
            ))}
          </div>
          <div className="workflow-privacy">
            <ShieldCheck size={18} />
            <span>
              FF Lens 不需要账号、后端或 API
              密钥。只有用户主动检查时，扩展才在本机处理页面样式。
            </span>
          </div>
        </section>

        <section
          id="install"
          className="section-block"
          aria-labelledby="install-title"
        >
          <Reveal motion={!reducedMotion} className="install">
            <div className="install-copy">
              <div className="section-kicker">
                <span>03</span> INSTALL / 安装
              </div>
              <h2 id="install-title">
                安装 FF Lens<span className="brand-dot">.</span>
              </h2>
              <p>免费开源，适用于 Chrome 116 或更高版本。无需登录账户。</p>
              <Button asChild size="lg">
                <a download href={download}>
                  <Download size={19} /> 下载 ZIP · v1.2.2
                </a>
              </Button>
              <a className="source-link" href={repo}>
                查看 GitHub 最新源码 <ArrowUpRight size={16} />
              </a>
              <div className="version-note">
                <CircleHelp size={16} />
                <span>
                  现有 ZIP 为历史版本 v1.2.2，GitHub
                  最新源码包含后续侧边栏与搜索优化；可按照仓库说明构建。
                </span>
              </div>
            </div>
            <ol className="install-steps">
              <li>
                <div>
                  <strong>解压安装包</strong>
                  <p>
                    下载 ZIP 后解压，在 Chrome 地址栏打开{" "}
                    <code>chrome://extensions</code>。
                  </p>
                </div>
              </li>
              <li>
                <div>
                  <strong>加载已解压的扩展程序</strong>
                  <p>
                    启用「开发者模式」，选择包含 <code>manifest.json</code>{" "}
                    的目录。
                  </p>
                </div>
              </li>
              <li>
                <div>
                  <strong>开始检查</strong>
                  <p>
                    打开普通网页，点击工具栏里的 FF
                    Lens，再在侧边栏点击「选择页面元素」。
                  </p>
                </div>
              </li>
              <li className="check-step">
                <Check size={18} /> 完成，你可以开始检查网页样式了。
              </li>
            </ol>
          </Reveal>
        </section>
      </main>
      <footer className="wrap footer">
        <a className="footer-brand" href="#top">
          <img src="./logo.svg" alt="" width="25" height="25" /> FF Lens
          <span className="brand-dot">.</span>
        </a>
        <span>FluentHaze · 为前端与设计而做</span>
        <div className="footer-links">
          <a href={repo + "/blob/main/PRIVACY.md"}>隐私说明</a>
          <a href={repo + "/issues"}>反馈问题</a>
          <a href="https://ff-ware.pages.dev/">
            FF Ware <ArrowUpRight size={13} />
          </a>
          <a href="./react-bits-license.txt">React Bits 许可</a>
        </div>
      </footer>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
