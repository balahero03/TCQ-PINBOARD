// What can be posted, and what we keep about pinners.
import { CONTACT_EMAIL } from '../constants.js'
import { Link } from '../lib/router.jsx'
import { Paper, Shell } from '../components/Shell.jsx'

export default function Rules() {
  return (
    <Shell title="What can be posted">
      <Paper heading="What can be posted" intro="The Pinboard is a free community board by The Curiosity Quotient for curious things happening in Chennai.">
        <div className="prose">
          <h2>What can go up</h2>
          <ul>
            <li>Real events in or around Chennai, or online events from Chennai.</li>
            <li>Quizzes, talks and discussions, workshops, music, arts, screenings, and social meetups.</li>
            <li>A poster you have the right to share, with the correct date and area. The time and venue should be on the poster.</li>
          </ul>
          <h2>What can&rsquo;t</h2>
          <ul>
            <li>Political campaigning, or promotion of a party or candidate.</li>
            <li>Hateful, explicit, misleading or spammy posts, and anything illegal.</li>
            <li>Ads that aren&rsquo;t events, and the same event posted more than once.</li>
          </ul>
          <h2>How it works</h2>
          <ul>
            <li>Pinner accounts are approved by TCQ before they can post.</li>
            <li>Posts go live straight away and come down on their own after the event&rsquo;s last day (midnight, India time).</li>
            <li>TCQ may take down posts that break these rules, and suspend accounts that keep doing so.</li>
          </ul>
          <h2>Your data</h2>
          <ul>
            <li>We keep your name or organisation, email, phone number and the events you post. Your name or organisation is shown on your events; your email and account phone number never are. If you add an RSVP phone number to an event, everyone can see it.</li>
            <li>We count views and booking-link clicks on your events so you can see how they do. We don&rsquo;t track visitors personally.</li>
            <li>To change or delete your account, write to <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</li>
          </ul>
        </div>
        <div className="form-actions">
          <Link to="/signup" className="solid-btn">Become a pinner</Link>
          <Link to="/" className="outline-btn">Back to the board</Link>
        </div>
      </Paper>
    </Shell>
  )
}
