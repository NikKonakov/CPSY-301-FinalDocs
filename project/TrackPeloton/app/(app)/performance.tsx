import React, { useState, useEffect } from 'react';
import { View, Text, Button, PermissionsAndroid } from 'react-native';
import { BleManager } from 'react-native-ble-plx';

/**
 * @returns React component for the main app screen, integrating Bluetooth functionality.
 * This component serves as the primary interface for the application, demonstrating
 * how to integrate Bluetooth Low Energy (BLE) functionality using the react-native-ble-plx library.
 * It includes features for scanning for nearby Bluetooth devices, displaying a list of discovered devices,
 * and simulating user authentication for development purposes.
 */
const App = () => {
  // Bypass authentication by setting isLoggedIn to true for development purposes
  // This allows developers to focus on the core functionality of the app without
  // needing to implement a full authentication system during development.
  const [isLoggedIn, setIsLoggedIn] = useState(true);

  // Mock user data for development
  // This state variable stores mock user data, including the user's name and email address.
  // It's used to simulate a logged-in user during development.
  const [user, setUser] = useState<{ name: string; email: string } | null>({
    name: 'Mock User',
    email: 'mockuser@example.com',
  });

  // Bluetooth state management
  // bleManager: Manages the Bluetooth Low Energy (BLE) communication.
  // devices: Stores an array of discovered Bluetooth devices, each containing an ID and name.
  const [bleManager, setBleManager] = useState(new BleManager());
  const [devices, setDevices] = useState<{ id: string; name: string | null }[]>([]);

  /**
   * useEffect hook to simulate fetching user data upon login.
   * This is a placeholder for actual data fetching logic.
   * In a real application, this hook would be responsible for fetching user data
   * from a remote server or local storage after the user has successfully logged in.
   */
  useEffect(() => {
    if (isLoggedIn) {
      // Simulate fetching user data
      setUser({
        name: 'Mock User',
        email: 'mockuser@example.com',
      });
    }
  }, [isLoggedIn]); // Only re-run the effect if isLoggedIn changes

  /**
   * useEffect hook to request Bluetooth permissions on component mount.
   * Also sets up a cleanup function to destroy the BleManager instance.
   * This hook is responsible for requesting the ACCESS_FINE_LOCATION permission,
   * which is required to use Bluetooth functionality on Android devices.
   * It also sets up a cleanup function to destroy the BleManager instance when the component unmounts,
   * which is important to prevent memory leaks.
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
  }, []); // Run only once on component mount

  /**
   * Scans for nearby Bluetooth devices and updates the devices state.
   * This function uses the BleManager instance to scan for nearby Bluetooth devices.
   * When a device is discovered, it's added to the devices state, which triggers a re-render of the component.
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
   * This function is a placeholder for actual login logic.
   * In a real application, this function would be responsible for authenticating the user
   * with a remote server or local storage.
   */
  const handleLogin = () => {
    setIsLoggedIn(true);
  };

  /**
   * Mock logout function to simulate user logout.
   * This function is a placeholder for actual logout logic.
   * In a real application, this function would be responsible for clearing the user's session
   * and redirecting them to the login screen.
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