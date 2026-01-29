import { useState } from 'react';

interface CalibrationPoint {
  imageX: number;
  imageY: number;
  lat: number;
  lng: number;
  name: string;
}

interface CalibrationModeProps {
  isActive: boolean;
  pendingClick: { x: number; y: number } | null;
  calibrationPoints: CalibrationPoint[];
  onAddPoint: (point: CalibrationPoint) => void;
  onClearPoints: () => void;
  onApplyCalibration: () => void;
  onClose: () => void;
}

// Known NYC landmarks for quick calibration
const KNOWN_LANDMARKS = [
  { name: 'One World Trade Center', lat: 40.7127, lng: -74.0134 },
  { name: 'Empire State Building', lat: 40.7484, lng: -73.9857 },
  { name: 'Chrysler Building', lat: 40.7516, lng: -73.9755 },
  { name: 'Flatiron Building', lat: 40.7410, lng: -73.9897 },
  { name: 'Brooklyn Bridge (Manhattan side)', lat: 40.7061, lng: -73.9969 },
  { name: 'Central Park South', lat: 40.7648, lng: -73.9763 },
  { name: 'Times Square', lat: 40.7580, lng: -73.9855 },
  { name: 'Grand Central Terminal', lat: 40.7527, lng: -73.9772 },
  { name: 'Statue of Liberty', lat: 40.6892, lng: -74.0445 },
];

export default function CalibrationMode({
  isActive,
  pendingClick,
  calibrationPoints,
  onAddPoint,
  onClearPoints,
  onApplyCalibration,
  onClose,
}: CalibrationModeProps) {
  const [selectedLandmark, setSelectedLandmark] = useState<typeof KNOWN_LANDMARKS[0] | null>(null);

  if (!isActive) return null;

  const handleConfirmPoint = () => {
    if (!pendingClick || !selectedLandmark) return;

    onAddPoint({
      imageX: pendingClick.x,
      imageY: pendingClick.y,
      lat: selectedLandmark.lat,
      lng: selectedLandmark.lng,
      name: selectedLandmark.name,
    });
    setSelectedLandmark(null);
  };

  return (
    <div className="calibration-panel">
      <div className="calibration-header">
        <h3>Calibration Mode</h3>
        <button className="close-btn" onClick={onClose}>&times;</button>
      </div>

      <div className="calibration-instructions">
        <p>Click on a known landmark on the map, then select which building it is from the list below.</p>
        <p><strong>Points set:</strong> {calibrationPoints.length}/2 minimum</p>
      </div>

      {pendingClick && (
        <div className="calibration-pending">
          <p>You clicked at image position: ({pendingClick.x.toLocaleString()}, {pendingClick.y.toLocaleString()})</p>
          <p>What landmark is this?</p>

          <select
            value={selectedLandmark?.name || ''}
            onChange={(e) => {
              const landmark = KNOWN_LANDMARKS.find(l => l.name === e.target.value);
              setSelectedLandmark(landmark || null);
            }}
          >
            <option value="">Select a landmark...</option>
            {KNOWN_LANDMARKS.map(landmark => (
              <option key={landmark.name} value={landmark.name}>
                {landmark.name}
              </option>
            ))}
          </select>

          <button
            className="confirm-btn"
            onClick={handleConfirmPoint}
            disabled={!selectedLandmark}
          >
            Confirm Point
          </button>
        </div>
      )}

      {calibrationPoints.length > 0 && (
        <div className="calibration-points">
          <h4>Calibration Points:</h4>
          <ul>
            {calibrationPoints.map((point, i) => (
              <li key={i}>
                {point.name} @ ({point.imageX.toLocaleString()}, {point.imageY.toLocaleString()})
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="calibration-actions">
        <button
          onClick={onApplyCalibration}
          disabled={calibrationPoints.length < 2}
          className="apply-btn"
        >
          Apply Calibration ({calibrationPoints.length < 2 ? `need ${2 - calibrationPoints.length} more` : 'ready'})
        </button>
        <button onClick={onClearPoints} className="clear-btn">
          Clear All Points
        </button>
      </div>
    </div>
  );
}
