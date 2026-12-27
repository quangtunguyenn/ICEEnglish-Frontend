import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { EnrollStart } from '../components/enroll/EnrollStart'
import { forgetOrderId, parseOrderId, readOrderId, saveOrderId } from '../components/enroll/orderState'
import { MissingOrder, OrderView } from '../components/enroll/OrderView'
import { useOrder } from '../components/enroll/useOrder'
import { ErrorNote, PageHeader, PageLoading } from '../components/ui'
import { useSession } from '../hooks/useSession'
import { track } from '../services/analytics'
import { useSite } from '../services/site'

function Order({ id, initial, onForget }) {
  const { info, ready } = useSite()
  const { order, problem, stopped, receive, recheck } = useOrder(id, initial)
  if (problem?.missing) return <MissingOrder onForget={onForget} zalo={info.zalo} />
  if (order) {
    return <OrderView bank={info.bank} onChange={receive} onForget={onForget} onRecheck={recheck} order={order} siteReady={ready} stopped={stopped} zalo={info.zalo} />
  }
  if (problem) {
    return (
      <div className="shell pb-16">
        <PageHeader title="Đơn ghi danh của bạn" />
        <ErrorNote message={problem.message} onRetry={recheck} title="Chưa mở được đơn" />
      </div>
    )
  }
  return <PageLoading />
}

export function EnrollPage() {
  const { hash } = useLocation()
  const navigate = useNavigate()
  const session = useSession()
  const { info } = useSite()
  const [saved, setSaved] = useState(readOrderId)
  const [created, setCreated] = useState(null)
  const linked = parseOrderId(hash)
  const id = linked || saved

  useEffect(() => { track('enroll_viewed') }, [])
  useEffect(() => { if (linked) saveOrderId(linked) }, [linked])

  function handleCreated(order) {
    setCreated(order)
    setSaved(order.id)
    if (!saveOrderId(order.id)) navigate({ hash: order.id }, { replace: true })
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  function forget() {
    forgetOrderId()
    setSaved('')
    setCreated(null)
    if (hash) navigate({ hash: '' }, { replace: true })
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  if (linked === null) return <MissingOrder onForget={forget} zalo={info.zalo} />
  if (id) return <Order id={id} initial={created?.id === id ? created : null} key={id} onForget={forget} />
  return <EnrollStart info={info} onCreated={handleCreated} session={session} />
}
