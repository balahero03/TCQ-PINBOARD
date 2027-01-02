-- Sends the admin a Telegram message when someone signs up as a pinner.
-- Run in the Supabase SQL editor, after schema.sql. Safe to run again.
--
-- It reads two secrets, which you add in the dashboard (Integrations → Vault),
-- never in this file:
--   telegram_bot_token   the token from @BotFather
--   telegram_chat_id     where alerts go (group IDs start with a minus sign)
--
-- To try it:            select public.send_telegram('Hello from the Pinboard');
-- To see what happened: select created, status_code, content, error_msg
--                       from net._http_response order by created desc limit 5;
-- To turn it off:       drop trigger if exists organisers_telegram on public.organisers;
--
-- The bot also answers Start with a short intro (api/telegram.js on the site).
-- Connect it once, after the site is deployed and the secrets are added:
--   select net.http_get('https://api.telegram.org/bot' || trim(decrypted_secret)
--     || '/setWebhook?url=https://pinboard.tcqindia.com/api/telegram')
--   from vault.decrypted_secrets where name = 'telegram_bot_token';
-- While connected, Telegram's getUpdates (for finding a chat ID) doesn't work.

create extension if not exists pg_net;

-- Queues a message; it goes out a moment later, so nobody waits for Telegram.
create or replace function public.send_telegram(message text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  token text;
  chat text;
begin
  select trim(decrypted_secret) into token from vault.decrypted_secrets where name = 'telegram_bot_token';
  select trim(decrypted_secret) into chat from vault.decrypted_secrets where name = 'telegram_chat_id';
  if coalesce(token, '') = '' or coalesce(chat, '') = '' then
    return 'Not sent: add telegram_bot_token and telegram_chat_id in Vault first.';
  end if;
  perform net.http_post(
    url := 'https://api.telegram.org/bot' || token || '/sendMessage',
    body := jsonb_build_object('chat_id', chat, 'text', message)
  );
  return 'Queued. It should arrive in a few seconds.';
end $$;

-- Only the database itself may send; visitors and pinners can't call this.
revoke execute on function public.send_telegram(text) from public, anon, authenticated;

-- The name only: email and phone stay on the admin page.
create or replace function public.alert_new_pinner() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform public.send_telegram(
    '📌 New pinner waiting for approval: ' || new.org_name
    || E'\nReview: https://pinboard.tcqindia.com/admin/organisers');
  return new;
exception when others then
  -- A failed alert must never stop a sign-up.
  raise warning 'Telegram alert failed: %', sqlerrm;
  return new;
end $$;

revoke execute on function public.alert_new_pinner() from public, anon, authenticated;

drop trigger if exists organisers_telegram on public.organisers;
create trigger organisers_telegram
  after insert on public.organisers for each row
  when (new.status = 'pending') execute function public.alert_new_pinner();
