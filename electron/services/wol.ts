import dgram from 'dgram'

export function wake(
  mac: string,
  options?: { address?: string; port?: number; localAddress?: string },
) {
  return new Promise<void>((resolve, reject) => {
    const { address = '255.255.255.255', port = 9, localAddress } = options || {}

    // Clean MAC address
    const macHex = mac.replace(/[^0-9a-fA-F]/g, '')
    if (macHex.length !== 12) {
      return reject(new Error(`Invalid MAC address: ${mac}`))
    }

    // Create Magic Packet
    // Header: 6 bytes of FF
    const header = Buffer.alloc(6, 0xff)
    // Payload: 16 repetitions of MAC
    const macBuffer = Buffer.from(macHex, 'hex')
    const payload = Buffer.alloc(16 * 6)
    for (let i = 0; i < 16; i++) {
      macBuffer.copy(payload, i * 6)
    }

    const magicPacket = Buffer.concat([header, payload])

    const socket = dgram.createSocket('udp4')

    socket.on('error', (err) => {
      socket.close()
      reject(err)
    })

    const doSend = () => {
      socket.setBroadcast(true)
      socket.send(magicPacket, 0, magicPacket.length, port, address, (err) => {
        socket.close()
        if (err) reject(err)
        else resolve()
      })
    }

    if (localAddress) {
      socket.bind(0, localAddress, doSend)
    } else {
      socket.bind(doSend)
    }
  })
}
