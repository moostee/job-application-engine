import type { AiClient } from './types';

type OpenAiChatResponse = {
  choices?: Array<{
    message?: { content?: string };
  }>;
  error?: { message?: string };
};

export class OpenAiClient implements AiClient {
  readonly name = 'openai';

  constructor(
    private readonly apiKey: string,
    private readonly model: string = process.env.OPENAI_MODEL ?? 'gpt-4o-mini',
  ) {}

  async generateStructured<T>(params: {
    system: string;
    user: string;
    schemaName: string;
    schema: { parse: (input: unknown) => T };
    temperature?: number;
  }): Promise<{ data: T; rawText: string }> {
    const { system, user, schemaName, schema, temperature = 0.2 } = params;

    const content = await this.chat({
      system,
      user: [
        user,
        '',
        `Return ONLY valid JSON for schema: ${schemaName}.`,
        `Do not include markdown fences. Do not fabricate facts. If you cannot answer from evidence, return an empty but valid JSON object for the schema and include an "needsHumanReview" flag if the schema supports it.`,
      ].join('\n'),
      temperature,
    });

    const rawText = content.trim();
    const parsed = safeJsonParse(rawText);
    const data = schema.parse(parsed);
    return { data, rawText };
  }

  private async chat(params: { system: string; user: string; temperature: number }): Promise<string> {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        authorization: `Bearer ${this.apiKey}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: this.model,
        temperature: params.temperature,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: params.system },
          { role: 'user', content: params.user },
        ],
      }),
    });

    const json = (await res.json()) as OpenAiChatResponse;
    if (!res.ok) {
      throw new Error(json.error?.message ?? `OpenAI error (${res.status})`);
    }
    const text = json.choices?.[0]?.message?.content ?? '';
    if (!text) throw new Error('OpenAI returned empty response');
    return text;
  }
}

function safeJsonParse(s: string): unknown {
  try {
    return JSON.parse(s);
  } catch {
    // Best-effort extraction of first JSON object.
    const start = s.indexOf('{');
    const end = s.lastIndexOf('}');
    if (start >= 0 && end > start) {
      return JSON.parse(s.slice(start, end + 1));
    }
    throw new Error('Failed to parse JSON from model response');
  }
}

