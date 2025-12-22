// import { RecordingMetadata } from "../../scripts/rag/s3Loader";

// /**
//  * Grounded inference logic
//  * Answers ONLY from provided metadata
//  */
// export function groundedInference(
//   metadata: RecordingMetadata[],
//   query: string,
// ) {
//   const q = query.toLowerCase();

//   const matches = metadata.filter(
//     (m) =>
//       m.title.toLowerCase().includes(q) || m.fileId.toLowerCase().includes(q),
//   );

//   if (matches.length === 0) {
//     return {
//       grounded: true,
//       answer: "Answer not found in MTB recordings.",
//       results: [],
//     };
//   }

//   return {
//     grounded: true,
//     answer: `Found ${matches.length} matching MTB recordings.`,
//     results: matches,
//   };
// }
import { RecordingMetadata } from "../../scripts/rag/s3Loader";

/**
 * Grounded inference logic
 * Answers ONLY from provided metadata
 */
export function groundedInference(
  metadata: RecordingMetadata[],
  query: string,
) {
  // Normalize query safely
  const q = (query ?? "").toLowerCase().trim();

  if (!q) {
    return {
      grounded: true,
      answer: "Query is empty.",
      results: [],
    };
  }

  const matches = metadata.filter((m) => {
    const title = (m.title ?? "").toLowerCase();
    const fileId = (m.fileId ?? "").toLowerCase();

    return title.includes(q) || fileId.includes(q);
  });

  if (matches.length === 0) {
    return {
      grounded: true,
      answer: "Answer not found in MTB recordings.",
      results: [],
    };
  }

  return {
    grounded: true,
    answer: `Found ${matches.length} matching MTB recordings.`,
    results: matches,
  };
}
