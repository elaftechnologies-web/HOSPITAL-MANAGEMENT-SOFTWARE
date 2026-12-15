/**
 * WebSocket client for OPD queue real-time updates.
 * Connects to the current host at /ws/opd/queue/{deptId}/?token=JWT
 */

class OPDQueueWebSocket {
  constructor() {
    this.socket = null
    this.listeners = new Map()
    this.reconnectAttempts = 0
    this.maxReconnectAttempts = 5
    this.reconnectDelay = 2000
  }

  connect(deptId, token, onUpdate) {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const url = `${protocol}//${window.location.host}/ws/opd/queue/${deptId}/?token=${encodeURIComponent(token)}`

    this.socket = new WebSocket(url)

    this.socket.onopen = () => {
      console.log(`[OPD Queue WS] Connected to dept ${deptId}`)
      this.reconnectAttempts = 0
    }

    this.socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)
        if (onUpdate) onUpdate(data)
      } catch (e) {
        console.error('[OPD Queue WS] Parse error:', e)
      }
    }

    this.socket.onerror = (error) => {
      console.error('[OPD Queue WS] Error:', error)
    }

    this.socket.onclose = (event) => {
      console.log('[OPD Queue WS] Disconnected:', event.code)
      if (this.reconnectAttempts < this.maxReconnectAttempts) {
        setTimeout(() => {
          this.reconnectAttempts++
          this.connect(deptId, token, onUpdate)
        }, this.reconnectDelay * this.reconnectAttempts)
      }
    }

    return this
  }

  disconnect() {
    if (this.socket) {
      this.socket.onclose = null
      this.socket.close()
      this.socket = null
    }
  }

  ping() {
    if (this.socket?.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify({ type: 'ping' }))
    }
  }
}

export default new OPDQueueWebSocket()
