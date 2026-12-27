// 5 câu làm thử ngay trên trang chủ, mỗi câu đại diện một dạng trong đề tốt nghiệp THPT từ 2025.
export const miniTest = [
  {
    skill: 'Từ loại',
    prompt: 'Our English club offers a ______ range of activities for Grade 12 students.',
    options: { A: 'width', B: 'widely', C: 'wide', D: 'widen' },
    answer: 'C',
    explanation: 'Sau mạo từ "a" và trước danh từ "range" phải là tính từ. Cụm cần nhớ: a wide range of (nhiều loại).',
  },
  {
    skill: 'Rút gọn mệnh đề',
    prompt: 'The workshop, ______ by two former students, will take place this Sunday.',
    options: { A: 'is led', B: 'led', C: 'leading', D: 'which led' },
    answer: 'B',
    explanation: 'Câu đã có động từ chính "will take place", nên đây là mệnh đề quan hệ rút gọn. Buổi học "được dẫn dắt" nên dùng thể bị động: which is led → led. Chọn "leading" là dính bẫy chủ động.',
  },
  {
    skill: 'Cụm từ cố định',
    prompt: 'Small changes in your daily routine can ______ a big difference to your score.',
    options: { A: 'do', B: 'take', C: 'have', D: 'make' },
    answer: 'D',
    explanation: 'Cụm cố định là make a difference (tạo ra khác biệt). Dịch từng chữ rất dễ chọn nhầm "do".',
  },
  {
    skill: 'Sắp xếp hội thoại',
    prompt: 'Chọn thứ tự đúng để tạo thành đoạn hội thoại hợp lý.',
    lines: [
      'a. Minh: That sounds like a plan. Shall we start tonight?',
      'b. Minh: I always run out of time in the reading section.',
      'c. Lan: Why don\'t we do one timed passage together every evening?',
    ],
    options: { A: 'b – c – a', B: 'a – c – b', C: 'c – a – b', D: 'b – a – c' },
    answer: 'A',
    explanation: 'Tìm câu nêu vấn đề trước (b), rồi lời đề nghị (c), cuối cùng là câu đồng ý (a). "That sounds like a plan" luôn đứng sau một lời đề nghị.',
  },
  {
    skill: 'Đọc hiểu suy luận',
    passage: 'Night markets are often busiest after 8 p.m. Many students work there part-time, not only for the money but also to practise speaking English with tourists.',
    prompt: 'Which of the following can be inferred from the passage?',
    options: {
      A: 'Students only work at night markets to earn money.',
      B: 'Tourists rarely visit night markets.',
      C: 'Working at night markets may help students improve their English.',
      D: 'Night markets usually close before 8 p.m.',
    },
    answer: 'C',
    explanation: 'Mấu chốt là "not only… but also": tiền chưa phải lý do duy nhất. Câu A có chữ "only" nên sai, đây là bẫy hay gặp nhất ở dạng suy luận.',
  },
]
