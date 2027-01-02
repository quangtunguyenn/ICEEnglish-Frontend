/** Mười unit của sách Tiếng Anh 12 (Kết nối tri thức, Global Success). `topic` là bộ từ vựng đi cùng. */
export const UNITS = [
  { id: 1, english: 'Life stories', title: 'Câu chuyện cuộc đời', topic: 'cau-chuyen-cuoc-doi' },
  { id: 2, english: 'A multicultural world', title: 'Thế giới đa văn hóa', topic: 'the-gioi-da-van-hoa' },
  { id: 3, english: 'Green living', title: 'Sống xanh', topic: 'song-xanh' },
  { id: 4, english: 'Urbanisation', title: 'Đô thị hóa', topic: 'do-thi-hoa' },
  { id: 5, english: 'The world of work', title: 'Thế giới việc làm', topic: 'the-gioi-viec-lam' },
  { id: 6, english: 'Artificial intelligence', title: 'Trí tuệ nhân tạo', topic: 'tri-tue-nhan-tao' },
  { id: 7, english: 'The world of mass media', title: 'Truyền thông đại chúng', topic: 'truyen-thong' },
  { id: 8, english: 'Wildlife conservation', title: 'Bảo tồn động vật hoang dã', topic: 'bao-ton-dong-vat' },
  { id: 9, english: 'Career paths', title: 'Con đường sự nghiệp', topic: 'con-duong-su-nghiep' },
  { id: 10, english: 'Lifelong learning', title: 'Học tập suốt đời', topic: 'hoc-tap-suot-doi' },
]
export const getUnit = (id) => UNITS.find((unit) => unit.id === Number(id)) ?? null
