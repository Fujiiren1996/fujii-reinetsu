// Keep examples separate from the user's message and the mail draft.
(() => {
  const form = document.getElementById('sheetForm');
  const message = document.getElementById('body');
  const examples = {
    quote: '天井の管から水滴が落ちています。巻き直しの見積りをお願いできますか。',
    visit: '天井から水滴が落ちています。原因が分からないので現場を見てもらえますか。',
    partner: '配管の保温と板金をまとめてお願いしたいです。図面を見て相談できますか。',
    recruit: '現場を見学したいです。日程を相談できますか。',
    other: 'お聞きしたいことを、ご自由にお書きください。'
  };
  const initialExample = message.placeholder;
  function showExample() {
    const choice = form.querySelector('input[name="purpose"]:checked');
    const first = form.querySelector('[name="r_first"]:checked');
    const context = document.getElementById('contextText').textContent;
    let example = examples[choice?.dataset.key];
    if (context === '協力会社として応援に入りたい') example = '応援に入れる工種・地域と時期について相談したいです。';
    if (choice?.dataset.key === 'recruit' && first?.value === '応募したい') example = '採用に応募したいです。面談の日程を相談できますか。';
    message.placeholder = example ? '例：' + example : initialExample;
  }
  form.addEventListener('change', event => {
    if (['purpose', 'r_first'].includes(event.target.name)) showExample();
  });
  document.getElementById('clearContext').addEventListener('click', showExample);
  window.addEventListener('pageshow', showExample);
  showExample();
})();
