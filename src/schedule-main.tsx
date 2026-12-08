import './grind.css'
import { SignInRequired } from './components/auth/SignInRequired.tsx'
import { SchedulePage } from './components/schedule/SchedulePage.tsx'
import { mount } from './mount.tsx'

mount(
  <SignInRequired
    what="Schedule"
    why="Tonight’s card is something you mark up over an evening and come back to tomorrow, and busting out of a tournament here writes the result straight into your log."
  >
    <SchedulePage />
  </SignInRequired>,
)
