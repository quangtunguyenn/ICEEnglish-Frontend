import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { ReportClosed, ReportView } from '../components/account/ReportView'
import { ErrorNote, PageHeader, PageLoading } from '../components/ui'
import { getReport } from '../services/account'
import { track } from '../services/analytics'
import { getApiErrorMessage } from '../services/api'
import { useSite } from '../services/site'
import { toDay } from '../study/dates'

function Report({ token }) {
  const { zalo } = useSite().info
  const [state, setState] = useState({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    getReport(token)
      .then((report) => {
        if (!active) return
        setState({ status: 'ready', report, today: toDay() })
        track('report_viewed')
      })
      .catch((error) => {
        if (!active) return
        // Mã viết sai dạng thì máy chủ trả 400, với phụ huynh cũng là đường dẫn không mở được.
        const closed = [400, 404].includes(error.response?.status)
        setState(closed ? { status: 'closed' } : { status: 'error', message: getApiErrorMessage(error, 'Chưa mở được báo cáo.') })
      })
    return () => { active = false }
  }, [token, attempt])

  if (state.status === 'ready') return <ReportView report={state.report} today={state.today} zalo={zalo} />
  if (state.status === 'closed') return <ReportClosed zalo={zalo} />
  if (state.status === 'error') {
    return (
      <div className="shell pb-16">
        <PageHeader title="Báo cáo học tập" />
        <ErrorNote message={state.message} onRetry={() => { setState({ status: 'loading' }); setAttempt(attempt + 1) }} title="Chưa mở được báo cáo" />
      </div>
    )
  }
  return <PageLoading />
}

export function ReportPage() {
  const { token } = useParams()
  return <Report key={token} token={token} />
}
