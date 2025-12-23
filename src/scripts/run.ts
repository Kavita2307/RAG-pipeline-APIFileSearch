import { runVideoToGeminiPipeline } from "./pipeline/videoToGeminiPipeline";

runVideoToGeminiPipeline()
  .then(() => console.log("Pipeline completed"))
  .catch(console.error);
