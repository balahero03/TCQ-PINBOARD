// Puts 15 sample posters on the board under your own account, or takes them off.
//   node --env-file=.env.local scripts/samples.mjs add
//   node --env-file=.env.local scripts/samples.mjs remove
// It asks for your Pinboard email and password; they go only to your Supabase
// project and are not saved. Sample titles all end in "(sample)".
import { readFile } from 'node:fs/promises'
import { createInterface } from 'node:readline/promises'
import { Writable } from 'node:stream'
import { createClient } from '@supabase/supabase-js'

const MARK = ' (sample)'
const dir = new URL('./samples/', import.meta.url)
const action = process.argv[2]

async function ask(question, hidden = false) {
  process.stdout.write(question)
  const output = hidden ? new Writable({ write: (_, __, done) => done() }) : process.stdout
  const rl = createInterface({ input: process.stdin, output, terminal: process.stdin.isTTY })
  const answer = await rl.question('')
  rl.close()
  if (hidden) process.stdout.write('\n')
  return answer
}

const must = ({ data, error }) => {
  if (error) throw new Error(error.message)
  return data
}

// The date in India, some days from now, as YYYY-MM-DD.
const dateIn = (days) => new Date(Date.now() + 5.5 * 36e5 + days * 864e5).toISOString().slice(0, 10)

async function main() {
  if (!['add', 'remove'].includes(action)) throw new Error('Say "add" or "remove" at the end of the command.')
  const { VITE_SUPABASE_URL: url, VITE_SUPABASE_ANON_KEY: key } = process.env
  if (!url || !key) throw new Error('Supabase keys not found. Run it with --env-file=.env.local')
  const sb = createClient(url, key, { auth: { persistSession: false } })
  const bucket = sb.storage.from('posters')

  const email = process.env.PINBOARD_EMAIL ?? await ask('Email: ')
  const password = process.env.PINBOARD_PASSWORD ?? await ask('Password (hidden): ', true)
  const { user } = must(await sb.auth.signInWithPassword({ email: email.trim(), password }))
  const me = must(await sb.from('organisers').select('org_name, status').eq('id', user.id).maybeSingle())
  if (me?.status !== 'approved') throw new Error('This account is not approved to post.')

  const existing = must(await sb.from('events').select('id, title, poster_path, thumb_path')
    .eq('organiser_id', user.id).like('title', `%${MARK}`))

  if (action === 'remove') {
    if (!existing.length) return console.log('No samples to remove.')
    const gone = must(await sb.from('events').delete().in('id', existing.map((e) => e.id)).select('id'))
    must(await bucket.remove(existing.flatMap((e) => [e.poster_path, e.thumb_path]).filter(Boolean)))
    return console.log(`Removed ${gone.length} sample posters.`)
  }

  const have = new Set(existing.map((e) => e.title))
  const samples = JSON.parse(await readFile(new URL('events.json', dir), 'utf8'))
  let added = 0
  for (const s of samples) {
    const title = s.title + MARK
    if (have.has(title)) continue
    const paths = []
    try {
      for (const name of [`${s.file}.webp`, `${s.file}-small.webp`]) {
        const path = `${user.id}/${crypto.randomUUID()}.webp`
        must(await bucket.upload(path, await readFile(new URL(name, dir)), { contentType: 'image/webp', cacheControl: '31536000' }))
        paths.push(path)
      }
      must(await sb.from('events').insert({
        title, event_date: dateIn(s.inDays), area: s.area, posted_as: 'organiser',
        poster_path: paths[0], thumb_path: paths[1], poster_w: s.w, poster_h: s.h,
      }))
    } catch (e) {
      if (paths.length) await bucket.remove(paths)
      throw new Error(`Stopped at "${title}" after adding ${added}: ${e.message}`, { cause: e })
    }
    added++
    console.log(`Pinned ${title}`)
  }
  console.log(`Done: ${added} added as ${me.org_name}${have.size ? `, ${have.size} already there` : ''}.`)
}

main().catch((e) => { console.error(e.message); process.exitCode = 1 })
