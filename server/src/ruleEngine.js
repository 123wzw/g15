const AutomationRule = require('./models/AutomationRule');
const Device = require('./models/Device');

class RuleEngine {
  constructor(mqttPublisher, ioEmitter) {
    this.mqttPublisher = mqttPublisher;
    this.ioEmitter = ioEmitter;
    this.currentStates = new Map();
    this.checkInterval = null;
    this.checkIntervalMs = 5000;
    this.isRunning = false;
  }

  async start() {
    if (this.isRunning) return;
    
    this.isRunning = true;
    await this.loadCurrentStates();
    
    this.checkInterval = setInterval(() => {
      this.evaluateAllRules();
    }, this.checkIntervalMs);
    
    console.log('Rule Engine started, checking every', this.checkIntervalMs, 'ms');
  }

  stop() {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
    }
    this.isRunning = false;
    console.log('Rule Engine stopped');
  }

  async loadCurrentStates() {
    try {
      const devices = await Device.find({});
      devices.forEach(device => {
        this.currentStates.set(device.id, {
          status: device.status,
          temperature: device.temperature,
          position: device.position,
          lastUpdated: device.lastUpdated
        });
      });
      console.log(`Loaded ${devices.length} device states into Rule Engine`);
    } catch (e) {
      console.error('Error loading device states:', e);
    }
  }

  updateDeviceState(deviceId, state) {
    this.currentStates.set(deviceId, {
      ...this.currentStates.get(deviceId),
      ...state,
      lastUpdated: new Date()
    });
  }

  async evaluateAllRules() {
    try {
      const rules = await AutomationRule.find({ enabled: true });
      for (const rule of rules) {
        await this.evaluateRule(rule);
      }
    } catch (e) {
      console.error('Error evaluating rules:', e);
    }
  }

  async evaluateRule(rule) {
    try {
      const result = this.evaluateConditions(rule.conditions, rule.operator);
      
      rule.lastEvaluated = new Date();
      await rule.save();

      if (result && this.canTrigger(rule)) {
        await this.triggerActions(rule);
      }
    } catch (e) {
      console.error(`Error evaluating rule ${rule.name}:`, e);
    }
  }

  evaluateConditions(conditions, operator) {
    if (!conditions || conditions.length === 0) return false;

    const results = conditions.map(condition => this.evaluateSingleCondition(condition));
    
    if (operator === 'AND') {
      return results.every(r => r);
    } else {
      return results.some(r => r);
    }
  }

  evaluateSingleCondition(condition) {
    const now = new Date();
    const currentTime = now.getHours() * 60 + now.getMinutes();

    switch (condition.type) {
      case 'temperature':
        return this.evaluateTemperatureCondition(condition);
      
      case 'time':
        return this.evaluateTimeCondition(condition, currentTime);
      
      case 'device_status':
        return this.evaluateDeviceStatusCondition(condition);
      
      default:
        return false;
    }
  }

  evaluateTemperatureCondition(condition) {
    const deviceState = this.currentStates.get(condition.deviceId);
    if (!deviceState || deviceState.temperature === undefined) return false;
    
    const currentTemp = deviceState.temperature;
    return this.compareValues(currentTemp, condition.operator, condition.value);
  }

  evaluateTimeCondition(condition, currentTime) {
    let conditionTime = condition.value;
    
    if (typeof conditionTime === 'string') {
      conditionTime = this.parseTimeString(conditionTime);
    }

    switch (condition.operator) {
      case 'after':
        return currentTime >= conditionTime;
      case 'before':
        return currentTime <= conditionTime;
      case 'between':
        const endTime = typeof condition.value2 === 'string' 
          ? this.parseTimeString(condition.value2) 
          : condition.value2;
        return currentTime >= conditionTime && currentTime <= endTime;
      default:
        return false;
    }
  }

  evaluateDeviceStatusCondition(condition) {
    const deviceState = this.currentStates.get(condition.deviceId);
    if (!deviceState) return false;

    const currentStatus = deviceState.status;
    return this.compareValues(currentStatus, condition.operator, condition.value);
  }

  compareValues(current, operator, target) {
    switch (operator) {
      case '>':
        return current > target;
      case '<':
        return current < target;
      case '=':
        return current == target;
      case '>=':
        return current >= target;
      case '<=':
        return current <= target;
      case '!=':
        return current != target;
      default:
        return false;
    }
  }

  parseTimeString(timeStr) {
    const parts = timeStr.split(':');
    return parseInt(parts[0]) * 60 + parseInt(parts[1] || 0);
  }

  canTrigger(rule) {
    if (!rule.triggerLimit) return true;

    const now = new Date();
    const { maxPerHour, lastTriggered, triggerCount } = rule.triggerLimit;

    if (!lastTriggered) return true;

    const oneHourAgo = new Date(now - 60 * 60 * 1000);
    
    if (lastTriggered < oneHourAgo) {
      rule.triggerLimit.triggerCount = 0;
      return true;
    }

    return triggerCount < maxPerHour;
  }

  async triggerActions(rule) {
    console.log(`Rule "${rule.name}" triggered! Executing ${rule.actions.length} actions`);

    rule.lastTriggered = new Date();
    if (rule.triggerLimit) {
      rule.triggerLimit.lastTriggered = new Date();
      rule.triggerLimit.triggerCount = (rule.triggerLimit.triggerCount || 0) + 1;
    }
    await rule.save();

    for (const action of rule.actions) {
      setTimeout(() => {
        this.executeAction(action);
      }, action.delay || 0);
    }

    if (this.ioEmitter) {
      this.ioEmitter.emit('rule-triggered', {
        ruleId: rule._id,
        ruleName: rule.name,
        timestamp: new Date(),
        actions: rule.actions
      });
    }
  }

  async executeAction(action) {
    try {
      console.log(`Executing action: ${action.type} on ${action.deviceId}`);

      let updateData = {};

      switch (action.type) {
        case 'turn_on':
          updateData = { status: 'on' };
          break;
        case 'turn_off':
          updateData = { status: 'off' };
          break;
        case 'set_temperature':
          updateData = { status: 'on', temperature: action.value };
          break;
        case 'set_position':
          updateData = { 
            status: action.value > 0 ? 'on' : 'off', 
            position: action.value 
          };
          break;
        default:
          console.log(`Unknown action type: ${action.type}`);
          return;
      }

      await Device.findOneAndUpdate(
        { id: action.deviceId },
        { ...updateData, lastUpdated: new Date() }
      );

      if (this.mqttPublisher) {
        const message = JSON.stringify(updateData);
        await this.mqttPublisher({
          topic: `smarthome/device/${action.deviceId}`,
          payload: Buffer.from(message),
          qos: 1,
          retain: true
        });
      }

      if (this.ioEmitter) {
        this.ioEmitter.emit('device-update', { 
          id: action.deviceId, 
          ...updateData, 
          timestamp: Date.now(),
          triggeredBy: 'automation'
        });
      }

      this.updateDeviceState(action.deviceId, updateData);

      console.log(`Action executed successfully: ${action.type} on ${action.deviceId}`);
    } catch (e) {
      console.error(`Error executing action ${action.type} on ${action.deviceId}:`, e);
    }
  }

  async evaluateRulesForDevice(deviceId) {
    try {
      const rules = await AutomationRule.find({
        enabled: true,
        $or: [
          { 'conditions.deviceId': deviceId },
          { 'actions.deviceId': deviceId }
        ]
      });

      for (const rule of rules) {
        await this.evaluateRule(rule);
      }
    } catch (e) {
      console.error('Error evaluating rules for device:', e);
    }
  }
}

module.exports = RuleEngine;
