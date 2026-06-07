import { ref, onMounted } from 'vue'
import { products, STORAGE_KEY } from '../data/products.js'

export function useShelfLayout() {
  const shelves = ref([
    [null, null, null],
    [null, null, null],
    [null, null, null]
  ])

  const saveMessage = ref('')

  const availableProducts = ref([...products])

  const loadLayout = () => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) {
        const layout = JSON.parse(saved)
        if (Array.isArray(layout) && layout.length === 3) {
          for (let r = 0; r < 3; r++) {
            for (let c = 0; c < 3; c++) {
              const item = layout[r]?.[c]
              if (item && item.id) {
                const found = products.find(p => p.id === item.id)
                shelves.value[r][c] = found || null
              } else {
                shelves.value[r][c] = null
              }
            }
          }
          refreshAvailable()
        }
      }
    } catch (e) {
      console.error('加载排位方案失败:', e)
    }
  }

  const saveLayout = () => {
    try {
      const layout = shelves.value.map(row =>
        row.map(cell => (cell ? { id: cell.id } : null))
      )
      localStorage.setItem(STORAGE_KEY, JSON.stringify(layout))
      saveMessage.value = '方案已保存！'
      setTimeout(() => { saveMessage.value = '' }, 2000)
    } catch (e) {
      console.error('保存排位方案失败:', e)
      saveMessage.value = '保存失败'
      setTimeout(() => { saveMessage.value = '' }, 2000)
    }
  }

  const refreshAvailable = () => {
    const placedIds = new Set()
    shelves.value.forEach(row => {
      row.forEach(cell => {
        if (cell) placedIds.add(cell.id)
      })
    })
    availableProducts.value = products.filter(p => !placedIds.has(p.id))
  }

  const updateShelvesAndRefresh = (newShelves) => {
    shelves.value = newShelves
    refreshAvailable()
  }

  onMounted(() => {
    loadLayout()
  })

  return {
    shelves,
    availableProducts,
    saveMessage,
    loadLayout,
    saveLayout,
    refreshAvailable,
    updateShelvesAndRefresh
  }
}
