import React, { useState, useEffect } from 'react';
import { View, Text, Button, PermissionsAndroid } from 'react-native';
import { BleManager } from 'react-native-ble-plx';

const App = () => {
  // Bypass authentication by setting isLoggedIn to true
  const [isLoggedIn, setIsLoggedIn] = useState(true);

  // Mock user data
  const [user, setUser] = useState<{ name: string; email: string } | null>({
    name: 'Mock User',
    email: 'mockuser@example.com',
  });

  // Bluetooth state
  const [bleManager, setBleManager] = useState(new BleManager());
  const [devices, setDevices] = useState<{ id: string; name: string | null }[]>([]);

  // useEffect to simulate fetching user data (no actual API call)
  useEffect(() => {
    if (isLoggedIn) {
      // Simulate fetching user data
      setUser({
        name: 'Mock User',
        email: 'mockuser@example.com',
      });
    }
  }, [isLoggedIn]);

  // Request Bluetooth permissions
  useEffect(() => {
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

  // Scan for devices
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

  // Mock login function
  const handleLogin = () => {
    setIsLoggedIn(true);
  };

  // Mock logout function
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

