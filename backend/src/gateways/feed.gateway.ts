import { WebSocketGateway, WebSocketServer } from '@nestjs/websockets'
import { Namespace } from 'socket.io'

@WebSocketGateway({ namespace: '/feed', cors: { origin: true, credentials: true } })
export class FeedGateway {
  @WebSocketServer() private server?: Namespace

  broadcast(kind: 'post' | 'reaction', postId: string) {
    this.server?.emit('feed:updated', { kind, postId, updatedAt: Date.now() })
  }
}
