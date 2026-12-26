// Existing story numbers in the public links. Keep this order stable.
const stories = [
  'butterfly', 'bedtime-scroll', 'hot-coal', 'own-boat', 'yesterday-words',
  'one-step', 'already-broken', 'second-arrow', 'lute-string', 'anger-guest',
  'praise-blame-wind', 'leave-the-raft', 'handful-of-leaves', 'one-person-metta',
  'next-branch', 'one-drop', 'shadow-ease', 'blind-turtle', 'begin-again',
  'bee', 'the-mirror',
];

module.exports = new Map(['en', 'ja'].flatMap(lang => {
  const root = (lang === 'ja' ? '/ja' : '') + '/affirmation-app/elder/';
  return [
    [root, `seo_elder_index_${lang}`],
    ...stories.map((slug, i) => [
      `${root}${slug}/`, `seo_elder-st-${String(i + 1).padStart(2, '0')}-${lang}`,
    ]),
  ];
}));
