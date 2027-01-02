# Kho bài đọc hiểu

40 bài theo 10 unit của *Tiếng Anh 12 Global Success* (bộ Kết nối tri thức với cuộc sống, bộ sách dùng chung cả nước từ năm học 2026–2027). Mỗi unit có ba bài:

| Mức | Số câu | Dùng để |
|---|---|---|
| A (Dễ) | 5 | làm quen chủ đề |
| B (Vừa) | 8 | đúng thứ tự kiểu câu của bài 8 câu trong đề thi 2026 |
| C (Khó) | 10 | đúng thứ tự kiểu câu của bài 10 câu trong đề thi 2026 |

Thêm mười bài mức D (Như đề thật), mỗi unit một bài: năm bài 8 câu và năm bài 10 câu. Trang kết quả tự mời làm bài còn lại trong cặp rồi cộng lại trên 18 câu. Cứ một bài 8 câu với một bài 10 câu là đúng phần đọc hiểu của một đề, nên thêm thì thêm theo cặp. Bài mức D dài khoảng 300 hoặc 350 từ và có độ khó Flesch-Kincaid từ 12 đến 13,5 (hai bài trong đề 2026 là 12,6 và 13,0), trong khi ba mức kia nhẹ hơn.

Bản thảo nằm trong `unit-XX.txt`. Sửa xong chạy `node scripts/reading-bank.mjs`: script kiểm tra từng bài, dừng lại khi có lỗi, rồi sinh ra `src/content/reading/bai/*.json` và `catalog.js`. Đừng sửa tay các tệp sinh ra.

## Trước khi thêm một bài

1. Chủ đề phải thuộc đúng unit, nhưng không lặp lại bài đọc có sẵn trong sách.
2. Tìm ít nhất một nguồn tin được (bài nghiên cứu, bảo tàng, báo lớn). Chỉ viết điều nguồn nói. Chuyện còn tranh cãi thì ghi là còn tranh cãi.
3. Tự viết lại bằng lời của mình, dùng từ vựng mức B1. Không chép nguyên văn.
4. Đáp án đúng phải chỉ được vào một câu trong bài. Ba đáp án sai, mỗi cái mang tên một kiểu bẫy và một câu giải thích.
5. Nhờ một người chưa đọc đáp án làm thử. Câu nào làm khác đáp án thì sửa câu hỏi, không cãi người làm.

## Cách viết bản thảo

```
=== id-khong-dau | số unit | A, B, C hoặc D | English Title
sum| Một câu tiếng Việt giới thiệu bài
hook| Câu đố trước khi đọc? | lựa chọn | *lựa chọn đúng | lựa chọn | Lời đáp hiện sau khi đọc xong
src| Tên nguồn ; https://... || Nguồn khác ; https://...

P| *Ý đúng của đoạn | Ý sai của đoạn
English sentence. || Bản dịch.
Sentence with an {underlined} word. || Bản dịch.

Q| kiểu câu | Câu hỏi | vài chữ trong câu chứng minh & vài chữ của câu thứ hai | prove
* Đáp án đúng :: vì sao đúng
- Đáp án sai :: kiểu bẫy | vì sao sai

G| Điểm ngữ pháp của unit | vài chữ trong câu ví dụ | Ghi chú ngắn
```

- Vài chữ chứng minh mà trùng ở nhiều đoạn thì ghi rõ đoạn: `p2:vài chữ`.
- `{...}` là từ gạch chân như đề thật, `[I] [II] [III] [IV]` là bốn vị trí chèn câu.
- `prove` đánh dấu câu mà học sinh phải chỉ ra câu chứng minh. Mỗi bài một câu.
- Kiểu câu: `y-chinh`, `chi-tiet`, `suy-luan`, `dong-nghia`, `trai-nghia`, `quy-chieu`, `khong-nhac-den`, `vi-tri`, `tom-tat`, `muc-dich`, `dien-dat-lai`.
- Kiểu bẫy: `chep`, `nguoc`, `qua`, `them`, `lac`, `hep`, `nghia`, `gan` (giải thích trong `src/study/reading.js`). Phần “Gỡ bẫy” chọn câu theo đúng các mã này, gắn nhầm mã là em luyện nhầm bẫy.

`nghia-khac.json` giữ nghĩa của từ đúng theo câu trong bài, khi kho từ vựng chỉ có nghĩa khác. Để trống nghĩa của một cụm nghĩa là "đừng gợi ý cụm này ở bài đó".

## Ảnh

Ảnh bìa và ảnh ga lấy từ Wikimedia Commons, chỉ dùng ảnh phạm vi công cộng, CC0, CC BY hoặc CC BY-SA. Tên tác giả và giấy phép nằm trong `src/content/reading/photos.json` và hiện ngay trên trang. Mỗi bài cần ba tệp trong `public/bai-doc/`: `id.webp` (960 px), `id-480.webp`, và `id.jpg` (1200×630, ảnh khi chia sẻ).
