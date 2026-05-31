function RuleCard({ rule, devices, onEdit, onDelete, onToggle, onTrigger }) {
  const getDeviceName = (deviceId) => {
    const device = devices.find(d => d.id === deviceId);
    return device ? device.name : deviceId;
  };

  const getConditionText = (condition) => {
    const deviceName = condition.deviceId ? getDeviceName(condition.deviceId) : '';
    
    switch (condition.type) {
      case 'temperature':
        return `🌡️ ${deviceName} ${condition.operator} ${condition.value}°C`;
      case 'time':
        if (condition.operator === 'between') {
          return `⏰ 时间在 ${condition.value} - ${condition.value2}`;
        }
        return `⏰ 时间${condition.operator === 'after' ? '晚于' : '早于'} ${condition.value}`;
      case 'device_status':
        const statusText = condition.value === 'on' ? '开启' : '关闭';
        return `📱 ${deviceName} ${condition.operator} ${statusText}`;
      default:
        return `${condition.type} ${condition.operator} ${condition.value}`;
    }
  };

  const getActionText = (action) => {
    const deviceName = getDeviceName(action.deviceId);
    
    switch (action.type) {
      case 'turn_on':
        return `🔛 开启 ${deviceName}`;
      case 'turn_off':
        return `🔴 关闭 ${deviceName}`;
      case 'set_temperature':
        return `🌡️ 设置 ${deviceName} 温度为 ${action.value}°C`;
      case 'set_position':
        return `🪟 设置 ${deviceName} 位置为 ${action.value}%`;
      default:
        return `${action.type} ${deviceName}`;
    }
  };

  const formatDate = (date) => {
    if (!date) return '从未';
    return new Date(date).toLocaleString('zh-CN');
  };

  return (
    <div className={`rule-card ${rule.enabled ? 'enabled' : 'disabled'}`}>
      <div className="rule-card-header">
      <div className="rule-card-title">
        <span className="rule-icon">⚙️</span>
        <h3>{rule.name}</h3>
      </div>
      <label className="switch">
        <input
          type="checkbox"
          checked={rule.enabled}
          onChange={(e) => onToggle(e.target.checked)}
        />
        <span className="slider round"></span>
      </label>
    </div>

    {rule.description && (
      <p className="rule-description">{rule.description}</p>
    )}

    <div className="rule-conditions">
      <div className="rule-section-title">
        <span className="condition-icon">📋</span>
        <span>触发条件 ({rule.operator})</span>
      </div>
      <div className="condition-list">
        {rule.conditions.map((condition, index) => (
          <div key={index} className="condition-item">
            {getConditionText(condition)}
          </div>
        ))}
      </div>
    </div>

    <div className="rule-actions">
      <div className="rule-section-title">
        <span className="action-icon">🎯</span>
        <span>执行动作</span>
      </div>
      <div className="action-list">
        {rule.actions.map((action, index) => (
          <div key={index} className="action-item">
          {getActionText(action)}
          {action.delay > 0 && ` (延迟 ${action.delay/1000}秒)`}
          </div>
        ))}
      </div>
    </div>

    <div className="rule-footer">
      <div className="rule-meta">
        <span>上次触发: {formatDate(rule.lastTriggered)}</span>
        <span>触发次数: {rule.triggerLimit?.triggerCount || 0}</span>
      </div>
      <div className="rule-actions-buttons">
        <button className="btn btn-small" onClick={onTrigger} title="立即触发">
          ▶️
        </button>
        <button className="btn btn-small" onClick={onEdit} title="编辑">
          ✏️
        </button>
        <button className="btn btn-small btn-danger" onClick={onDelete} title="删除">
          🗑️
        </button>
      </div>
    </div>
  );
}

export default RuleCard;
