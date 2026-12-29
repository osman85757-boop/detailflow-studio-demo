import { buildWhatsAppClickToChatUrl } from '@/core/whatsapp/whatsappUtils'

export interface NotificationProvider {
  readonly channel: 'whatsapp_click_to_chat' | 'whatsapp_cloud_api' | 'sms'
  readonly requiresManualSendConfirmation: boolean
  prepareMessageLink(phone: string, message: string): string
}

export const whatsAppClickToChatProvider: NotificationProvider = {
  channel: 'whatsapp_click_to_chat',
  requiresManualSendConfirmation: true,
  prepareMessageLink: buildWhatsAppClickToChatUrl,
}
