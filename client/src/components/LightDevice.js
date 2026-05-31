function LightDevice({ device, onControl }) {
  const isOn = device.status === 'on';

  const toggleLight = () => {
    onControl(device.id, { status: isOn ? 'off' : 'on' });
  };

  return (
    <div className="device-item">
      <div className="device-info">
        <span className="device-icon">{isOn ? '💡' : '🔦'}</span>
        <div className="device-details">
          <div className="device-name">{device.name}</div>
          <div className={`device-status ${isOn ? 'on' : ''}`}>
            {isOn ? '已开启' : '已关闭'}
          </div>
        </div>
      </div>
      <div className="device-controls">
        <button
          className={`toggle-btn ${isOn ? 'on' : 'off'}`}
          onClick={toggleLight}
        />
      </div>
    </div>
  );
}

export default LightDevice;
