import { useState } from "react";
import {
  ArrowUpRight,
  Check,
  Copy,
  MousePointer2,
  ScanSearch,
  Ruler,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

const elements = [
  {
    label: "专栏",
    name: "edition",
    text: "TRAVEL JOURNAL",
    rules: {
      color: "#424282",
      "font-size": "11px",
      "font-weight": "700",
      "letter-spacing": "2px",
    },
    tw: "text-[#424282] text-[11px] font-bold tracking-[2px]",
  },
  {
    label: "标题",
    name: "title",
    text: "远山来信",
    rules: {
      color: "#20204A",
      "font-size": "40px",
      "font-weight": "600",
      "line-height": "52px",
    },
    tw: "text-[#20204A] text-[40px] font-semibold leading-[52px]",
  },
  {
    label: "按钮",
    name: "read",
    text: "阅读游记",
    rules: {
      background: "#393974",
      color: "#FFFFFF",
      "border-radius": "24px",
      padding: "10px 20px",
    },
    tw: "bg-[#393974] text-white rounded-[24px] py-[10px] px-[20px]",
  },
] as const;

export default function Inspector() {
  const [selected, setSelected] = useState<(typeof elements)[number]>(
    elements[1],
  );
  const [status, setStatus] = useState("");
  const css =
    "." +
    selected.name +
    " {\n" +
    Object.entries(selected.rules)
      .map(([key, value]) => "  " + key + ": " + value + ";")
      .join("\n") +
    "\n}";
  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("已复制");
    } catch {
      setStatus("请选中代码手动复制");
    }
  }
  return (
    <section aria-label="样式检查演示" className="demo">
      <div className="demo-head">
        <span className="dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <ScanSearch size={16} /> 点击文字或按钮，体验 FF Lens
      </div>
      <div className="workspace">
        <div className="scene">
          {elements.map((element) => (
            <button
              key={element.name}
              className={"sample " + element.name}
              aria-label={"检查" + element.label}
              aria-pressed={selected === element}
              onClick={() => {
                setSelected(element);
                setStatus("");
              }}
            >
              {element.text}
              {element.name === "read" && <ArrowUpRight size={16} />}
              {selected === element && (
                <span className="handles" aria-hidden="true">
                  <MousePointer2 />
                </span>
              )}
            </button>
          ))}
        </div>
        <div className="inspector">
          <div className="flex flex-wrap items-center gap-2 font-semibold">
            <img width="21" height="21" src="./logo.svg" alt="" />
            FF Lens <span className="selector">.{selected.name}</span>
          </div>
          <div className="inspector-metrics">
            <span>
              <Ruler size={12} className="inline" /> <b>选中元素</b>
            </span>
            <span>
              属性 <b>{Object.keys(selected.rules).length}</b>
            </span>
          </div>
          <Tabs defaultValue="CSS" onValueChange={() => setStatus("")}>
            <TabsList aria-label="代码格式" className="w-full">
              <TabsTrigger value="CSS">CSS</TabsTrigger>
              <TabsTrigger value="Tailwind">Tailwind CSS</TabsTrigger>
            </TabsList>
            {(["CSS", "Tailwind"] as const).map((mode) => (
              <TabsContent key={mode} value={mode}>
                <pre aria-live="polite">
                  <code>{mode === "CSS" ? css : selected.tw}</code>
                </pre>
                <Button
                  aria-label="复制代码"
                  type="button"
                  variant="secondary"
                  className="w-full"
                  onClick={() => copy(mode === "CSS" ? css : selected.tw)}
                >
                  {status === "已复制" ? <Check /> : <Copy />}
                  <span role="status">{status || "复制代码"}</span>
                </Button>
              </TabsContent>
            ))}
          </Tabs>
        </div>
      </div>
    </section>
  );
}
