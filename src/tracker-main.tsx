import './grind.css'
import { SignInRequired } from './components/auth/SignInRequired.tsx'
import { TrackerPage } from './components/tracker/TrackerPage.tsx'
import { mount } from './mount.tsx'

mount(
  <SignInRequired
    what="Bankroll Tracker"
    why="This is the one number on the site that has to be measured rather than remembered: your real ROI, off every tournament you have actually played. That is a log built over a year, and a log is worth more than the browser it was typed into."
  >
    <TrackerPage />
  </SignInRequired>,
)
