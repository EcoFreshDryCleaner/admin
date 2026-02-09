<template>
  <div class="customers-container">
    <!-- Location Groups Section -->
    <div class="groups-section">
      <div class="groups-header">
        <h3 class="section-title">Location Groups</h3>
        <button class="create-group-btn" @click="showCreateGroupModal = true">
          <font-awesome-icon icon="fa-solid fa-plus" class="btn-icon" />
          Create Location Group
        </button>
      </div>
      <div class="groups-list">
        <div
          v-for="group in locationGroups"
          :key="group.id"
          class="group-chip-wrap"
        >
          <button
            :class="['group-chip', { active: selectedGroupId === group.id }]"
            @click="toggleGroupFilter(group.id)"
          >
            <span class="group-name">{{ group.name }}</span>
            <span class="group-count">{{ (group.memberIds || []).length }}</span>
            <button
              v-if="selectedGroupId === group.id"
              class="clear-filter"
              @click.stop="selectedGroupId = null"
              title="Show all customers"
            >
              ×
            </button>
          </button>
          <button
            v-if="(group.memberIds || []).length > 0"
            class="notify-chip-btn"
            @click.stop="openNotifyModal(group)"
            title="Send notification to group"
          >
            <font-awesome-icon icon="fa-solid fa-paper-plane" class="notify-icon" />
          </button>
        </div>
        <button
          v-if="selectedGroupId"
          class="group-chip group-chip-all"
          @click="selectedGroupId = null"
        >
          Show All
        </button>
      </div>
    </div>

    <!-- Customers Table -->
    <div class="customers-card">
      <div class="card-header">
        <h3 class="card-title">Customers</h3>
        <div class="search-box">
          <font-awesome-icon icon="fa-solid fa-search" class="search-icon" />
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Search by name, email, or phone..."
            class="search-input"
          />
        </div>
      </div>
      <div class="card-body">
        <div v-if="filteredCustomers.length === 0" class="empty-state">
          <p class="empty-text">
            {{ selectedGroupId ? 'No customers in this group' : 'No customers found' }}
          </p>
        </div>
        <div v-else class="customers-table">
          <div class="table-header">
            <div class="table-cell">Customer</div>
            <div class="table-cell">Contact</div>
            <div class="table-cell">Joined</div>
            <div class="table-cell">Location Groups</div>
            <div class="table-cell">Actions</div>
          </div>

          <div v-for="customer in filteredCustomers" :key="customer.id" class="table-row">
            <div class="table-cell customer-info">
              <div class="customer-name">{{ displayName(customer) }}</div>
              <div v-if="customer.uid" class="customer-uid">UID: {{ customer.uid.slice(0, 8) }}…</div>
            </div>
            <div class="table-cell contact-info">
              <div v-if="customer.email" class="contact-email">{{ customer.email }}</div>
              <div v-if="customer.phoneNumber" class="contact-phone">{{ customer.phoneNumber }}</div>
              <div v-if="!customer.email && !customer.phoneNumber" class="no-contact">—</div>
            </div>
            <div class="table-cell joined-date">
              {{ formatDate(customer.createdAt || customer.date_joined) }}
            </div>
            <div class="table-cell groups-cell">
              <span
                v-for="groupId in getCustomerGroupIds(customer.id)"
                :key="groupId"
                class="group-badge"
              >
                {{ getGroupName(groupId) }}
                <button
                  class="remove-badge"
                  @click="removeFromGroup(groupId, customer.id)"
                  title="Remove from group"
                >
                  ×
                </button>
              </span>
              <span v-if="getCustomerGroupIds(customer.id).length === 0" class="no-groups">—</span>
            </div>
            <div class="table-cell actions">
              <div class="dropdown-wrap">
                <button
                  class="add-to-group-btn"
                  :disabled="locationGroups.length === 0"
                  @click="openAddToGroupMenu(customer)"
                >
                  Add to Group
                  <font-awesome-icon icon="fa-solid fa-chevron-down" class="dropdown-icon" />
                </button>
                <div
                  v-if="addToGroupCustomer?.id === customer.id"
                  class="dropdown-menu"
                  @click.stop
                >
                  <button
                    v-for="group in groupsCustomerNotIn(customer.id)"
                    :key="group.id"
                    class="dropdown-item"
                    @click="addCustomerToGroup(group.id, customer.id)"
                  >
                    {{ group.name }}
                  </button>
                  <div v-if="groupsCustomerNotIn(customer.id).length === 0" class="dropdown-empty">
                    In all groups
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Create Location Group Modal -->
    <div v-if="showCreateGroupModal" class="modal-overlay" @click.self="closeCreateGroupModal">
      <div class="modal">
        <div class="modal-header">
          <h3 class="modal-title">Create Location Group</h3>
          <button class="modal-close" @click="closeCreateGroupModal">×</button>
        </div>
        <form class="modal-body" @submit.prevent="createGroup">
          <div class="form-group">
            <label for="groupName">Name *</label>
            <input
              id="groupName"
              v-model="newGroup.name"
              type="text"
              placeholder="e.g. Santa Clara County"
              required
              class="form-input"
            />
          </div>
          <div class="form-group">
            <label for="groupDesc">Description</label>
            <textarea
              id="groupDesc"
              v-model="newGroup.description"
              placeholder="Optional description"
              rows="2"
              class="form-input"
            />
          </div>
          <div v-if="createError" class="form-error">{{ createError }}</div>
          <div class="modal-actions">
            <button type="button" class="btn-secondary" @click="closeCreateGroupModal">
              Cancel
            </button>
            <button type="submit" class="btn-primary" :disabled="creating">
              {{ creating ? 'Creating…' : 'Create Group' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- Notify Location Group Modal -->
    <div v-if="showNotifyModal" class="modal-overlay" @click.self="closeNotifyModal">
      <div class="modal notify-modal">
        <div class="modal-header">
          <h3 class="modal-title">Notify {{ notifyGroup?.name }}</h3>
          <button class="modal-close" @click="closeNotifyModal">×</button>
        </div>
        <form class="modal-body" @submit.prevent="sendNotification">
          <div class="form-group">
            <label>Message</label>
            <textarea
              v-model="notifyMessage"
              rows="4"
              class="form-input"
              placeholder="Howdy neighbor! EcoFresh Dry Cleaner will be in your area tomorrow. If you have a pickup, schedule one in the app!"
            />
          </div>
          <p class="channel-info">
            <font-awesome-icon icon="fa-solid fa-bell" class="channel-icon" />
            Push notifications only (SMS temporarily disabled)
          </p>
          <p class="notify-hint">
            Sends to {{ (notifyGroup?.memberIds || []).length }} member(s) in this group.
          </p>
          <div v-if="notifyError" class="form-error">{{ notifyError }}</div>
          <div class="modal-actions">
            <button type="button" class="btn-secondary" @click="closeNotifyModal">
              Cancel
            </button>
            <button type="submit" class="btn-primary" :disabled="sending">
              {{ sending ? 'Sending…' : 'Send Notification' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- Click outside to close add-to-group dropdown -->
    <div
      v-if="addToGroupCustomer"
      class="dropdown-backdrop"
      @click="addToGroupCustomer = null"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useCollection } from 'vuefire'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import {
  allCustomersQuery,
} from '../services/customersService'
import {
  allLocationGroupsQuery,
  createLocationGroup,
  addCustomersToGroup,
  removeCustomerFromGroup,
} from '../services/locationGroupsService'
import { sendLocationGroupNotification } from '../services/notificationService'

const DEFAULT_NOTIFY_MESSAGE = 'Howdy neighbor! EcoFresh Dry Cleaner will be in your area tomorrow. If you have a pickup, schedule one in the app!'

const customers = useCollection(allCustomersQuery)
const locationGroups = useCollection(allLocationGroupsQuery)

const searchQuery = ref('')
const selectedGroupId = ref(null)
const showCreateGroupModal = ref(false)
const addToGroupCustomer = ref(null)
const creating = ref(false)
const createError = ref('')

const showNotifyModal = ref(false)
const notifyGroup = ref(null)
const notifyMessage = ref(DEFAULT_NOTIFY_MESSAGE)
const notifyChannel = ref('push')
const sending = ref(false)
const notifyError = ref('')

const newGroup = ref({
  name: '',
  description: '',
})

const displayName = (customer) => {
  return customer.name || customer.email?.split('@')[0] || customer.phoneNumber || 'Unknown'
}

const formatDate = (ts) => {
  if (!ts) return '—'
  const d = ts?.toDate ? ts.toDate() : new Date(ts)
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
}

const getGroupName = (groupId) => {
  const g = (locationGroups.value || []).find((x) => x.id === groupId)
  return g?.name || groupId
}

const getCustomerGroupIds = (customerId) => {
  const groups = locationGroups.value || []
  return groups
    .filter((g) => (g.memberIds || []).includes(customerId))
    .map((g) => g.id)
}

const groupsCustomerNotIn = (customerId) => {
  const groups = locationGroups.value || []
  return groups.filter((g) => !(g.memberIds || []).includes(customerId))
}

const toggleGroupFilter = (groupId) => {
  selectedGroupId.value = selectedGroupId.value === groupId ? null : groupId
}

const filteredCustomers = computed(() => {
  const list = customers.value || []
  let filtered = list

  if (selectedGroupId.value) {
    const group = (locationGroups.value || []).find((g) => g.id === selectedGroupId.value)
    const ids = group?.memberIds || []
    filtered = filtered.filter((c) => ids.includes(c.id))
  }

  const q = (searchQuery.value || '').trim().toLowerCase()
  if (q) {
    filtered = filtered.filter((c) => {
      const name = displayName(c).toLowerCase()
      const email = (c.email || '').toLowerCase()
      const phone = (c.phoneNumber || '').replace(/\D/g, '')
      const qNorm = q.replace(/\D/g, '')
      return name.includes(q) || email.includes(q) || phone.includes(qNorm)
    })
  }

  return filtered.sort((a, b) => {
    const da = a.createdAt?.toDate?.() || a.date_joined?.toDate?.() || new Date(0)
    const dbVal = b.createdAt?.toDate?.() || b.date_joined?.toDate?.() || new Date(0)
    return dbVal - da
  })
})

const openAddToGroupMenu = (customer) => {
  addToGroupCustomer.value = addToGroupCustomer.value?.id === customer.id ? null : customer
}

const addCustomerToGroup = async (groupId, customerId) => {
  try {
    await addCustomersToGroup(groupId, customerId)
    addToGroupCustomer.value = null
  } catch (err) {
    console.error(err)
    alert('Failed to add customer to group')
  }
}

const removeFromGroup = async (groupId, customerId) => {
  try {
    await removeCustomerFromGroup(groupId, customerId)
  } catch (err) {
    console.error(err)
    alert('Failed to remove customer from group')
  }
}

const createGroup = async () => {
  const name = (newGroup.value.name || '').trim()
  if (!name) {
    createError.value = 'Name is required'
    return
  }
  creating.value = true
  createError.value = ''
  try {
    await createLocationGroup({ name: name, description: newGroup.value.description || '' })
    closeCreateGroupModal()
  } catch (err) {
    console.error(err)
    createError.value = err.message || 'Failed to create group'
  } finally {
    creating.value = false
  }
}

const closeCreateGroupModal = () => {
  showCreateGroupModal.value = false
  newGroup.value = { name: '', description: '' }
  createError.value = ''
}

const openNotifyModal = (group) => {
  notifyGroup.value = group
  notifyMessage.value = DEFAULT_NOTIFY_MESSAGE
  notifyChannel.value = 'push'
  notifyError.value = ''
  showNotifyModal.value = true
}

const closeNotifyModal = () => {
  showNotifyModal.value = false
  notifyGroup.value = null
  notifyError.value = ''
}

const sendNotification = async () => {
  const msg = (notifyMessage.value || '').trim()
  if (!msg) {
    notifyError.value = 'Message is required'
    return
  }
  if (!notifyGroup.value) return
  sending.value = true
  notifyError.value = ''
  try {
    const result = await sendLocationGroupNotification({
      groupId: notifyGroup.value.id,
      message: msg,
      channel: notifyChannel.value,
    })
    const parts = []
    if (result.smsSent > 0) parts.push(`${result.smsSent} SMS sent`)
    if (result.smsFailed > 0) parts.push(`${result.smsFailed} SMS failed`)
    if (result.pushSent > 0) parts.push(`${result.pushSent} push sent`)
    if (result.pushFailed > 0) parts.push(`${result.pushFailed} push failed`)
    alert(`Done. ${parts.join(', ')}.`)
    closeNotifyModal()
  } catch (err) {
    console.error(err)
    notifyError.value = err.message || 'Failed to send notification'
  } finally {
    sending.value = false
  }
}

const onKey = (e) => {
  if (e.key === 'Escape') {
    addToGroupCustomer.value = null
    if (showNotifyModal.value) closeNotifyModal()
  }
}
onMounted(() => window.addEventListener('keydown', onKey))
onUnmounted(() => window.removeEventListener('keydown', onKey))
</script>

<style scoped>
.customers-container {
  padding: 2rem;
  max-width: 1400px;
  margin: 0 auto;
  margin-top: 1rem;
}

.groups-section {
  background: white;
  border-radius: 12px;
  padding: 1.5rem;
  margin-bottom: 2rem;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
}

.groups-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
}

.section-title {
  font-size: 1.125rem;
  font-weight: 600;
  color: #1f2937;
  margin: 0;
}

.create-group-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 1rem;
  background: #10b981;
  color: white;
  border: none;
  border-radius: 8px;
  font-weight: 600;
  font-size: 0.875rem;
  cursor: pointer;
  transition: all 0.2s ease;
}

.create-group-btn:hover {
  background: #059669;
}

.btn-icon {
  font-size: 0.875rem;
}

.groups-list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.group-chip-wrap {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
}

.notify-chip-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  background: #f0fdf4;
  border: 1px solid #86efac;
  border-radius: 8px;
  color: #15803d;
  cursor: pointer;
  transition: all 0.2s ease;
}

.notify-chip-btn:hover {
  background: #dcfce7;
  border-color: #22c55e;
}

.notify-icon {
  font-size: 0.75rem;
}

.group-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.375rem 0.875rem;
  background: #f3f4f6;
  border: 1px solid #e5e7eb;
  border-radius: 9999px;
  font-size: 0.875rem;
  font-weight: 500;
  color: #374151;
  cursor: pointer;
  transition: all 0.2s ease;
}

.group-chip:hover {
  background: #e5e7eb;
}

.group-chip.active {
  background: #3b82f6;
  border-color: #3b82f6;
  color: white;
}

.group-count {
  background: rgba(0, 0, 0, 0.1);
  padding: 0.125rem 0.5rem;
  border-radius: 9999px;
  font-size: 0.75rem;
}

.group-chip.active .group-count {
  background: rgba(255, 255, 255, 0.3);
}

.clear-filter {
  margin-left: 0.25rem;
  padding: 0 0.25rem;
  background: none;
  border: none;
  color: inherit;
  font-size: 1.25rem;
  line-height: 1;
  cursor: pointer;
  opacity: 0.8;
}

.clear-filter:hover {
  opacity: 1;
}

.group-chip-all {
  background: #dbeafe;
  border-color: #93c5fd;
  color: #1e40af;
}

.customers-card {
  background: white;
  border-radius: 12px;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
  overflow: hidden;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1.5rem;
  background: #f9fafb;
  border-bottom: 1px solid #e5e7eb;
}

.card-title {
  font-size: 1.25rem;
  font-weight: 600;
  color: #1f2937;
  margin: 0;
}

.search-box {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 1rem;
  background: white;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  min-width: 280px;
}

.search-icon {
  color: #9ca3af;
  font-size: 0.875rem;
}

.search-input {
  flex: 1;
  border: none;
  outline: none;
  font-size: 0.875rem;
}

.card-body {
  padding: 0;
}

.empty-state {
  padding: 3rem;
  text-align: center;
}

.empty-text {
  color: #6b7280;
  font-size: 1rem;
}

.customers-table {
  width: 100%;
}

.table-header {
  display: grid;
  grid-template-columns: 1.5fr 1.5fr 1fr 2fr 1.2fr;
  gap: 1rem;
  padding: 1rem 1.5rem;
  background: #f9fafb;
  font-weight: 600;
  color: #374151;
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  border-bottom: 2px solid #e5e7eb;
}

.table-row {
  display: grid;
  grid-template-columns: 1.5fr 1.5fr 1fr 2fr 1.2fr;
  gap: 1rem;
  padding: 1rem 1.5rem;
  border-bottom: 1px solid #f3f4f6;
  align-items: center;
  transition: background-color 0.15s ease;
}

.table-row:hover {
  background: #f9fafb;
}

.table-cell {
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.customer-name {
  font-weight: 600;
  color: #1f2937;
  font-size: 0.9375rem;
}

.customer-uid {
  font-size: 0.75rem;
  color: #9ca3af;
  font-family: monospace;
}

.contact-email,
.contact-phone {
  font-size: 0.875rem;
  color: #374151;
}

.no-contact {
  color: #9ca3af;
}

.joined-date {
  font-size: 0.875rem;
  color: #6b7280;
}

.groups-cell {
  flex-direction: row;
  flex-wrap: wrap;
  gap: 0.375rem;
}

.group-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.25rem 0.5rem;
  background: #e0e7ff;
  color: #3730a3;
  border-radius: 6px;
  font-size: 0.75rem;
  font-weight: 500;
}

.remove-badge {
  padding: 0 0.125rem;
  background: none;
  border: none;
  color: inherit;
  font-size: 1rem;
  line-height: 1;
  cursor: pointer;
  opacity: 0.7;
}

.remove-badge:hover {
  opacity: 1;
}

.no-groups {
  color: #9ca3af;
  font-size: 0.875rem;
}

.actions {
  position: relative;
}

.dropdown-wrap {
  position: relative;
}

.add-to-group-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  padding: 0.375rem 0.75rem;
  background: #dbeafe;
  color: #1e40af;
  border: 1px solid #93c5fd;
  border-radius: 6px;
  font-size: 0.8125rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
}

.add-to-group-btn:hover:not(:disabled) {
  background: #bfdbfe;
}

.add-to-group-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.dropdown-icon {
  font-size: 0.625rem;
}

.dropdown-menu {
  position: absolute;
  top: 100%;
  left: 0;
  margin-top: 0.25rem;
  min-width: 180px;
  background: white;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  z-index: 10;
  overflow: hidden;
}

.dropdown-item {
  display: block;
  width: 100%;
  padding: 0.5rem 1rem;
  text-align: left;
  border: none;
  background: none;
  font-size: 0.875rem;
  color: #374151;
  cursor: pointer;
}

.dropdown-item:hover {
  background: #f3f4f6;
}

.dropdown-empty {
  padding: 0.75rem 1rem;
  font-size: 0.875rem;
  color: #9ca3af;
}

.dropdown-backdrop {
  position: fixed;
  inset: 0;
  z-index: 5;
}

/* Modal */
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
  padding: 1rem;
}

.modal {
  background: white;
  border-radius: 12px;
  width: 100%;
  max-width: 420px;
  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1);
}

.notify-modal {
  max-width: 480px;
}

.channel-info {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.875rem;
  color: #6b7280;
  margin: 0 0 1rem 0;
}

.channel-icon {
  color: #9ca3af;
}

.notify-hint {
  font-size: 0.875rem;
  color: #6b7280;
  margin: -0.5rem 0 1rem 0;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1.25rem 1.5rem;
  border-bottom: 1px solid #e5e7eb;
}

.modal-title {
  font-size: 1.25rem;
  font-weight: 600;
  color: #1f2937;
  margin: 0;
}

.modal-close {
  padding: 0.25rem;
  background: none;
  border: none;
  font-size: 1.5rem;
  color: #6b7280;
  cursor: pointer;
  line-height: 1;
}

.modal-close:hover {
  color: #374151;
}

.modal-body {
  padding: 1.5rem;
}

.form-group {
  margin-bottom: 1rem;
}

.form-group label {
  display: block;
  font-size: 0.875rem;
  font-weight: 500;
  color: #374151;
  margin-bottom: 0.375rem;
}

.form-input {
  width: 100%;
  padding: 0.5rem 0.75rem;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  font-size: 0.875rem;
}

.form-input:focus {
  outline: none;
  border-color: #3b82f6;
  box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.2);
}

.form-error {
  font-size: 0.875rem;
  color: #dc2626;
  margin-bottom: 1rem;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  margin-top: 1.5rem;
}

.btn-primary {
  padding: 0.5rem 1rem;
  background: #3b82f6;
  color: white;
  border: none;
  border-radius: 8px;
  font-weight: 600;
  font-size: 0.875rem;
  cursor: pointer;
}

.btn-primary:hover:not(:disabled) {
  background: #2563eb;
}

.btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-secondary {
  padding: 0.5rem 1rem;
  background: #f3f4f6;
  color: #374151;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  font-weight: 500;
  font-size: 0.875rem;
  cursor: pointer;
}

.btn-secondary:hover {
  background: #e5e7eb;
}

@media (max-width: 1024px) {
  .table-header,
  .table-row {
    grid-template-columns: 1.2fr 1.2fr 0.9fr 1.5fr 1fr;
    gap: 0.75rem;
    padding: 0.75rem 1rem;
  }
}

@media (max-width: 768px) {
  .customers-container {
    padding: 1rem;
  }

  .groups-header {
    flex-direction: column;
    align-items: stretch;
    gap: 1rem;
  }

  .search-box {
    min-width: 0;
  }

  .table-header,
  .table-row {
    display: block;
    padding: 1rem;
  }

  .table-cell {
    margin-bottom: 0.5rem;
  }

  .table-cell::before {
    content: attr(data-label);
    font-weight: 600;
    font-size: 0.7rem;
    text-transform: uppercase;
    color: #6b7280;
    display: block;
    margin-bottom: 0.25rem;
  }
}
</style>
