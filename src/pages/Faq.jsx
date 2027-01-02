// Questions visitors and pinners ask.
import { CONTACT_EMAIL } from '../constants.js'
import { Link } from '../lib/router.jsx'
import { Paper, Shell } from '../components/Shell.jsx'

// An answer is one paragraph, or a list of them.
const FAQS = [
  ['What is the Pinboard?', <>A free board of upcoming events in Chennai, run by <a href="https://tcqindia.com">The Curiosity Quotient</a> (TCQ). Tap a poster to see the details and the booking link.</>],
  ['Why do we do this?', [
    'Because a good evening spent learning something in Chennai, surrounded by your favourite people, can teach you some of the best things in life. It might even change yours. It certainly changed mine. Might as well pass that favour along.',
    'Over the last three years, TCQ has curated over 100 events, bringing together people, ideas, stories and experiences across the city. Along the way, we’ve built a wonderful network of curious people, collaborators and practitioners, and learnt a thing or two about putting together experiences that people genuinely enjoy being part of. We’d love to put that experience to good use. If you have an idea, a subject, a community or simply an excuse to get people together, we’d be happy to collaborate, help curate and bring it to life.',
    'After all, this city has been built by people who have shared knowledge, stories and happiness with one another. Pinboard is our way of keeping that spirit alive.',
  ]],
  ['Who can pin an event?', <>Anyone who knows of a good event in or around Chennai: your own, your company&rsquo;s, a friend&rsquo;s, or just one worth a shout-out. <Link to="/signup">Create a pinner account</Link>, and once TCQ approves it you can start pinning.</>],
  ['Does it cost anything?', <>No. Looking and pinning are both free.</>],
  ['What can be posted?', <>Quizzes, talks, workshops, music, arts, screenings, meetups and other real events. The full list, and what we don&rsquo;t allow, is in <Link to="/rules">What can be posted</Link>.</>],
  ['What size should my poster be?', <>Any shape works, but upright 4:5 (1080 × 1350 px) looks best. 3:4, square and 9:16 story posters are fine too. Use a JPG, PNG or WebP under 20 MB; we resize it for you. Very tall or very wide posters are cropped on the board and shown in full when opened.</>],
  ['When does my event go up, and when does it come down?', <>It goes up as soon as you pin it, and comes down on its own at midnight (India time) after the event&rsquo;s last day.</>],
  ['Can I change or delete my event?', <>Yes. Log in, open My events, and choose Edit or Delete. Once it is over, you can only delete it.</>],
  ['How do I book a place?', <>Open the poster and tap Book / register. Bookings are handled by whoever is running the event, not by the Pinboard. Some events take RSVPs in person or by phone instead; the details are shown when you open the poster.</>],
  ['Where do I find the time and venue?', <>On the poster. Open it to see it in full, or follow the booking link.</>],
  ['What does the star mean?', <>It marks the top pinner: whoever has pinned the most events, not counting TCQ itself.</>],
  ['Why do you ask for my phone number?', <>So TCQ can reach you about your account or an event. It is never shown on the board. An RSVP number you add to an event is separate, and is shown.</>],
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
              {[a].flat().map((para, i) => <p key={i}>{para}</p>)}
            </details>
          ))}
        </div>
        <div className="form-actions">
          <Link to="/signup" className="solid-btn">Become a pinner</Link>
          <Link to="/" className="outline-btn">Back to the board</Link>
        </div>
      </Paper>
    </Shell>
  )
}
