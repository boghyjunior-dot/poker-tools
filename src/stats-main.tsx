import './grind.css'
import { SignInRequired } from './components/auth/SignInRequired.tsx'
import { StatsPage } from './components/stats/StatsPage.tsx'
import { mount } from './mount.tsx'

mount(
  <SignInRequired
    what="Stats"
    why="This reads your results log sideways — by stake, by room, by month — so it is only ever as good as the log behind it, and the log lives in your account."
  >
    <StatsPage />
  </SignInRequired>,
)
