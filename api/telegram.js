// The Telegram bot's side of a chat: anyone who presses Start gets a short
// intro. Telegram calls this address (its "webhook") with each message, and the
// reply goes back in the response, so the bot's key isn't needed here.
// The sign-up alerts are separate: see supabase/telegram-alerts.sql.
const INTRO = `👋 Hi! I'm the TCQ Pinboard bot.

The Pinboard is Chennai's free notice board for quizzes, talks, workshops, music and more, run by The Curiosity Quotient. My job is to tell the Pinboard's admin when someone new signs up to pin events.

📌 See what's on: https://pinboard.tcqindia.com
✍️ Pin your own event: https://pinboard.tcqindia.com/signup
❓ Questions: https://pinboard.tcqindia.com/faq`

export default {
  async fetch(request) {
    const update = request.method === 'POST' ? await request.json().catch(() => null) : null
    const message = update?.message
    // "/start", also as "/start@botname" in groups or "/start something" from a link.
    if (!message?.chat?.id || !/^\/start(@\w+)?(\s|$)/.test(message.text ?? '')) return new Response('ok')
    return Response.json({
      method: 'sendMessage',
      chat_id: message.chat.id,
      text: INTRO,
      link_preview_options: { is_disabled: true },
    })
  },
}
