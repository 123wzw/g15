import { useState, useEffect } from 'react';
import io from 'socket.io-client';
import RoomCard from './components/RoomCard';
import RuleManager from './components/RuleManager';

const socket = io('http://localhost:3001');

function App() {
  const [devices, setDevices] = useState([]);
  const [rules, setRules] = useState([]);
  const [isConnected, setIsConnected] = useState(false);
  const [activeTab, setActiveTab] = useState('devices');

  useEffect(() => {
    socket.on('connect', () => {
      setIsConnected(true);
      socket.emit('get-devices');
      socket.emit('get-rules');
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
    });

    socket.on('devices-list', (data) => {
      setDevices(data);
    });

    socket.on('device-update', (data) => {
      setDevices(prev => 
        prev.map(device => 
          device.id === data.id ? { ...device, ...data } : device
        )
      );
    });

    socket.on('rules-list', (data) => {
      setRules(data);
    });

    socket.on('rule-created', (rule) => {
      setRules(prev => [...prev, rule]);
    });

    socket.on('rule-updated', (rule) => {
      setRules(prev => 
        prev.map(r => r._id === rule._id ? rule : r)
      );
    });

    socket.on('rule-deleted', (ruleId) => {
      setRules(prev => prev.filter(r => r._id !== ruleId));
    });

    socket.on('rule-triggered', (data) => {
      console.log('Rule triggered:', data);
    });

    return () => {
      socket.off('connect');
      socket.off('disconnect');
      socket.off('devices-list');
      socket.off('device-update');
      socket.off('rules-list');
      socket.off('rule-created');
      socket.off('rule-updated');
      socket.off('rule-deleted');
      socket.off('rule-triggered');
    };
  }, []);

  const controlDevice = (id, updates) => {
    socket.emit('control-device', { id, ...updates });
  };

  const getDevicesByRoom = (room) => {
    return devices.filter(d => d.room === room);
  };

  const rooms = [
    { id: 'livingroom', name: '客厅', icon: '🛋️' },
    { id: 'kitchen', name: '厨房', icon: '🍳' },
    { id: 'bedroom', name: '卧室', icon: '🛏️' }
  ];

  const saveRule = (rule) => {
    if (rule._id) {
      socket.emit('update-rule', rule);
    } else {
      socket.emit('create-rule', rule);
    }
  };

  const deleteRule = (ruleId) => {
    socket.emit('delete-rule', ruleId);
  };

  const toggleRule = (ruleId, enabled) => {
    socket.emit('toggle-rule', { ruleId, enabled });
  };

  const triggerRule = (ruleId) => {
    socket.emit('trigger-rule', ruleId);
  };

  return (
    <div className="App">
      <div className="app-header">
        <h1>🏠 智能家居管理系统</h1>
        <p>远程控制您家中的所有智能设备</p>
      </div>

      <div className="connection-status">
        <div className={`status-dot ${isConnected ? 'connected' : 'disconnected'}`}></div>
        <span>{isConnected ? '已连接到服务器' : '连接断开'}</span>
      </div>

      <div className="tabs">
        <button 
          className={`tab-btn ${activeTab === 'devices' ? 'active' : ''}`}
          onClick={() => setActiveTab('devices')}
        >
          📱 设备控制
        </button>
        <button 
          className={`tab-btn ${activeTab === 'rules' ? 'active' : ''}`}
          onClick={() => setActiveTab('rules')}
        >
          ⚙️ 自动化规则
          {rules.filter(r => r.enabled).length > 0 && (
            <span className="badge">{rules.filter(r => r.enabled).length}</span>
          )}
        </button>
      </div>

      {activeTab === 'devices' && (
        <>
          <div className="house-container">
            {rooms.map(room => (
              <RoomCard
                key={room.id}
                room={room}
                devices={getDevicesByRoom(room.id)}
                onControl={controlDevice}
              />
            ))}
          </div>

          <div className="unity-preview">
            <h2>🎮 3D 虚拟场景预览</h2>
            <div className="unity-placeholder">
              <div className="icon">🏗️</div>
              <h3>Unity WebGL 场景</h3>
              <p>
                在此处嵌入 Unity WebGL 构建。您可以在 Unity 编辑器中打开 unity-smarthome 项目，
                构建为 WebGL 后将构建文件部署到服务器即可在此处显示 3D 虚拟房屋场景。
              </p>
            </div>
          </div>
        </>
      )}

      {activeTab === 'rules' && (
        <RuleManager
          rules={rules}
          devices={devices}
          onSave={saveRule}
          onDelete={deleteRule}
          onToggle={toggleRule}
          onTrigger={triggerRule}
        />
      )}
    </div>
  );
}

export default App;
