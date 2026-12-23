import { useState, useSyncExternalStore } from 'react';
import type { Video } from '../types';
import { Icon } from './Icon';
import './video.css';

export function useOnline(): boolean {
  return useSyncExternalStore(
    (changed) => {
      window.addEventListener('online', changed);
      window.addEventListener('offline', changed);
      return () => { window.removeEventListener('online', changed); window.removeEventListener('offline', changed); };
    },
    () => navigator.onLine,
  );
}

function embedUrl(v: Video) {
  const q = new URLSearchParams({ start: String(v.start), cc_load_policy: '1', controls: '1', playsinline: '1', rel: '0', autoplay: '1' });
  if (v.end !== null) q.set('end', String(v.end));
  return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.youtubeId)}?${q}`;
}

/** Nothing is requested from YouTube until she taps play. Offline it is only a message; the parent keeps the figure. */
export function VideoPanel({ video, exerciseName }: { video: Video; exerciseName: string }) {
  const online = useOnline();
  // Remember which video was tapped, so a different one never starts by itself.
  const [playing, setPlaying] = useState<string | null>(null);

  if (!online) return <p className="video-offline" role="status">This video needs a connection. The figure and cues still work.</p>;

  const watch = `https://www.youtube.com/watch?v=${encodeURIComponent(video.youtubeId)}&t=${video.start}s`;
  return (
    <div className="video">
      {playing === video.youtubeId ? (
        <>
          <iframe className="video-frame" src={embedUrl(video)} title={`${exerciseName}: ${video.title}, by ${video.channel}`}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
          <a className="video-link" href={watch} target="_blank" rel="noopener noreferrer">Open in YouTube</a>
        </>
      ) : (
        <button type="button" className="video-poster" onClick={() => setPlaying(video.youtubeId)}>
          <Icon name="play" size={40} />
          <span className="strong lead">Play video</span>
          <span className="video-title">{video.title}</span>
          <span className="muted">{video.channel}</span>
        </button>
      )}
    </div>
  );
}
