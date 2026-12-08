import './grind.css'
import { SignInRequired } from './components/auth/SignInRequired.tsx'
import { DemoPage } from './components/demo/DemoPage.tsx'
import { mount } from './mount.tsx'

// Behind the same door as the rest of Grind, because it writes into the same
// four lists. Only the dev server ever serves this page — it is in neither
// list in vite.config.ts — but a page that fills somebody's results log is
// the last one that should be guessing whose log it is.
mount(
  <SignInRequired
    what="Demo data"
    why="This fills your results log with six months of invented tournaments so the Grind screens have something to draw. It writes into the same log the real results go in."
  >
    <DemoPage />
  </SignInRequired>,
)
