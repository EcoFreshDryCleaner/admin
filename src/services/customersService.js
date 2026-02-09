import { collection, query, orderBy, getDocs, doc, updateDoc } from 'firebase/firestore'
import { db } from '../firebase/config'

const usersRef = collection(db, 'users')

export const allCustomersQuery = query(usersRef, orderBy('createdAt', 'desc'))

export const getCustomers = async () => {
  try {
    const snapshot = await getDocs(allCustomersQuery)
    return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }))
  } catch (error) {
    console.error('Error fetching customers:', error)
    throw error
  }
}

export const updateCustomer = async (userId, data) => {
  try {
    const userRef = doc(db, 'users', userId)
    await updateDoc(userRef, { ...data, updatedAt: new Date() })
    return true
  } catch (error) {
    console.error('Error updating customer:', error)
    throw error
  }
}
