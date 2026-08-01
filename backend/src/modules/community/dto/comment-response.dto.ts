import { ThreadAuthorDto } from './thread-response.dto';

export interface CommentResponseDto {
  id: string;
  threadId: string;
  content: string;
  createdAt: Date;
  updatedAt: Date;
  author: ThreadAuthorDto;
}
