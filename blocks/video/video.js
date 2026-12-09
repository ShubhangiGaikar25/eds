import { getConfig } from '../../scripts/ak.js';
import loadUdex from '../../scripts/udex.js';

/*
 * Video (link block): a link to an .m3u8 (HLS) or .mp4 file becomes a video player.
 * Authoring, in any cell or section:
 *   - poster image (paragraph directly above the link)
 *   - the video link (link text = video title)
 *   - optional subtitles link directly below (a .vtt file, or link text "Untertitel" / "Subtitles")
 * Shows the poster with a play button; the UDEX media player loads only on click.
 * Share icons (share / email) sit under the video, as on sap.com.
 */

const TYPES = { m3u8: 'application/x-mpegURL', mp4: 'video/mp4' };

const LABELS = {
  de: {
    play: 'Video abspielen',
    share: 'In sozialen Medien teilen',
    email: 'Per E-Mail teilen',
    copied: 'Link kopiert',
    subtitles: 'Deutsch',
    body: 'Ich glaube, dieser Inhalt könnte Sie interessieren:',
  },
  en: {
    play: 'Play video',
    share: 'Share on social media',
    email: 'Share via email',
    copied: 'Link copied',
    subtitles: 'English',
    body: 'I think you might find this interesting:',
  },
};

const ICONS = {
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>',
  share: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="M8.2 10.8l7.6-4.1M8.2 13.2l7.6 4.1"/></svg>',
  email: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="5.5" width="18" height="13" rx="1"/><path d="M3.5 6l8.5 7 8.5-7"/></svg>',
};

let count = 0;

const labels = () => LABELS[document.documentElement.lang?.slice(0, 2)] || LABELS.en;

function getType(href) {
  const ext = new URL(href).pathname.split('.').pop().toLowerCase();
  return TYPES[ext] || TYPES.mp4;
}

/** The paragraph (or cell) that holds the link */
const holder = (a) => a.closest('p, li') || a.parentElement;

function findPoster(a) {
  const prev = holder(a).previousElementSibling;
  return prev?.querySelector('picture') || null;
}

function findSubtitles(a) {
  const next = holder(a).nextElementSibling;
  const link = next?.querySelector('a');
  if (!link) return null;
  const isVtt = new URL(link.href).pathname.endsWith('.vtt');
  return isVtt || /untertitel|subtitle|caption/i.test(link.textContent) ? link : null;
}

function iconButton(tag, name, label) {
  const el = document.createElement(tag);
  el.className = `video-${name}`;
  el.setAttribute('aria-label', label);
  el.title = label;
  el.innerHTML = ICONS[name];
  return el;
}

function buildShare(title) {
  const text = labels();
  const bar = document.createElement('div');
  bar.className = 'video-actions';

  const share = iconButton('button', 'share', text.share);
  share.type = 'button';
  share.addEventListener('click', async () => {
    const url = window.location.href;
    if (navigator.share) {
      navigator.share({ title, url }).catch(() => {});
      return;
    }
    await navigator.clipboard?.writeText(url);
    share.dataset.status = text.copied;
    setTimeout(() => delete share.dataset.status, 2000);
  });

  const email = iconButton('a', 'email', text.email);
  const body = `${text.body} ${window.location.href}`;
  email.href = `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;

  bar.append(share, email);
  return bar;
}

async function play(frame, settings) {
  const {
    source, title, poster, subtitles,
  } = settings;
  const lang = document.documentElement.lang || 'en';
  frame.classList.add('is-loading');
  try {
    await loadUdex('udex-media-player');
    count += 1;
    const player = document.createElement('udex-media-player');
    player.setAttribute('playerid', `video-player-${count}`);
    player.setAttribute('source', source);
    player.setAttribute('type', getType(source));
    if (poster) player.setAttribute('poster', poster);
    player.setAttribute('options', JSON.stringify({ autoplay: true, language: lang }));
    if (subtitles) {
      const track = document.createElement('track');
      track.kind = 'captions';
      track.src = subtitles;
      track.srclang = lang;
      track.label = labels().subtitles;
      track.default = true;
      player.append(track);
    }
    player.setAttribute('aria-label', title);
    await customElements.whenDefined('udex-media-player');
    frame.replaceChildren(player);
    frame.classList.add('is-playing');
  } catch (ex) {
    // Without the player, open the video file directly
    getConfig().log?.(ex, frame);
    window.location.href = source;
  } finally {
    frame.classList.remove('is-loading');
  }
}

/**
 * @param {HTMLAnchorElement} a The video link (auto block)
 */
export default function init(a) {
  const title = a.textContent.trim() || a.title || '';
  const posterPic = findPoster(a);
  const subtitlesLink = findSubtitles(a);
  const settings = {
    source: a.href,
    title,
    poster: posterPic?.querySelector('img')?.currentSrc || posterPic?.querySelector('img')?.src || '',
    subtitles: subtitlesLink?.href || '',
  };

  const block = document.createElement('div');
  block.className = 'video';

  const frame = document.createElement('div');
  frame.className = 'video-frame';
  if (posterPic) {
    const posterHolder = posterPic.closest('p');
    frame.append(posterPic);
    const isEmpty = posterHolder
      && !posterHolder.textContent.trim() && !posterHolder.children.length;
    if (isEmpty) posterHolder.remove();
  }
  const btn = iconButton('button', 'play', `${labels().play}: ${title}`);
  btn.type = 'button';
  btn.addEventListener('click', () => play(frame, settings), { once: true });
  frame.append(btn);

  block.append(frame, buildShare(title));

  const linkHolder = holder(a);
  if (subtitlesLink) holder(subtitlesLink).remove();
  linkHolder.replaceWith(block);
}
