import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core'
import { HttpErrorResponse } from '@angular/common/http'
import { firstValueFrom } from 'rxjs'

import { VinylService } from '../core/vinyl.service'
import { artistName, CollectionItem, SortMode } from '../core/vinyl.model'
import { VinylCard } from './vinyl-card/vinyl-card'

const DEFAULT_USERNAME = 'cujarrett'
const MAX_ITEMS = 5000

// A big collection makes more requests than the ingress rate limit allows in
// one burst. Going over returns 429, so wait and retry instead of failing.
const RETRY_LIMIT = 6
const DEFAULT_RETRY_DELAY_MS = 1000

@Component({
  selector: 'app-collection',
  imports: [VinylCard],
  templateUrl: './collection.html',
  styleUrl: './collection.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Collection {
  private readonly vinylService = inject(VinylService)

  protected readonly usernameInput = signal('')
  protected readonly username = signal(DEFAULT_USERNAME)
  protected readonly items = signal<CollectionItem[]>([])
  protected readonly total = signal(0)
  protected readonly loading = signal(false)
  protected readonly error = signal<string | null>(null)
  protected readonly sortMode = signal<SortMode>('artist')

  // Each load takes the next number. A load that is no longer the newest stops.
  private loadId = 0

  constructor() {
    this.fetchPages()
  }

  protected submit(): void {
    this.username.set(this.usernameInput().trim() || DEFAULT_USERNAME)
    this.fetchPages()
  }

  protected setSort(mode: SortMode): void {
    if (mode === this.sortMode()) return
    this.sortMode.set(mode)
    // Pages arrive in the old order mid-load, so start again in the new one.
    // A finished collection is sorted here with no request.
    if (this.loading()) this.fetchPages()
  }

  // Fetch one page, retrying while the rate limiter pushes back. Only 429 is
  // retried - every other failure is real and should surface immediately.
  private async fetchPageWithRetry(username: string, page: number, sort: SortMode) {
    for (let attempt = 0; ; attempt++) {
      try {
        return await firstValueFrom(this.vinylService.getCollection(username, page, sort))
      } catch (err) {
        const isRateLimited = err instanceof HttpErrorResponse && err.status === 429
        if (!isRateLimited || attempt >= RETRY_LIMIT) throw err

        // Traefik sends Retry-After in whole seconds; it rounds sub-second
        // waits down to 0, so treat anything falsy as a full second.
        const retryAfterSeconds = Number(err.headers.get('Retry-After'))
        const delay = retryAfterSeconds ? retryAfterSeconds * 1000 : DEFAULT_RETRY_DELAY_MS
        await new Promise((resolve) => setTimeout(resolve, delay))
      }
    }
  }

  private async fetchPages(): Promise<void> {
    const id = ++this.loadId
    const username = this.username()
    const sort = this.sortMode()

    this.items.set([])
    this.total.set(0)
    this.error.set(null)
    this.loading.set(true)

    try {
      for (let page = 1; ; page++) {
        const res = await this.fetchPageWithRetry(username, page, sort)
        if (id !== this.loadId) return

        this.total.set(Math.min(res.items, MAX_ITEMS))
        this.items.update((prev) => [...prev, ...res.releases].slice(0, MAX_ITEMS))
        if (page >= res.pages || this.items().length >= MAX_ITEMS) break
      }
    } catch (err) {
      if (id !== this.loadId) return
      const notFound = err instanceof HttpErrorResponse && err.status === 404
      this.error.set(
        notFound
          ? `No Discogs user named "${username}".`
          : 'Failed to load collection. Please try again.',
      )
    }
    this.loading.set(false)
  }

  // The API sends pages already sorted, so this mostly keeps arrival order.
  // New pages land at the end and the covers on screen stay put.
  protected readonly collection = computed(() => {
    const ALIASES: Record<string, string> = { Ye: 'Kanye West' }
    const sortKey = (name: string) =>
      (ALIASES[artistName(name)] ?? artistName(name)).replace(/^the\s+/i, '')

    if (this.sortMode() === 'added') {
      return [...this.items()].sort((a, b) => b.date_added.localeCompare(a.date_added))
    }
    return [...this.items()].sort(
      (a, b) => sortKey(a.artist).localeCompare(sortKey(b.artist)) || a.year - b.year,
    )
  })
}
