<script setup>
import { ref, computed, onMounted } from 'vue'
import draggable from 'vuedraggable'
import { products, STORAGE_KEY } from './data/products.js'

const saveMessage = ref('')

const shelves = ref([
  [], [], [],
  [], [], [],
  [], [], []
])

const availableProducts = ref([...products])

const leftGroup = {
  name: 'shelf',
  pull: 'clone',
  put: false
}

const cellGroup = {
  name: 'shelf',
  pull: true,
  put: true
}

const cloneProduct = (item) => ({ ...item })

const isProductPlaced = (id) => {
  return shelves.value.some(cell => cell.some(p => p.id === id))
}

const refreshAvailable = () => {
  availableProducts.value = products.filter(p => !isProductPlaced(p.id))
}

const onMove = (evt) => {
  const to = evt.to
  if (to && to.classList.contains('cell-list')) {
    const toCellIdx = parseInt(to.dataset.cellIndex, 10)
    const fromCellIdx = evt.from.classList.contains('cell-list')
      ? parseInt(evt.from.dataset.cellIndex, 10)
      : -1

    if (fromCellIdx === toCellIdx) return true

    if (shelves.value[toCellIdx].length >= 1) {
      return false
    }
  }
  return true
}

const onCellChange = (cellIndex, evt) => {
  if (evt.added) {
    refreshAvailable()
  } else if (evt.removed) {
    refreshAvailable()
  }
}

const removeFromCell = (cellIndex) => {
  shelves.value[cellIndex] = []
  refreshAvailable()
}

const saveLayout = () => {
  try {
    const layout = shelves.value.map(cell =>
      cell.length > 0 ? { id: cell[0].id } : null
    )
    localStorage.setItem(STORAGE_KEY, JSON.stringify(layout))
    saveMessage.value = '方案已保存！'
    setTimeout(() => { saveMessage.value = '' }, 2000)
  } catch (e) {
    console.error('保存失败:', e)
  }
}

const loadLayout = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      const layout = JSON.parse(saved)
      if (Array.isArray(layout) && layout.length === 9) {
        layout.forEach((item, idx) => {
          if (item && item.id) {
            const found = products.find(p => p.id === item.id)
            shelves.value[idx] = found ? [found] : []
          } else {
            shelves.value[idx] = []
          }
        })
        refreshAvailable()
      }
    }
  } catch (e) {
    console.error('加载失败:', e)
  }
}

onMounted(() => {
  loadLayout()
})
</script>

<template>
  <div class="app-container">
    <header class="app-header">
      <h1>仓库货架排位面板</h1>
      <p class="subtitle">拖拽商品到货架格子上进行排位，格子间可互相交换位置</p>
    </header>

    <div class="main-content">
      <aside class="left-panel">
        <h2 class="panel-title">商品列表（共 {{ availableProducts.length }} 个）</h2>
        <div class="product-list-wrap">
          <draggable
            v-model="availableProducts"
            :group="leftGroup"
            item-key="id"
            :sort="false"
            :clone="cloneProduct"
            class="product-list"
            ghost-class="ghost"
            chosen-class="chosen"
            drag-class="drag"
          >
            <template #item="{ element }">
              <div class="product-card">
                <div class="product-thumb">{{ element.code }}</div>
                <div class="product-detail">
                  <div class="product-name">{{ element.name }}</div>
                  <div class="product-sku">{{ element.sku }}</div>
                </div>
              </div>
            </template>
          </draggable>
          <div v-if="availableProducts.length === 0" class="empty-left">
            所有商品已上架
          </div>
        </div>
        <div class="panel-tip">← 拖拽商品到右侧货架</div>
      </aside>

      <section class="right-panel">
        <h2 class="panel-title">货架布局 (3 × 3)</h2>
        <div class="shelf-grid">
          <div
            v-for="(cell, idx) in shelves"
            :key="'cell-' + idx"
            class="shelf-cell"
            :class="{ filled: cell.length > 0 }"
          >
            <div class="cell-coord">
              {{ Math.floor(idx / 3) + 1 }}排-{{ (idx % 3) + 1 }}列
            </div>
            <draggable
              v-model="shelves[idx]"
              :group="cellGroup"
              item-key="id"
              :move="onMove"
              class="cell-list"
              ghost-class="ghost"
              chosen-class="chosen"
              drag-class="drag"
              :data-cell-index="idx"
              @change="(e) => onCellChange(idx, e)"
            >
              <template #item="{ element }">
                <div class="product-card placed">
                  <div class="product-thumb placed-thumb">{{ element.code }}</div>
                  <div class="product-detail">
                    <div class="product-name">{{ element.name }}</div>
                    <div class="product-sku">{{ element.sku }}</div>
                  </div>
                  <button class="clear-btn" @click.stop="removeFromCell(idx)" title="移除">×</button>
                </div>
              </template>
            </draggable>
            <div v-if="cell.length === 0" class="cell-empty">空位</div>
          </div>
        </div>
      </section>
    </div>

    <footer class="app-footer">
      <span v-if="saveMessage" class="save-tip">{{ saveMessage }}</span>
      <button class="save-btn" @click="saveLayout">💾 保存排位方案</button>
    </footer>
  </div>
</template>

<style scoped>
.app-container {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  padding: 24px 32px;
  box-sizing: border-box;
  gap: 20px;
  background: linear-gradient(180deg, #f8fafc 0%, #eef2f7 100%);
}

.app-header {
  text-align: center;
}

.app-header h1 {
  margin: 0;
  font-size: 30px;
  font-weight: 700;
  color: #0f172a;
  letter-spacing: 0.5px;
}

.subtitle {
  margin: 8px 0 0;
  color: #64748b;
  font-size: 14px;
}

.main-content {
  flex: 1;
  display: flex;
  gap: 24px;
  min-height: 0;
}

.left-panel,
.right-panel {
  background: #ffffff;
  border-radius: 16px;
  padding: 20px 22px;
  box-shadow:
    0 1px 2px rgba(15, 23, 42, 0.04),
    0 8px 24px rgba(15, 23, 42, 0.06);
  display: flex;
  flex-direction: column;
}

.left-panel {
  width: 340px;
  flex-shrink: 0;
}

.right-panel {
  flex: 1;
  min-width: 0;
}

.panel-title {
  margin: 0 0 16px;
  font-size: 17px;
  font-weight: 600;
  color: #1e293b;
  padding-bottom: 14px;
  border-bottom: 1px solid #e2e8f0;
}

.product-list-wrap {
  flex: 1;
  overflow-y: auto;
  min-height: 0;
  padding-right: 4px;
}

.product-list-wrap::-webkit-scrollbar {
  width: 6px;
}
.product-list-wrap::-webkit-scrollbar-thumb {
  background: #cbd5e1;
  border-radius: 3px;
}

.product-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-height: 100%;
}

.product-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  background: linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%);
  border: 1px solid #bfdbfe;
  border-radius: 12px;
  cursor: grab;
  user-select: none;
  transition: all 0.2s ease;
  box-shadow: 0 1px 2px rgba(59, 130, 246, 0.08);
}

.product-card:hover {
  transform: translateY(-2px);
  box-shadow:
    0 4px 12px rgba(59, 130, 246, 0.18),
    0 1px 2px rgba(59, 130, 246, 0.08);
}

.product-card:active {
  cursor: grabbing;
}

.product-card.placed {
  background: linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%);
  border-color: #a7f3d0;
  width: 100%;
  box-sizing: border-box;
}

.product-thumb {
  width: 46px;
  height: 46px;
  border-radius: 10px;
  background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%);
  color: #fff;
  font-weight: 700;
  font-size: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  letter-spacing: 0.5px;
}

.placed-thumb {
  background: linear-gradient(135deg, #10b981 0%, #047857 100%);
}

.product-detail {
  flex: 1;
  min-width: 0;
}

.product-name {
  font-size: 14px;
  font-weight: 600;
  color: #0f172a;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.product-sku {
  font-size: 12px;
  color: #64748b;
  margin-top: 3px;
  font-family: 'SF Mono', 'Courier New', monospace;
}

.clear-btn {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: none;
  background: #fee2e2;
  color: #dc2626;
  font-size: 16px;
  line-height: 1;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: all 0.18s ease;
}

.clear-btn:hover {
  background: #dc2626;
  color: #fff;
  transform: scale(1.08);
}

.panel-tip {
  margin-top: 14px;
  padding-top: 14px;
  border-top: 1px dashed #e2e8f0;
  font-size: 12px;
  color: #94a3b8;
  text-align: center;
}

.empty-left {
  padding: 40px 0;
  text-align: center;
  color: #94a3b8;
  font-size: 13px;
}

.shelf-grid {
  flex: 1;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  grid-template-rows: repeat(3, 1fr);
  gap: 16px;
  min-height: 520px;
}

.shelf-cell {
  background: #f8fafc;
  border: 2px dashed #cbd5e1;
  border-radius: 14px;
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  transition: all 0.2s ease;
  min-height: 150px;
  position: relative;
}

.shelf-cell:hover {
  border-color: #94a3b8;
  background: #f1f5f9;
}

.shelf-cell.filled {
  border-style: solid;
  border-color: #6ee7b7;
  background: #ecfdf5;
}

.cell-coord {
  font-size: 11px;
  color: #94a3b8;
  margin-bottom: 6px;
  text-align: center;
  font-weight: 500;
  letter-spacing: 0.3px;
}

.cell-list {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.cell-empty {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #cbd5e1;
  font-size: 14px;
  font-weight: 500;
  pointer-events: none;
}

.ghost {
  opacity: 0.35;
  background: #c7d2fe !important;
  border-color: #818cf8 !important;
}

.chosen {
  box-shadow: 0 0 0 2px #3b82f6, 0 4px 14px rgba(59, 130, 246, 0.25);
}

.drag {
  transform: rotate(2deg) scale(1.02);
  opacity: 0.95;
  box-shadow: 0 12px 30px rgba(15, 23, 42, 0.2);
}

.app-footer {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 18px;
  padding: 8px 0 4px;
}

.save-tip {
  padding: 8px 18px;
  background: #d1fae5;
  color: #065f46;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  animation: fadeIn 0.25s ease;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(-4px); }
  to   { opacity: 1; transform: translateY(0); }
}

.save-btn {
  padding: 13px 40px;
  font-size: 15px;
  font-weight: 600;
  background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
  color: #fff;
  border: none;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.2s ease;
  box-shadow:
    0 2px 4px rgba(59, 130, 246, 0.2),
    0 8px 20px rgba(59, 130, 246, 0.25);
  letter-spacing: 0.5px;
}

.save-btn:hover {
  transform: translateY(-2px);
  box-shadow:
    0 4px 8px rgba(59, 130, 246, 0.25),
    0 14px 30px rgba(59, 130, 246, 0.32);
}

.save-btn:active {
  transform: translateY(0);
}
</style>
