import { getFunctions, httpsCallable } from 'firebase/functions'
import app from '../firebase/config'

const functions = getFunctions(app)

const dispatchLocationGroupNotification = httpsCallable(functions, 'dispatchLocationGroupNotification')

export const sendLocationGroupNotification = async ({ groupId, message, channel = 'both' }) => {
  const { data } = await dispatchLocationGroupNotification({ groupId, message, channel })
  return data
}
