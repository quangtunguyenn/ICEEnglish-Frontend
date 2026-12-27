import { Link } from 'react-router-dom'
import { CONTACT, COURSE, EXAM } from '../config/site'
import { useSite } from '../services/site'
import { scrollCurrentPageLinkToTop } from '../utils/navigationScroll'
import { Logo } from './Brand'
import { Icon } from './Icon'

const SOCIAL_LINKS = [
  {
    name: 'Facebook',
    href: CONTACT.facebook,
    path: 'M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z',
  },
  {
    name: 'TikTok',
    href: CONTACT.tiktok,
    path: 'M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z',
  },
  {
    name: 'Zalo',
    path: 'M12 2C6.2 2 1.5 6 1.5 11c0 2.900 1.600 5.400 4 7.100L4.700 22l4.400-2.300c.9.2 1.900.3 2.900.3 5.800 0 10.500-4 10.500-9S17.800 2 12 2z',
  },
]

const NAV_GROUPS = [
  {
    title: 'Luyện thi',
    links: [
      { to: '/gia-su', label: 'Giả sử mai thi' },
      { to: '/luyen-de', label: 'Luyện đề' },
      { to: '/thi-thu', label: 'Thi thử' },
      { to: '/tu-vung', label: 'Từ vựng' },
      { to: '/doc-hieu', label: 'Đọc hiểu' },
      { to: '/cach-lam-bai', label: 'Cách làm bài' },
      { to: '/lo-trinh', label: 'Lộ trình' },
    ],
  },
  {
    title: 'ICE English',
    links: [
      { to: COURSE.path, label: COURSE.name },
      { to: '/giu-cho', label: 'Học thử miễn phí' },
      { to: '/phu-huynh', label: 'Dành cho phụ huynh' },
      { to: '/vinh-danh', label: 'Kết quả học viên' },
      { to: '/ve-chung-toi', label: 'Về ICE English' },
      { to: '/chinh-sach-bao-mat', label: 'Chính sách bảo mật' },
    ],
  },
]

export function SiteFooter() {
  const { info } = useSite()
  const zalo = info.zalo && (/^https:/.test(info.zalo) ? info.zalo : `https://zalo.me/${info.zalo}`)
  const socialLinks = SOCIAL_LINKS.map((item) => ({ ...item, href: item.href ?? zalo })).filter((item) => item.href)
  return (
    <footer className="on-navy bg-ice-ink text-white/75" onClickCapture={scrollCurrentPageLinkToTop}>
      <div className="shell grid grid-cols-2 gap-x-6 gap-y-9 py-12 lg:grid-cols-[1.5fr_1fr_1fr_1.4fr] lg:py-16">
        <div className="max-lg:col-span-2">
          <Logo full height={38} tone="white" />
          <p className="mt-5 max-w-xs leading-relaxed">
            Luyện thi tiếng Anh tốt nghiệp THPT {EXAM.year} cho học sinh Bình Dương.
          </p>
          <p className="mt-3 font-semibold text-ice-gold">Innovative · Creative · Effective</p>
        </div>
        {NAV_GROUPS.map((group) => (
          <nav aria-label={group.title} key={group.title}>
            <h2 className="font-bold text-white">{group.title}</h2>
            <ul className="mt-3">
              {group.links.map((link) => (
                <li key={link.to}>
                  <Link className="inline-flex min-h-11 items-center hover:text-ice-gold" to={link.to}>{link.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
        <div className="max-lg:col-span-2">
          <h2 className="font-bold text-white">Liên hệ</h2>
          <ul className="mt-3">
            {CONTACT.phones.map((phone) => (
              <li key={phone.tel}>
                <a className="inline-flex min-h-11 items-center gap-2 text-xl font-bold text-white hover:text-ice-gold" href={`tel:${phone.tel}`}>
                  <Icon className="text-ice-gold" name="phone" /> {phone.label}
                </a>
              </li>
            ))}
            {info.address && (
              <li className="flex min-h-11 items-start gap-2 py-2">
                <Icon className="mt-0.5 text-ice-gold" name="pin" /> {info.address}
              </li>
            )}
          </ul>
          <ul className="mt-3 flex flex-wrap gap-3">
            {socialLinks.map((item) => (
              <li key={item.name}>
                <a
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-white/10 px-4 font-semibold text-white hover:bg-ice-gold hover:text-ice-navy"
                  href={item.href}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  <svg aria-hidden="true" className="size-4.5" fill="currentColor" viewBox="0 0 24 24"><path d={item.path} /></svg>
                  {item.name}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="shell flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-white/12 py-6 text-sm">
        <p>© {new Date().getFullYear()} ICE English{info.legalName && `. ${info.legalName}`}</p>
        <p>Lịch thi {EXAM.dateLabel} là lịch dự kiến của Bộ GD&amp;ĐT.</p>
      </div>
    </footer>
  )
}
