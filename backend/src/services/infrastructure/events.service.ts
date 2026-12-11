import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common'
import amqp, { AmqpConnectionManager, ChannelWrapper } from 'amqp-connection-manager'

@Injectable()
export class EventsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(EventsService.name)
  private connection?: AmqpConnectionManager
  private channel?: ChannelWrapper

  async onModuleInit() {
    const url = process.env.RABBITMQ_URL
    if (!url) return
    this.connection = amqp.connect([url])
    this.connection.on('connectFailed', ({ err }) => this.logger.warn(`RabbitMQ unavailable: ${err.message}`))
    this.channel = this.connection.createChannel({ json: true, setup: async (channel) => {
      await channel.assertExchange('profitness.events', 'topic', { durable: true })
    } })
  }

  async publish(type: string, payload: unknown) {
    try { await this.channel?.publish('profitness.events', type, payload, { persistent: true }) } catch (error) {
      this.logger.warn(`Could not publish ${type}: ${String(error)}`)
    }
  }

  async onModuleDestroy() { await this.connection?.close() }
}
