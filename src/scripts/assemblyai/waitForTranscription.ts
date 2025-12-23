import "dotenv/config";

import axios from "axios";
import { sleep } from "../../utils/sleep";

export async function waitForTranscription(transcriptId: string): Promise<any> {
  const url = `https://api.assemblyai.com/v2/transcript/${transcriptId}`;

  while (true) {
    const response = await axios.get(url, {
      headers: {
        authorization: process.env.ASSEMBLYAI_API_KEY!,
      },
    });

    const status = response.data.status;

    if (status === "completed") {
      return response.data;
    }

    if (status === "error") {
      throw new Error(response.data.error);
    }

    console.log("Transcription in progress...");
    await sleep(5000);
  }
}
