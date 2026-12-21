import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core'

import { artistName, CollectionItem } from '../../core/vinyl.model'

const REDACTED_IDS = new Set([
  33280299, // Dr. Dre – 2001
  7553246, // Eagles Of Death Metal – Zipper Down
  6224441, // Led Zeppelin – Houses Of The Holy
  24975118, // Nirvana – Nevermind
  31021513, // Queens Of The Stone Age – Queens Of The Stone Age
  38010948, // Teyana Taylor – K.T.S.E.
])

@Component({
  selector: 'app-vinyl-card',
  templateUrl: './vinyl-card.html',
  styleUrl: './vinyl-card.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VinylCard {
  readonly item = input.required<CollectionItem>()

  protected readonly artist = computed(() => artistName(this.item().artist))
  protected readonly isRedacted = computed(() => REDACTED_IDS.has(this.item().id))
  protected readonly loaded = signal(false)
}
