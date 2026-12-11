import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common'
import Redis from 'ioredis'

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name)
  private client?: Redis

  async onModuleInit() {
    if (!process.env.REDIS_URL) return
    this.client = new Redis(process.env.REDIS_URL, { lazyConnect: true, maxRetriesPerRequest: 1 })
    this.client.on('error', (error) => this.logger.warn(`Redis unavailable: ${error.message}`))
    try { await this.client.connect() } catch (error) { this.logger.warn(`Redis unavailable: ${String(error)}`) }
  }

  async get<T>(key: string): Promise<T | null> {
    try { const value = await this.client?.get(key); return value ? JSON.parse(value) as T : null } catch { return null }
  }

  async set(key: string, value: unknown, seconds = 60) {
    try { await this.client?.set(key, JSON.stringify(value), 'EX', seconds) } catch { /* cache is optional */ }
  }

  async onModuleDestroy() { await this.client?.quit() }
}
