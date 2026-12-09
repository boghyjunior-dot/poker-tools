import './grind.css'
import { SignInRequired } from './components/auth/SignInRequired.tsx'
import { RangeBuilderPage } from './components/ranges/RangeBuilderPage.tsx'
import { mount } from './mount.tsx'

mount(
  <SignInRequired
    what="Ranges"
    why="A range you have built is worth keeping where it cannot be lost with a browser, and worth having in every tool at once rather than painted again on each page."
  >
    <RangeBuilderPage />
  </SignInRequired>,
)
