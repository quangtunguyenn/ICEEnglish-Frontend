// Điểm và chia sẻ thật của học sinh, kỳ thi giữa kỳ 1 năm học 2026–2027.
// `before` là điểm trước khi học, `after` là điểm giữa kỳ 1 sau khi học. Thiếu `before` thì không tính mức tăng.
export const RESULTS_PERIOD = 'giữa kỳ 1 năm học 2026–2027'

export const students = [
  {
    name: 'Nguyễn Viết Trung Nguyên',
    before: 6.5,
    after: 9,
    photo: '/students/nguyen.webp',
    excerpt: 'Những buổi học đầu tiên giúp em củng cố lại kiến thức căn bản và lấy lại nền tảng Tiếng Anh.',
    feedback: 'Em thấy phương pháp học tại ICE English khá hiệu quả, đặc biệt là những buổi học đầu tiên giúp em củng cố lại kiến thức căn bản và lấy lại nền tảng Tiếng Anh. Trong suốt quá trình học, anh cũng thường xuyên lồng ghép và nhắc lại những kiến thức cũ để tụi em không bị quên và có thể vận dụng tốt hơn khi làm bài. Em nghĩ khóa học rất phù hợp với những bạn có nền tảng kiến thức chưa vững hoặc đang muốn lấy lại gốc Tiếng Anh ạ!',
  },
  {
    name: 'Tô Hoàng Ngọc Trâm',
    before: 4.6,
    after: 7,
    excerpt: 'Phần chữa bài rất chi tiết nên em hiểu rõ lỗi sai của mình và tiến bộ hơn nhiều ạ!',
    feedback: 'Dạ, trước khi học tại ICE English, em chỉ đạt 4.6 điểm môn Tiếng Anh. Sau một thời gian học và ôn tập, em đã cải thiện lên 7 điểm. Anh dạy rất dễ hiểu, nhiệt tình và có tâm, đặc biệt là phần chữa bài rất chi tiết nên em hiểu rõ lỗi sai của mình và tiến bộ hơn nhiều ạ!',
  },
  {
    name: 'Lê Duy Mạnh Phước',
    before: 6.8,
    after: 8.75,
    photo: '/students/phuoc.webp',
    excerpt: 'Em còn được hướng dẫn hiểu rõ bản chất của từng dạng câu hỏi cũng như những mẹo làm bài nhanh và chính xác.',
    feedback: 'Điều em thấy khác biệt khi học tại ICE English là kiến thức được hệ thống rất chắc chắn và bài bản. Anh bắt đầu từ những kiến thức nền tảng, sau đó nâng dần độ khó để tụi em có thể tiếp thu một cách dễ dàng. Em còn được hướng dẫn hiểu rõ bản chất của từng dạng câu hỏi cũng như những mẹo làm bài nhanh và chính xác. Không chỉ dừng lại ở những buổi học trên lớp, anh còn ghi lại video bài giảng để tụi em có thể xem lại và ôn tập tại nhà. Tài liệu học tập cũng rất thực tế, bám sát cấu trúc đề thi THPT Quốc gia. Em nghĩ ICE English là một lựa chọn rất tốt cho những bạn muốn cải thiện điểm số và chuẩn bị thật tốt cho kỳ thi THPT Quốc gia ạ!',
  },
  {
    name: 'Nguyễn Phương Trang',
    before: 7.3,
    after: 8.75,
    photo: '/students/trang.webp',
    excerpt: 'Em cảm thấy tự tin hơn rất nhiều khi làm bài và vận dụng kiến thức ạ!',
    feedback: 'Sau khi tham gia khóa học tại ICE English và kiên trì ôn tập theo lộ trình của anh, điểm môn Tiếng Anh của em đã được cải thiện đáng kể. Em cảm thấy tự tin hơn rất nhiều khi làm bài và vận dụng kiến thức ạ!',
  },
  { name: 'Nguyễn Bảo Nhi', before: 7.8, after: 8.75, photo: '/students/bao-nhi.webp' },
  { name: 'Nguyễn Thiên Quỳnh Anh', before: 7.3, after: 8, photo: '/students/quynh-anh.webp' },
  {
    name: 'Nguyễn Kim Bảo Ngọc',
    before: 8.25,
    after: 8.75,
    photo: '/students/bao-ngoc.webp',
    excerpt: 'Anh giảng dạy rất dễ hiểu, luôn sẵn sàng giải đáp những thắc mắc và truyền cho tụi em rất nhiều động lực trong quá trình học tập.',
    feedback: 'Theo cá nhân em, khóa học tại ICE English rất hiệu quả. Tài liệu được cung cấp đầy đủ, nội dung bài học được xây dựng bài bản, chi tiết và bám sát thực tế. Bên cạnh đó, anh giảng dạy rất dễ hiểu, luôn sẵn sàng giải đáp những thắc mắc và truyền cho tụi em rất nhiều động lực trong quá trình học tập. Em cảm thấy mình không chỉ cải thiện được kiến thức mà còn có thêm sự tự tin khi học môn Tiếng Anh ạ!',
  },
  { name: 'Nguyễn Thanh Xuân', before: 8, after: 8.5, photo: '/students/xuan.webp' },
  { name: 'Huỳnh Nguyễn Quỳnh Anh', before: 9.4, after: 9.5 },
  { name: 'Nguyễn Như Hà Anh', after: 8.5 },
  { name: 'Lê Hà Khánh Ly', after: 8, photo: '/students/khanh-ly.webp' },
]

export const improvedStudents = students.filter((student) => student.before !== undefined)

export const averageGain =
  improvedStudents.reduce((total, student) => total + student.after - student.before, 0) / improvedStudents.length

export const shortName = (name) => name.split(' ').slice(-2).join(' ')
