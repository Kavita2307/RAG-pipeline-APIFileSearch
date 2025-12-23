import "dotenv/config";

import fetch from "node-fetch";

// Creates a Gemini File Search Store (one-time operation)

export async function createFileSearchStore(displayName: string) {
  const url = `https://generativelanguage.googleapis.com/v1beta/fileSearchStores?key=${process.env.GEMINI_API_KEY}`;

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      displayName,
    }),
  });

  if (!res.ok) {
    const error = await res.text();
    throw new Error(`Failed to create File Search Store:\n${error}`);
  }

  const data = await res.json();

  console.log("Gemini File Search Store created:");
  console.log(` ${data}`);

  return data as {
    name: string;
    displayName: string;
  };
}
