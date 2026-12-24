/* Videos the site can play: a Google Drive, YouTube or Vimeo link, or a file of its
   own in assets/video/. → { file } or { embed, thumb } or null. Only the id is taken from a
   link, so nothing else that is typed in the admin panel ends up in the player's address. */
export const LOCAL_VIDEO = /^\/assets\/video\/[a-z0-9-]{1,80}\.mp4$/;

export function parseVideo(link) {
  if (LOCAL_VIDEO.test(link)) return { file: link };
  let u;
  try { u = new URL(String(link || '').trim()); } catch { return null; }
  if (u.protocol !== 'https:') return null;
  const host = u.hostname.replace(/^(www|m)\./, ''), path = u.pathname;
  const find = (re) => path.match(re)?.[1];

  if (host === 'youtu.be' || host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const id = host === 'youtu.be' ? find(/^\/([\w-]{11})\/?$/)
      : path === '/watch' ? u.searchParams.get('v') : find(/^\/(?:embed|shorts|live)\/([\w-]{11})\/?$/);
    return /^[\w-]{11}$/.test(id || '') ? { embed: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`, thumb: `https://i.ytimg.com/vi/${id}/hqdefault.jpg` } : null;
  }
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const id = find(/^\/(?:video\/)?(\d{5,12})\/?$/);
    return id ? { embed: `https://player.vimeo.com/video/${id}?autoplay=1&dnt=1`, thumb: null } : null;
  }
  if (host === 'drive.google.com') {
    const id = find(/^\/file\/d\/([\w-]{20,60})(?:\/(?:view|preview|edit)?)?$/) || (/^\/(open|uc)$/.test(path) ? u.searchParams.get('id') : null);
    return /^[\w-]{20,60}$/.test(id || '') ? { embed: `https://drive.google.com/file/d/${id}/preview`, thumb: `https://drive.google.com/thumbnail?id=${id}&sz=w1280` } : null;
  }
  return null;
}
export const VIDEO_HOSTS = ['https://drive.google.com', 'https://www.youtube-nocookie.com', 'https://player.vimeo.com'];
