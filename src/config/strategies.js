// Cách làm từng dạng bài. Hiện ở trang Cách làm bài, trong gói ôn sau mỗi đề và là tài liệu cho trợ lý AI.
// `minutes`: thời gian nên dành cho cả dạng trong đề 50 phút; cộng lại còn dư khoảng 7 phút để soát.
// `ease`: dạng nào sửa nhanh hơn thì gần 1 hơn, dùng để xếp thứ tự nên ôn trước.
export const STRATEGIES = [
  {
    id: 'dien-tu',
    types: ['CLOZE_TEST', 'GRAMMAR'],
    title: 'Điền từ vào đoạn văn ngắn',
    questions: 12,
    minutes: 8,
    ease: 1,
    goal: 'Hai đoạn ngắn như thông báo, tờ rơi, quảng cáo. Đây là phần dễ lấy điểm nhất vì các điểm ngữ pháp lặp lại ở mọi đề.',
    steps: [
      'Nhìn bốn đáp án trước. Cùng gốc từ thì hỏi từ loại, toàn giới từ thì hỏi cụm cố định, cùng một động từ thì hỏi dạng của nó.',
      'Đọc cả câu chứa chỗ trống, chú ý từ đứng ngay trước và ngay sau.',
      'Tự đoán chỗ trống cần gì rồi mới chọn, đừng thử lần lượt từng đáp án.',
      'Quá 40 giây chưa ra thì khoanh tạm một đáp án, đánh dấu rồi đi tiếp.',
    ],
    traps: [
      'Chọn theo nghĩa mà quên từ loại: sau "a very" là tính từ, sau "the" cần có danh từ.',
      'Thấy chủ ngữ là vật thì nghĩ tới bị động: the course designed for beginners, không phải designing.',
      'Lẫn a few với a little: danh từ đếm được đi với few, không đếm được đi với little.',
    ],
    example: {
      question: 'We are looking for ______ volunteers to help at the school library.',
      options: ['enthusiasm', 'enthusiastic', 'enthusiastically', 'enthuse'],
      answer: 1,
      why: 'Chỗ trống đứng ngay trước danh từ volunteers nên cần tính từ: enthusiastic volunteers, những tình nguyện viên nhiệt tình.',
    },
  },
  {
    id: 'sap-xep',
    types: ['ARRANGEMENT'],
    title: 'Sắp xếp câu',
    questions: 5,
    minutes: 5,
    ease: 0.95,
    goal: 'Xếp các câu rời thành một đoạn hội thoại, một lá thư hoặc một đoạn văn. Làm đúng cách thì không cần dịch hết.',
    steps: [
      'Tìm câu mở đầu: thường giới thiệu chủ đề và không có This, They, However hay Therefore.',
      'Nhìn bốn đáp án để loại nhanh: đáp án nào mở đầu bằng câu không thể đứng đầu thì bỏ.',
      'Nối theo dây: danh từ xuất hiện lần đầu (a new library) phải đứng trước lúc được nhắc lại (the library, it).',
      'Tìm câu kết: In short, As a result, lời cảm ơn, lời chào cuối thư.',
    ],
    traps: [
      'Hội thoại phải khớp người nói: câu hỏi xong mới tới câu trả lời đúng ý.',
      'Thư có thứ tự gần như cố định: lời chào, cảm ơn hoặc hỏi thăm, nội dung chính, lời kết.',
    ],
    example: {
      question: 'Câu nào đứng đầu đoạn? a. However, it soon became her favourite part of the day. b. Lan started running every morning last summer. c. At first, she found it very tiring.',
      options: ['a', 'b', 'c'],
      answer: 1,
      why: 'Câu b giới thiệu Lan và việc chạy bộ. Câu c có she và it nên phải theo sau, câu a có However nên đứng sau ý ngược lại. Thứ tự là b, c, a.',
    },
  },
  {
    id: 'dien-cau',
    types: ['FILLIN_CLOZE'],
    title: 'Điền câu hoặc cụm từ vào đoạn văn',
    questions: 5,
    minutes: 5,
    ease: 0.85,
    goal: 'Mỗi chỗ trống là một mệnh đề hoặc cả câu. Đề kiểm tra ngữ pháp trước, ý nghĩa sau.',
    steps: [
      'Xem chỗ trống đang thiếu gì: câu đã có động từ chính chưa, đứng sau dấu phẩy hay sau dấu chấm.',
      'Loại đáp án sai cấu trúc trước, thường bỏ được hai câu mà chưa cần hiểu hết nghĩa.',
      'Trong các đáp án còn lại, chọn câu nối được cả ý câu trước lẫn câu sau.',
      'Đọc lại nguyên câu sau khi điền để chắc chắn chỉ có một động từ chính.',
    ],
    traps: [
      'Câu mở đầu bằng V-ing hoặc V3: chủ ngữ sau dấu phẩy phải là người hoặc vật làm (hoặc chịu) việc đó.',
      'Câu đã có động từ chính thì chỗ trống thường là mệnh đề quan hệ hoặc dạng rút gọn, không thêm động từ thứ hai.',
    ],
    example: {
      question: 'Having finished their homework, ______.',
      options: ['the football was played by them', 'they went out to play football', 'playing football was fun', 'football is their hobby'],
      answer: 1,
      why: 'Người làm xong bài tập là họ, nên chủ ngữ sau dấu phẩy phải là they.',
    },
  },
  {
    id: 'doc-hieu-ngan',
    types: ['READING_8'],
    title: 'Đọc hiểu 8 câu',
    questions: 8,
    minutes: 10,
    ease: 0.8,
    goal: 'Bài đọc khoảng ba, bốn đoạn. Câu hỏi hay gặp: chi tiết, từ thay thế, đồng nghĩa và trái nghĩa, diễn đạt lại một câu.',
    steps: [
      'Đọc lướt câu đầu mỗi đoạn trong một phút để biết đoạn nào nói gì.',
      'Đọc câu hỏi, gạch từ khóa rồi quay lại đúng đoạn để tìm, không đọc lại cả bài.',
      'So đáp án với câu trong bài: đáp án đúng thường nói lại ý đó bằng từ khác.',
      'Câu hỏi đại từ (they, it, this) thì tìm danh từ gần nhất ở phía trước rồi thay vào đọc thử.',
    ],
    traps: [
      'Đáp án chép y nguyên từ trong bài nhưng đổi ý là bẫy quen thuộc nhất.',
      'Câu có chữ NOT hoặc EXCEPT: ba đáp án đúng với bài, bạn chọn cái còn lại.',
      'Câu trái nghĩa có chữ OPPOSITE: gạch chân ngay, rất nhiều bạn chọn nhầm từ đồng nghĩa.',
    ],
    example: {
      question: 'Bài viết: "Few students cycle to school nowadays." Ý nào đúng?',
      options: ['A lot of students cycle to school.', 'Not many students cycle to school.', 'Students cannot cycle.', 'Cycling to school is not allowed.'],
      answer: 1,
      why: 'Few nghĩa là rất ít, gần như không có. Not many students nói lại đúng ý đó.',
    },
  },
  {
    id: 'doc-hieu-dai',
    types: ['READING_10'],
    title: 'Đọc hiểu 10 câu',
    questions: 10,
    minutes: 15,
    ease: 0.7,
    goal: 'Bài dài và khó nhất đề, chiếm 2,5 điểm. Có thêm câu chèn câu vào đoạn, tóm tắt đoạn, suy luận và tóm tắt cả bài.',
    steps: [
      'Làm câu từ vựng, từ thay thế và chi tiết trước, để câu suy luận và tóm tắt cả bài sau cùng.',
      'Ghi hai, ba chữ bên lề cho mỗi đoạn: đoạn này nói về nguyên nhân, lợi ích hay lo ngại.',
      'Chèn câu vào đoạn: tìm từ nối và đại từ trong câu cần chèn, nó phải ăn khớp với câu ngay trước.',
      'Câu tóm tắt: loại đáp án chỉ nói một chi tiết, chọn đáp án bao được các ý chính.',
    ],
    traps: [
      'Câu suy luận vẫn phải có dẫn chứng. Không chỉ ra được dòng nào trong bài thì đừng chọn.',
      'Đáp án có only, always, never thường quá mạnh so với bài.',
      'Còn dưới 5 phút: làm hết câu từ vựng và chi tiết, câu còn lại khoanh một đáp án chứ đừng bỏ trống.',
    ],
    example: {
      question: 'Câu cần chèn: "This change, however, did not happen overnight." Câu ngay trước nó phải nói về điều gì?',
      options: ['Một sự thay đổi', 'Tên tác giả', 'Một câu hỏi mới', 'Kết luận của bài'],
      answer: 0,
      why: 'This change nhắc lại một thay đổi vừa được nói tới, nên câu ngay trước phải mô tả thay đổi đó.',
    },
  },
]

export const EXAM_MINUTES_SPARE = 50 - STRATEGIES.reduce((sum, item) => sum + item.minutes, 0)

export const getStrategy = (partType) => STRATEGIES.find((item) => item.types.includes(partType)) ?? null
