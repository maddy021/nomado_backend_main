import axios from "axios";
import dotenv from "dotenv";
dotenv.config();

const PERPLEXITY_API_KEY = process.env.PERPLEXITY_API_KEY;

export async function webSearch(query) {
  const res = await axios.post(
    "https://api.perplexity.ai/search",
    {
      query,
      max_results: 8,
      search_recency_filter: "month"
    },
    {
      headers: {
        Authorization: `Bearer ${PERPLEXITY_API_KEY}`,
        "Content-Type": "application/json"
      }
    }
  );

  return res.data.results.map(r => ({
    title: r.title,
    summary: r.snippet,
    url: r.url
  }));
}
