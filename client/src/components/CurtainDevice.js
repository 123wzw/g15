function CurtainDevice({ device, onControl }) {
  const isOpen = device.status === 'on';
  const position = device.position || 0;

  const toggleCurtain = () => {
    onControl(device.id, { 
      status: isOpen ? 'off' : 'on',
      position: isOpen ? 0 : 100
    });
  };

  const adjustPosition = (delta) => {
    const newPosition = Math.max(0, Math.min(100, position + delta));
    onControl(device.id, { 
      position: newPosition,
      status: newPosition > 0 ? 'on' : 'off'
    });
  };

  return (
    <div className="device-item">
      <div className="device-info">
        <span className="device-icon">{isOpen ? '🪟' : '🎭'}</span>
        <div className="device-details">
          <div className="device-name">{device.name}</div>
          <div className={`device-status ${isOpen ? 'on' : ''}`}>
            {isOpen ? `已开启 (${position}%)` : '已关闭'}
          </div>
          <div className="curtain-controls">
            <button
              className="control-btn"
              onClick={() => adjustPosition(-10)}
              disabled={position <= 0}
            >
              -
            </button>
            <span className="position-display">{position}%</span>
            <button
              className="control-btn"
              onClick={() => adjustPosition(10)}
              disabled={position >= 100}
            >
              +
            </button>
          </div>
        </div>
      </div>
      <div className="device-controls">
        <button
          className={`toggle-btn ${isOpen ? 'on' : 'off'}`}
          onClick={toggleCurtain}
        />
      </div>
    </div>
  );
}

export default CurtainDevice;
