function followLegacyLink() {
  const route = location.hash.replace(/^#\/?/, '').split('?')[0].replace(/\/$/, '');
  const number = route.match(/^issues\/(\d+)$/)?.[1];
  let target;
  if (number === '12' || route === 'MIT') target = '/MIT/';
  else if (number === '47' || route === 'donate') target = '/donate/';
  else if (number) target = `/posts/${number}/`;
  if (target) location.replace(target + location.search);
}
followLegacyLink();
window.addEventListener('hashchange', followLegacyLink);
