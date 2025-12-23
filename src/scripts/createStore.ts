import { createFileSearchStore } from "./gemini/createFileSearchStore";

async function run() {
  const store = await createFileSearchStore("mtb-recordings-store");
  console.log("Save this value in .env:");
  console.log(`GEMINI_FILE_SEARCH_STORE=${store.name}`);
}

run().catch(console.error);
