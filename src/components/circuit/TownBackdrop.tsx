/**
 * The town you are in, behind the whole page.
 *
 * The road already shows all six as thumbnails; this is the one you are
 * standing in, and it changes when you travel. It is the only thing on the
 * page that says where you are without using words.
 *
 * Only the current town's picture is rendered. Stacking all six and
 * cross-fading between them would be prettier, but every one of them is
 * about 2.4 MB, so that would be fourteen megabytes fetched to show one
 * picture. Travelling is a deliberate act that reloads the game anyway, so
 * a plain swap is honest enough.
 */

import { artFor } from './townArt'

export function TownBackdrop({ town }: { town: string | undefined }) {
  const art = town === undefined ? undefined : artFor(town)
  if (art === undefined) return null

  return (
    // Fixed, so the town stays put while the page scrolls over it, and
    // behind everything, so nothing here can catch a click. Decorative: the
    // town's name is in the wallet and on the road, so there is nothing
    // here for a screen reader to miss.
    <div className="pointer-events-none fixed inset-0 -z-10" aria-hidden="true">
      <img src={art} alt="" className="h-full w-full object-cover" />
      {/*
        Two scrims rather than one, and the dimming lives here rather than
        on the image, because stacking an opacity on top of these multiplied
        out to about six per cent of the picture and the first attempt was
        invisible on screen.

        The flat wash sets how much survives at all; the vertical gradient
        then darkens the top and bottom, where the heading and the small
        print sit, so the text keeps its contrast over a picture whose
        bright patches are wherever the generator happened to put a lamp.
      */}
      <div className="absolute inset-0 bg-slate-900/80" />
      <div className="absolute inset-0 bg-gradient-to-b from-slate-900 via-transparent to-slate-900" />
    </div>
  )
}
