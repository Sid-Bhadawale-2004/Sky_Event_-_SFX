import http from 'k6/http'
import { check, sleep } from 'k6'

const baseUrl = __ENV.BASE_URL || 'http://127.0.0.1:4173'
const virtualUsers = Number(__ENV.K6_VUS || 2)
const duration = __ENV.K6_DURATION || '30s'

export const options = {
  vus: virtualUsers,
  duration,
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<1500'],
  },
}

export default function () {
  const publicRoutes = ['/', '/#services', '/#showcase', '/#about', '/#contact']

  for (const route of publicRoutes) {
    const response = http.get(`${baseUrl}${route}`, {
      tags: { name: 'public-read-only' },
      timeout: '10s',
    })

    check(response, {
      'public route responds': (res) => res.status >= 200 && res.status < 400,
    })

    sleep(1)
  }
}
