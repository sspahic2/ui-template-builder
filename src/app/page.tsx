"use client";

import { ComponentType, FC, FormEvent, useState } from "react";
import { LiveProvider, LivePreview, LiveError } from 'react-live';
import { liveScope } from 'lib/scope';

import { Button } from "@/components/ui/button";
import {
  Menubar,
  MenubarCheckboxItem,
  MenubarContent,
  MenubarGroup,
  MenubarItem,
  MenubarLabel,
  MenubarMenu,
  MenubarPortal,
  MenubarRadioGroup,
  MenubarRadioItem,
  MenubarSeparator,
  MenubarShortcut,
  MenubarSub,
  MenubarSubContent,
  MenubarSubTrigger,
  MenubarTrigger,
} from "@/components/ui/menubar";
import PaletteBar from "../../components-custom/PaletteBar";

/* ------------------------------------------------------------------ */
/* helpers                                                             */
/* ------------------------------------------------------------------ */

const asParser = <P,>(C: ComponentType<P>): FC<{}> =>
  // eslint‑disable-next‑line react/display‑name
  ((props) => <C {...(props as any)} />) as FC<{}>;

const componentMap: Record<string, FC<{}>> = {
  Button: asParser(Button),
  Menubar: asParser(Menubar),
  MenubarMenu: asParser(MenubarMenu),
  MenubarGroup: asParser(MenubarGroup),
  MenubarPortal: asParser(MenubarPortal),
  MenubarRadioGroup: asParser(MenubarRadioGroup),
  MenubarTrigger: asParser(MenubarTrigger),
  MenubarContent: asParser(MenubarContent),
  MenubarItem: asParser(MenubarItem),
  MenubarCheckboxItem: asParser(MenubarCheckboxItem),
  MenubarRadioItem: asParser(MenubarRadioItem),
  MenubarLabel: asParser(MenubarLabel),
  MenubarSeparator: asParser(MenubarSeparator),
  MenubarShortcut: asParser(MenubarShortcut),
  MenubarSub: asParser(MenubarSub),
  MenubarSubTrigger: asParser(MenubarSubTrigger),
  MenubarSubContent: asParser(MenubarSubContent),
};

const stripFences = (src: string) => {
  // 1) keep inner code of ```jsx … ```
  const noFences = src.replace(/```(?:\w+)?\s*([\s\S]*?)```/g, "$1");
  // 2) drop import statements
  const noImports = noFences.replace(/^import.+;\s*$/gm, "");
  // 3) remove prose before first tag
  const afterTag = noImports.replace(/^[\s\S]*?(?=<)/, "");
  return afterTag.trim();
};

/* ------------------------------------------------------------------ */
/* component                                                           */
/* ------------------------------------------------------------------ */

type Msg = { role: "user" | "assistant"; content: string };

export default function ChatPage() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [preview, setPreview] = useState<string | null>(null);
  const [input, setInput] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!input.trim()) return;

    const userMsg: Msg = { role: "user", content: input };
    setMessages((m) => [...m, userMsg]);
    setInput("");

    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: [...messages, userMsg] }),
    });

    const data = await res.json();
    const raw = data.reply.content as string;
    const jsx = stripFences(raw);

    // update preview only if we have JSX
    setPreview(jsx.startsWith("<") ? jsx : null);

    // keep transcript
    setMessages((m) => [...m, { role: "assistant", content: raw }]);
  }

  return (
    <>
    <main className="min-h-screen flex flex-col items-center justify-center p-6" style={{ paddingBottom: '150px' }}>
      {/* live preview */} 
      {preview && (
        <section className="w-full max-w-2xl mb-8 theme-preview">
          <div className="border rounded-xl p-4 shadow-sm bg-background">
            <LiveProvider code={preview} scope={liveScope}>
              <LivePreview />
              <LiveError className="text-red-600 text-sm mt-2" />
            </LiveProvider>
          </div>
        </section>
      )}

      {/* chat area */}
      <div className="w-full max-w-xl flex flex-col">
        <div className="space-y-3 mb-4">
          {messages.map((m, i) => (
            <div
              key={i}
              className={`rounded-xl px-4 py-2 whitespace-pre-wrap ${
                m.role === "user"
                  ? "bg-blue-600 text-white self-end"
                  : "bg-gray-100 text-gray-900"
              }`}
            >
              {m.content}
            </div>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="flex-1 border rounded-xl px-4 py-2 focus:ring-2 focus:ring-blue-500"
            placeholder="Ask me to build a UI…"
          />
          <button
            className="bg-blue-600 text-white px-4 py-2 rounded-xl disabled:opacity-50"
            disabled={!input.trim()}
          >
            Send
          </button>
        </form>
      </div>
    </main>
    <PaletteBar />
    </>
  );
}