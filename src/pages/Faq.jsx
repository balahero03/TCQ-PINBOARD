// Questions visitors and contributors ask.
import { CONTACT_EMAIL } from '../constants.js'
import { Link } from '../lib/router.jsx'
import { Paper, Shell } from '../components/Shell.jsx'

const FAQS = [
  ['What is the Pinboard?', <>A free board of upcoming events in Chennai, run by <a href="https://tcqindia.com">The Curiosity Quotient</a> (TCQ). Tap a poster to see the details and the booking link.</>],
  ['Who can pin an event?', <>Anyone who knows of a good event in or around Chennai: your own, your company&rsquo;s, a friend&rsquo;s, or just one worth a shout-out. <Link to="/signup">Create a contributor account</Link>, and once TCQ approves it you can start pinning.</>],
  ['Does it cost anything?', <>No. Looking and pinning are both free.</>],
  ['What can be posted?', <>Quizzes, talks, workshops, music, arts, screenings, meetups and other real events. The full list, and what we don&rsquo;t allow, is in <Link to="/rules">What can be posted</Link>.</>],
  ['What size should my poster be?', <>Any shape works, but upright 4:5 (1080 × 1350 px) looks best. 3:4, square and 9:16 story posters are fine too. Use a JPG, PNG or WebP under 20 MB; we resize it for you. Very tall or very wide posters are cropped on the board and shown in full when opened.</>],
  ['When does my event go up, and when does it come down?', <>It goes up as soon as you pin it, and comes down on its own at midnight (India time) after the event day.</>],
  ['Can I change or delete my event?', <>Yes. Log in, open My events, and choose Edit or Delete. Once the day has passed, you can only delete it.</>],
  ['How do I book a place?', <>Open the poster and tap Book / register. Bookings are handled by whoever is running the event, not by the Pinboard. If there&rsquo;s no button, check the poster.</>],
  ['Where do I find the time and venue?', <>On the poster. Open it to see it in full, or follow the booking link.</>],
  ['What does the star mean?', <>It marks the top contributor: whoever has pinned the most events, not counting TCQ itself.</>],
  ['Why do you ask for my phone number?', <>So TCQ can reach you about your account or an event. It is never shown on the board.</>],
  ['Something on the board looks wrong. Who do I tell?', <>Write to <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</>],
]

export default function Faq() {
  return (
    <Shell title="FAQs">
      <Paper heading="FAQs" intro="Quick answers about the Pinboard.">
        <div className="faq">
          {FAQS.map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
        <div className="form-actions">
          <Link to="/signup" className="solid-btn">Become a contributor</Link>
          <Link to="/" className="outline-btn">Back to the board</Link>
        </div>
      </Paper>
    </Shell>
  )
}
