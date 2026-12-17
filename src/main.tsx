import { ElementDetails } from "./ElementDetails";
import { Icon } from "./Icons";
import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { type Snapshot, type Scan, type Event, type Command } from "./model";
import { tokens } from "./utils";
import { ensurePageConnection, pageConnectionError } from "./connection";
import "./style.css";
const hasExtension = typeof chrome !== "undefined" && !!chrome.tabs;
function App() {
  const [snapshot, setSnapshot] = useState<Snapshot>(),
    [scan, setScan] = useState<Scan>(),
    [tab, setTab] = useState("element"),
    [picking, setPicking] = useState(false),
    [scanning, setScanning] = useState(false),
    [count, setCount] = useState(0),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [manual, setManual] = useState(""),
    [page, setPage] = useState({ title: "当前页面", url: "" }),
    [theme, setTheme] = useState("system"),
    [connection, setConnection] = useState<
      "connecting" | "ready" | "unavailable"
    >("connecting"),
    [settings, setSettings] = useState(false),
    [help, setHelp] = useState(false);
  const port = useRef<chrome.runtime.Port | undefined>(undefined);
  const tabId = useRef<number | undefined>(undefined),
    generation = useRef(0),
    pickButton = useRef<HTMLButtonElement>(null);
  async function connect() {
    const run = ++generation.current;
    port.current?.disconnect();
    port.current = undefined;
    tabId.current = undefined;
    setError("");
    setConnection("connecting");
    setPicking(false);
    setScanning(false);
    setSnapshot(undefined);
    setScan(undefined);
    try {
      if (!hasExtension)
        throw Error(
          "这是扩展界面预览。请构建并在 Chrome 加载 dist 文件夹，然后在普通网页点击扩展图标。",
        );
      const [current] = await chrome.tabs.query({
        active: true,
        currentWindow: true,
      });
      if (run !== generation.current) return;
      setPage({ title: current?.title ?? "当前页面", url: current?.url ?? "" });
      if (!current?.id) throw Error("未找到当前标签页");
      if (current.url && !/^https?:|^file:/.test(current.url))
        throw Error("浏览器内部页面无法检查。请切换到普通网页后点击扩展图标。");
      const id = current.id;
      const response = await ensurePageConnection({
        ping: () =>
          chrome.tabs.sendMessage(id, {
            source: "ff-lens",
            command: "PING",
          }),
        inject: () =>
          chrome.scripting.executeScript({
            target: { tabId: id },
            files: ["content.js"],
          }),
      });
      if (run === generation.current) {
        tabId.current = id;
        port.current = chrome.tabs.connect(id, {
          name: "ff-lens-panel",
        });
        setSnapshot(response?.snapshot);
        setConnection("ready");
        return id;
      }
    } catch (e) {
      if (run === generation.current) {
        setConnection("unavailable");
        setError(pageConnectionError(e));
      }
    }
  }
  async function command(command: Command) {
    setError("");
    const id = tabId.current ?? (await connect());
    if (id === undefined) {
      setPicking(false);
      setScanning(false);
      return false;
    }
    if (command === "PICK") setPicking(true);
    if (command === "SCAN") setScanning(true);
    const run = generation.current;
    try {
      await Promise.race([
        chrome.tabs.sendMessage(id, { source: "ff-lens", command }),
        new Promise((_, reject) =>
          setTimeout(() => reject(Error("页面响应超时，请重新连接")), 5000),
        ),
      ]);
      return true;
    } catch (e) {
      if (run !== generation.current) return false;
      tabId.current = undefined;
      setConnection("unavailable");
      setError(pageConnectionError(e));
      setPicking(false);
      setScanning(false);
      return false;
    }
  }
  function clearSelection() {
    setSnapshot(undefined);
    setPicking(false);
    if (tabId.current !== undefined) void command("CLEAR");
    pickButton.current?.focus();
  }
  useEffect(() => {
    function escape(event: KeyboardEvent) {
      if (event.defaultPrevented || event.key !== "Escape") return;
      if (picking) {
        event.preventDefault();
        setPicking(false);
        void command("STOP");
      } else if (snapshot && !settings && !manual) {
        event.preventDefault();
        clearSelection();
      }
    }
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [picking, snapshot, settings, manual]);
  useEffect(() => {
    void connect();
    if (!hasExtension) return;
    chrome.storage.local
      .get("theme")
      .then((v) => {
        if (v.theme === "system" || v.theme === "dark" || v.theme === "light")
          setTheme(v.theme);
      })
      .catch(() => {});
    const listener = (event: Event, sender: chrome.runtime.MessageSender) => {
      if (
        event.source === "ff-lens" &&
        event.kind === "reconnect" &&
        !sender.tab
      ) {
        chrome.tabs
          .query({ active: true, currentWindow: true })
          .then(([active]) => {
            if (active?.id === event.tabId) void connect();
          })
          .catch((error) => setError(pageConnectionError(error)));
        return;
      }
      if (event.source !== "ff-lens" || sender.tab?.id !== tabId.current)
        return;
      if (event.kind === "selected") {
        setTab("element");
        setSnapshot(event.snapshot);
        setPicking(false);
      }
      if (event.kind === "invalid") {
        setSnapshot(undefined);
        setError("选中的元素已失效，请重新选择");
      }
      if (event.kind === "stopped") setPicking(false);
      if (event.kind === "cleared") {
        setPicking(false);
        setSnapshot(undefined);
      }
      if (event.kind === "progress") setCount(event.count);
      if (event.kind === "scan") {
        setScan(event.scan);
        setScanning(false);
      }
    };
    const activated = () => void connect();
    const updated = (id: number, info: chrome.tabs.OnUpdatedInfo) => {
      if (id === tabId.current && info.status === "loading") {
        generation.current++;
        tabId.current = undefined;
        port.current?.disconnect();
        port.current = undefined;
        setSnapshot(undefined);
        setScan(undefined);
        setPicking(false);
        setScanning(false);
        setConnection("unavailable");
        setError("页面正在导航，加载完成后请重新连接");
      }
    };
    chrome.runtime.onMessage.addListener(listener);
    chrome.tabs.onActivated.addListener(activated);
    chrome.tabs.onUpdated.addListener(updated);
    return () => {
      port.current?.disconnect();
      chrome.runtime.onMessage.removeListener(listener);
      chrome.tabs.onActivated.removeListener(activated);
      chrome.tabs.onUpdated.removeListener(updated);
    };
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 2200);
    return () => clearTimeout(timer);
  }, [notice]);
  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setManual("");
      setNotice("已复制到剪贴板");
      return true;
    } catch {
      setManual(value);
      setNotice("");
      return false;
    }
  }
  function changeTheme(next: string) {
    setTheme(next);
    if (hasExtension)
      void chrome.storage.local.set({ theme: next }).catch(() => {});
  }
  function download(value: string, extension: string) {
    const url = URL.createObjectURL(
      new Blob([value], {
        type: extension === "json" ? "application/json" : "text/css",
      }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `ff-lens-tokens.${extension}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <>
      <main>
        <section className="page">
          <span className="page-icon">
            <Icon name="globe" size={19} />
          </span>
          <div className="page-info">
            <h1 title={page.title}>{page.title}</h1>
            <small>
              {(() => {
                try {
                  return new URL(page.url).hostname;
                } catch {
                  return "等待连接网页";
                }
              })()}
            </small>
          </div>
          <span
            className="connection-state"
            data-state={connection}
            role="status"
          >
            <i />
            {connection === "connecting"
              ? "连接中"
              : connection === "ready"
                ? "已连接"
                : "未连接"}
          </span>
          <div className="page-actions">
            <button
              className="icon-button"
              aria-label="重新连接"
              title="重新连接页面"
              disabled={connection === "connecting"}
              onClick={() => void connect()}
            >
              <Icon name="refresh" size={16} />
            </button>
            <button
              className="icon-button"
              aria-label="设置"
              title="偏好设置"
              aria-expanded={settings}
              aria-controls={settings ? "panel-settings" : undefined}
              onClick={() => setSettings(!settings)}
            >
              <Icon name="settings" size={16} />
            </button>
          </div>
        </section>
        {settings && (
          <section id="panel-settings" className="card settings-panel">
            <h3>偏好设置</h3>
            <label>
              界面主题{" "}
              <select
                value={theme}
                onChange={(e) => changeTheme(e.target.value)}
              >
                <option value="system">跟随系统</option>
                <option value="dark">深色</option>
                <option value="light">浅色</option>
              </select>
            </label>
          </section>
        )}
        <div className="picker-toolbar">
          <button
            ref={pickButton}
            className={"pick " + (picking ? "active" : "")}
            disabled={connection === "connecting"}
            aria-pressed={picking}
            onClick={async () => {
              if (picking) {
                await command("STOP");
                setPicking(false);
              } else {
                setPicking(true);
                await command("PICK");
              }
            }}
          >
            <Icon name="target" size={17} />{" "}
            {picking
              ? "正在拾取 · 点击退出"
              : snapshot
                ? "重新拾取"
                : "选择页面元素"}
            {!snapshot && !picking && <Icon name="chevron" size={15} />}
          </button>
          {snapshot && !picking && (
            <button
              className="cancel-selection"
              onClick={clearSelection}
              aria-label="清除选中元素"
              title="清除选中元素（Esc）"
            >
              <Icon name="close" />
              清除 <kbd>Esc</kbd>
            </button>
          )}
        </div>
        {picking && (
          <p role="status" className="hint">
            移到网页上预览高亮，点击锁定元素。按 Esc 停止拾取。
          </p>
        )}
        {error && (
          <div className="alert" role="alert">
            {error}
          </div>
        )}
        {manual && (
          <section className="manual-copy card" aria-label="手动复制">
            <h3>剪贴板不可用</h3>
            <label htmlFor="manual-copy">
              文本已选中，可用系统快捷键复制。
            </label>
            <textarea
              id="manual-copy"
              autoFocus
              readOnly
              value={manual}
              onFocus={(e) => e.target.select()}
            />
            <button onClick={() => setManual("")}>关闭</button>
          </section>
        )}
        <nav aria-label="检查内容">
          <button
            aria-pressed={tab === "element"}
            className={tab === "element" ? "current" : ""}
            onClick={() => setTab("element")}
          >
            <Icon name="target" size={17} />
            元素详情
          </button>
          <button
            aria-pressed={tab === "resources"}
            className={tab === "resources" ? "current" : ""}
            onClick={() => setTab("resources")}
          >
            <Icon name="layers" size={17} />
            页面资源{scan && <b title="颜色数量">{scan.colors.length}</b>}
          </button>
        </nav>
        {tab === "element" ? (
          snapshot ? (
            <ElementDetails snapshot={snapshot} command={command} copy={copy} />
          ) : (
            <section className="empty" aria-labelledby="empty-title">
              <div className="empty-figure" aria-hidden="true">
                <span className="empty-outline">
                  <Icon name="target" size={24} />
                </span>
                <code>&lt;element&gt;</code>
              </div>
              <h2 id="empty-title">
                {picking ? "移到网页上拾取" : "尚未选中元素"}
              </h2>
              <p>
                {picking
                  ? "点击高亮区域，即可查看该元素的样式。"
                  : "拾取元素后，可查看盒模型、字体和配色，也能复制 CSS。"}
              </p>
            </section>
          )
        ) : (
          <>
            <section className="card resource-intro">
              <h3>
                页面视觉资源 <Icon name="layers" />
              </h3>
              <p className="hint">
                提取当前页面的配色、字体和字号，最多扫描 5,000 个元素。
              </p>
              <button
                className="primary"
                onClick={async () => {
                  if (scanning) {
                    await command("CANCEL");
                    setScanning(false);
                  } else {
                    setScanning(true);
                    setCount(0);
                    setScan(undefined);
                    await command("SCAN");
                  }
                }}
              >
                {scanning ? `已扫描 ${count} 个 · 取消` : "扫描当前页面"}
              </button>
              {scan && (
                <p className="hint">
                  已扫描 {scan.visited} 个元素 ·{" "}
                  {scan.partial ? "部分结果：达到数量上限" : "扫描完成"}
                </p>
              )}
            </section>
            {scan && (
              <>
                <div className="stats">
                  <div>
                    <strong>{scan.colors.length}</strong>颜色
                  </div>
                  <div>
                    <strong>{scan.fonts.length}</strong>字体列表
                  </div>
                  <div>
                    <strong>{scan.fontSizes.length}</strong>字号
                  </div>
                </div>
                {(
                  [
                    ["颜色", scan.colors],
                    ["字体列表", scan.fonts],
                    ["字号", scan.fontSizes],
                    ["字重", scan.fontWeights],
                  ] as const
                ).map(([title, items]) => (
                  <section className="card" key={title}>
                    <h3>
                      {title}
                      <small>元素数</small>
                    </h3>
                    <div className="resource-list">
                      {items.map((item) => (
                        <button
                          className="resource"
                          key={item.value}
                          onClick={() => void copy(item.value)}
                        >
                          {title === "颜色" && (
                            <i
                              className="swatch"
                              style={{ background: item.value }}
                            />
                          )}
                          <code>{item.value}</code>
                          <b>{item.count}</b>
                        </button>
                      ))}
                    </div>
                  </section>
                ))}
                <section className="card">
                  <h3>导出设计变量</h3>
                  <div className="actions">
                    <button onClick={() => download(tokens(scan), "css")}>
                      下载 CSS
                    </button>
                    <button
                      onClick={() =>
                        download(JSON.stringify(scan, null, 2), "json")
                      }
                    >
                      下载 JSON
                    </button>
                    <button
                      onClick={() => void copy(JSON.stringify(scan, null, 2))}
                    >
                      复制 JSON
                    </button>
                  </div>
                </section>
              </>
            )}
            <p className="hint">
              字体列表不代表实际绘制字体。透明背景不推断底色；不分析图片、Canvas、iframe
              或 Shadow DOM。
            </p>
          </>
        )}
        <footer>
          <span>
            <Icon name="shield" size={15} /> 本地分析，不上传页面数据
          </span>
          <button className="text" onClick={() => setHelp(!help)}>
            帮助
          </button>
        </footer>
        {help && (
          <section className="card">
            <h3>关于 FF Lens</h3>
            <p>
              在普通网页点击扩展图标授权，然后开启拾取。选择点击将阻止原操作，Esc
              恢复正常浏览。支持主文档普通 DOM；iframe 与 Shadow DOM
              内部不支持。
            </p>
            <p>
              如页面导航后无法连接，请再次点击工具栏图标授权。file
              页面需在扩展详情中允许访问文件网址。
            </p>
          </section>
        )}
      </main>
      <div className="toast" role="status">
        {notice}
      </div>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
