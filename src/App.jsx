// Pages by path. The board is the home page; the rest are contributor and admin pages.
import { AuthProvider } from './lib/auth.jsx'
import { Link } from './lib/router.jsx'
import { usePath } from './lib/nav.js'
import Board from './pages/Board.jsx'
import { Forgot, Login, ResetPassword, Signup } from './pages/Auth.jsx'
import Organiser from './pages/Organiser.jsx'
import EventForm from './pages/EventForm.jsx'
import Admin from './pages/Admin.jsx'
import Faq from './pages/Faq.jsx'
import Rules from './pages/Rules.jsx'
import { Paper, Shell } from './components/Shell.jsx'
import './App.css'
import './pages.css'

function Routes() {
  const path = usePath().replace(/\/+$/, '') || '/'
  const edit = path.match(/^\/organiser\/edit\/([\w-]+)$/)
  switch (true) {
    case path === '/': return <Board />
    case path === '/login': return <Login />
    case path === '/signup': return <Signup />
    case path === '/forgot': return <Forgot />
    case path === '/reset': return <ResetPassword />
    case path === '/organiser': return <Organiser />
    case path === '/organiser/new': return <EventForm />
    case Boolean(edit): return <EventForm key={edit[1]} id={edit[1]} />
    case path === '/admin': return <Admin tab="posters" />
    case path === '/admin/organisers': return <Admin tab="organisers" />
    case path === '/rules': return <Rules />
    case path === '/faq': return <Faq />
    default:
      return (
        <Shell title="Not found">
          <Paper heading="Nothing pinned here" intro="That page doesn't exist.">
            <div className="form-actions"><Link to="/" className="solid-btn">Back to the board</Link></div>
          </Paper>
        </Shell>
      )
  }
}

export default function App() {
  return (
    <AuthProvider>
      <Routes />
    </AuthProvider>
  )
}
