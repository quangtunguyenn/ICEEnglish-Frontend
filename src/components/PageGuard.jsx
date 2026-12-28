import { Component } from 'react'
import { useLocation } from 'react-router-dom'

/** Lời nhắn thay cho màn hình trắng khi một trang hỏng hoặc tải không được. Dùng thẻ thường để không phụ thuộc phần đang hỏng. */
export function PageBroken() {
  return (
    <div className="shell py-16 text-center" role="alert">
      <h1 className="text-3xl font-extrabold text-ice-navy">Trang này chưa mở được</h1>
      <p className="mx-auto mt-3 max-w-md text-ice-muted">Có thể mạng vừa bị ngắt. Bạn kiểm tra mạng rồi tải lại trang nhé.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button className="btn btn-gold" onClick={() => window.location.reload()} type="button">Tải lại trang</button>
        <a className="btn btn-white" href="/">Về trang chủ</a>
      </div>
    </div>
  )
}

class Guard extends Component {
  state = { broken: false, path: this.props.path }

  static getDerivedStateFromError() {
    return { broken: true }
  }

  // Bấm sang trang khác thì bỏ lời báo lỗi của trang cũ.
  static getDerivedStateFromProps({ path }, state) {
    return path === state.path ? null : { broken: false, path }
  }

  render() {
    return this.state.broken ? <PageBroken /> : this.props.children
  }
}

export function PageGuard({ children }) {
  const { pathname } = useLocation()
  return <Guard path={pathname}>{children}</Guard>
}
