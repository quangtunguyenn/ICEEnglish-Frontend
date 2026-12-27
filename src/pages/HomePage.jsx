import { lazy, Suspense, useState } from 'react'
import { animateScoreRails } from '../components/ScoreRail'
import { PageLoading } from '../components/ui'
import { useGuestMode } from '../hooks/useGuestMode'
import { useMotion } from '../hooks/useMotion'
import { Faq } from './home/Faq'
import { GoalPlanner } from './home/GoalPlanner'
import { Hero } from './home/Hero'
import { MiniTest } from './home/MiniTest'
import { AskParents, Offer } from './home/Offer'
import { Results } from './home/Results'
import { Signup } from './home/Signup'
import { StartDate } from './home/StartDate'
import { Tour } from './home/Tour'

const StudentHome = lazy(() => import('./home/StudentHome').then((module) => ({ default: module.StudentHome })))

function animateHome({ gsap, scope }) {
  const desktop = window.matchMedia('(min-width: 1024px)').matches
  // Phiếu đếm ngược trôi chậm và nghiêng dần khi rời màn hình đầu.
  gsap.to('[data-hero-sheet]', {
    yPercent: desktop ? 16 : 6,
    rotate: desktop ? -5 : 0,
    ease: 'none',
    scrollTrigger: { trigger: '[data-hero-sheet]', start: 'top 20%', end: 'bottom top', scrub: 0.5 },
  })
  if (desktop) {
    gsap.from('[data-tour-device]', {
      rotateX: 24,
      scale: 0.86,
      transformOrigin: '50% 100%',
      ease: 'none',
      scrollTrigger: { trigger: '[data-tour-device]', start: 'top 95%', end: 'top 35%', scrub: 0.5 },
    })
  }
  gsap.from('[data-roadmap-line]', {
    scaleY: 0,
    ease: 'none',
    scrollTrigger: { trigger: '[data-roadmap]', start: 'top 75%', end: 'bottom 60%', scrub: 0.4 },
  })
  animateScoreRails(gsap, scope)
}

function GuestHome() {
  const [target, setTarget] = useState(8)
  const pageRef = useMotion(animateHome)
  return (
    <div className="overflow-x-clip" ref={pageRef}>
      <Hero />
      <MiniTest />
      <GoalPlanner onTarget={setTarget} target={target} />
      <Results />
      <Tour />
      <StartDate />
      <Offer />
      <AskParents />
      <Faq />
      <Signup target={target} />
    </div>
  )
}

export function HomePage() {
  const guest = useGuestMode()
  return guest ? <GuestHome /> : <Suspense fallback={<PageLoading />}><StudentHome /></Suspense>
}
