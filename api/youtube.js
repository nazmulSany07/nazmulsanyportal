import { Redis } from '@upstash/redis';

const redis = Redis.fromEnv();
const DEFAULT_EMBED = 'https://www.youtube.com/embed/videoseries?list=PLxxxxxx';

function toEmbedUrl(inputUrl) {
  try {
    const url = new URL(inputUrl.trim());
    if (url.searchParams.has('list')) {
      const listId = url.searchParams.get('list');
      return `https://www.youtube.com/embed/videoseries?list=${listId}`;
    }
    if (url.searchParams.has('v')) {
      const videoId = url.searchParams.get('v');
      return `https://www.youtube.com/embed/${videoId}`;
    }
    if (url.hostname === 'youtu.be') {
      const videoId = url.pathname.replace('/', '');
      return `https://www.youtube.com/embed/${videoId}`;
    }
    if (url.pathname.startsWith('/embed/')) {
      return inputUrl.trim();
    }
    return null;
  } catch {
    return null;
  }
}

export default async function handler(req, res) {
  if (req.method === 'GET') {
    try {
      const savedUrl = await redis.get('youtube_embed_url');
      return res.status(200).json({ embedUrl: savedUrl || DEFAULT_EMBED });
    } catch {
      return res.status(200).json({ embedUrl: DEFAULT_EMBED });
    }
  }

  if (req.method === 'POST') {
    const { password, youtubeUrl } = req.body || {};

    if (!password || password !== process.env.ADMIN_PASSWORD) {
      return res.status(401).json({ error: 'Invalid Admin Password' });
    }

    const embedUrl = toEmbedUrl(youtubeUrl);
    if (!embedUrl) {
      return res.status(400).json({ error: 'Invalid YouTube Video or Playlist URL' });
    }

    try {
      await redis.set('youtube_embed_url', embedUrl);
      return res.status(200).json({ success: true, embedUrl });
    } catch (err) {
      return res.status(500).json({ error: 'Database error while saving URL' });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
