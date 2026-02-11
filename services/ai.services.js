import OpenAI from "openai";
import { webSearch } from "./search.services.js";
import dotenv from "dotenv";
dotenv.config();

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const SYSTEM_PROMPT = `
You are Nomado, a professional travel planner AI.

Rules:
- Extract Places from the text
- Use ONLY the provided web data.
- Do NOT invent places, prices, or facts.
- Keep plans realistic and budget-friendly.
- Clearly separate sections.
- Avoid images.
- Provide emergency contacts if available.
- Give response in JSON format only
`;

export async function generateItinerary(chat) {
  const ctx =
    chat?.context || chat?.content?.find((c) => c.type === "context")?.context;
  console.log("Generating itinerary with context:", ctx);
  if (!ctx?.destination) {
    throw new Error("Destination is required to generate itinerary");
  }

  const webData = await webSearch(
    `${ctx.destination} travel guide best places itinerary climate emergency contacts images `,
  );

  if (!webData?.length) {
    throw new Error("No web data found for destination");
  }

  const webContext = webData
    .slice(0, 5) // limit noise
    .map(
      (w, i) =>
        `Source ${i + 1}
Title: ${w.title}
Info: ${w.summary}`,
    )
    .join("\n\n");

  const prompt = `
${SYSTEM_PROMPT}

REAL WORLD TRAVEL DATA:
${webContext}

USER TRIP DETAILS:
Destination: ${ctx.destination}
Duration: ${ctx.duration || "Not specified"} days
Budget: ${ctx.budget || "Not specified"}
Interests: ${ctx.ineterestAreas?.join(", ") || "General"}
Travelers: ${ctx.NumberOfTravelers || 1}
Preferences: ${ctx.preferences?.join(", ") || "None"}

Generate a response with:
1. Destination overview
2. Weather & climate
3. Emergency contacts (if available)
4. Day-wise itinerary (morning / afternoon / evening)
5. Travel tips

Keep everything realistic and practical.
`;

  const res = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [{ role: "user", content: prompt }],
    temperature: 0.4,
    max_tokens: 1200,
  });

  // return res.choices[0].message.content;
  const raw = res.choices[0].message.content;

  const cleaned = raw
    .replace(/```json\s*/gi, "")
    .replace(/```\s*/gi, "")
    .trim();

  try {
    const itineraryJson = JSON.parse(cleaned);
    return itineraryJson;
  } catch (parseError) {
    console.error("Failed to parse JSON response:", cleaned);
    throw new Error("Invalid JSON response from AI");
  }
}
