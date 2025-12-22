import fs from "fs";

export function loadTranscriptText(path: string): string {
  const json = JSON.parse(fs.readFileSync(path, "utf-8"));
  return json.transcript?.full_text ?? "";
}
