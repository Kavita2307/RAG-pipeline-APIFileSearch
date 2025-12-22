import path from "path";

export function videoKeyToJsonKey(
  videoKey: string,
  metadataPrefix: string,
): string {
  const baseName = path.basename(videoKey, path.extname(videoKey));
  return `${metadataPrefix}${baseName}.json`;
}
