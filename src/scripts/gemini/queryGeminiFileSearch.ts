import "dotenv/config";
import fetch from "node-fetch";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY!;
const MODEL = "models/gemini-2.5-flash";
const STORE_NAME = "fileSearchStores/mtbrecordingsstore-8fn42mil47ro";

export async function queryGeminiFileSearch(question: string) {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/${MODEL}:generateContent?key=${GEMINI_API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: question }] }],
        tools: [
          {
            fileSearch: {
              fileSearchStoreNames: [STORE_NAME],
            },
          },
        ],
      }),
    },
  );

  if (!response.ok) {
    const err = await response.text();
    throw new Error(err);
  }

  return response.json();
}
