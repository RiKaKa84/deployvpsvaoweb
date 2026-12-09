import { io } from 'socket.io-client'

class SocketioService {
  // eslint-disable-next-line no-useless-constructor
  constructor () { }

  setupSocketConnection () {
    // URL socket lấy theo API_HOST lúc build (trước đây hard-code localhost → lỗi khi deploy)
    window.socket = io(process.env.API_HOST || 'http://localhost:8000', {
      auth: {
        token: window.localStorage.getItem('access_token')
      },
      transports: ['websocket'],
      autoConnect: true,
      upgrade: false,
      reconnection: true
    })
    console.log('connect socket')
  }

  disconnect (data) {
    console.log('Disconnect socket')
    if (window.socket) {
      window.socket.disconnect(data)
    }
  }
}

export default new SocketioService()
