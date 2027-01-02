import { lazy, Suspense, useState } from 'react'
import { SchoolBoard } from '../components/campaign/SchoolBoard'
import { animateScoreRails } from '../components/ScoreRail'
import { PageLoading } from '../components/ui'
import { FAQ } from '../config/faq'
import { useMotion } from '../hooks/useMotion'
import { useSession } from '../hooks/useSession'
import { isWeekly, useCampaign } from '../services/campaign'
import { Faq } from './home/Faq'
import { GoalPlanner } from './home/GoalPlanner'
import { Hero } from './home/Hero'
import { Join } from './home/Join'
import { LessonVideo } from './home/LessonVideo'
import { AskParents, Offer } from './home/Offer'
import { Quiz } from './home/Quiz'
import { Results } from './home/Results'
import { SolveDemo } from './home/SolveDemo'
import { Teacher } from './home/Teacher'
import { Tour } from './home/Tour'
import { loadPage } from '../utils/loadPage'

const StoryTeaser = lazy(() => loadPage(() => import('../components/reading/StoryTeaser')).then((module) => ({ default: module.StoryTeaser })))
const StudentHome = lazy(() => loadPage(() => import('./home/StudentHome')).then((module) => ({ default: module.StudentHome })))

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

/** Thứ tự theo câu hỏi trong đầu em: có thật không, mình đang ở đâu, chữa kiểu gì, ai làm được rồi, mất bao nhiêu, thử ở đâu. */
function GuestHome() {
  const campaign = useCampaign()
  const [target, setTarget] = useState(8)
  const pageRef = useMotion(animateHome)
  return (
    <div className="overflow-x-clip" ref={pageRef}>
      <Hero />
      <Quiz campaign={campaign} />
      {isWeekly(campaign.round) ? <SchoolBoard campaign={campaign} compact /> : null}
      <SolveDemo />
      <Suspense fallback={<div className="min-h-[36rem]" />}><StoryTeaser /></Suspense>
      <Teacher />
      <LessonVideo />
      <Results />
      <Tour />
      <GoalPlanner onTarget={setTarget} target={target} />
      <Offer />
      <AskParents />
      <Faq items={FAQ} />
      <Join campaign={campaign} target={target} />
    </div>
  )
}

export function HomePage() {
  const session = useSession()
  return session?.isLearner ? <Suspense fallback={<PageLoading />}><StudentHome /></Suspense> : <GuestHome />
}
