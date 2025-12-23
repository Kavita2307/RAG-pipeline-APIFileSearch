import "dotenv/config";

import axios from "axios";
import { Readable } from "stream";

export async function uploadStreamToAssemblyAI(
  stream: Readable,
): Promise<string> {
  const response = await axios.post(
    "https://api.assemblyai.com/v2/upload",
    stream,
    {
      headers: {
        authorization: process.env.ASSEMBLYAI_API_KEY!,
        "transfer-encoding": "chunked",
      },
      maxContentLength: Infinity,
      maxBodyLength: Infinity,
    },
  );

  return response.data.upload_url;
}
