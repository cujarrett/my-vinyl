import { inject, Injectable } from '@angular/core'
import { HttpClient } from '@angular/common/http'
import { Observable } from 'rxjs'

import { ConfigService } from './config.service'
import { CollectionPage, SortMode } from './vinyl.model'

@Injectable({ providedIn: 'root' })
export class VinylService {
  private readonly http = inject(HttpClient)
  private readonly config = inject(ConfigService)

  getCollection(username: string, page: number, sort: SortMode): Observable<CollectionPage> {
    const params = new URLSearchParams({ username, page: String(page), sort })
    return this.http.get<CollectionPage>(`${this.config.apiUrl}?${params}`)
  }
}
