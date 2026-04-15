let state = {
    plans: [],
    filteredPlans: [],
    filters: {
        vendors: [],
        types: [],
        models: [],
        monthlyPriceMin: 0,
        monthlyPriceMax: 500
    },
    sort: {
        column: null,
        direction: null
    }
};

const MONTHLY_PRICE_MIN = 0;
const MONTHLY_PRICE_MAX = 500;

document.addEventListener('DOMContentLoaded', () => {
    initApp();
});

function initApp() {
    loadConfig();
    renderRecommendations();
    renderFilters();
    applyFilters();
    setupEventListeners();
    setupSlider();
    setupSettings();
}

function loadConfig() {
    if (typeof CONFIG === 'undefined') {
        console.error('CONFIG not loaded');
        return;
    }
    state.plans = CONFIG.plans || [];
    state.filteredPlans = [...state.plans];
    
    const pageTitleEl = document.getElementById('pageTitle');
    const updateDateEl = document.getElementById('updateDate');
    const subtitleEl = document.getElementById('subtitle');
    const modelsEl = document.getElementById('models');
    
    if (pageTitleEl) pageTitleEl.textContent = CONFIG.pageTitle || '';
    if (updateDateEl) updateDateEl.textContent = '更新日期 ' + (CONFIG.updateDate || '');
    if (subtitleEl) subtitleEl.textContent = CONFIG.subtitle || '';
    if (modelsEl) modelsEl.textContent = CONFIG.models || '';
}

function renderRecommendations() {
    const container = document.getElementById('recommendations');
    if (!container || typeof CONFIG === 'undefined' || !CONFIG.recommendations) return;
    
    container.innerHTML = CONFIG.recommendations.map(r => `
        <div class="recommendation-card">
            <div class="recommendation-header">
                <a href="${r.link}" target="_blank" class="recommendation-name">${r.name}</a>
                <div class="recommendation-rating">${'★'.repeat(Math.floor(r.rating))}${r.rating % 1 !== 0 ? '☆' : ''}</div>
            </div>
            <ul class="recommendation-reasons">
                ${r.reasons.map(reason => `<li>${reason}</li>`).join('')}
            </ul>
        </div>
    `).join('');
}

function renderFilters() {
    if (!state.plans || state.plans.length === 0) return;
    
    const vendors = [...new Set(state.plans.map(p => p.vendor))];
    const types = [...new Set(state.plans.map(p => p.type))];
    const allModels = [...new Set(state.plans.flatMap(p => p.models))];

    renderCheckboxFilter('vendorCheckboxes', vendors, 'vendors');
    renderCheckboxFilter('typeCheckboxes', types.map(t => ({ 
        value: t, 
        label: t === 'coding-plan' ? 'Coding Plan' : 'Token Plan' 
    })), 'types');
    renderCheckboxFilter('modelCheckboxes', allModels, 'models');
}

function renderCheckboxFilter(containerId, items, filterKey) {
    const container = document.getElementById(containerId);
    if (!container) return;
    
    container.innerHTML = items.map(item => {
        const value = typeof item === 'object' ? item.value : item;
        const label = typeof item === 'object' ? item.label : item;
        return `
            <div class="checkbox-item">
                <input type="checkbox" id="${filterKey}-${value}" value="${value}" onchange="updateFilter('${filterKey}', '${value}', this.checked)">
                <label for="${filterKey}-${value}">${label}</label>
            </div>
        `;
    }).join('');
}

function updateFilter(filterKey, value, checked) {
    if (checked) {
        if (!state.filters[filterKey].includes(value)) {
            state.filters[filterKey].push(value);
        }
    } else {
        state.filters[filterKey] = state.filters[filterKey].filter(v => v !== value);
    }
    updateFilterCount(filterKey);
    applyFilters();
}

function updateFilterCount(filterKey) {
    const count = state.filters[filterKey].length;
    let countElId = filterKey.replace(/s$/, 'Count');
    if (filterKey === 'vendors') countElId = 'vendorCount';
    if (filterKey === 'types') countElId = 'typeCount';
    if (filterKey === 'models') countElId = 'modelCount';
    
    const countEl = document.getElementById(countElId);
    if (countEl) {
        countEl.style.display = count > 0 ? 'inline' : 'none';
        countEl.textContent = count;
    }
}

function applyFilters() {
    if (!state.plans || state.plans.length === 0) {
        if (typeof CONFIG !== 'undefined' && CONFIG.plans) {
            state.plans = CONFIG.plans;
        } else {
            renderTable();
            return;
        }
    }
    
    let filtered = [...state.plans];

    if (state.filters.vendors.length > 0) {
        filtered = filtered.filter(p => state.filters.vendors.includes(p.vendor));
    }

    if (state.filters.types.length > 0) {
        filtered = filtered.filter(p => state.filters.types.includes(p.type));
    }

    if (state.filters.models.length > 0) {
        filtered = filtered.filter(p => p.models.some(m => state.filters.models.includes(m)));
    }

    filtered = filtered.filter(p => {
        const price = p.monthly || 0;
        return price >= state.filters.monthlyPriceMin && price <= state.filters.monthlyPriceMax;
    });

    if (state.sort.column) {
        filtered.sort((a, b) => {
            let aVal = a[state.sort.column];
            let bVal = b[state.sort.column];
            
            if (aVal === null || aVal === undefined) aVal = 0;
            if (bVal === null || bVal === undefined) bVal = 0;
            
            if (typeof aVal === 'string') {
                return state.sort.direction === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
            }
            return state.sort.direction === 'asc' ? aVal - bVal : bVal - aVal;
        });
    }

    state.filteredPlans = filtered;
    renderTable();
}

function renderTable() {
    const tbody = document.getElementById('plansTableBody');
    const emptyState = document.getElementById('emptyState');
    const displayCountEl = document.getElementById('displayCount');
    const totalCountEl = document.getElementById('totalCount');
    
    if (displayCountEl) displayCountEl.textContent = state.filteredPlans.length;
    if (totalCountEl) totalCountEl.textContent = state.plans.length;

    if (!tbody) return;

    if (state.filteredPlans.length === 0) {
        tbody.innerHTML = '';
        if (emptyState) emptyState.style.display = 'block';
        return;
    }

    if (emptyState) emptyState.style.display = 'none';
    tbody.innerHTML = state.filteredPlans.map(plan => `
        <tr>
            <td class="sticky-first">
                <a href="${plan.vendorLink}" target="_blank" class="vendor-name">${plan.vendor}</a>
            </td>
            <td class="sticky-second"><span class="plan-name">${plan.plan}</span></td>
            <td>
                <span class="type-tag ${plan.type}">${plan.type === 'coding-plan' ? 'Coding Plan' : 'Token Plan'}</span>
            </td>
            <td>
                <a href="${plan.purchaseLink}" target="_blank" class="action-btn">购买</a>
            </td>
            <td>${formatPrice(plan.firstMonth)}</td>
            <td>${formatPrice(plan.monthly)}</td>
            <td>${formatPrice(plan.quarterly)}</td>
            <td>${formatPrice(plan.yearly)}</td>
            <td>${plan.models.map(m => `<span class="model-tag">${m}</span>`).join('')}</td>
            <td>${plan.hourlyRequests} 次</td>
            <td>${plan.weeklyRequests} 次</td>
            <td>${plan.monthlyRequests} 次</td>
            <td>${plan.tokenLimit} 百万</td>
            <td>${plan.benefits.map(b => `<span class="benefit">${b}</span>`).join('')}</td>
            <td><span class="note">${plan.note}</span></td>
        </tr>
    `).join('');
}

function formatPrice(price) {
    if (price === null || price === undefined) return '-';
    if (price === 0) return '免费';
    return `<span class="price">¥${price}</span>`;
}

function setupEventListeners() {
    const dropdowns = document.querySelectorAll('.filter-dropdown');
    dropdowns.forEach(dropdown => {
        const btn = dropdown.querySelector('.filter-btn');
        const menu = dropdown.querySelector('.dropdown-menu');
        
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            closeAllDropdowns();
            menu.classList.add('show');
            btn.classList.add('active');
        });
    });

    document.addEventListener('click', () => {
        closeAllDropdowns();
    });

    document.querySelectorAll('th.sortable').forEach(th => {
        th.addEventListener('click', () => {
            const column = th.dataset.sort;
            handleSort(column);
        });
    });
}

function closeAllDropdowns() {
    document.querySelectorAll('.dropdown-menu').forEach(menu => {
        menu.classList.remove('show');
    });
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.classList.remove('active');
    });
}

function handleSort(column) {
    const th = document.querySelector(`th[data-sort="${column}"]`);
    
    document.querySelectorAll('th.sortable').forEach(t => {
        t.classList.remove('sort-asc', 'sort-desc');
    });

    if (state.sort.column === column) {
        state.sort.direction = state.sort.direction === 'asc' ? 'desc' : 'asc';
    } else {
        state.sort.column = column;
        state.sort.direction = 'asc';
    }

    th.classList.add(state.sort.direction === 'asc' ? 'sort-asc' : 'sort-desc');
    applyFilters();
}

function setupSlider() {
    const slider = document.querySelector('#monthlyPriceDropdown .price-slider');
    const thumbMin = document.getElementById('monthlyPriceThumbMin');
    const thumbMax = document.getElementById('monthlyPriceThumbMax');
    const range = document.getElementById('monthlyPriceRange');
    const minDisplay = document.getElementById('monthlyPriceMin');
    const maxDisplay = document.getElementById('monthlyPriceMax');

    let activeThumb = null;

    function updateSlider() {
        const minPercent = ((state.filters.monthlyPriceMin - MONTHLY_PRICE_MIN) / (MONTHLY_PRICE_MAX - MONTHLY_PRICE_MIN)) * 100;
        const maxPercent = ((state.filters.monthlyPriceMax - MONTHLY_PRICE_MIN) / (MONTHLY_PRICE_MAX - MONTHLY_PRICE_MIN)) * 100;
        
        thumbMin.style.left = minPercent + '%';
        thumbMax.style.left = maxPercent + '%';
        range.style.left = minPercent + '%';
        range.style.width = (maxPercent - minPercent) + '%';
        
        minDisplay.textContent = '¥' + state.filters.monthlyPriceMin;
        maxDisplay.textContent = '¥' + state.filters.monthlyPriceMax;
    }

    updateSlider();

    function handleDrag(e) {
        if (!activeThumb) return;
        
        const rect = slider.getBoundingClientRect();
        let percent = ((e.clientX - rect.left) / rect.width) * 100;
        percent = Math.max(0, Math.min(100, percent));
        
        let value = Math.round((percent / 100) * (MONTHLY_PRICE_MAX - MONTHLY_PRICE_MIN) + MONTHLY_PRICE_MIN);
        
        if (activeThumb.dataset.type === 'min') {
            value = Math.min(value, state.filters.monthlyPriceMax - 10);
            state.filters.monthlyPriceMin = value;
        } else {
            value = Math.max(value, state.filters.monthlyPriceMin + 10);
            state.filters.monthlyPriceMax = value;
        }

        const countEl = document.getElementById('monthlyPriceCount');
        if (state.filters.monthlyPriceMin > MONTHLY_PRICE_MIN || state.filters.monthlyPriceMax < MONTHLY_PRICE_MAX) {
            countEl.style.display = 'inline';
        } else {
            countEl.style.display = 'none';
        }

        updateSlider();
        applyFilters();
    }

    [thumbMin, thumbMax].forEach(thumb => {
        thumb.addEventListener('mousedown', (e) => {
            e.preventDefault();
            activeThumb = thumb;
            document.addEventListener('mousemove', handleDrag);
            document.addEventListener('mouseup', () => {
                activeThumb = null;
                document.removeEventListener('mousemove', handleDrag);
            }, { once: true });
        });
    });
}

function setupSettings() {
    const btn = document.getElementById('settingsBtn');
    const panel = document.getElementById('settingsPanel');
    const toggle = document.getElementById('ultraWideToggle');

    btn.addEventListener('click', () => {
        panel.hidden = !panel.hidden;
    });

    toggle.addEventListener('change', () => {
        if (toggle.checked) {
            document.body.style.padding = '60px 40px';
            document.querySelector('.container').style.maxWidth = '1800px';
        } else {
            document.body.style.padding = '60px 120px';
            document.querySelector('.container').style.maxWidth = '1400px';
        }
    });
}

function resetVendorFilter() {
    state.filters.vendors = [];
    document.querySelectorAll('#vendorCheckboxes input').forEach(cb => cb.checked = false);
    updateFilterCount('vendors');
    applyFilters();
}

function resetTypeFilter() {
    state.filters.types = [];
    document.querySelectorAll('#typeCheckboxes input').forEach(cb => cb.checked = false);
    updateFilterCount('types');
    applyFilters();
}

function resetModelFilter() {
    state.filters.models = [];
    document.querySelectorAll('#modelCheckboxes input').forEach(cb => cb.checked = false);
    updateFilterCount('models');
    applyFilters();
}

function resetMonthlyPriceFilter() {
    state.filters.monthlyPriceMin = MONTHLY_PRICE_MIN;
    state.filters.monthlyPriceMax = MONTHLY_PRICE_MAX;
    document.getElementById('monthlyPriceCount').style.display = 'none';
    applyFilters();
    
    const thumbMin = document.getElementById('monthlyPriceThumbMin');
    const thumbMax = document.getElementById('monthlyPriceThumbMax');
    const range = document.getElementById('monthlyPriceRange');
    thumbMin.style.left = '0%';
    thumbMax.style.left = '100%';
    range.style.left = '0%';
    range.style.width = '100%';
    document.getElementById('monthlyPriceMin').textContent = '¥0';
    document.getElementById('monthlyPriceMax').textContent = '¥500';
}

function resetAllFilters() {
    resetVendorFilter();
    resetTypeFilter();
    resetModelFilter();
    resetMonthlyPriceFilter();
    
    state.sort = { column: null, direction: null };
    document.querySelectorAll('th.sortable').forEach(th => {
        th.classList.remove('sort-asc', 'sort-desc');
    });
    
    applyFilters();
}