import { useState, useEffect } from 'react';

function RuleEditor({ rule, devices, onSave, onCancel }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [operator, setOperator] = useState('AND');
  const [conditions, setConditions] = useState([]);
  const [actions, setActions] = useState([]);
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    if (rule) {
      setName(rule.name || '');
      setDescription(rule.description || '');
      setOperator(rule.operator || 'AND');
      setConditions(rule.conditions || []);
      setActions(rule.actions || []);
      setEnabled(rule.enabled !== false);
    }
  }, [rule]);

  const conditionTypes = [
    { value: 'temperature', label: '🌡️ 温度', icon: '🌡️' },
    { value: 'time', label: '⏰ 时间', icon: '⏰' },
    { value: 'device_status', label: '📱 设备状态', icon: '📱' }
  ];

  const temperatureOperators = [
    { value: '>', label: '大于 (>)' },
    { value: '<', label: '小于 (<)' },
    { value: '>=', label: '大于等于 (>=)' },
    { value: '<=', label: '小于等于 (<=)' },
    { value: '=', label: '等于 (=)' }
  ];

  const timeOperators = [
    { value: 'after', label: '之后' },
    { value: 'before', label: '之前' },
    { value: 'between', label: '在...之间' }
  ];

  const statusOperators = [
    { value: '=', label: '等于' },
    { value: '!=', label: '不等于' }
  ];

  const actionTypes = [
    { value: 'turn_on', label: '🔛 开启设备' },
    { value: 'turn_off', label: '🔴 关闭设备' },
    { value: 'set_temperature', label: '🌡️ 设置温度' },
    { value: 'set_position', label: '🪟 设置位置' }
  ];

  const acDevices = devices.filter(d => d.type === 'ac');
  const curtainDevices = devices.filter(d => d.type === 'curtain');

  const addCondition = () => {
    setConditions([...conditions, {
      type: 'temperature',
      operator: '>',
      value: 25,
      deviceId: acDevices[0]?.id || ''
    }]);
  };

  const removeCondition = (index) => {
    setConditions(conditions.filter((_, i) => i !== index));
  };

  const updateCondition = (index, field, value) => {
    const newConditions = [...conditions];
    newConditions[index] = { ...newConditions[index], [field]: value };
    setConditions(newConditions);
  };

  const addAction = () => {
    setActions([...actions, {
      type: 'turn_on',
      deviceId: devices[0]?.id || '',
      value: null,
      delay: 0
    }]);
  };

  const removeAction = (index) => {
    setActions(actions.filter((_, i) => i !== index));
  };

  const updateAction = (index, field, value) => {
    const newActions = [...actions];
    newActions[index] = { ...newActions[index], [field]: value };
    setActions(newActions);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!name.trim()) {
      alert('请输入规则名称');
      return;
    }
    if (conditions.length === 0) {
      alert('请至少添加一个条件');
      return;
    }
    if (actions.length === 0) {
      alert('请至少添加一个动作');
      return;
    }

    const ruleData = {
      ...(rule?._id && { _id: rule._id }),
      name: name.trim(),
      description: description.trim(),
      operator,
      conditions,
      actions,
      enabled
    };

    onSave(ruleData);
  };

  const renderConditionEditor = (condition, index) => {
    return (
      <div key={index} className="condition-editor">
        <div className="condition-row">
          <select
            value={condition.type}
            onChange={(e) => {
              const newType = e.target.value;
              let newCondition = { type: newType, operator: '>', value: '' };
              
              if (newType === 'temperature') {
                newCondition.operator = '>';
                newCondition.value = 25;
                newCondition.deviceId = acDevices[0]?.id || '';
              } else if (newType === 'time') {
                newCondition.operator = 'after';
                newCondition.value = '20:00';
              } else if (newType === 'device_status') {
                newCondition.operator = '=';
                newCondition.value = 'on';
                newCondition.deviceId = devices[0]?.id || '';
              }
              
              updateCondition(index, '', newCondition);
            }}
          >
            {conditionTypes.map(t => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>

          {condition.type === 'temperature' && (
            <>
              <select
                value={condition.deviceId}
                onChange={(e) => updateCondition(index, 'deviceId', e.target.value)}
              >
                {acDevices.map(d => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
              <select
                value={condition.operator}
                onChange={(e) => updateCondition(index, 'operator', e.target.value)}
              >
                {temperatureOperators.map(o => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
              <input
                type="number"
                min="16"
                max="35"
                value={condition.value}
                onChange={(e) => updateCondition(index, 'value', parseInt(e.target.value))}
              />
              <span>°C</span>
            </>
          )}

          {condition.type === 'time' && (
            <>
              <select
                value={condition.operator}
                onChange={(e) => updateCondition(index, 'operator', e.target.value)}
              >
                {timeOperators.map(o => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
              <input
                type="time"
                value={condition.value}
                onChange={(e) => updateCondition(index, 'value', e.target.value)}
              />
              {condition.operator === 'between' && (
                <>
                  <span>-</span>
                  <input
                    type="time"
                    value={condition.value2 || ''}
                    onChange={(e) => updateCondition(index, 'value2', e.target.value)}
                  />
                </>
              )}
            </>
          )}

          {condition.type === 'device_status' && (
            <>
              <select
                value={condition.deviceId}
                onChange={(e) => updateCondition(index, 'deviceId', e.target.value)}
              >
                {devices.map(d => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
              <select
                value={condition.operator}
                onChange={(e) => updateCondition(index, 'operator', e.target.value)}
              >
                {statusOperators.map(o => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
              <select
                value={condition.value}
                onChange={(e) => updateCondition(index, 'value', e.target.value)}
              >
                <option value="on">开启</option>
                <option value="off">关闭</option>
              </select>
            </>
          )}

          <button
            type="button"
            className="btn btn-small btn-danger"
            onClick={() => removeCondition(index)}
          >
            ✕
          </button>
        </div>
      </div>
    );
  };

  const renderActionEditor = (action, index) => {
    return (
      <div key={index} className="action-editor">
        <div className="action-row">
          <select
            value={action.type}
            onChange={(e) => {
              const newType = e.target.value;
              let newAction = { ...action, type: newType };
              
              if (newType === 'set_temperature') {
                newAction.value = 24;
                newAction.deviceId = acDevices[0]?.id || action.deviceId;
              } else if (newType === 'set_position') {
                newAction.value = 100;
                newAction.deviceId = curtainDevices[0]?.id || action.deviceId;
              }
              
              updateAction(index, '', newAction);
            }}
          >
            {actionTypes.map(t => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>

          <select
            value={action.deviceId}
            onChange={(e) => updateAction(index, 'deviceId', e.target.value)}
          >
            {devices.map(d => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>

          {(action.type === 'set_temperature') && (
            <>
              <input
                type="number"
                min="16"
                max="30"
                value={action.value}
                onChange={(e) => updateAction(index, 'value', parseInt(e.target.value))}
              />
              <span>°C</span>
            </>
          )}

          {action.type === 'set_position' && (
            <>
              <input
                type="number"
                min="0"
                max="100"
                value={action.value}
                onChange={(e) => updateAction(index, 'value', parseInt(e.target.value))}
              />
              <span>%</span>
            </>
          )}

          <div className="delay-input">
            <label>延迟:</label>
            <input
              type="number"
              min="0"
              step="1000"
              value={action.delay || 0}
              onChange={(e) => updateAction(index, 'delay', parseInt(e.target.value))}
            />
            <span>毫秒</span>
          </div>

          <button
            type="button"
            className="btn btn-small btn-danger"
            onClick={() => removeAction(index)}
          >
            ✕
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="rule-editor">
      <div className="editor-header">
        <h2>{rule ? '✏️ 编辑规则' : '➕ 创建新规则'}</h2>
        <button type="button" className="btn-close" onClick={onCancel}>✕</button>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>规则名称 *</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="例如：晚上自动开空调"
          />
        </div>

        <div className="form-group">
          <label>描述</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="描述这条规则的作用..."
            rows="2"
          />
        </div>

        <div className="form-group">
          <label>
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
            />
            启用规则
          </label>
        </div>

        <div className="form-group">
          <div className="section-header">
            <label>触发条件 *</label>
            <div className="operator-select">
              <label>条件关系:</label>
              <select value={operator} onChange={(e) => setOperator(e.target.value)}>
                <option value="AND">全部满足 (AND)</option>
                <option value="OR">任一满足 (OR)</option>
              </select>
            </div>
          </div>
          
          <div className="conditions-list">
            {conditions.map((condition, index) => renderConditionEditor(condition, index))}
          </div>
          
          <button type="button" className="btn btn-secondary" onClick={addCondition}>
            ➕ 添加条件
          </button>
        </div>

        <div className="form-group">
          <div className="section-header">
            <label>执行动作 *</label>
          </div>
          
          <div className="actions-list">
            {actions.map((action, index) => renderActionEditor(action, index))}
          </div>
          
          <button type="button" className="btn btn-secondary" onClick={addAction}>
            ➕ 添加动作
          </button>
        </div>

        <div className="editor-footer">
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            取消
          </button>
          <button type="submit" className="btn btn-primary">
            {rule ? '保存修改' : '创建规则'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default RuleEditor;
