import { liveTrackingStyles } from '@/_utils/css';
import * as Sentry from '@sentry/react-native';
import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

interface BLEDevice {
  id: string;
  name: string;
}

interface ConnectedDevicesListProps {
  devices: BLEDevice[];
  onDisconnect: (device: BLEDevice) => void;
  onAddSensor: () => void;
  onDisconnectAll: () => void;
}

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
        <Text style={liveTrackingStyles.connectedTitle}>
          Connected Devices ({devices.length})
        </Text>
        <View style={liveTrackingStyles.headerButtons}>
          <TouchableOpacity
            style={liveTrackingStyles.addButton}
            onPress={onAddSensor}
          >
            <Text style={liveTrackingStyles.addButtonText}>+ Add Sensor</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={liveTrackingStyles.disconnectButton}
            onPress={handleDisconnectAll}
          >
            <Text style={liveTrackingStyles.disconnectButtonText}>
              Disconnect All
            </Text>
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
              <Text style={liveTrackingStyles.disconnectBtnText}>
                Disconnect
              </Text>
            </TouchableOpacity>
          </View>
        ))}
      </View>
    </View>
  );
};

export default ConnectedDevicesList;
