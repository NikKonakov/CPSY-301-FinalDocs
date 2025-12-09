/**
 * ConnectedDevicesList component - Displays and manages connected BLE devices
 * 
 * Shows a list of currently connected Bluetooth fitness sensors with controls to:
 * - View all connected devices with names
 * - Disconnect individual devices
 * - Add new sensors via scan modal
 * - Disconnect all devices at once
 * 
 * Features:
 * - Device count badge
 * - Error tracking with Sentry
 * - Action buttons for device management
 * - Real-time connection status
 * 
 * @component
 * @module live-tracking
 */

import { liveTrackingStyles } from '@/_utils/css';
import * as Sentry from '@sentry/react-native';
import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

/**
 * BLE Device interface
 * @interface BLEDevice
 * @property {string} id - Unique device identifier
 * @property {string} name - Device name (e.g., "HR Monitor", "Power Meter")
 */
interface BLEDevice {
  id: string;
  name: string;
}

/**
 * Props for ConnectedDevicesList component
 * 
 * @interface ConnectedDevicesListProps
 * @property {BLEDevice[]} devices - Array of currently connected devices
 * @property {function} onDisconnect - Callback to disconnect a specific device
 * @property {function} onAddSensor - Callback to open device scan modal
 * @property {function} onDisconnectAll - Callback to disconnect all devices
 */
interface ConnectedDevicesListProps {
  devices: BLEDevice[];
  onDisconnect: (device: BLEDevice) => void;
  onAddSensor: () => void;
  onDisconnectAll: () => void;
}

/**
 * ConnectedDevicesList - Renders list of connected BLE devices with management controls
 * 
 * @param {ConnectedDevicesListProps} props - Component props
 * @returns {JSX.Element} Connected devices list with action buttons
 * 
 * @example
 * ```tsx
 * <ConnectedDevicesList
 *   devices={connectedDevices}
 *   onDisconnect={(device) => disconnectDevice(device)}
 *   onAddSensor={() => setModalVisible(true)}
 *   onDisconnectAll={() => disconnectAllDevices()}
 * />
 * ```
 */
const ConnectedDevicesList: React.FC<ConnectedDevicesListProps> = ({
  devices,
  onDisconnect,
  onAddSensor,
  onDisconnectAll,
}) => {
  const handleDisconnect = async (device: BLEDevice) => {
    try {
      await onDisconnect(device);
    } catch (error) {
      Sentry.captureException(error, {
        tags: { component: 'ConnectedDevicesList', action: 'disconnect' },
        extra: { deviceId: device.id, deviceName: device.name },
      });
    }
  };

  const handleDisconnectAll = async () => {
    try {
      await onDisconnectAll();
    } catch (error) {
      Sentry.captureException(error, {
        tags: { component: 'ConnectedDevicesList', action: 'disconnectAll' },
        extra: { deviceCount: devices.length },
      });
    }
  };

  return (
    <View style={liveTrackingStyles.connectedContainer}>
      <View style={liveTrackingStyles.connectedHeader}>
        <Text style={liveTrackingStyles.connectedTitle}>Connected Devices ({devices.length})</Text>
        <View style={liveTrackingStyles.headerButtons}>
          <TouchableOpacity style={liveTrackingStyles.addButton} onPress={onAddSensor}>
            <Text style={liveTrackingStyles.addButtonText}>+ Add Sensor</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={liveTrackingStyles.disconnectButton}
            onPress={handleDisconnectAll}
          >
            <Text style={liveTrackingStyles.disconnectButtonText}>Disconnect All</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={liveTrackingStyles.devicesList}>
        {devices.map((device) => (
          <View key={device.id} style={liveTrackingStyles.deviceItem}>
            <Text style={liveTrackingStyles.deviceName}>{device.name}</Text>
            <TouchableOpacity
              style={liveTrackingStyles.disconnectBtn}
              onPress={() => handleDisconnect(device)}
            >
              <Text style={liveTrackingStyles.disconnectBtnText}>Disconnect</Text>
            </TouchableOpacity>
          </View>
        ))}
      </View>
    </View>
  );
};

export default ConnectedDevicesList;
