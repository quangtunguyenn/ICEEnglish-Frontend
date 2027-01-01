// Số của chủ đề được ghi trong sổ từ của học sinh. Chủ đề mới chỉ được thêm vào cuối, không đổi chỗ, không xóa.
const TOPIC_NUMBERS = [
  'cau-chuyen-cuoc-doi', 'the-gioi-da-van-hoa', 'song-xanh', 'do-thi-hoa', 'the-gioi-viec-lam',
  'tri-tue-nhan-tao', 'truyen-thong', 'bao-ton-dong-vat', 'con-duong-su-nghiep', 'hoc-tap-suot-doi',
  'suc-khoe-loi-song', 'gia-dinh-the-he', 'giao-duc', 'bien-doi-khi-hau', 'cong-nghe-phat-minh',
  'du-lich', 'van-hoa-di-san', 'van-de-xa-hoi', 'cong-dong-tinh-nguyen', 'khoa-hoc-kham-pha',
  'tien-bac-mua-sam', 'cam-xuc-tinh-cach', 'ky-nang-song', 'giai-tri-the-thao', 'cum-dong-tu',
  'ket-hop-tu', 'gioi-tu', 'tu-noi', 'tu-de-nham', 'tu-chi-so-luong',
  'tu-dung-chung',
]

export const getTopicNo = (id) => TOPIC_NUMBERS.indexOf(id) + 1
/** Chủ đề của một từ trong sổ, dù lưu theo kiểu nào. */
export const getItemTopic = (item) => item.from ?? TOPIC_NUMBERS[item.b - 1] ?? ''
