import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({
  namespace: '/realtime',
  cors: {
    origin: [
      process.env.FRONTEND_URL || 'http://localhost:3100',
      'http://localhost:3000',
      'http://localhost:3100',
      'https://classo.localexplorerai.site',
      /\.localexplorerai\.site$/,
    ],
    credentials: true,
  },
})
export class RealtimeGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(RealtimeGateway.name);

  constructor(private readonly jwtService: JwtService) {}

  async handleConnection(client: Socket) {
    try {
      const token =
        (client.handshake.auth?.token as string) ||
        (client.handshake.headers?.authorization?.replace('Bearer ', '') ?? '');

      if (!token) {
        client.disconnect(true);
        return;
      }

      const payload = await this.jwtService.verifyAsync(token, {
        secret: process.env.JWT_SECRET || 'classo_super_secret_jwt_key_2026_change_in_prod',
      });

      client.data.userId = payload.sub;
      client.data.schoolId = payload.schoolId;
      client.data.role = payload.role;

      await client.join(`school:${payload.schoolId}`);
      await client.join(`user:${payload.sub}`);

      this.logger.log(`Client connected: ${client.id} (user=${payload.sub}, school=${payload.schoolId})`);
    } catch {
      client.disconnect(true);
    }
  }

  handleDisconnect(client: Socket) {
    this.logger.debug(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('joinClass')
  async handleJoinClass(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { classId: string },
  ) {
    if (!client.data.schoolId || !data?.classId) return;
    const room = `school:${client.data.schoolId}:class:${data.classId}`;
    await client.join(room);
    return { joined: room };
  }

  @SubscribeMessage('joinChatRoom')
  async handleJoinChatRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { roomKey: string },
  ) {
    if (!client.data.schoolId || !data?.roomKey) return;
    const room = `school:${client.data.schoolId}:chat:${data.roomKey}`;
    await client.join(room);
    return { joined: room };
  }

  @SubscribeMessage('typing')
  handleTyping(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { roomKey: string; isTyping: boolean },
  ) {
    if (!client.data.schoolId || !data?.roomKey) return;
    const room = `school:${client.data.schoolId}:chat:${data.roomKey}`;
    client.to(room).emit('chat:typing', {
      roomKey: data.roomKey,
      userId: client.data.userId,
      isTyping: Boolean(data.isTyping),
    });
  }

  emitToUser(userId: string, event: string, payload: unknown) {
    if (!this.server) return;
    this.server.to(`user:${userId}`).emit(event, payload);
  }

  emitToSchool(schoolId: string, event: string, payload: unknown) {
    if (!this.server) return;
    this.server.to(`school:${schoolId}`).emit(event, payload);
  }

  emitToClass(schoolId: string, classId: string, event: string, payload: unknown) {
    if (!this.server) return;
    this.server.to(`school:${schoolId}:class:${classId}`).emit(event, payload);
  }

  emitToChatRoom(schoolId: string, roomKey: string, event: string, payload: unknown) {
    if (!this.server) return;
    this.server.to(`school:${schoolId}:chat:${roomKey}`).emit(event, payload);
  }
}
