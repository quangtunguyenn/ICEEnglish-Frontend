import { Link } from 'react-router-dom'
import { Logo, WavingMascot } from '../Brand'
import { Icon } from '../Icon'

/** Khung chung của các trang tài khoản: biểu mẫu một bên, màn hình lớn thêm linh vật một bên. */
export function AuthPage({ title, description, slogan, note, children }) {
  return (
    <main className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]" id="noi-dung">
      <section className="flex flex-col px-5 py-5 sm:px-10 lg:order-2">
        <Link aria-label="ICE English, về trang chủ" className="inline-flex min-h-11 items-center self-start rounded-lg" to="/">
          <Logo height={34} />
        </Link>
        <div className="mx-auto my-auto w-full max-w-md py-10">
          <h1 className="display-3">{title}</h1>
          {description && <p className="mt-2 leading-relaxed">{description}</p>}
          {children}
        </div>
      </section>

      <section aria-hidden="true" className="relative hidden overflow-hidden bg-ice-navy text-white lg:flex lg:flex-col lg:justify-end">
        <div className="absolute inset-0 bg-[url(/brand/bubbles.svg)] bg-[length:22rem] opacity-[0.07]" />
        <div className="relative px-14 pt-16 xl:px-20">
          <p className="display-2 text-white">{slogan ?? <>Hôm nay<br />mình <span className="text-ice-gold">gỡ thêm một câu</span> nhé.</>}</p>
          <p className="lead mt-5 flex items-center gap-3 text-white/85"><Icon className="text-ice-gold" name="target" /> {note ?? '4 câu đúng là lên 1 điểm.'}</p>
        </div>
        <WavingMascot className="relative ml-[12%] mt-10 w-[68%] max-w-[36rem]" />
      </section>
    </main>
  )
}
