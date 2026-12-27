import { lazy, Suspense } from 'react'
import { SchoolBoard } from '../components/campaign/SchoolBoard'
import { animateScoreRails } from '../components/ScoreRail'
import { PageLoading } from '../components/ui'
import { FAQ } from '../config/faq'
import { useMotion } from '../hooks/useMotion'
import { useSession } from '../hooks/useSession'
import { isWeekly, useCampaign } from '../services/campaign'
import { Faq } from './home/Faq'
import { FreeTools } from './home/FreeTools'
import { Hero } from './home/Hero'
import { AskParents, Offer } from './home/Offer'
import { Results } from './home/Results'
import { Signup } from './home/Signup'
import { Teacher } from './home/Teacher'
import { LessonVideo, Weekend } from './home/Weekend'

const StudentHome = lazy(() => import('./home/StudentHome').then((module) => ({ default: module.StudentHome })))

function animateHome({ gsap, scope }) {
  gsap.from('[data-roadmap-line]', {
    scaleY: 0,
    ease: 'none',
    scrollTrigger: { trigger: '[data-roadmap]', start: 'top 75%', end: 'bottom 60%', scrub: 0.4 },
  })
  animateScoreRails(gsap, scope)
}

/** Thứ tự theo hành trình: có điểm, rủ trường, gặp thầy, thấy kết quả thật, rồi mới tới học phí. */
function GuestHome() {
  const campaign = useCampaign()
  const pageRef = useMotion(animateHome)
  return (
    <div className="overflow-x-clip" ref={pageRef}>
      <Hero campaign={campaign} />
      {isWeekly(campaign.round) ? <SchoolBoard campaign={campaign} compact /> : null}
      <Weekend campaign={campaign} />
      <Teacher />
      <LessonVideo />
      <Results />
      <FreeTools />
      <Offer />
      <AskParents />
      <Faq items={FAQ} />
      <Signup />
    </div>
  )
}

export function HomePage() {
  const session = useSession()
  return session?.isLearner ? <Suspense fallback={<PageLoading />}><StudentHome /></Suspense> : <GuestHome />
}
