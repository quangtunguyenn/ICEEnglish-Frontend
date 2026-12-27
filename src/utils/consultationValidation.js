/** Chấp nhận cách gõ số quen thuộc: có dấu cách, dấu chấm, hoặc đầu +84. */
export function normalizePhone(value) {
  return String(value ?? '').replace(/[\s.\-()]/g, '').replace(/^(?:\+84|84(?=\d{9}$))/, '0')
}

export function validateConsultation(values, currentYear) {
  const studentFullname = String(values.get('studentName') ?? '').trim().replace(/\s+/gu, ' ')
  const birthYear = String(values.get('birthYear') ?? '').trim()
  const score = String(values.get('targetScore') ?? '').trim()
  const phoneNumberRequest = normalizePhone(values.get('phone'))

  if (
    studentFullname.length > 150 ||
    !/^[\p{L}\p{M}]+(?:[ '-][\p{L}\p{M}]+)*$/u.test(studentFullname) ||
    (studentFullname.match(/\p{L}/gu) ?? []).length < 2
  ) {
    return { field: 'studentName', error: 'Nhập họ tên từ 2 chữ cái trở lên, không có số hay ký hiệu.' }
  }
  if (!/^\d{10}$/.test(phoneNumberRequest)) {
    return { field: 'phone', error: 'Số điện thoại cần đủ 10 chữ số, ví dụ 0901 234 567.' }
  }
  if (score === '' || !Number.isFinite(Number(score)) || Number(score) < 0 || Number(score) > 10) {
    return { field: 'targetScore', error: 'Chọn mức điểm bạn muốn đạt.' }
  }
  if (!/^\d{4}$/.test(birthYear) || Number(birthYear) < 1 || Number(birthYear) > currentYear) {
    return { field: 'birthYear', error: `Vui lòng nhập năm sinh gồm 4 chữ số, không lớn hơn ${currentYear}.` }
  }

  return {
    payload: {
      studentFullname,
      bod: Number(birthYear),
      targetGrade: Number(score),
      phoneNumberRequest,
    },
  }
}
