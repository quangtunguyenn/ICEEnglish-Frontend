// Danh mục kho từ vựng. Mỗi chủ đề là một tệp JSON cùng tên trong thư mục này, chỉ tải khi mở tới.
// Một từ: [từ, loại từ, phiên âm, nghĩa, câu ví dụ, dịch câu, đi kèm]. Sửa trực tiếp trong tệp được.
export const TOPIC_GROUPS = [
  {
    title: '10 chủ điểm lớp 12',
    description: 'Đi theo thứ tự các bài trong sách Tiếng Anh 12, học trên lớp tới đâu ôn tới đó.',
    topics: [
      { id: 'cau-chuyen-cuoc-doi', title: 'Câu chuyện cuộc đời', english: 'Life stories', count: 57, sample: 'overcome, determination, make ends meet' },
      { id: 'the-gioi-da-van-hoa', title: 'Thế giới đa văn hóa', english: 'A multicultural world', count: 66, sample: 'custom, identity, culture shock' },
      { id: 'song-xanh', title: 'Sống xanh', english: 'Green living', count: 92, sample: 'sustainable, reusable, carbon footprint' },
      { id: 'do-thi-hoa', title: 'Đô thị hóa', english: 'Urbanisation', count: 116, sample: 'resident, affordable, rush hour' },
      { id: 'the-gioi-viec-lam', title: 'Thế giới việc làm', english: 'The world of work', count: 125, sample: 'applicant, flexible, under pressure' },
      { id: 'tri-tue-nhan-tao', title: 'Trí tuệ nhân tạo', english: 'Artificial intelligence', count: 60, sample: 'chatbot, analyse, pros and cons' },
      { id: 'truyen-thong', title: 'Truyền thông đại chúng', english: 'The mass media', count: 85, sample: 'broadcast, reliable, go viral' },
      { id: 'bao-ton-dong-vat', title: 'Bảo tồn động vật hoang dã', english: 'Wildlife conservation', count: 67, sample: 'habitat, endangered, food chain' },
      { id: 'con-duong-su-nghiep', title: 'Con đường sự nghiệp', english: 'Career paths', count: 84, sample: 'vocational, ambitious, in demand' },
      { id: 'hoc-tap-suot-doi', title: 'Học tập suốt đời', english: 'Lifelong learning', count: 76, sample: 'distraction, persistent, by heart' },
    ],
  },
  {
    title: 'Chủ đề hay gặp trong bài đọc',
    description: 'Bài đọc và tờ thông báo trong đề xoay quanh các chủ đề này.',
    topics: [
      { id: 'suc-khoe-loi-song', title: 'Sức khỏe và lối sống', english: 'Health and lifestyle', count: 147, sample: 'balanced diet, symptom, side effect' },
      { id: 'gia-dinh-the-he', title: 'Gia đình và các thế hệ', english: 'Family and generations', count: 79, sample: 'conflict, supportive, generation gap' },
      { id: 'giao-duc', title: 'Giáo dục', english: 'Education', count: 146, sample: 'scholarship, compulsory, sit an exam' },
      { id: 'bien-doi-khi-hau', title: 'Biến đổi khí hậu', english: 'Climate change', count: 74, sample: 'emission, renewable, drought' },
      { id: 'cong-nghe-phat-minh', title: 'Công nghệ và phát minh', english: 'Technology and inventions', count: 113, sample: 'portable, launch, user-friendly' },
      { id: 'du-lich', title: 'Du lịch', english: 'Travel and tourism', count: 105, sample: 'destination, postpone, take off' },
      { id: 'van-hoa-di-san', title: 'Văn hóa và di sản', english: 'Culture and heritage', count: 86, sample: 'heritage, preserve, date back to' },
      { id: 'van-de-xa-hoi', title: 'Vấn đề xã hội', english: 'Social issues', count: 85, sample: 'poverty, tackle, peer pressure' },
      { id: 'cong-dong-tinh-nguyen', title: 'Cộng đồng và tình nguyện', english: 'Community and volunteering', count: 63, sample: 'donate, voluntary, raise funds' },
      { id: 'khoa-hoc-kham-pha', title: 'Khoa học và khám phá', english: 'Science and discovery', count: 86, sample: 'experiment, evidence, phenomenon' },
      { id: 'tien-bac-mua-sam', title: 'Tiền bạc và mua sắm', english: 'Money and shopping', count: 84, sample: 'budget, afford, second-hand' },
      { id: 'cam-xuc-tinh-cach', title: 'Cảm xúc và tính cách', english: 'Feelings and personality', count: 117, sample: 'optimistic, stubborn, anxious' },
      { id: 'ky-nang-song', title: 'Kỹ năng sống', english: 'Life skills', count: 90, sample: 'responsibility, prioritise, deadline' },
      { id: 'giai-tri-the-thao', title: 'Giải trí và thể thao', english: 'Entertainment and sport', count: 94, sample: 'performance, spectacular, sell out' },
    ],
  },
  {
    title: 'Cụm từ và từ dễ mất điểm',
    description: 'Phần điền từ gần như đề nào cũng hỏi tới. Học trước nhóm này nếu em cần điểm nhanh.',
    topics: [
      { id: 'tu-dung-chung', title: 'Từ dùng nhiều', english: 'High-frequency words', count: 230, sample: 'support, require, significant' },
      { id: 'cum-dong-tu', title: 'Cụm động từ', english: 'Phrasal verbs', count: 170, sample: 'carry out, turn down, put off' },
      { id: 'ket-hop-tu', title: 'Kết hợp từ', english: 'Collocations', count: 205, sample: 'make a decision, take part in' },
      { id: 'gioi-tu', title: 'Giới từ đi kèm', english: 'Prepositions', count: 179, sample: 'responsible for, familiar with' },
      { id: 'tu-noi', title: 'Từ nối', english: 'Linking words', count: 81, sample: 'however, as a result, in addition' },
      { id: 'tu-de-nham', title: 'Từ dễ nhầm', english: 'Confusing words', count: 40, sample: 'economic và economical' },
      { id: 'tu-chi-so-luong', title: 'Từ chỉ số lượng', english: 'Quantity words', count: 41, sample: 'a few, another, the number of' },
    ],
  },
]

export const TOPICS = TOPIC_GROUPS.flatMap((group) => group.topics)
export const TOTAL_WORDS = TOPICS.reduce((sum, topic) => sum + topic.count, 0)
export const getTopic = (id) => TOPICS.find((topic) => topic.id === id) ?? null
