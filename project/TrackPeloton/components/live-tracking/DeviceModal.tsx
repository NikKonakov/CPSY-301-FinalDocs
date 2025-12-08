/**
 * DeviceModal component - Modal for scanning and connecting to BLE devices
 * 
 * A full-screen modal that allows users to:
 * - Scan for available Bluetooth fitness sensors
 * - View discovered devices in a scrollable list
 * - Connect to selected devices (Heart Rate, Power, Cadence sensors)
 * - See real-time scan status
 * - Close modal and return to main screen
 * 
 * Features:
 * - Animated slide-in modal
 * - Scan status indicator
 * - Device count display
 * - Error tracking with Sentry
 * - Scrollable device list
 * 
 * @component
 * @module live-tracking
 */

import { liveTrackingStyles } from '@/_utils/css';
import * as Sentry from '@sentry/react-native';
import React from 'react';
import { Modal, ScrollView, Text, TouchableOpacity, View } from 'react-native';

/**
 * Device type from react-native-ble-plx library
 * @typedef {import('react-native-ble-plx').Device} Device
 */
type Device = import('react-native-ble-plx').Device;

/**
 * Props for DeviceModal component
 * 
 * @interface DeviceModalProps
 * @property {boolean} visible - Whether modal is visible
 * @property {Device[]} devices - Array of discovered BLE devices
 * @property {boolean} isScanning - Whether currently scanning for devices
 * @property {function} onClose - Callback to close the modal
 * @property {function} onConnectDevice - Callback when user selects a device to connect
 */
interface DeviceModalProps {
  visible: boolean;
  devices: Device[];
  isScanning: boolean;
  onClose: () => void;
  onConnectDevice: (device: Device) => void;
}

/**
 * DeviceModal - Renders BLE device scan and connection modal
 * 
 * @param {DeviceModalProps} props - Component props
 * @returns {JSX.Element} Modal with device list and scan controls
 * 
 * @example
 * ```tsx
 * <DeviceModal
 *   visible={isModalVisible}
 *   devices={discoveredDevices}
 *   isScanning={isScanning}
 *   onClose={() => setIsModalVisible(false)}
 *   onConnectDevice={(device) => connectToDevice(device)}
 * />
 * ```
 */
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
    <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={onClose}>
      <View style={liveTrackingStyles.modalOverlay}>
        <View style={liveTrackingStyles.modalContainer}>
          <View style={liveTrackingStyles.modalHeader}>
            <Text style={liveTrackingStyles.modalTitle}>Select Device to Connect</Text>
            <TouchableOpacity onPress={onClose} style={liveTrackingStyles.closeButton}>
              <Text style={liveTrackingStyles.closeButtonText}>✕</Text>
            </TouchableOpacity>
          </View>

          <View style={liveTrackingStyles.modalContent}>
            <Text style={liveTrackingStyles.scanStatusText}>
              {isScanning ? 'Scanning for Bluetooth devices...' : 'Scan completed'}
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
                      <Text style={liveTrackingStyles.modalDeviceId}>ID: {device.id}</Text>
                    </View>
                    <TouchableOpacity
                      style={liveTrackingStyles.modalConnectButton}
                      onPress={() => handleConnect(device)}
                    >
                      <Text style={liveTrackingStyles.modalConnectButtonText}>Connect</Text>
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
