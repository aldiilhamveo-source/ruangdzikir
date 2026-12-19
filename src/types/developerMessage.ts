export type MessageStatus = 'published' | 'hidden' | 'deleted';

export interface DeveloperMessage {
  id: string;
  displayName: string;
  isAnonymous: boolean;
  message: string;
  createdAt: string; // ISO string
  status: MessageStatus;
  userId?: string; // Internal UID only (never exposed publicly)
  isOwner?: boolean; // True if the current client is the owner of this message
}

export interface DeveloperMessagesResponse {
  success: boolean;
  messages: DeveloperMessage[];
  totalCount: number;
  hasMore: boolean;
  error?: string;
}

export interface SendMessagePayload {
  displayName?: string;
  isAnonymous: boolean;
  message: string;
  userId?: string;
}
