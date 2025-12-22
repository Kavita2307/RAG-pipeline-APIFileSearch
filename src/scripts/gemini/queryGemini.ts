import "dotenv/config";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { RecordingMetadata } from "../rag/s3Loader";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

export async function queryGemini(
  metadata: RecordingMetadata[],
  question: string,
): Promise<string> {
  const model = genAI.getGenerativeModel({
    model: "models/gemini-2.5-flash",
  });

  const prompt = `
You are an assistant answering questions about MTB recordings.

RULES:
- Answer ONLY from the provided metadata
- If the answer is not present, say: "Not found in available recordings"

METADATA:
${JSON.stringify(metadata, null, 2)}

QUESTION:
${question}
`;

  const result = await model.generateContent(prompt);

  return result.response.text();
}
