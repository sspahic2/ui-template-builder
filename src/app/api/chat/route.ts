// app/api/chat/route.ts
import OpenAI from 'openai';
import { NextRequest, NextResponse } from 'next/server';

const openai = new OpenAI();

/* ------------------------------------------------------------------ */
/* tool definitions                                                   */
/* ------------------------------------------------------------------ */
export const tools: OpenAI.Chat.Completions.ChatCompletionTool[] = [
  {
    type: 'function',
    function: {
      name: 'list_components',
      description: 'Return an array of all available component names.',
      parameters: { type: 'object', properties: {} },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_component_info_batch',
      description: 'Fetch metadata for several components at once.',
      parameters: {
        type: 'object',
        properties: {
          names: { type: 'array', items: { type: 'string' } },
        },
        required: ['names'],
      },
    },
  },
];

/* ------------------------------------------------------------------ */
/* cache: latest assistant‑tool pair                                  */
/* ------------------------------------------------------------------ */
let latestToolPair:
  | {
      assistant: OpenAI.Chat.Completions.ChatCompletionMessageParam; // with tool_calls
      tool: {
        role: 'tool';
        name: string;
        tool_call_id: string;
        content: string;
      };
    }
  | null = null;

/* ------------------------------------------------------------------ */
/* POST handler                                                       */
/* ------------------------------------------------------------------ */
export async function POST(req: NextRequest) {
  const { messages } = await req.json();

const sysMsg = {
  role: 'system',
  content: `
  You are a UI assistant.

  • Always call list_components first unless you know the catalogue.
  • Then call get_component_info_batch with every component you need.
  • Return ONLY pure JSX (no markdown fences, no prose).

  All JSX must follow the connections graph bidirectionally:
    - Parent may include only its listed connections.
    - Child must be nested inside an allowed parent.
    - If you violate this, correct the JSX before answering.

  Design rules:
  • Do NOT use hex colors, rgb(), or inline style props like style={{ ... }}.
  • Do NOT use Tailwind utility classes directly (e.g. bg-red-500, text-sm).
  • Assume styling is already handled via the component's default className.

  Only use the ShadCN component catalog. No other component libraries are available.
  `.trim(),
};

  /* ---------- assemble initial prompt ---------- */
  const chat: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
    sysMsg,
    ...messages,
  ];
  if (latestToolPair) {
    chat.push(latestToolPair.assistant, latestToolPair.tool);
  }

  while (true) {
    const resp = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      tools,
      messages: chat,
    });

    const ai = resp.choices[0];

    /* -------- model requested one or more tool calls -------- */
    if (ai.finish_reason === 'tool_calls') {
      // keep assistant turn that has tool_calls
      chat.push(ai.message);

      for (const call of ai.message.tool_calls ?? []) {
        /* ---- list_components ---- */
        if (call.function.name === 'list_components') {
          const list = await fetch(
            `${process.env.MCP_URL}/api/components`,
          ).then((r) => r.json());

          const toolMsg = {
            role: 'tool' as const,
            name: 'list_components',
            tool_call_id: call.id,
            content: JSON.stringify(list),
          };

          latestToolPair = { assistant: ai.message, tool: toolMsg };
          chat.push(toolMsg);
        }

        /* ---- get_component_info_batch ---- */
        if (call.function.name === 'get_component_info_batch') {
          const { names } = JSON.parse(call.function.arguments);
          const batch = await fetch(
            `${process.env.MCP_URL}/api/component/batch`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ names }),
            },
          ).then((r) => r.json());

          const toolMsg = {
            role: 'tool' as const,
            name: 'get_component_info_batch',
            tool_call_id: call.id,
            content: JSON.stringify(batch.components),
          };

          latestToolPair = { assistant: ai.message, tool: toolMsg };
          chat.push(toolMsg);
        }
      }
      continue; // loop again with enriched context
    }

    /* -------- final JSX reply -------- */
    return NextResponse.json({ reply: ai.message });
  }
}
