import React, { useState, useEffect } from 'react';
import { View, Text, Button, PermissionsAndroid } from 'react-native';
import { BleManager } from 'react-native-ble-plx';

/**
 * @returns React component for the main app screen, integrating Bluetooth functionality.
 */
const App = () => {
  // Bypass authentication by setting isLoggedIn to true for development purposes
  const [isLoggedIn, setIsLoggedIn] = useState(true);

  // Mock user data for development
  const [user, setUser] = useState<{ name: string; email: string } | null>({
    name: 'Mock User',
    email: 'mockuser@example.com',
  });

  // Bluetooth state management
  const [bleManager, setBleManager] = useState(new BleManager());
  const [devices, setDevices] = useState<{ id: string; name: string | null }[]>([]);

  /**
   * useEffect hook to simulate fetching user data upon login.
   * This is a placeholder for actual data fetching logic.
   */
  useEffect(() => {
    if (isLoggedIn) {
      // Simulate fetching user data
      setUser({
        name: 'Mock User',
        email: 'mockuser@example.com',
      });
    }
  }, [isLoggedIn]);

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
        setDevices((prevDevices) => [...prevDevices, { id: device.id, name: device.name }]);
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
          {devices.map((device) => (
            <Text key={device.id}>{device.name}</Text>
          ))}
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

export default App;