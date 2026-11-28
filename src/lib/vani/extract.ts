// Field extraction: OpenAI JSON mode when VITE_OPENAI_API_KEY is set, local parser otherwise / on error.
import { parseUtterance } from "./parser";
import type { Extracted, FieldKey } from "./types";

export const OPENAI_KEY: string | undefined = import.meta.env["VITE_OPENAI_API_KEY"] as string | undefined;
export const hasApiKey = !!OPENAI_KEY && OPENAI_KEY !== "your_key_here";

const SYSTEM = `Extract antenatal visit facts from Hindi/Hinglish speech. Return JSON with only the keys you heard:
name (string), age (number), pregnancy_month (number), bp_systolic, bp_diastolic, weight_kg (numbers),
symptoms (array of: swelling, bleeding, no_fetal_movement, headache, blurred_vision, fever, vomiting, abdominal_pain),
iron_tablets_given (boolean), tt_vaccine_status (string), next_visit_date (YYYY-MM-DD), household_illness (string or "None").
Never diagnose. Omit unknown keys.`;

export async function extractFields(text: string, hint?: FieldKey): Promise<{ data: Extracted; source: "openai" | "local" }> {
  const local = parseUtterance(text, hint);
  if (!hasApiKey) return { data: local, source: "local" };
  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${OPENAI_KEY}` },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        response_format: { type: "json_object" },
        temperature: 0,
        messages: [
          { role: "system", content: SYSTEM + `\nToday is ${new Date().toISOString().slice(0, 10)}.` },
          { role: "user", content: text },
        ],
      }),
    });
    if (!res.ok) throw new Error(String(res.status));
    const json = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
    const parsed = JSON.parse(json.choices?.[0]?.message?.content ?? "{}") as Extracted;
    return { data: { ...local, ...parsed }, source: "openai" };
  } catch {
    return { data: local, source: "local" };
  }
}
