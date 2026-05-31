const express = require('express');
const http = require('http');
const mongoose = require('mongoose');
const socketIo = require('socket.io');
const cors = require('cors');
const aedes = require('aedes')();
const websocketStream = require('websocket-stream');
const Device = require('./models/Device');
const AutomationRule = require('./models/AutomationRule');
const RuleEngine = require('./ruleEngine');

const app = express();
const server = http.createServer(app);

app.use(cors());
app.use(express.json({ limit: '10mb' }));

server.on('error', (err) => {
  console.error('Server error:', err);
});

process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

mongoose.connect('mongodb://localhost:27017/smarthome', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
  serverSelectionTimeoutMS: 5000,
  socketTimeoutMS: 45000,
  maxPoolSize: 50
});

const db = mongoose.connection;
db.on('error', console.error.bind(console, 'MongoDB connection error:'));
db.on('disconnected', () => {
  console.warn('MongoDB disconnected, attempting to reconnect...');
});
db.on('reconnected', () => {
  console.log('MongoDB reconnected');
});
db.once('open', async () => {
  console.log('Connected to MongoDB');
  await initializeDevices();
  await initializeDefaultRules();
  initRuleEngine();
});

async function initializeDefaultRules() {
  const defaultRules = [
    {
      name: '晚上自动开客厅空调',
      description: '当客厅温度超过30度且时间在晚上8点后，自动开启空调并拉上窗帘',
      enabled: false,
      operator: 'AND',
      conditions: [
        { type: 'temperature', operator: '>', value: 30, deviceId: 'livingroom_ac', room: 'livingroom' },
        { type: 'time', operator: 'after', value: '20:00' }
      ],
      actions: [
        { type: 'turn_on', deviceId: 'livingroom_ac', delay: 0 },
        { type: 'set_position', deviceId: 'livingroom_curtain', value: 100, delay: 1000 }
      ]
    }
  ];

  for (const rule of defaultRules) {
    const exists = await AutomationRule.findOne({ name: rule.name });
    if (!exists) {
      await AutomationRule.create(rule);
      console.log(`Created default rule: ${rule.name}`);
    }
  }
}

async function initializeDevices() {
  const devices = [
    { id: 'livingroom_light', name: '客厅灯', room: 'livingroom', type: 'light' },
    { id: 'livingroom_ac', name: '客厅空调', room: 'livingroom', type: 'ac' },
    { id: 'livingroom_curtain', name: '客厅窗帘', room: 'livingroom', type: 'curtain' },
    { id: 'kitchen_light', name: '厨房灯', room: 'kitchen', type: 'light' },
    { id: 'kitchen_ac', name: '厨房空调', room: 'kitchen', type: 'ac' },
    { id: 'kitchen_curtain', name: '厨房窗帘', room: 'kitchen', type: 'curtain' },
    { id: 'bedroom_light', name: '卧室灯', room: 'bedroom', type: 'light' },
    { id: 'bedroom_ac', name: '卧室空调', room: 'bedroom', type: 'ac' },
    { id: 'bedroom_curtain', name: '卧室窗帘', room: 'bedroom', type: 'curtain' }
  ];

  for (const device of devices) {
    await Device.findOneAndUpdate({ id: device.id }, device, { upsert: true });
  }
  console.log('Devices initialized');
}

const connectionPool = new Map();
const MAX_CONNECTIONS = 100;
const CONNECTION_TIMEOUT = 120000;

const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  },
  pingTimeout: 60000,
  pingInterval: 25000,
  upgradeTimeout: 30000,
  maxHttpBufferSize: 1e7,
  transports: ['websocket', 'polling'],
  allowUpgrades: true
});

const messageQueue = [];
const MAX_QUEUE_SIZE = 1000;

let ruleEngine = null;

function initRuleEngine() {
  const mqttPublisher = async (message) => {
    try {
      await aedes.publish(message);
    } catch (e) {
      console.error('Rule Engine MQTT publish error:', e);
    }
  };
  
  ruleEngine = new RuleEngine(mqttPublisher, io);
  ruleEngine.start();
}

function queueMessage(message) {
  if (messageQueue.length >= MAX_QUEUE_SIZE) {
    messageQueue.shift();
  }
  messageQueue.push({
    ...message,
    timestamp: Date.now()
  });
}

aedes.on('publish', async (packet, client) => {
  if (packet.topic.startsWith('smarthome/device/')) {
    const deviceId = packet.topic.split('/')[2];
    try {
      const data = JSON.parse(packet.payload.toString());
      
      if (data.syncRequest) {
        console.log(`Received sync request for device: ${deviceId}`);
        const device = await Device.findOne({ id: deviceId });
        if (device) {
          const syncData = {
            status: device.status,
            temperature: device.temperature,
            position: device.position
          };
          const syncMessage = JSON.stringify(syncData);
          await aedes.publish({
            topic: `smarthome/device/${deviceId}`,
            payload: Buffer.from(syncMessage),
            qos: 1,
            retain: true
          });
          console.log(`Sent sync response for ${deviceId}: ${syncMessage}`);
        }
        return;
      }
      
      const updateData = { ...data, lastUpdated: new Date() };
      
      try {
        await Device.findOneAndUpdate({ id: deviceId }, updateData);
        if (ruleEngine) {
          ruleEngine.updateDeviceState(deviceId, data);
          ruleEngine.evaluateRulesForDevice(deviceId);
        }
      } catch (dbErr) {
        console.error('Database update error, queuing message:', dbErr.message);
        queueMessage({ type: 'device_update', id: deviceId, data: updateData });
      }
      
      const broadcastData = { id: deviceId, ...data, timestamp: Date.now() };
      
      try {
        io.emit('device-update', broadcastData);
      } catch (emitErr) {
        console.error('Socket.io emit error:', emitErr.message);
        queueMessage({ type: 'socket_broadcast', data: broadcastData });
      }
      
      if (packet.retain) {
        console.log(`Retained message set for ${deviceId}`);
      }
    } catch (e) {
      console.error('Error processing MQTT message:', e);
    }
  }
});

aedes.on('clientError', (client, err) => {
  console.error('MQTT client error:', client?.id, err.message);
});

aedes.on('connectionError', (client, err) => {
  console.error('MQTT connection error:', client?.id, err.message);
});

aedes.on('client', async (client) => {
  console.log('MQTT client connected:', client.id);
  
  connectionPool.set(client.id, client);
  
  if (connectionPool.size >= MAX_CONNECTIONS) {
    console.warn('Max connections reached, closing oldest connection');
    const oldestId = connectionPool.keys().next().value;
    const oldestConn = connectionPool.get(oldestId);
    if (oldestConn) {
      try {
        oldestConn.close();
      } catch (e) {
        console.error('Error closing old connection:', e);
      }
      connectionPool.delete(oldestId);
    }
  }
  
  try {
    const devices = await Device.find({});
    for (const device of devices) {
      const stateData = {
        status: device.status,
        temperature: device.temperature,
        position: device.position
      };
      const stateMessage = JSON.stringify(stateData);
      await aedes.publish({
        topic: `smarthome/device/${device.id}`,
        payload: Buffer.from(stateMessage),
        qos: 1,
        retain: true
      });
    }
    console.log(`Sent initial state to client ${client.id} for ${devices.length} devices`);
  } catch (e) {
    console.error('Error sending initial state:', e);
  }
});

aedes.on('clientDisconnect', (client) => {
  console.log('MQTT client disconnected:', client.id);
  connectionPool.delete(client.id);
});

websocketStream.createServer({
  server: server,
  path: '/mqtt',
  perMessageDeflate: false
}, (stream, request) => {
  stream.on('error', (err) => {
    console.error('WebSocket stream error:', err.message);
  });
  stream.socket.on('error', (err) => {
    console.error('WebSocket socket error:', err.message);
  });
  aedes.handle(stream);
});

const mqttServer = require('net').createServer(aedes.handle);
mqttServer.listen(1883, () => {
  console.log('MQTT broker running on port 1883');
});
mqttServer.on('error', (err) => {
  console.error('MQTT TCP server error:', err);
});

io.on('connection', (socket) => {
  console.log('Socket.io client connected:', socket.id);
  
  socket.conn.on('error', (err) => {
    console.error('Socket connection error:', socket.id, err.message);
  });
  
  socket.conn.on('close', (reason) => {
    console.log('Socket connection closed:', socket.id, 'reason:', reason);
    connectionPool.delete(socket.id);
  });
  
  socket.on('error', (err) => {
    console.error('Socket error:', socket.id, err.message);
  });

  socket.on('get-devices', async () => {
    try {
      const devices = await Device.find({});
      socket.emit('devices-list', devices);
    } catch (e) {
      console.error('Error getting devices:', e);
      socket.emit('error', { message: 'Failed to get devices' });
    }
  });

  socket.on('control-device', async (data) => {
    const { id, ...updateData } = data;
    try {
      await Device.findOneAndUpdate({ id }, { ...updateData, lastUpdated: new Date() });
      
      if (ruleEngine) {
        ruleEngine.updateDeviceState(id, updateData);
        ruleEngine.evaluateRulesForDevice(id);
      }
      
      const message = JSON.stringify(updateData);
      
      const mqttMessage = {
        topic: `smarthome/device/${id}`,
        payload: Buffer.from(message),
        qos: 1,
        retain: true
      };
      
      try {
        await aedes.publish(mqttMessage);
      } catch (mqttErr) {
        console.error('MQTT publish error, queuing:', mqttErr.message);
        queueMessage({ type: 'mqtt_publish', message: mqttMessage });
      }
      
      const broadcastData = { id, ...updateData, timestamp: Date.now() };
      try {
        io.emit('device-update', broadcastData);
      } catch (emitErr) {
        console.error('Socket.io broadcast error:', emitErr.message);
        queueMessage({ type: 'socket_broadcast', data: broadcastData });
      }
      
      socket.emit('control-success', { id });
    } catch (e) {
      console.error('Error controlling device:', e);
      socket.emit('control-error', { id, message: e.message });
    }
  });

  socket.on('get-rules', async () => {
    try {
      const rules = await AutomationRule.find({});
      socket.emit('rules-list', rules);
    } catch (e) {
      console.error('Error getting rules:', e);
      socket.emit('error', { message: 'Failed to get rules' });
    }
  });

  socket.on('create-rule', async (ruleData) => {
    try {
      const rule = new AutomationRule(ruleData);
      await rule.save();
      io.emit('rule-created', rule);
      socket.emit('create-rule-success', rule);
    } catch (e) {
      console.error('Error creating rule:', e);
      socket.emit('create-rule-error', { message: e.message });
    }
  });

  socket.on('update-rule', async (ruleData) => {
    try {
      const rule = await AutomationRule.findByIdAndUpdate(
        ruleData._id,
        { ...ruleData, updatedAt: new Date() },
        { new: true }
      );
      io.emit('rule-updated', rule);
      socket.emit('update-rule-success', rule);
    } catch (e) {
      console.error('Error updating rule:', e);
      socket.emit('update-rule-error', { message: e.message });
    }
  });

  socket.on('delete-rule', async (ruleId) => {
    try {
      await AutomationRule.findByIdAndDelete(ruleId);
      io.emit('rule-deleted', ruleId);
      socket.emit('delete-rule-success', ruleId);
    } catch (e) {
      console.error('Error deleting rule:', e);
      socket.emit('delete-rule-error', { message: e.message });
    }
  });

  socket.on('toggle-rule', async ({ ruleId, enabled }) => {
    try {
      const rule = await AutomationRule.findByIdAndUpdate(
        ruleId,
        { enabled, updatedAt: new Date() },
        { new: true }
      );
      io.emit('rule-updated', rule);
      socket.emit('toggle-rule-success', rule);
    } catch (e) {
      console.error('Error toggling rule:', e);
      socket.emit('toggle-rule-error', { message: e.message });
    }
  });

  socket.on('trigger-rule', async (ruleId) => {
    try {
      const rule = await AutomationRule.findById(ruleId);
      if (rule && ruleEngine) {
        await ruleEngine.triggerActions(rule);
        socket.emit('trigger-rule-success', ruleId);
      }
    } catch (e) {
      console.error('Error triggering rule:', e);
      socket.emit('trigger-rule-error', { message: e.message });
    }
  });

  socket.on('disconnect', () => {
    console.log('Socket.io client disconnected:', socket.id);
    connectionPool.delete(socket.id);
  });
});

app.get('/api/devices', async (req, res) => {
  try {
    const devices = await Device.find({});
    res.json(devices);
  } catch (e) {
    console.error('API error:', e);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.put('/api/devices/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = { ...req.body, lastUpdated: new Date() };
    await Device.findOneAndUpdate({ id }, updateData);
    const message = JSON.stringify(req.body);
    
    await aedes.publish({
      topic: `smarthome/device/${id}`,
      payload: Buffer.from(message),
      qos: 1,
      retain: true
    });
    
    io.emit('device-update', { id, ...req.body, timestamp: Date.now() });
    res.json({ success: true });
  } catch (e) {
    console.error('API error:', e);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/api/rules', async (req, res) => {
  try {
    const rules = await AutomationRule.find({});
    res.json(rules);
  } catch (e) {
    console.error('API error:', e);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/rules', async (req, res) => {
  try {
    const rule = new AutomationRule(req.body);
    await rule.save();
    io.emit('rule-created', rule);
    res.json(rule);
  } catch (e) {
    console.error('API error:', e);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.put('/api/rules/:id', async (req, res) => {
  try {
    const rule = await AutomationRule.findByIdAndUpdate(
      req.params.id,
      { ...req.body, updatedAt: new Date() },
      { new: true }
    );
    io.emit('rule-updated', rule);
    res.json(rule);
  } catch (e) {
    console.error('API error:', e);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.delete('/api/rules/:id', async (req, res) => {
  try {
    await AutomationRule.findByIdAndDelete(req.params.id);
    io.emit('rule-deleted', req.params.id);
    res.json({ success: true });
  } catch (e) {
    console.error('API error:', e);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/rules/:id/toggle', async (req, res) => {
  try {
    const { enabled } = req.body;
    const rule = await AutomationRule.findByIdAndUpdate(
      req.params.id,
      { enabled, updatedAt: new Date() },
      { new: true }
    );
    io.emit('rule-updated', rule);
    res.json(rule);
  } catch (e) {
    console.error('API error:', e);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/rules/:id/trigger', async (req, res) => {
  try {
    const rule = await AutomationRule.findById(req.params.id);
    if (rule && ruleEngine) {
      await ruleEngine.triggerActions(rule);
      res.json({ success: true });
    } else {
      res.status(404).json({ error: 'Rule not found' });
    }
  } catch (e) {
    console.error('API error:', e);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    connections: {
      socketio: io.engine.clientsCount,
      mqtt: connectionPool.size
    },
    ruleEngine: ruleEngine ? {
      running: ruleEngine.isRunning,
      checkInterval: ruleEngine.checkIntervalMs
    } : null,
    timestamp: Date.now()
  });
});

async function processQueue() {
  while (messageQueue.length > 0) {
    const msg = messageQueue[0];
    try {
      if (msg.type === 'device_update') {
        await Device.findOneAndUpdate({ id: msg.id }, msg.data);
      } else if (msg.type === 'mqtt_publish') {
        await aedes.publish(msg.message);
      } else if (msg.type === 'socket_broadcast') {
        io.emit('device-update', msg.data);
      }
      messageQueue.shift();
    } catch (e) {
      if (Date.now() - msg.timestamp > 300000) {
        console.warn('Dropping stale message from queue:', msg);
        messageQueue.shift();
      } else {
        break;
      }
    }
  }
}

setInterval(processQueue, 5000);

const PORT = 3001;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`MQTT over WebSocket available at ws://localhost:${PORT}/mqtt`);
  console.log(`Health check: http://localhost:${PORT}/api/health`);
});
