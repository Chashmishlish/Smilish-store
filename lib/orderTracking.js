import { randomUUID } from 'node:crypto'

const PRIVATE_ORDER_ID_PATTERN = /^COD-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export const createPrivateOrderId = () => `COD-${randomUUID()}`

export const isPrivateOrderId = (orderId) => PRIVATE_ORDER_ID_PATTERN.test(String(orderId || ''))
