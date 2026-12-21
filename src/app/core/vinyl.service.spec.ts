import { TestBed } from '@angular/core/testing'
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { provideHttpClient } from '@angular/common/http'

import { ConfigService } from './config.service'
import { VinylService } from './vinyl.service'
import { CollectionPage } from './vinyl.model'

const mockPage: CollectionPage = {
  releases: [
    {
      id: 1,
      artist: 'The Beatles',
      title: 'Abbey Road',
      year: 1969,
      label: 'Apple',
      cover_url: 'https://example.com/abbey.jpg',
      date_added: '2024-01-01T00:00:00-07:00',
    },
  ],
  page: 1,
  pages: 2,
  items: 75,
}

describe('VinylService', () => {
  let service: VinylService
  let http: HttpTestingController

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ConfigService, useValue: { apiUrl: '/api/collection' } },
      ],
    })
    service = TestBed.inject(VinylService)
    http = TestBed.inject(HttpTestingController)
  })

  afterEach(() => http.verify())

  it('sends the username, page and sort', () => {
    service.getCollection('tom', 3, 'added').subscribe()
    const req = http.expectOne((r) => r.url.includes('/collection'))
    expect(req.request.urlWithParams).toContain('username=tom')
    expect(req.request.urlWithParams).toContain('page=3')
    expect(req.request.urlWithParams).toContain('sort=added')
    req.flush(mockPage)
  })

  it('returns the response as CollectionPage', (done) => {
    service.getCollection('tom', 1, 'artist').subscribe((page) => {
      expect(page.releases).toHaveLength(1)
      expect(page.pages).toBe(2)
      expect(page.items).toBe(75)
      done()
    })
    http.expectOne((r) => r.url.includes('/collection')).flush(mockPage)
  })
})
