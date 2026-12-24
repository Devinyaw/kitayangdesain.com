import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseVideo } from '../functions/_lib/video.mjs';

test('Google Drive, YouTube, Vimeo, dan berkas di situs dikenali', () => {
  for (const u of ['https://youtu.be/dQw4w9WgXcQ?si=x', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=3', 'https://m.youtube.com/shorts/dQw4w9WgXcQ'])
    assert.equal(parseVideo(u).embed, 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&rel=0');
  for (const u of ['https://drive.google.com/file/d/1B9zAJMqiAD0cNkh8CEz-NHJUWhI2u953/view?usp=sharing', 'https://drive.google.com/open?id=1B9zAJMqiAD0cNkh8CEz-NHJUWhI2u953', 'https://drive.google.com/file/d/1B9zAJMqiAD0cNkh8CEz-NHJUWhI2u953'])
    assert.equal(parseVideo(u).embed, 'https://drive.google.com/file/d/1B9zAJMqiAD0cNkh8CEz-NHJUWhI2u953/preview');
  assert.match(parseVideo('https://vimeo.com/76979871').embed, /^https:\/\/player\.vimeo\.com\/video\/76979871\?/);
  assert.deepEqual(parseVideo('/assets/video/good-luck-1a2b3c4d.mp4'), { file: '/assets/video/good-luck-1a2b3c4d.mp4' });
});

test('tautan lain dan sisipan kode ditolak', () => {
  for (const u of ['', null, 'javascript:alert(1)', 'http://youtu.be/dQw4w9WgXcQ', 'https://youtube.com.jahat.id/watch?v=dQw4w9WgXcQ', 'https://jahat.id/?u=https://youtu.be/dQw4w9WgXcQ',
    'https://www.youtube.com/watch?v="><script>', 'https://drive.google.com.jahat.id/file/d/1B9zAJMqiAD0cNkh8CEz-NHJUWhI2u953/view', 'https://drive.google.com/drive/folders/1UzPm3F0QsNnBSE-Be6aRuNVigKPG0TAR', 'https://drive.google.com/file/d/1B9zAJMqiAD0cNkh8CEz-NHJUWhI2u953/../x', '/assets/video/../../x.mp4', '/assets/video/x.mp4\n', '/assets/video/x".mp4', '//jahat.id/assets/video/x.mp4', 'https://vimeo.com/76979871/../x'])
    assert.equal(parseVideo(u), null, String(u));
});
