function ACDevice({ device, onControl }) {
  const isOn = device.status === 'on';
  const temperature = device.temperature || 24;

  const toggleAC = () => {
    onControl(device.id, { status: isOn ? 'off' : 'on' });
  };

  const adjustTemp = (delta) => {
    const newTemp = Math.max(16, Math.min(30, temperature + delta));
    onControl(device.id, { temperature: newTemp });
  };

  return (
    <div className="device-item">
      <div className="device-info">
        <span className="device-icon">{isOn ? '❄️' : '🌡️'}</span>
        <div className="device-details">
          <div className="device-name">{device.name}</div>
          <div className={`device-status ${isOn ? 'on' : ''}`}>
            {isOn ? `运行中 - ${temperature}°C` : '已关闭'}
          </div>
          {isOn && (
            <div className="ac-controls">
              <button
                className="control-btn"
                onClick={() => adjustTemp(-1)}
                disabled={temperature <= 16}
              >
                -
              </button>
              <span className="temp-display">{temperature}°C</span>
              <button
                className="control-btn"
                onClick={() => adjustTemp(1)}
                disabled={temperature >= 30}
              >
                +
              </button>
            </div>
          )}
        </div>
      </div>
      <div className="device-controls">
        <button
          className={`toggle-btn ${isOn ? 'on' : 'off'}`}
          onClick={toggleAC}
        />
      </div>
    </div>
  );
}

export default ACDevice;
