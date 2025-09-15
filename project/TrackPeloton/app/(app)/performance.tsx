import React, { useState, useEffect } from 'react';
import { View, Text, Button, PermissionsAndroid, FlatList } from 'react-native';
import { BleManager, Device } from 'react-native-ble-plx';

/**
 * @returns React component for the main app screen, integrating Bluetooth functionality.
 */
const bluetoothtrack = () => {
  // Authentication state
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  // User data
  const [user, setUser] = useState<{ name: string; email: string } | null>(null);

  // Bluetooth state management
  const [bleManager, setBleManager] = useState(new BleManager());
  const [devices, setDevices] = useState<Device[]>([]);

  /**
   * useEffect hook to request Bluetooth permissions on component mount.
   * Also sets up a cleanup function to destroy the BleManager instance.
   */
  useEffect(() => {
    /**
     * Requests ACCESS_FINE_LOCATION permission for Bluetooth functionality.
     */
    const requestBluetoothPermissions = async () => {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          {
            title: 'Bluetooth Permission',
            message:
              'This app needs access to your location ' +
              'to use Bluetooth',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          }
        );
        if (granted === PermissionsAndroid.RESULTS.GRANTED) {
          console.log('Bluetooth permission granted');
        } else {
          console.log('Bluetooth permission denied');
        }
      } catch (err) {
        console.warn(err);
      }
    };

    requestBluetoothPermissions();

    // Cleanup function to destroy BleManager
    return () => {
      bleManager.destroy();
    };
  }, []);

  /**
   * Scans for nearby Bluetooth devices and updates the devices state.
   */
  const scanForDevices = () => {
    bleManager.startDeviceScan(null, null, (error, device) => {
      if (error) {
        console.log(error);
        return;
      }
      if (device) {
        console.log(device.name, device.id);
        setDevices((prevDevices) => {
          const deviceExists = prevDevices.some((d) => d.id === device.id);
          if (!deviceExists) {
            return [...prevDevices, device];
          }
          return prevDevices;
        });
      }
    });
  };

  /**
   * Mock login function to simulate user login.
   */
  const handleLogin = () => {
    setIsLoggedIn(true);
  };

  /**
   * Mock logout function to simulate user logout.
   */
  const handleLogout = () => {
    setIsLoggedIn(false);
    setUser(null);
  };

  return (
    <View>
      {isLoggedIn ? (
        <View>
          <Text>Welcome, {user?.name}!</Text>
          <Button title="Logout" onPress={handleLogout} />
          <Button title="Scan for Devices" onPress={scanForDevices} />
          <FlatList
            data={devices}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => <Text>{item.name}</Text>}
          />
        </View>
      ) : (
        <View>
          <Text>Please log in to continue</Text>
          <Button title="Log In" onPress={handleLogin} />
        </View>
      )}
    </View>
  );
};

export default bluetoothtrack;