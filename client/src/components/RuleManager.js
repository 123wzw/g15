import { useState } from 'react';
import RuleCard from './RuleCard';
import RuleEditor from './RuleEditor';

function RuleManager({ rules, devices, onSave, onDelete, onToggle, onTrigger }) {
  const [showEditor, setShowEditor] = useState(false);
  const [editingRule, setEditingRule] = useState(null);

  const handleAddRule = () => {
    setEditingRule(null);
    setShowEditor(true);
  };

  const handleEditRule = (rule) => {
    setEditingRule(rule);
    setShowEditor(true);
  };

  const handleSave = (rule) => {
    onSave(rule);
    setShowEditor(false);
    setEditingRule(null);
  };

  const handleCancel = () => {
    setShowEditor(false);
    setEditingRule(null);
  };

  const activeRules = rules.filter(r => r.enabled).length;

  return (
    <div className="rule-manager">
      <div className="rule-header">
        <div>
          <h2>⚙️ 自动化规则</h2>
          <p className="rule-subtitle">
            已启用 {activeRules} / {rules.length} 条规则
          </p>
        </div>
        <button className="btn btn-primary" onClick={handleAddRule}>
          ➕ 添加规则
        </button>
      </div>

      {rules.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">🤖</div>
          <h3>还没有自动化规则</h3>
          <p>创建您的第一条自动化规则，让智能家居更智能</p>
          <button className="btn btn-primary" onClick={handleAddRule}>
            创建第一条规则
          </button>
        </div>
      ) : (
        <div className="rules-grid">
          {rules.map(rule => (
            <RuleCard
              key={rule._id}
              rule={rule}
              devices={devices}
              onEdit={() => handleEditRule(rule)}
              onDelete={() => onDelete(rule._id)}
              onToggle={(enabled) => onToggle(rule._id, enabled)}
              onTrigger={() => onTrigger(rule._id)}
            />
          ))}
        </div>
      )}

      {showEditor && (
        <div className="modal-overlay" onClick={handleCancel}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <RuleEditor
              rule={editingRule}
              devices={devices}
              onSave={handleSave}
              onCancel={handleCancel}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default RuleManager;
