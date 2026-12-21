export interface StorageAdapter {
  get(k: string): unknown
  set(k: string, x: unknown): void
  clear(): void
}
export class LocalStorageProvider implements StorageAdapter {
  get(k: string) {
    return JSON.parse(localStorage.getItem('may.' + k) ?? 'null')
  }
  set(k: string, x: unknown) {
    localStorage.setItem('may.' + k, JSON.stringify(x))
  }
  clear() {
    Object.keys(localStorage)
      .filter((k) => k.startsWith('may.'))
      .forEach((k) => localStorage.removeItem(k))
  }
}
export const storage = new LocalStorageProvider()
export interface PlatformAdapter {
  storage: StorageAdapter
  native: boolean
}
export class WebPlatform implements PlatformAdapter {
  storage = storage
  native = false
}
export class NativePlatform extends WebPlatform {}
export class FacebookPlatform extends WebPlatform {}
export interface PurchaseProvider {
  buy(sku: string): Promise<boolean>
}
export interface AuthenticationProvider {
  login(): Promise<string | null>
}
export type EventName =
  | 'game_started'
  | 'gender_selected'
  | 'character_created'
  | 'chapter_started'
  | 'chapter_completed'
  | 'choice_selected'
  | 'ending_unlocked'
  | 'game_completed'
  | 'game_restarted'
  | 'session_duration'
  | 'ad_requested'
  | 'ad_completed'
  | 'ad_failed'
export interface AnalyticsProvider {
  track(e: EventName): void
}
export class NoopAnalyticsProvider implements AnalyticsProvider {
  track(_e: EventName) {}
}
export const analytics: AnalyticsProvider = new NoopAnalyticsProvider()
type Result = 'verified' | 'cancelled' | 'failed' | 'shown'
export interface AdProvider {
  initialize(): Promise<void>
  isAvailable(): boolean
  preload(): Promise<void>
  show(reward: boolean): Promise<Result>
}
export class NoopAdProvider implements AdProvider {
  async initialize() {}
  isAvailable() {
    return false
  }
  async preload() {}
  async show(_reward: boolean): Promise<Result> {
    return 'failed'
  }
}
export class DevelopmentAdProvider extends NoopAdProvider {
  constructor(public result: Result) {
    super()
  }
  isAvailable() {
    return true
  }
  async show() {
    return this.result
  }
}
export class AdService {
  last = 0
  count = 0
  busy = false
  constructor(public provider: AdProvider = new NoopAdProvider()) {}
  async initialize() {
    try {
      await this.provider.initialize()
      await this.provider.preload()
    } catch {
      this.provider = new NoopAdProvider()
    }
  }
  isAvailable() {
    return !this.busy && this.provider.isAvailable() && Date.now() - this.last > 60000 && this.count < 3
  }
  async run(reward: boolean): Promise<Result> {
    if (!this.isAvailable()) return 'failed'
    this.busy = true
    analytics.track('ad_requested')
    try {
      const r = await this.provider.show(reward)
      if (r === 'verified' || r === 'shown') {
        this.count++
        this.last = Date.now()
        analytics.track('ad_completed')
      } else analytics.track('ad_failed')
      return r
    } catch {
      analytics.track('ad_failed')
      return 'failed'
    } finally {
      this.busy = false
    }
  }
  async showRewarded() {
    return (await this.run(true)) === 'verified'
  }
  showInterstitial() {
    return this.run(false)
  }
}
