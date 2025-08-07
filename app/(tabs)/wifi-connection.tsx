import { MaterialCommunityIcons } from '@expo/vector-icons';
import { BarCodeScanner } from 'expo-barcode-scanner';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import TcpSocket from 'react-native-tcp-socket';
import WifiManager from 'react-native-wifi-reborn';

export default function WifiConnection() {
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [scanned, setScanned] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [connected, setConnected] = useState(false);
  const [ssid, setSsid] = useState('');
  const [socketClient, setSocketClient] = useState<any>(null);
  const socketRef = useRef<any>(null);

  // Request camera permission
  useEffect(() => {
    (async () => {
      const { status } = await BarCodeScanner.requestPermissionsAsync();
      setHasPermission(status === 'granted');
    })();
  }, []);

  // Parse QR code data
  const parseWifiQR = (data: string) => {
    // Format: WIFI:S:SSID;T:WPA;P:password;;
    try {
      const ssidMatch = data.match(/S:(.*?);/);
      const passwordMatch = data.match(/P:(.*?);/);
      
      if (!ssidMatch || !passwordMatch) {
        throw new Error('Invalid QR code format');
      }
      
      return {
        ssid: ssidMatch[1],
        password: passwordMatch[1]
      };
    } catch (error) {
      Alert.alert('Invalid QR Code', 'Please scan a valid WiFi QR code from your E-Cleaning device');
      setScanned(false);
      return null;
    }
  };

  // Handle QR scan
  const handleBarCodeScanned = ({ data }: { data: string }) => {
    setScanned(true);
    const wifiCredentials = parseWifiQR(data);
    
    if (wifiCredentials) {
      connectToDevice(wifiCredentials.ssid, wifiCredentials.password);
    }
  };

  // Connect to WiFi and device
  const connectToDevice = async (ssid: string, password: string) => {
    try {
      setConnecting(true);
      setSsid(ssid);
      
      // Connect to WiFi network
      await WifiManager.connectToProtectedSSID(ssid, password, false);
      
      // Create TCP socket connection to Pi
      const client = TcpSocket.createConnection(
        { host: '192.168.4.1', port: 8080 },
        () => {
          console.log('Connected to Raspberry Pi');
          setConnected(true);
          setConnecting(false);
          setSocketClient(client);
          socketRef.current = client;
          
          // Send initial message
          client.write('CONNECT:APP');
          
          // Set up data listener
          client.on('data', (data) => {
            console.log('Received:', data.toString());
            // Handle incoming data here
          });
        }
      );
      
      // Handle errors
      client.on('error', (error) => {
        console.error('Connection error:', error);
        Alert.alert('Connection Error', 'Failed to connect to device: ' + error.message);
        setConnecting(false);
      });
      
      // Handle close
      client.on('close', () => {
        console.log('Connection closed');
        setConnected(false);
      });
      
    } catch (error) {
      console.error('Connection failed:', error);
      Alert.alert('Connection Failed', error.message || 'Failed to connect to device');
      setConnecting(false);
      setScanned(false);
    }
  };

  // Disconnect from device
  const disconnectDevice = () => {
    if (socketRef.current) {
      socketRef.current.destroy();
      socketRef.current = null;
    }
    setConnected(false);
    setScanned(false);
  };

  // Clean up socket on unmount
  useEffect(() => {
    return () => {
      if (socketRef.current) {
        socketRef.current.destroy();
      }
    };
  }, []);

  // Render scanner
  if (hasPermission === null) {
    return (
      <View style={styles.container}>
        <Text>Requesting camera permission...</Text>
      </View>
    );
  }

  if (hasPermission === false) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>Camera permission not granted</Text>
        <Text style={styles.helpText}>
          Please enable camera access in your device settings to scan QR codes
        </Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {/* Header Section */}
      <View style={styles.header}>
        <MaterialCommunityIcons name="wifi" size={32} color="#3498db" />
        <Text style={styles.title}>Device Connection</Text>
        <Text style={styles.subtitle}>Connect to your E-Cleaning device</Text>
      </View>

      {/* Connection Status Card */}
      <View style={styles.statusCard}>
        <View style={styles.statusHeader}>
          <MaterialCommunityIcons 
            name={connected ? "wifi" : "wifi-off"} 
            size={28} 
            color={connected ? "#2ecc71" : "#e74c3c"} 
          />
          <Text style={styles.statusTitle}>
            {connected ? "Connected" : "Not Connected"}
          </Text>
        </View>
        
        {connected ? (
          <View style={styles.connectionDetails}>
            <Text style={styles.connectedDeviceName}>{ssid}</Text>
            <Text style={styles.connectedDeviceAddress}>192.168.4.1:8080</Text>
            
            <TouchableOpacity 
              style={[styles.button, styles.disconnectButton]}
              onPress={disconnectDevice}
              disabled={connecting}
            >
              {connecting ? (
                <ActivityIndicator color="white" />
              ) : (
                <>
                  <MaterialCommunityIcons name="link-off" size={20} color="white" />
                  <Text style={styles.buttonText}>Disconnect</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        ) : scanned ? (
          <View style={styles.connectionDetails}>
            <Text style={styles.connectingText}>
              {connecting ? "Connecting to device..." : "Scan failed, try again"}
            </Text>
            {connecting && <ActivityIndicator size="large" color="#3498db" />}
            <TouchableOpacity 
              style={styles.scanAgainButton}
              onPress={() => setScanned(false)}
            >
              <Text style={styles.scanAgainText}>Scan Again</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <Text style={styles.connectionHint}>
            Scan the QR code on your E-Cleaning device
          </Text>
        )}
      </View>

      {/* QR Scanner Section */}
      {!scanned && !connected && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Scan QR Code</Text>
          </View>
          
          <View style={styles.scannerContainer}>
            <BarCodeScanner
              onBarCodeScanned={scanned ? undefined : handleBarCodeScanned}
              style={styles.scanner}
            />
            <View style={styles.scannerOverlay}>
              <View style={styles.scannerFrame} />
              <Text style={styles.scannerText}>Align QR code within frame</Text>
            </View>
          </View>
        </View>
      )}

      {/* Connection Help Section */}
      <View style={styles.helpCard}>
        <View style={styles.helpHeader}>
          <MaterialCommunityIcons name="help-circle" size={24} color="#3498db" />
          <Text style={styles.helpTitle}>Connection Help</Text>
        </View>
        <View style={styles.helpItem}>
          <View style={styles.bulletPoint} />
          <Text style={styles.helpText}>Ensure your device is powered on</Text>
        </View>
        <View style={styles.helpItem}>
          <View style={styles.bulletPoint} />
          <Text style={styles.helpText}>Position QR code within the camera frame</Text>
        </View>
        <View style={styles.helpItem}>
          <View style={styles.bulletPoint} />
          <Text style={styles.helpText}>Keep your phone within 1 meter of the device</Text>
        </View>
        <View style={styles.helpItem}>
          <View style={styles.bulletPoint} />
          <Text style={styles.helpText}>Ensure good lighting for QR scanning</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#f8f9fa',
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    alignItems: 'center',
    marginBottom: 20,
    padding: 10,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 10,
    color: '#2c3e50',
  },
  subtitle: {
    fontSize: 16,
    color: '#7f8c8d',
    marginTop: 5,
    textAlign: 'center',
  },
  statusCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  statusTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 10,
    color: '#2c3e50',
  },
  connectionDetails: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  connectedDeviceName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginTop: 5,
  },
  connectedDeviceAddress: {
    fontSize: 14,
    color: '#7f8c8d',
    marginBottom: 20,
  },
  connectingText: {
    fontSize: 16,
    color: '#3498db',
    marginVertical: 20,
    textAlign: 'center',
  },
  connectionHint: {
    fontSize: 16,
    color: '#7f8c8d',
    textAlign: 'center',
    marginVertical: 10,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 25,
    borderRadius: 30,
    marginTop: 10,
  },
  disconnectButton: {
    backgroundColor: '#e74c3c',
  },
  buttonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
    marginLeft: 8,
  },
  scanAgainButton: {
    marginTop: 20,
    paddingVertical: 10,
    paddingHorizontal: 20,
    backgroundColor: '#f0f0f0',
    borderRadius: 20,
  },
  scanAgainText: {
    color: '#3498db',
    fontWeight: 'bold',
  },
  section: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  scannerContainer: {
    height: 300,
    borderRadius: 16,
    overflow: 'hidden',
    position: 'relative',
  },
  scanner: {
    flex: 1,
  },
  scannerOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scannerFrame: {
    width: 250,
    height: 250,
    borderWidth: 2,
    borderColor: '#3498db',
    borderRadius: 16,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  scannerText: {
    marginTop: 20,
    fontSize: 16,
    color: 'white',
    fontWeight: 'bold',
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  helpCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  helpHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  helpTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 10,
    color: '#2c3e50',
  },
  helpItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  bulletPoint: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#3498db',
    marginTop: 8,
    marginRight: 12,
  },
  helpText: {
    fontSize: 14,
    color: '#2c3e50',
    flex: 1,
  },
  errorText: {
    fontSize: 18,
    color: '#e74c3c',
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 10,
  },
});