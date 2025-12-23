import fetch from "node-fetch";
import "dotenv/config";
/**
 * Checks if a document already exists in Gemini File Search
 */
export async function documentExistsInGemini(
  storeName: string,
  documentId: string,
): Promise<boolean> {
  const url = `https://generativelanguage.googleapis.com/v1beta/${storeName}/documents?key=${process.env.GEMINI_API_KEY}`;

  const res = await fetch(url);
  console.log("url: ", url);
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Failed to list Gemini documents:\n${err}`);
  }

  const data = (await res.json()) as any;

  const documents = data.documents ?? [];

  return documents.some(
    (doc: any) =>
      doc.displayName === documentId ||
      doc.name?.endsWith(`/documents/${documentId}`),
  );
}
