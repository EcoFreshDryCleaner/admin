import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  query,
  orderBy,
  arrayUnion,
  arrayRemove,
} from 'firebase/firestore'
import { db } from '../firebase/config'

const locationGroupsRef = collection(db, 'locationGroups')

export const allLocationGroupsQuery = query(locationGroupsRef, orderBy('name'))

export const getLocationGroups = async () => {
  try {
    const snapshot = await getDocs(allLocationGroupsQuery)
    return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }))
  } catch (error) {
    console.error('Error fetching location groups:', error)
    throw error
  }
}

export const createLocationGroup = async ({ name, description = '' }) => {
  try {
    const docRef = await addDoc(locationGroupsRef, {
      name: name.trim(),
      description: description.trim(),
      memberIds: [],
      createdAt: new Date(),
    })
    return docRef.id
  } catch (error) {
    console.error('Error creating location group:', error)
    throw error
  }
}

export const updateLocationGroup = async (groupId, { name, description }) => {
  try {
    const groupRef = doc(db, 'locationGroups', groupId)
    const updates = {}
    if (name !== undefined) updates.name = name.trim()
    if (description !== undefined) updates.description = description.trim()
    if (Object.keys(updates).length) {
      updates.updatedAt = new Date()
      await updateDoc(groupRef, updates)
    }
    return true
  } catch (error) {
    console.error('Error updating location group:', error)
    throw error
  }
}

export const deleteLocationGroup = async (groupId) => {
  try {
    const groupRef = doc(db, 'locationGroups', groupId)
    await deleteDoc(groupRef)
    return true
  } catch (error) {
    console.error('Error deleting location group:', error)
    throw error
  }
}

export const addCustomersToGroup = async (groupId, customerIds) => {
  try {
    const groupRef = doc(db, 'locationGroups', groupId)
    const ids = Array.isArray(customerIds) ? customerIds : [customerIds]
    await updateDoc(groupRef, {
      memberIds: arrayUnion(...ids),
      updatedAt: new Date(),
    })
    return true
  } catch (error) {
    console.error('Error adding customers to group:', error)
    throw error
  }
}

export const removeCustomerFromGroup = async (groupId, customerId) => {
  try {
    const groupRef = doc(db, 'locationGroups', groupId)
    await updateDoc(groupRef, {
      memberIds: arrayRemove(customerId),
      updatedAt: new Date(),
    })
    return true
  } catch (error) {
    console.error('Error removing customer from group:', error)
    throw error
  }
}
