const $ = id => document.getElementById(id);
const q = new URLSearchParams(location.search);
const lang = ['ja','en'].includes(q.get('lang')) ? q.get('lang') :
  (navigator.language.startsWith('ja') ? 'ja' : 'en');
const japanese = lang === 'ja';
const diagnostic = q.getAll('diagnostic').includes('1');
const origins = q.getAll('from');
const partner = origins.length === 1 && origins[0] === 'partner' && !q.getAll('ct').includes('sit-friend');
const from = partner ? '&from=partner' : origins.length === 1 && origins[0] === 'android' ? '&from=android' : '';
const suffix = from + (diagnostic ? '&diagnostic=1' : '');
const txt = japanese ? {
  title: 'いっしょに座る', kind: '一分の瞑想', join: '今から座る', stop: '離れる',
  about: 'AIの長老の声と鐘を録音した、繰り返しの配信です。途中から参加できます。',
  ready: '静かな時間もあります。音量は小さめに。', playing: '配信中　息に気づいて、そっと戻ります。',
  delay: '端末や通信によって、聞こえる時刻に少し差があります。',
  solo: '最初からひとりで座る', connecting: '音声を受信しています…',
  retry: 'もう一度つなぐ', error: '配信を再生できません。下のリンクから、ひとりでも座れます。',
  first: '背中をのばして。息を、感じてごらん。', mid: '考えが来ても、いい。気づいたら、息にもどる。',
  quiet: '静かに、息を感じます。', bell: '鐘の余韻に耳を澄ませます。'
} : {
  title: 'Sit together', kind: 'One-minute meditation', join: 'Join now', stop: 'Leave',
  about: 'Join at any point. A recording of the AI elder and a bell plays on a shared loop.',
  ready: 'There are stretches of silence. Start at a low volume.', playing: 'Listening together. Gently come back to the breath.',
  delay: 'Playback may vary slightly by device and connection.',
  solo: 'Sit on your own from the beginning', connecting: 'Connecting to the stream…',
  retry: 'Try again', error: 'The stream couldn’t play. You can still sit on your own below.',
  first: 'Let your back rise. Feel the breath, coming in, and going out.',
  mid: 'If a thought comes, that is fine. Notice it. Then come back to the breath.',
  quiet: 'In silence, feel the breath.', bell: 'Listen as the bell fades.'
};
document.documentElement.lang = lang;
document.title = txt.title + ' | Anicca';
for (const key of ['title','kind','about','join','solo','delay']) $(key).textContent = txt[key];
$('language').lang = japanese ? 'en' : 'ja';
$('language').textContent = japanese ? 'English' : '日本語';
$('language').href = '/sit/live/?lang=' + (japanese ? 'en' : 'ja') + suffix;
$('solo').href = '/sit/?lang=' + lang + suffix;
$('status').textContent = txt.ready;

function count(action = '') {
  if (diagnostic) return;
  try {
    const ref = partner ? 'sit-partner-' + lang : undefined;
    const body = JSON.stringify({ t: 'pageview', path: '/sit/live/' + lang + action, ref });
    navigator.sendBeacon('/.netlify/functions/hit', new Blob([body], { type: 'application/json' }));
  } catch { /* The stream also works without metrics. */ }
}
count();

let current = null;
function leave(failed = false) {
  if (!current) return;
  const { audio, player } = current;
  current = null;
  player?.destroy();
  audio.pause();
  audio.removeAttribute('src');
  audio.load();
  $('status').textContent = failed ? txt.error : txt.ready;
  $('join').textContent = failed ? txt.retry : txt.join;
  $('room').className = '';
}
function join() {
  if (current) return leave();
  const audio = new Audio();
  const session = current = { audio };
  const url = '/sit/live/' + lang + '.m3u8';
  const fail = () => { if (current === session) leave(true); };
  $('join').textContent = txt.stop;
  $('status').textContent = txt.connecting;
  audio.onerror = audio.onended = fail;
  audio.onpause = () => { if (current === session && session.started) leave(); };
  audio.onwaiting = () => {
    if (current !== session) return;
    $('status').textContent = txt.connecting;
    $('room').className = '';
  };
  audio.onplaying = () => {
    if (current !== session) return;
    $('status').textContent = txt.playing;
    $('room').className = 'playing';
    if (!session.started) count('/start');
    session.started = true;
  };
  audio.ontimeupdate = () => {
    if (current !== session || !session.started || audio.readyState < 3) return;
    const now = session.player ? session.player.playingDate?.getTime() :
      audio.getStartDate?.().getTime() + audio.currentTime * 1000;
    if (!Number.isFinite(now)) return;
    const seconds = (now % 76800) / 1000;
    const line = seconds < 10 ? txt.first : seconds >= 62 ? txt.bell :
      seconds >= 32 && seconds < 40 ? txt.mid : txt.quiet;
    if ($('status').textContent !== line) $('status').textContent = line;
  };
  try {
    if (audio.canPlayType('application/vnd.apple.mpegurl')) {
      audio.src = url;
    } else if (window.Hls?.isSupported()) {
      const player = session.player = new Hls();
      player.on(Hls.Events.ERROR, (_, data) => { if (data.fatal) fail(); });
      player.loadSource(url);
      player.attachMedia(audio);
    } else {
      return fail();
    }
    audio.play().catch(fail);
  } catch { fail(); }
}
$('join').onclick = join;
window.addEventListener('pagehide', () => leave());
