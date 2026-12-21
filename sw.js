// 모아둠 서비스 워커: 홈 화면 설치와 공유 기능을 위해 필요합니다.
// 화면 파일은 항상 서버에서 새로 받아 오므로(캐시 저장 없음) 수정 사항이 바로 반영됩니다.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(fetch(event.request));
});
