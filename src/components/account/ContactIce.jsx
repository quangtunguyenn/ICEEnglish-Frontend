import { CONTACT } from '../../config/site'
import { Icon } from '../Icon'
import { Button } from '../ui'

/** Gọi và nhắn cho ICE. Chưa điền Zalo trong Cài đặt thì nhắn qua trang Facebook. */
export function ContactButtons({ zalo, className = '' }) {
  const phone = CONTACT.phones[0]
  return (
    <div className={`flex flex-wrap gap-3 ${className}`}>
      <Button href={`tel:${phone.tel}`} variant="navy"><Icon name="phone" /> Gọi {phone.label}</Button>
      <Button href={zalo || CONTACT.facebook} rel="noreferrer" target="_blank" variant="white">
        <Icon name="chat" /> {zalo ? 'Nhắn Zalo cho ICE' : 'Nhắn ICE qua Facebook'}
      </Button>
    </div>
  )
}

export function PhoneLinks() {
  return CONTACT.phones.map((phone, index) => (
    <span key={phone.tel}>{index > 0 && ' hoặc '}<a className="link whitespace-nowrap" href={`tel:${phone.tel}`}>{phone.label}</a></span>
  ))
}
