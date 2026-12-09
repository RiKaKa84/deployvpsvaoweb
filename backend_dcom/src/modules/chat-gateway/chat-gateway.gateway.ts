import { WebSocketGateway } from '@nestjs/websockets';
import { ChatGatewayService } from './chat-gateway.service';

@WebSocketGateway()
export class ChatGatewayGateway {
  constructor(private readonly chatGatewayService: ChatGatewayService) {}
}
