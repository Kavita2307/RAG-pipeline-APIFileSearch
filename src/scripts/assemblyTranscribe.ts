import "dotenv/config";

import axios from "axios";

export async function createTranscription(audioUrl: string): Promise<string> {
  const response = await axios.post(
    "https://api.assemblyai.com/v2/transcript",
    {
      audio_url: audioUrl,
      punctuate: true,
      format_text: true,
      speaker_labels: false,
    },
    {
      headers: {
        authorization: process.env.ASSEMBLYAI_API_KEY!,
        "content-type": "application/json",
      },
    },
  );

  return response.data.id;
}
