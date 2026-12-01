export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Item = {
  name: string;
  emoji?: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  portion?: string;
};

// If OPENAI_API_KEY is configured, a vision model estimates the meal.
// Otherwise the client falls back to the built-in food database picker.
export async function POST(req: Request) {
  const { image } = await req.json();
  const key = process.env.OPENAI_API_KEY;
  if (!key) {
    return Response.json({ mode: "manual", items: [] });
  }
  if (typeof image !== "string" || !image.startsWith("data:image/")) {
    return Response.json({ error: "Image required" }, { status: 400 });
  }
  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: process.env.OPENAI_VISION_MODEL || "gpt-4o-mini",
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              'You are a nutrition assistant. Identify each distinct food item in the photo and estimate the visible portion. Reply ONLY with JSON: {"items":[{"name":string,"emoji":string,"portion":string,"calories":number,"protein":number,"carbs":number,"fat":number}]}. Calories in kcal, macros in grams, for the visible portion. Return {"items":[]} if there is no food.',
          },
          {
            role: "user",
            content: [
              { type: "text", text: "Estimate calories for this meal." },
              { type: "image_url", image_url: { url: image } },
            ],
          },
        ],
      }),
    });
    if (!res.ok) {
      return Response.json({ mode: "manual", items: [], error: "Vision service unavailable" });
    }
    const data = await res.json();
    const parsed = JSON.parse(data.choices?.[0]?.message?.content ?? "{}");
    const items: Item[] = (Array.isArray(parsed.items) ? parsed.items : [])
      .map((i: Partial<Item>) => ({
        name: String(i.name ?? "Food").slice(0, 80),
        emoji: i.emoji ? String(i.emoji).slice(0, 4) : "🍽️",
        portion: i.portion ? String(i.portion).slice(0, 60) : undefined,
        calories: Math.max(0, Math.round(Number(i.calories) || 0)),
        protein: Math.max(0, Number(i.protein) || 0),
        carbs: Math.max(0, Number(i.carbs) || 0),
        fat: Math.max(0, Number(i.fat) || 0),
      }))
      .slice(0, 8);
    return Response.json({ mode: "ai", items });
  } catch {
    return Response.json({ mode: "manual", items: [], error: "Could not analyze image" });
  }
}
