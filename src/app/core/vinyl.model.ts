// artist: A to Z. added: newest first. The API accepts the same two words.
export type SortMode = 'artist' | 'added'

export interface CollectionItem {
  id: number
  artist: string
  title: string
  year: number
  label: string
  cover_url: string
  date_added: string
}

export interface CollectionPage {
  releases: CollectionItem[]
  page: number
  pages: number
  items: number // total count
}

// Discogs adds "(2)" to tell same-named artists apart. Nobody files by it.
export const artistName = (name: string) => name.replace(/\s*\(\d+\)$/, '').trim()
