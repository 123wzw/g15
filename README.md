# 智能家居管理系统 (Smart Home System)

使用 Unity WebGL + Node.js + MQTT + MongoDB 构建的智能家居模拟系统。

## 项目架构

```
g15/
├── server/              # Node.js 后端服务器
│   ├── src/
│   │   ├── server.js    # 主服务器文件 (Express + MQTT + Socket.io)
│   │   ├── ruleEngine.js # 自动化规则引擎
│   │   └── models/
│   │       ├── Device.js        # MongoDB 设备模型
│   │       └── AutomationRule.js # MongoDB 规则模型
│   └── package.json
│
├── client/              # React 管理前端
│   ├── src/
│   │   ├── App.js       # 主应用组件
│   │   ├── index.js     # 入口文件
│   │   ├── index.css    # 样式文件
│   │   └── components/  # 组件
│   │       ├── RoomCard.js
│   │       ├── LightDevice.js
│   │       ├── ACDevice.js
│   │       ├── CurtainDevice.js
│   │       ├── RuleManager.js  # 规则管理器
│   │       ├── RuleCard.js     # 规则卡片
│   │       └── RuleEditor.js   # 规则编辑器
│   └── package.json
│
└── unity-smarthome/     # Unity 项目
    └── Assets/
        └── Scripts/     # Unity C# 脚本
```

## 系统功能

### 🏠 虚拟房屋
- **客厅** - 沙发、灯、空调、窗帘
- **厨房** - 餐桌、灯、空调、窗帘
- **卧室** - 床、灯、空调、窗帘

### 📱 智能设备
- **照明灯** - 开关控制、亮度调节
- **空调** - 开关控制、温度调节 (16°C ~ 30°C)
- **智能窗帘** - 开关控制、位置调节 (0% ~ 100%)

### 🔄 实时通信
- MQTT 协议用于设备状态广播
- WebSocket/Socket.io 用于 Web 管理界面实时同步
- MongoDB 持久化存储设备状态

## 部署步骤

### 1. 环境要求
- Node.js >= 16.0.0
- MongoDB >= 4.0
- Unity Editor >= 2022.3 (用于 WebGL 构建)

### 2. 启动后端服务器

```bash
cd server
npm install
npm start
```

服务器启动后：
- HTTP API: http://localhost:3001
- Socket.io: http://localhost:3001
- MQTT over WebSocket: ws://localhost:3001/mqtt
- MQTT TCP: mqtt://localhost:1883

### 3. 启动 React 管理界面

```bash
cd client
npm install
npm start
```

访问 http://localhost:3000 查看管理界面

### 4. Unity 项目设置

1. 使用 Unity Editor 打开 `unity-smarthome` 文件夹
2. 导入 MQTTnet 库：
   - 打开 Package Manager
   - 点击 "Add package from git URL"
   - 输入: `https://github.com/dotnet/MQTTnet.git?path=Source/MQTTnet`
3. 创建一个空场景
4. 创建空 GameObject 并添加 `GameManager` 脚本
5. 场景会自动生成房屋和设备

### 5. Unity WebGL 构建

1. File -> Build Settings
2. 选择 WebGL 平台
3. 点击 "Switch Platform"
4. 点击 "Player Settings"
5. 在 "Resolution and Presentation" 中设置合适的分辨率
6. 点击 "Build" 选择输出目录
7. 将构建文件部署到 Web 服务器

## API 接口

### 获取所有设备
```http
GET /api/devices
```

### 控制设备
```http
PUT /api/devices/:id
Content-Type: application/json

{
  "status": "on",
  "temperature": 24
}
```

## MQTT 主题

- **订阅**: `smarthome/device/#` - 所有设备状态更新
- **发布**: `smarthome/device/{deviceId}` - 控制特定设备

## 设备 ID 列表

| 设备 ID | 名称 | 房间 | 类型 |
|---------|------|------|------|
| livingroom_light | 客厅灯 | livingroom | light |
| livingroom_ac | 客厅空调 | livingroom | ac |
| livingroom_curtain | 客厅窗帘 | livingroom | curtain |
| kitchen_light | 厨房灯 | kitchen | light |
| kitchen_ac | 厨房空调 | kitchen | ac |
| kitchen_curtain | 厨房窗帘 | kitchen | curtain |
| bedroom_light | 卧室灯 | bedroom | light |
| bedroom_ac | 卧室空调 | bedroom | ac |
| bedroom_curtain | 卧室窗帘 | bedroom | curtain |

## Unity 操作说明

- **WASD**: 移动相机
- **鼠标右键拖动**: 旋转视角
- **滚轮**: 缩放
- **点击设备**: 切换开关状态

## 技术栈

- **前端**: React 18 + Socket.io-client
- **后端**: Node.js + Express + Aedes (MQTT broker)
- **数据库**: MongoDB + Mongoose
- **实时通信**: Socket.io + MQTT over WebSocket
- **3D 引擎**: Unity WebGL

## 🔧 故障排除

### 常见问题

**Q1: Unity 端连接后立即断开**
- 检查 MQTT broker 是否正常运行
- 确认端口 3001 没有被占用
- 查看 Unity Console 中的错误日志
- 尝试将 `maxReconnectAttempts` 增大到 20

**Q2: 设备控制指令丢失**
- 检查 `PendingMessageCount` 是否持续增加
- 确认网络连接稳定
- 查看服务器日志中是否有错误
- 增大 `messageQueueMaxSize` 配置

**Q3: 高并发时服务器崩溃**
- 检查服务器 CPU 和内存使用情况
- 确认 MongoDB 连接池大小足够
- 查看 `/api/health` 接口监控连接数
- 考虑使用集群部署

**Q4: React 界面显示 "连接断开"**
- 检查后端服务器是否运行
- 确认 Socket.io 端口是否正确
- 查看浏览器控制台错误信息
- 检查防火墙设置

**Q5: MQTT 消息延迟高**
- 检查服务器网络延迟
- 确认 QoS 设置是否合适
- 查看消息队列是否积压
- 考虑使用本地 MQTT broker

### 日志调试

**后端日志**：
```bash
# 查看完整日志
npm start

# 只看错误日志
npm start 2>&1 | grep -i error
```

**Unity 日志**：
- 打开 Console 窗口（Window -> General -> Console）
- 启用 "Error", "Warning", "Log" 过滤
- 搜索 "MQTT" 关键字查看连接状态

**性能监控**：
```bash
# 持续监控健康状态
watch -n 1 'curl -s http://localhost:3001/api/health'
```

## 📊 优化后的架构对比

| 特性 | v1.0 | v2.0 | v3.0 (当前) |
|------|------|------|-------------|
| 连接稳定性 | ❌ 易断开 | ✅ 自动重连 | ✅ 自动重连 |
| 消息可靠性 | ❌ QoS 0，易丢失 | ✅ QoS 1，至少一次 | ✅ QoS 1，至少一次 |
| 会话持久化 | ❌ CleanSession=true | ✅ CleanSession=false | ✅ CleanSession=false |
| 错误处理 | ❌ 无全局捕获 | ✅ 完整错误捕获 | ✅ 完整错误捕获 |
| 连接管理 | ❌ 无限制 | ✅ 连接池管理（100） | ✅ 连接池管理（100） |
| 消息队列 | ❌ 无 | ✅ 最多1000条 | ✅ 最多1000条 |
| 状态同步 | ❌ 无 | ✅ 自动同步 | ✅ 自动同步 |
| 监控 | ❌ 无 | ✅ 健康检查接口 | ✅ 健康检查接口 |
| 自动化规则 | ❌ 无 | ❌ 无 | ✅ 完整规则引擎 |
| 可视化编辑 | ❌ 无 | ❌ 无 | ✅ 可视化规则编辑器 |
| 动作延迟 | ❌ 无 | ❌ 无 | ✅ 支持延迟执行 |
| 触发频率限制 | ❌ 无 | ❌ 无 | ✅ 每小时次数限制 |
