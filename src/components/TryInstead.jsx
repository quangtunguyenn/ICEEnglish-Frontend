import { Button } from './ui'

/** Lối đi tiếp cho khách khi một mục chưa có nội dung, để không ai gặp trang cụt. */
export function TryInstead() {
  return (
    <>
      <Button to="/#thu-suc">Thử sức 5 câu</Button>
      <Button to="/#tu-van" variant="white">Nhận tư vấn</Button>
    </>
  )
}
