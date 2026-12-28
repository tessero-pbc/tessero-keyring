/**
 * The notification screens' words with relay-native push (pushMode.ts). The
 * shared strings speak of approvals from the person's agent; here the
 * notifications are for waiting messages, and turning them on hands the message
 * relay an address for this phone, which the screen says before it asks.
 */
const strings = (EnableNotifications: string, BeNotified: string, NotificationsOffMessage: string) => ({
  translation: { PushNotifications: { EnableNotifications, BeNotified, NotificationsOffMessage } },
})

export const relayPushLocalization = {
  en: strings(
    'Know when a message is waiting',
    "With notifications on, Tessero Keyring tells you when a message is waiting, even when the app is closed. To do that, our message relay keeps this phone's notification token and sends each notification through Google (and on iPhone, then Apple).",
    'Turn them on to hear when a message is waiting, even when the app is closed.'
  ),
  fr: strings(
    'Sachez quand un message vous attend',
    'Avec les notifications activées, Tessero Keyring vous prévient quand un message vous attend, même lorsque l’application est fermée. Pour cela, notre relais de messages conserve le jeton de notification de ce téléphone et envoie chaque notification par Google (puis, sur iPhone, par Apple).',
    'Activez-les pour être prévenu quand un message vous attend, même lorsque l’application est fermée.'
  ),
  'pt-BR': strings(
    'Saiba quando há uma mensagem esperando',
    'Com as notificações ativadas, o Tessero Keyring avisa quando há uma mensagem esperando por você, mesmo com o app fechado. Para isso, nosso retransmissor de mensagens guarda o token de notificação deste telefone e envia cada notificação pelo Google (e, no iPhone, depois pela Apple).',
    'Ative-as para saber quando há uma mensagem esperando, mesmo com o app fechado.'
  ),
}
