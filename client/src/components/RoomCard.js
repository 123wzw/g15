import LightDevice from './LightDevice';
import ACDevice from './ACDevice';
import CurtainDevice from './CurtainDevice';

function RoomCard({ room, devices, onControl }) {
  const renderDevice = (device) => {
    switch (device.type) {
      case 'light':
        return <LightDevice key={device.id} device={device} onControl={onControl} />;
      case 'ac':
        return <ACDevice key={device.id} device={device} onControl={onControl} />;
      case 'curtain':
        return <CurtainDevice key={device.id} device={device} onControl={onControl} />;
      default:
        return null;
    }
  };

  return (
    <div className="room-card">
      <div className="room-header">
        <span className="room-icon">{room.icon}</span>
        <h2>{room.name}</h2>
      </div>
      <div className="devices-list">
        {devices.map(device => renderDevice(device))}
      </div>
    </div>
  );
}

export default RoomCard;
