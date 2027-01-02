import photos from './photos.json'

// Bưu thiếp từng ga: hai câu tiếng Anh ngắn, chỉ dùng điều đã được công nhận rộng rãi. `sample`: ảnh minh họa, không chụp đúng nơi đó.
const CARDS = {
  'binh-thuan': ['Vịnh Mũi Né', 'Fishing boats fill the bay at Mui Ne every day. Not far from the beach, the wind never stops reshaping the red and white sand dunes.', 'Ngày nào thuyền đánh cá cũng đậu kín vịnh Mũi Né. Cách biển không xa, gió không ngừng nặn lại những đồi cát đỏ và trắng.'],
  'thap-cham': ['Vườn nho Phan Rang', 'Around Thap Cham the sun is strong and rain is rare, so farmers grow grapes. The station is named after the brick towers that the Cham people built here centuries ago.', 'Quanh Tháp Chàm nắng gắt và hiếm mưa, nên người ta trồng nho. Ga mang tên những ngôi tháp gạch người Chăm xây ở đây từ nhiều thế kỷ trước.'],
  'nha-trang': ['Vịnh Nha Trang', 'Nha Trang lies on a long, curved bay dotted with islands. Its warm, clear water makes it a good place to learn to dive.', 'Nha Trang nằm bên một vịnh dài, cong, rải rác nhiều đảo. Nước ấm và trong nên đây là nơi hợp để học lặn.'],
  'tuy-hoa': ['Gành Đá Đĩa', 'At Ganh Da Dia, thousands of stone columns stand side by side like piles of plates. They formed long ago, when hot lava cooled and cracked.', 'Ở Gành Đá Đĩa, hàng nghìn cột đá đứng sát nhau như những chồng đĩa. Chúng hình thành từ rất lâu, khi dung nham nóng nguội đi rồi nứt ra.'],
  'dieu-tri': ['Bến cá Quy Nhơn', 'Dieu Tri is the stop for Quy Nhon, a city that lives by the sea. Look for the round basket boats: fishermen use them to reach their larger boats.', 'Diêu Trì là ga để xuống Quy Nhơn, thành phố sống nhờ biển. Em để ý những chiếc thuyền thúng: ngư dân dùng chúng để ra thuyền lớn.'],
  'quang-ngai': ['Đảo Lý Sơn', 'Off the coast of Quang Ngai lies Ly Son, an island born from volcanoes. Today it is best known for its garlic.', 'Ngoài khơi Quảng Ngãi có Lý Sơn, hòn đảo sinh ra từ núi lửa. Ngày nay đảo nổi tiếng nhất nhờ tỏi.'],
  'da-nang': ['Cầu Rồng', 'The Dragon Bridge opened in 2013. On weekend evenings the dragon breathes real fire, and then water, over the Han River.', 'Cầu Rồng thông xe năm 2013. Tối cuối tuần, rồng phun lửa thật rồi phun nước trên sông Hàn.'],
  hue: ['Hoàng thành Huế', 'Hue was the capital of the Nguyen dynasty from 1802 to 1945. Its palaces and tombs became a World Heritage Site in 1993.', 'Huế là kinh đô triều Nguyễn từ năm 1802 đến 1945. Cung điện và lăng tẩm ở đây thành Di sản Thế giới năm 1993.'],
  'dong-hoi': ['Động Phong Nha', 'Boats carry visitors into Phong Nha Cave along an underground river. In the same national park is Son Doong, the largest known cave in the world.', 'Thuyền đưa khách vào động Phong Nha theo dòng sông ngầm. Cùng vườn quốc gia này có Sơn Đoòng, hang động lớn nhất thế giới từng được biết tới.'],
  vinh: ['Mùa sen xứ Nghệ', 'Not far from Vinh is Lang Sen, “Lotus Village”, where President Ho Chi Minh spent part of his childhood. Lotus flowers open there every summer.', 'Cách Vinh không xa là Làng Sen, nơi Chủ tịch Hồ Chí Minh sống một phần tuổi thơ. Hè nào sen ở đó cũng nở.', true],
  'ninh-binh': ['Tràng An', 'In Trang An, small boats slip through caves from one valley to the next. In 2014 UNESCO listed it for both its nature and its culture.', 'Ở Tràng An, những chiếc thuyền nhỏ luồn qua hang từ thung này sang thung khác. Năm 2014, UNESCO công nhận nơi đây vì cả thiên nhiên lẫn văn hóa.'],
  'ha-noi': ['Tháp Rùa', 'The Turtle Tower stands on a small island in Hoan Kiem Lake, “the Lake of the Returned Sword”. You have read your way across the country.', 'Tháp Rùa đứng trên một hòn đảo nhỏ giữa hồ Hoàn Kiếm. Em đã đọc một mạch dọc đất nước.'],
  'hai-phong': ['Nhà hát lớn', 'The opera house stands in the centre of Hai Phong, a port known as the city of red flamboyant trees. They flower in early summer, just as students take their final exams.', 'Nhà hát lớn nằm giữa trung tâm Hải Phòng, thành phố cảng được gọi là thành phố hoa phượng đỏ. Hoa nở đầu hè, đúng lúc học sinh vào mùa thi cuối cấp.'],
}

export const getPostcard = (id) => {
  if (!CARDS[id]) return null
  const [title, english, vietnamese, sample = false] = CARDS[id]
  return { title, english, vietnamese, sample, photo: photos.stops[id] }
}
export const getCover = (id) => photos.covers[id] ?? null
