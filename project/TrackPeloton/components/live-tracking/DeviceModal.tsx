import { liveTrackingStyles } from '@/_utils/css';
import * as Sentry from '@sentry/react-native';
import React from 'react';
import { Modal, ScrollView, Text, TouchableOpacity, View } from 'react-native';

// Device type from react-native-ble-plx
type Device = import('react-native-ble-plx').Device;

interface DeviceModalProps {
  visible: boolean;
  devices: Device[];
  isScanning: boolean;
  onClose: () => void;
  onConnectDevice: (device: Device) => void;
}

const DeviceModal: React.FC<DeviceModalProps> = ({
  visible,
  devices,
  isScanning,
  onClose,
  onConnectDevice,
}) => {
  const handleConnect = (device: Device) => {
    try {
      onConnectDevice(device);
    } catch (error) {
      Sentry.captureException(error, {
        tags: { component: 'DeviceModal', action: 'connect' },
        extra: { deviceId: device.id, deviceName: device.name },
      });
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={liveTrackingStyles.modalOverlay}>
        <View style={liveTrackingStyles.modalContainer}>
          <View style={liveTrackingStyles.modalHeader}>
            <Text style={liveTrackingStyles.modalTitle}>
              Select Device to Connect
            </Text>
            <TouchableOpacity
              onPress={onClose}
              style={liveTrackingStyles.closeButton}
            >
              <Text style={liveTrackingStyles.closeButtonText}>✕</Text>
            </TouchableOpacity>
          </View>

          <View style={liveTrackingStyles.modalContent}>
            <Text style={liveTrackingStyles.scanStatusText}>
              {isScanning
                ? 'Scanning for Bluetooth devices...'
                : 'Scan completed'}
            </Text>
            <Text style={liveTrackingStyles.deviceCountText}>
              Found {devices.length} device{devices.length !== 1 ? 's' : ''}
            </Text>

            {devices.length > 0 ? (
              <ScrollView style={liveTrackingStyles.modalDeviceList}>
                {devices.map((device) => (
                  <TouchableOpacity
                    key={device.id}
                    style={liveTrackingStyles.modalDeviceItem}
                    onPress={() => handleConnect(device)}
                  >
                    <View style={liveTrackingStyles.modalDeviceInfo}>
                      <Text style={liveTrackingStyles.modalDeviceName}>
                        {device.name || 'Unknown Device'}
                      </Text>
                      <Text style={liveTrackingStyles.modalDeviceId}>
                        ID: {device.id}
                      </Text>
                    </View>
                    <TouchableOpacity
                      style={liveTrackingStyles.modalConnectButton}
                      onPress={() => handleConnect(device)}
                    >
                      <Text style={liveTrackingStyles.modalConnectButtonText}>
                        Connect
                      </Text>
                    </TouchableOpacity>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            ) : (
              <Text style={liveTrackingStyles.noDevicesText}>
                No devices found. Make sure your device is discoverable.
              </Text>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default DeviceModal;
