import { getProfileInitial } from '../../utils/profile'
import { Icon } from '../Icon'

/** Nhân vật ICE để chọn làm ảnh đại diện. Không nhận ảnh tải lên: phần lớn học viên dưới 18 tuổi. */
export const AVATARS = { ice: 'Linh vật ICE', huy: 'Huy', mai: 'Mai', tri: 'Trí', binh: 'Bình', vy: 'Vy' }
const getImage = (id) => (id === 'ice' ? '/mascot/chao-280.webp' : `/brand/nhan-vat/mat-${id}.webp`)

export function Avatar({ avatar, fullName, className = 'size-11 text-lg' }) {
  const known = Object.hasOwn(AVATARS, avatar ?? '')
  return (
    <span className={`grid place-items-center overflow-hidden rounded-full font-extrabold text-ice-navy ${known ? 'bg-ice-gold-200' : 'bg-ice-gold'} ${className}`}>
      {known
        ? <img alt="" className={avatar === 'ice' ? 'w-[86%]' : 'h-full w-full object-contain object-bottom'} decoding="async" height="144" src={getImage(avatar)} width="144" />
        : getProfileInitial(fullName) || <Icon name="user" />}
    </span>
  )
}
