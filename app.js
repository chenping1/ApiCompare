// 状态管理
let state = {
    plans: [],
    filteredPlans: [],
    recommendations: {},
    filters: {
        vendors: [],
        priceMin: null,
        priceMax: null,
        region: 'all'
    },
    sort: {
        column: null,
        direction: 'asc'
    }
};

// 初始化应用
document.addEventListener('DOMContentLoaded', () => {
    initApp();
});

function initApp() {
    loadConfig();
    renderFilters();
    applyFilters();
    setupEventListeners();
}

// 加载配置
function loadConfig() {
    if (typeof CONFIG === 'undefined') {
        console.error('CONFIG not loaded');
        return;
    }
    state.plans = CONFIG.plans || [];
    state.filteredPlans = [...state.plans];
    
    // 加载推荐信息到map
    if (CONFIG.recommendations) {
        CONFIG.recommendations.forEach(r => {
            state.recommendations[r.name] = {
                rating: r.rating,
                reasons: r.reasons
            };
        });
    }
}

// 获取平台的推荐信息
function getRecommendation(vendor) {
    const cleanVendor = vendor.replace(/\s*\((USD|CNY)\)/, '');
    return state.recommendations[cleanVendor] || null;
}

// 渲染筛选选项
function renderFilters() {
    if (!state.plans || state.plans.length === 0) return;
    
    const vendors = [...new Set(state.plans.map(p => p.vendor))];
    renderCheckboxFilter('vendorCheckboxes', vendors, 'vendors');
}

// 渲染复选框筛选
function renderCheckboxFilter(containerId, items, filterKey) {
    const container = document.getElementById(containerId);
    if (!container) return;
    
    container.innerHTML = items.map(item => `
        <div class="checkbox-item">
            <input type="checkbox" 
                   id="${filterKey}-${item}" 
                   value="${item}" 
                   onchange="updateFilter('${filterKey}', '${item}', this.checked)">
            <label for="${filterKey}-${item}">${item.replace(/\s*\((USD|CNY)\)/, '')}</label>
        </div>
    `).join('');
}

// 更新筛选
function updateFilter(filterKey, value, checked) {
    if (checked) {
        if (!state.filters[filterKey].includes(value)) {
            state.filters[filterKey].push(value);
        }
    } else {
        state.filters[filterKey] = state.filters[filterKey].filter(v => v !== value);
    }
}

// 应用筛选
function applyFilters() {
    if (!state.plans || state.plans.length === 0) {
        renderTable();
        return;
    }
    
    let filtered = [...state.plans];
    
    // 国内/国外筛选
    if (state.filters.region !== 'all') {
        filtered = filtered.filter(p => {
            if (state.filters.region === 'domestic') {
                return p.vendor.includes('(CNY)');
            } else if (state.filters.region === 'foreign') {
                return p.vendor.includes('(USD)');
            }
            return true;
        });
    }
    
    // 平台筛选
    if (state.filters.vendors.length > 0) {
        filtered = filtered.filter(p => state.filters.vendors.includes(p.vendor));
    }
    
    // 价格筛选
    const priceMin = state.filters.priceMin;
    const priceMax = state.filters.priceMax;
    
    if (priceMin !== null || priceMax !== null) {
        filtered = filtered.filter(p => {
            const price = p.monthly || 0;
            if (priceMin !== null && price < priceMin) return false;
            if (priceMax !== null && price > priceMax) return false;
            return true;
        });
    }
    
    // 排序
    if (state.sort.column) {
        filtered.sort((a, b) => {
            let aVal = a[state.sort.column];
            let bVal = b[state.sort.column];
            
            if (aVal === null || aVal === undefined) aVal = 0;
            if (bVal === null || bVal === undefined) bVal = 0;
            
            if (typeof aVal === 'string') {
                return state.sort.direction === 'asc' ? 
                    aVal.localeCompare(bVal) : 
                    bVal.localeCompare(aVal);
            }
            return state.sort.direction === 'asc' ? aVal - bVal : bVal - aVal;
        });
    }
    
    state.filteredPlans = filtered;
    renderTable();
}

// 渲染表格
function renderTable() {
    const tbody = document.getElementById('plansTableBody');
    const emptyState = document.getElementById('emptyState');
    const displayCountEl = document.getElementById('displayCount');
    const totalCountEl = document.getElementById('totalCount');
    
    // 更新计数
    if (displayCountEl) displayCountEl.textContent = state.filteredPlans.length;
    if (totalCountEl) totalCountEl.textContent = state.plans.length;
    
    if (!tbody) return;
    
    // 空状态处理
    if (state.filteredPlans.length === 0) {
        tbody.innerHTML = '';
        if (emptyState) emptyState.style.display = 'block';
        return;
    }
    
    if (emptyState) emptyState.style.display = 'none';
    
    // 渲染表格内容
    tbody.innerHTML = state.filteredPlans.map(plan => `
        <tr>
            <td class="sticky-col">
                <span class="vendor-name">${plan.vendor.replace(/\s*\((USD|CNY)\)/, '')}</span>
            </td>
            <td class="sticky-col-2">
                <span class="plan-name">${plan.plan}</span>
            </td>
            <td>${formatPrice(plan.monthly, plan.vendor)}</td>
            <td>${formatPrice(plan.quarterly, plan.vendor)}</td>
            <td>${formatPrice(plan.yearly, plan.vendor)}</td>
            <td>${formatRequests(plan.monthlyRequests)}</td>
            <td>${formatToken(plan.tokenLimit)}</td>
            <td>
                <div class="model-tags">
                    ${plan.models.slice(0, 3).map(m => `
                        <span class="model-tag">${m}</span>
                    `).join('')}
                </div>
            </td>
            <td>
                <a href="${plan.purchaseLink}" target="_blank" class="action-btn">
                    直达链接
                </a>
            </td>
            <td class="notes-col">
                ${formatNoteWithRecommendation(plan)}
            </td>
        </tr>
    `).join('');
}

// 格式化备注+推荐信息
function formatNoteWithRecommendation(plan) {
    const recommendation = getRecommendation(plan.vendor);
    let content = '<div class="note-content">';
    
    // 显示评分（如果有）
    if (recommendation && recommendation.rating) {
        const fullStars = Math.floor(recommendation.rating);
        const hasHalfStar = recommendation.rating % 1 !== 0;
        content += `<span class="rating">${'★'.repeat(fullStars)}${hasHalfStar ? '☆' : ''}</span>`;
    }
    
    // 显示推荐理由（如果有）
    if (recommendation && recommendation.reasons && recommendation.reasons.length > 0) {
        content += '<div class="reasons-group">';
        recommendation.reasons.slice(0, 2).forEach(reason => {
            content += `<span class="reason">${reason.replace(/\s*\((USD|CNY)\)/, '')}</span>`;
        });
        content += '</div>';
    }
    
    // 显示原备注
    if (plan.note) {
        content += `<span class="note">${plan.note}</span>`;
    }
    
    content += '</div>';
    return content || '<span class="note">-</span>';
}

// 格式化价格
function formatPrice(price, vendor) {
    if (price === null || price === undefined) return '-';
    if (price === 0) return '<span class="price">免费</span>';
    const symbol = vendor && vendor.includes('(USD)') ? '$' : '¥';
    return `<span class="price">${symbol}${price}</span>`;
}

// 格式化请求数
function formatRequests(count) {
    if (!count) return '-';
    if (count >= 10000) {
        return `${Math.floor(count / 10000)}万`;
    }
    return `${count}`;
}

// 格式化Token
function formatToken(limit) {
    if (!limit) return '-';
    return `${limit}M`;
}

// 设置事件监听
function setupEventListeners() {
    // 下拉菜单切换
    const dropdowns = document.querySelectorAll('.filter-dropdown');
    dropdowns.forEach(dropdown => {
        const btn = dropdown.querySelector('.filter-btn');
        const menu = dropdown.querySelector('.dropdown-menu');
        
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const isOpen = menu.classList.contains('show');
            closeAllDropdowns();
            if (!isOpen) {
                menu.classList.add('show');
                btn.classList.add('active');
            }
        });
    });
    
    // 点击其他区域关闭下拉菜单
    document.addEventListener('click', () => {
        closeAllDropdowns();
    });
    
    // 价格输入
    const priceMinInput = document.getElementById('priceMin');
    const priceMaxInput = document.getElementById('priceMax');
    
    if (priceMinInput) {
        priceMinInput.addEventListener('input', (e) => {
            state.filters.priceMin = e.target.value ? parseInt(e.target.value) : null;
        });
    }
    
    if (priceMaxInput) {
        priceMaxInput.addEventListener('input', (e) => {
            state.filters.priceMax = e.target.value ? parseInt(e.target.value) : null;
        });
    }
    
    // 排序
    document.querySelectorAll('th[data-sort]').forEach(th => {
        th.addEventListener('click', () => {
            const column = th.dataset.sort;
            handleSort(column);
        });
    });
}

// 关闭所有下拉菜单
function closeAllDropdowns() {
    document.querySelectorAll('.dropdown-menu').forEach(menu => {
        menu.classList.remove('show');
    });
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.classList.remove('active');
    });
}

// 处理排序
function handleSort(column) {
    const th = document.querySelector(`th[data-sort="${column}"]`);
    if (!th) return;
    
    // 清除其他列的排序状态
    document.querySelectorAll('th[data-sort]').forEach(t => {
        t.classList.remove('asc', 'desc');
    });
    
    // 切换排序方向
    if (state.sort.column === column) {
        state.sort.direction = state.sort.direction === 'asc' ? 'desc' : 'asc';
    } else {
        state.sort.column = column;
        state.sort.direction = 'asc';
    }
    
    // 更新排序图标
    th.classList.add(state.sort.direction);
    applyFilters();
}

// 重置平台筛选
function resetVendorFilter() {
    state.filters.vendors = [];
    document.querySelectorAll('#vendorCheckboxes input').forEach(cb => cb.checked = false);
    applyFilters();
}

// 重置价格筛选
function resetPriceFilter() {
    state.filters.priceMin = null;
    state.filters.priceMax = null;
    
    const priceMinInput = document.getElementById('priceMin');
    const priceMaxInput = document.getElementById('priceMax');
    
    if (priceMinInput) priceMinInput.value = '';
    if (priceMaxInput) priceMaxInput.value = '';
    
    applyFilters();
}

// 重置所有筛选
function resetAllFilters() {
    state.filters.vendors = [];
    state.filters.priceMin = null;
    state.filters.priceMax = null;
    state.filters.region = 'all';
    state.sort = { column: null, direction: 'asc' };
    
    // 清除所有复选框
    document.querySelectorAll('#vendorCheckboxes input').forEach(cb => cb.checked = false);
    
    // 清除价格输入
    const priceMinInput = document.getElementById('priceMin');
    const priceMaxInput = document.getElementById('priceMax');
    if (priceMinInput) priceMinInput.value = '';
    if (priceMaxInput) priceMaxInput.value = '';
    
    // 清除排序状态
    document.querySelectorAll('th[data-sort]').forEach(th => {
        th.classList.remove('asc', 'desc');
    });
    
    // 重置国内/国外按钮
    updateRegionButtons('all');
    
    applyFilters();
}

// 国内/国外筛选
function filterByRegion(region) {
    state.filters.region = region;
    updateRegionButtons(region);
    applyFilters();
}

// 更新地区radio选中状态
function updateRegionButtons(activeRegion) {
    document.querySelectorAll('input[name="region"]').forEach(radio => {
        radio.checked = radio.value === activeRegion;
    });
}