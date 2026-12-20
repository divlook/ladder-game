// Matches src/core/shareCodec.ts. Omitting the seed generates a fresh board on each visit.
for (const link of document.querySelectorAll('a.example')) {
  const example = {
    p: link.dataset.names,
    r: link.dataset.prizes,
    m: link.hasAttribute('data-curtain') ? 1 : 0,
    e: 0,
    l: 'ko',
  };
  const bytes = new TextEncoder().encode(JSON.stringify(example));
  const data = btoa(String.fromCharCode(...bytes));
  link.hash = 's=' + data.replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}
