# AI Coding Plan 对比工具 - 配置说明

## 文件结构

```
AiCompare/
├── index.html          # 主页面
├── styles/
│   └── shared.css      # 样式文件
├── config.js           # 配置文件（套餐数据和跳转链接）
├── app.js              # 应用逻辑
└── README.md           # 本说明文档
```

## 如何配置套餐数据和跳转链接

编辑 `config.js` 文件中的 `CONFIG` 对象：

### 1. 基本信息配置

```javascript
const CONFIG = {
    pageTitle: 'AI Coding Plan 对比',      // 页面标题
    updateDate: '2025.1',                    // 更新日期
    subtitle: '火山引擎方舟...',              // 副标题描述
    models: '支持 Doubao Seed 2.0...',       // 支持的模型描述
    ...
};
```

### 2. 平台推荐配置

```javascript
recommendations: [
    {
        name: '火山引擎方舟',
        rating: 5,                            // 评分（1-5）
        link: 'https://www.volcengine.com/', // 平台链接
        reasons: [                            // 推荐理由
            '<strong>Doubao Seed 2.0</strong> 模型能力强',
            '请求次数多，价格实惠'
        ]
    },
    // 添加更多平台...
]
```

### 3. 套餐数据配置

每个套餐包含以下字段：

```javascript
{
    vendor: '火山引擎方舟',                   // 平台名称
    vendorLink: 'https://www.volcengine.com/', // 平台首页链接
    plan: '基础版',                           // 套餐名称
    type: 'coding-plan',                      // 类型：coding-plan 或 token-plan
    purchaseLink: 'https://...',              // 购买页面跳转链接 ★重要★
    firstMonth: 9.9,                          // 首月价格（null表示无优惠）
    monthly: 59,                              // 连续包月价格
    quarterly: 149,                           // 连续包季价格
    yearly: 499,                              // 连续包年价格
    models: ['Doubao Seed 2.0', 'Doubao Pro'], // 支持的模型列表
    hourlyRequests: 500,                      // 5小时请求数
    weeklyRequests: 3500,                     // 每周请求数
    monthlyRequests: 15000,                   // 每月总请求数
    tokenLimit: 100,                          // Token上限（百万）
    benefits: ['免费额度', 'API调用'],         // 其他权益
    note: '适合个人开发者'                     // 备注
}
```

### 4. 添加新套餐

在 `plans` 数组中添加新的套餐对象：

```javascript
plans: [
    // 现有套餐...
    {
        vendor: '新平台名称',
        vendorLink: 'https://新平台.com/',
        plan: '新套餐',
        type: 'coding-plan',
        purchaseLink: 'https://新平台.com/pricing',  // ★购买链接★
        firstMonth: 19.9,
        monthly: 99,
        quarterly: 249,
        yearly: 799,
        models: ['Model-1', 'Model-2'],
        hourlyRequests: 1000,
        weeklyRequests: 7000,
        monthlyRequests: 30000,
        tokenLimit: 300,
        benefits: ['权益1', '权益2'],
        note: '备注信息'
    }
]
```

## 跳转链接配置要点

### purchaseLink 字段说明

这是最重要的跳转链接，点击表格中的"购买"按钮会跳转到此地址：

- **火山引擎方舟**: `https://www.volcengine.com/pricing`
- **阿里云百炼**: `https://bailian.console.aliyun.com/`
- **智谱AI**: `https://open.bigmodel.cn/pricing`
- **Kimi**: `https://kimi.moonshot.cn/pricing`
- **MiniMax**: `https://www.minimaxi.com/pricing`

### vendorLink 字段说明

平台首页链接，点击平台名称会跳转到此地址：

- 用于展示平台基本信息
- 一般设置为平台官网首页

## 如何部署到 Coze（扣子）

### 方法一：直接托管静态网页

1. 在 Coze 中创建新的 Bot
2. 添加 Web 应用功能
3. 将整个项目文件夹上传
4. 配置 `index.html` 为入口页面
5. 发布后获得 `coze.site` 域名

### 方法二：通过 Coze API 集成

如果需要动态数据，可以：

1. 将 `config.js` 改为通过 API 获取数据
2. 在 Coze 中配置 API 插件
3. 实时更新套餐信息

## 自定义样式

编辑 `styles/shared.css` 文件：

### 修改主题色

```css
:root {
    --accent-primary: #6366f1;    /* 主色调 */
    --accent-secondary: #8b5cf6;  /* 辅色调 */
    /* 其他颜色变量... */
}
```

### 修改表格宽度

```css
table {
    min-width: 1200px;  /* 根据需要调整 */
}
```

## 功能说明

### 筛选功能
- 平台筛选：多选平台
- 类型筛选：Coding Plan / Token Plan
- 包月价格：滑块选择价格区间
- 模型筛选：选择支持的模型

### 排序功能
- 点击表头可排序
- 支持升序/降序切换
- 可排序字段：平台、套餐、类型、各价格、请求数、Token上限

### 表格特性
- 左侧两列冻结（平台、套餐）
- 横向滚动时固定显示
- 响应式设计，适配各种屏幕

## 测试和验证

本地测试：

```bash
# 使用 Python 简单服务器
python -m http.server 8000

# 或使用 Node.js
npx serve .
```

访问 `http://localhost:8000` 即可预览。

## 更新套餐数据

定期更新 `config.js` 中的数据：

1. 修改 `updateDate` 字段
2. 更新各平台价格信息
3. 添加或删除套餐
4. 更新推荐评分

## 常见问题

### Q: 如何添加新的筛选条件？

修改 `app.js` 中的 `state.filters` 对象和对应的筛选UI。

### Q: 如何修改价格区间范围？

修改 `config.js` 中的 `MONTHLY_PRICE_MIN` 和 `MONTHLY_PRICE_MAX` 常量。

### Q: 如何隐藏某些字段？

修改 `index.html` 中的表格列定义，删除对应的 `<th>` 和 `<td>`。