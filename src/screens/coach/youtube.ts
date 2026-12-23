/** Pulls the video id and start time out of a pasted YouTube link. Null if it is not one. */
export function parseYouTubeLink(input: string): { youtubeId: string; start: number } | null {
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(input.trim()) ? input.trim() : `https://${input.trim()}`);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www|m|music)\./, '');
  const [first, second] = url.pathname.split('/').filter(Boolean);
  let id: string | null | undefined;
  if (host === 'youtu.be') id = first;
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    if (first === 'watch') id = url.searchParams.get('v');
    else if (first === 'shorts' || first === 'embed' || first === 'live') id = second;
  }
  if (!id || !/^[\w-]{11}$/.test(id)) return null;
  return { youtubeId: id, start: seconds(url.searchParams.get('t') ?? url.searchParams.get('start')) };
}

/** "90", "90s" or "1m30s". */
function seconds(value: string | null): number {
  const m = value?.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/);
  return m ? Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0) : 0;
}
