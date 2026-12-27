import { useEffect, useState } from 'react'
import { getApiErrorMessage } from '../../../services/api'
import { getCampaignSettings, saveCampaignSettings } from '../../../services/campaignAdmin'
import { SkeletonRows } from '../../ui'
import { Btn, Card, CheckField, CopyBtn, ErrorLine, TextField } from './bits'
import { CHANNELS, DEFAULT_SCHOOLS, MAX_SCHOOLS } from './logic'

export function ChannelLinks() {
  return (
    <Card description="Mỗi kênh dán đúng link của mình, để biết bạn học sinh đến từ đâu." title="Link cho từng kênh">
      <ul className="divide-y divide-slate-200">
        {CHANNELS.map((channel) => (
          <li className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3 first:pt-0 last:pb-0" key={channel.label}>
            <span className="min-w-0 flex-1 basis-56"><strong className="block">{channel.label}</strong><span className="break-all text-sm text-slate-600">{channel.url}</span></span>
            <CopyBtn label={`Chép link ${channel.label}`} text={channel.url} />
          </li>
        ))}
      </ul>
    </Card>
  )
}

const toFields = (campaign) => ({ on: !campaign.off, schools: (campaign.schools ?? []).join('\n'), lessonVideo: campaign.lessonVideo ?? '' })

export function SettingsCard({ onDirtyChange }) {
  const [fields, setFields] = useState(null)
  const [saved, setSaved] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const dirty = Boolean(fields) && JSON.stringify(fields) !== JSON.stringify(saved)

  useEffect(() => { onDirtyChange('settings', dirty) }, [dirty, onDirtyChange])

  useEffect(() => {
    let active = true
    getCampaignSettings()
      .then((campaign) => { if (active) { setFields(toFields(campaign)); setSaved(toFields(campaign)); setLoadError('') } })
      .catch((failure) => { if (active) setLoadError(getApiErrorMessage(failure, 'Chưa tải được cài đặt chiến dịch.')) })
    return () => { active = false }
  }, [attempt])

  const set = (patch) => { setNotice(''); setFields((current) => ({ ...current, ...patch })) }

  async function save() {
    const schools = [...new Set(fields.schools.split('\n').map((school) => school.trim()).filter(Boolean))]
    if (schools.length > MAX_SCHOOLS) { setError(`Tối đa ${MAX_SCHOOLS} trường, hiện có ${schools.length}.`); return }
    setBusy(true)
    setError('')
    const campaign = { off: !fields.on, schools, lessonVideo: fields.lessonVideo.trim() || null }
    try {
      await saveCampaignSettings(campaign)
      setFields((current) => (current === fields ? toFields(campaign) : current))
      setSaved(toFields(campaign))
      setNotice(campaign.off ? 'Đã lưu. Chiến dịch đang tắt.' : 'Đã lưu. Chiến dịch đang chạy.')
    } catch (failure) {
      setError(getApiErrorMessage(failure, 'Chưa lưu được. Bạn thử lại nhé.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card title="Cài đặt chiến dịch">
      <ErrorLine onRetry={() => { setLoadError(''); setAttempt((value) => value + 1) }}>{loadError}</ErrorLine>
      {!fields && !loadError && <SkeletonRows rows={2} />}
      {fields && (
        <div className="grid grid-cols-1 gap-4">
          <CheckField checked={fields.on} onChange={(event) => set({ on: event.target.checked })}>Chiến dịch đang chạy<span className="block font-normal text-slate-600">Bỏ dấu để tắt chuỗi “Giả sử mai thi” trên trang.</span></CheckField>
          <TextField hint={`Mỗi dòng một trường, tối đa ${MAX_SCHOOLS}. Để trống thì dùng: ${DEFAULT_SCHOOLS.join(', ')}.`} label="Danh sách trường" multiline onChange={(schools) => set({ schools })} rows={6} value={fields.schools} />
          <TextField hint="Đoạn thầy chữa đề thật ở trang chủ. Link TikTok, Facebook hoặc YouTube." inputMode="url" label="Link video buổi chữa" maxLength={300} onChange={(lessonVideo) => set({ lessonVideo })} value={fields.lessonVideo} />
          <ErrorLine>{error}</ErrorLine>
          <div className="flex flex-wrap items-center gap-3">
            <Btn disabled={busy || !dirty} onClick={save} variant="primary">{busy ? 'Đang lưu…' : 'Lưu cài đặt'}</Btn>
            <p aria-live="polite" className="text-sm font-medium text-slate-700">{notice || (dirty ? 'Có thay đổi chưa lưu.' : '')}</p>
          </div>
        </div>
      )}
    </Card>
  )
}
