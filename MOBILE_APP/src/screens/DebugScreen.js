import React, {useState, useEffect} from 'react';
import {
  View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator,
} from 'react-native';
import {NativeModules} from 'react-native';

const {TFLiteModule} = NativeModules;

export default function DebugScreen({onBack}) {
  const [loading, setLoading] = useState(false);
  const [diagnostics, setDiagnostics] = useState(null);
  const [modelTests, setModelTests] = useState([]);
  const [logs, setLogs] = useState([]);
  const [moduleStatus, setModuleStatus] = useState('checking');

  useEffect(() => {
    checkModule();
  }, []);

  const addLog = (message, type = 'info') => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [...prev, {timestamp, message, type}]);
    console.log(`[${timestamp}] ${message}`);
  };

  const checkModule = async () => {
    addLog('Checking if TFLite module exists...', 'info');
    
    // Check if module exists
    if (typeof TFLiteModule === 'undefined' || TFLiteModule === null) {
      addLog('✗ TFLiteModule is undefined or null', 'error');
      setModuleStatus('missing');
      addLog('Available NativeModules: ' + Object.keys(NativeModules).join(', '), 'info');
      return;
    }
    
    addLog('✓ TFLiteModule object exists', 'success');
    addLog('Module methods: ' + Object.keys(TFLiteModule).join(', '), 'info');
    setModuleStatus('found');
    
    // Now run diagnostics
    runDiagnostics();
  };

  const runDiagnostics = async () => {
    setLoading(true);
    addLog('Starting diagnostics...', 'info');

    try {
      // Check if getDiagnostics exists
      if (typeof TFLiteModule.getDiagnostics !== 'function') {
        addLog('✗ getDiagnostics method not found', 'error');
        addLog('Available methods: ' + Object.keys(TFLiteModule).join(', '), 'info');
        setLoading(false);
        return;
      }
      
      addLog('Calling getDiagnostics()...', 'info');

      // Get diagnostics
      try {
        const diag = await TFLiteModule.getDiagnostics();
        setDiagnostics(diag);
        addLog('✓ Diagnostics retrieved', 'success');
        addLog(JSON.stringify(diag, null, 2), 'info');
      } catch (error) {
        addLog('✗ getDiagnostics() failed: ' + error.message, 'error');
        addLog('Error stack: ' + (error.stack || 'no stack'), 'error');
      }

      // Test models
      await testAllModels();

    } catch (error) {
      addLog('✗ Diagnostics failed: ' + error.message, 'error');
      addLog('Error stack: ' + (error.stack || 'no stack'), 'error');
    } finally {
      setLoading(false);
    }
  };

  const testAllModels = async () => {
    addLog('Testing models...', 'info');
    
    if (typeof TFLiteModule.testModel !== 'function') {
      addLog('✗ testModel method not found', 'error');
      return;
    }

    const modelsToTest = [
      {name: 'Plant Classifier', path: 'models/plant_name_classifier/mobilenetv2.tflite'},
      {name: 'Apple', path: 'models/apple/mobilenetv2.tflite'},
      {name: 'Tomato', path: 'models/tomato/mobilenetv2.tflite'},
    ];

    const results = [];

    for (const model of modelsToTest) {
      addLog(`Testing ${model.name}...`, 'info');
      try {
        const result = await TFLiteModule.testModel(model.path);
        results.push({...model, ...result});
        
        if (result.success) {
          addLog(`✓ ${model.name}: ${result.numClasses} classes`, 'success');
        } else {
          addLog(`✗ ${model.name}: ${result.error}`, 'error');
        }
      } catch (error) {
        addLog(`✗ ${model.name}: ${error.message}`, 'error');
        results.push({...model, success: false, error: error.message});
      }
    }

    setModelTests(results);
  };

  const clearLogs = () => {
    setLogs([]);
    addLog('Logs cleared', 'info');
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backButton}>
          <Text style={styles.backText}>← Back</Text>
        </Pressable>
        <Text style={styles.title}>Debug Console</Text>
        <Pressable onPress={checkModule} style={styles.refreshButton}>
          <Text style={styles.refreshText}>↻ Refresh</Text>
        </Pressable>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        {/* Module Status */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Native Module Status</Text>
          <View style={styles.card}>
            <View style={styles.statusRow}>
              <Text style={styles.statusLabel}>TFLiteModule:</Text>
              <Text style={[
                styles.statusValue,
                moduleStatus === 'found' && styles.statusGood,
                moduleStatus === 'missing' && styles.statusBad
              ]}>
                {moduleStatus === 'checking' && 'Checking...'}
                {moduleStatus === 'found' && '✓ Found'}
                {moduleStatus === 'missing' && '✗ Missing'}
              </Text>
            </View>
            {moduleStatus === 'found' && TFLiteModule && (
              <Text style={styles.methodsList}>
                Methods: {Object.keys(TFLiteModule).join(', ')}
              </Text>
            )}
            {moduleStatus === 'missing' && (
              <Text style={styles.errorText}>
                Native module not registered. Check MainApplication.java
              </Text>
            )}
          </View>
        </View>

        {/* Diagnostics Section */}
        {moduleStatus === 'found' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>System Diagnostics</Text>
            {diagnostics ? (
              <View style={styles.card}>
                <InfoRow label="Plant Model Exists" value={diagnostics.plantModelExists ? '✓ Yes' : '✗ No'} 
                         good={diagnostics.plantModelExists} />
                <InfoRow label="Image Size" value={diagnostics.imageSize} />
                <InfoRow label="Input Shape" value={diagnostics.expectedInputShape} />
                <InfoRow label="Preprocessing" value={diagnostics.preprocessing} />
                {diagnostics.plantModelError && (
                  <Text style={styles.errorText}>Error: {diagnostics.plantModelError}</Text>
                )}
              </View>
            ) : loading ? (
              <Text style={styles.loadingText}>Loading diagnostics...</Text>
            ) : (
              <Text style={styles.loadingText}>Diagnostics not loaded yet</Text>
            )}
          </View>
        )}

        {/* Model Tests Section */}
        {moduleStatus === 'found' && modelTests.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Model Tests</Text>
            {modelTests.map((test, index) => (
              <View key={index} style={[styles.card, styles.testCard]}>
                <View style={styles.testHeader}>
                  <Text style={styles.testName}>{test.name}</Text>
                  <View style={[styles.statusBadge, test.success ? styles.successBadge : styles.errorBadge]}>
                    <Text style={styles.statusText}>{test.success ? 'PASS' : 'FAIL'}</Text>
                  </View>
                </View>
                <Text style={styles.testPath}>{test.path}</Text>
                {test.success ? (
                  <>
                    <InfoRow label="Input Shape" value={test.inputShape} />
                    <InfoRow label="Output Shape" value={test.outputShape} />
                    <InfoRow label="Classes" value={test.numClasses.toString()} />
                  </>
                ) : (
                  <Text style={styles.errorText}>{test.error}</Text>
                )}
              </View>
            ))}
          </View>
        )}

        {/* Logs Section */}
        <View style={styles.section}>
          <View style={styles.logHeader}>
            <Text style={styles.sectionTitle}>Console Logs</Text>
            <Pressable onPress={clearLogs} style={styles.clearButton}>
              <Text style={styles.clearText}>Clear</Text>
            </Pressable>
          </View>
          <View style={styles.logContainer}>
            {logs.length > 0 ? (
              logs.map((log, index) => (
                <View key={index} style={styles.logEntry}>
                  <Text style={styles.logTime}>{log.timestamp}</Text>
                  <Text style={[
                    styles.logMessage,
                    log.type === 'error' && styles.logError,
                    log.type === 'success' && styles.logSuccess,
                  ]}>
                    {log.message}
                  </Text>
                </View>
              ))
            ) : (
              <Text style={styles.emptyText}>No logs yet</Text>
            )}
          </View>
        </View>

        {loading && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color="#2F7D4A" />
            <Text style={styles.loadingOverlayText}>Running diagnostics...</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function InfoRow({label, value, good}) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}:</Text>
      <Text style={[
        styles.infoValue,
        good !== undefined && (good ? styles.goodValue : styles.badValue)
      ]}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#0D1F17'},
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: '#162B22',
    borderBottomWidth: 1,
    borderBottomColor: '#2A4237',
  },
  backButton: {padding: 8},
  backText: {color: '#5DB97A', fontSize: 14, fontWeight: '600'},
  title: {color: '#E8F5EC', fontSize: 18, fontWeight: '800'},
  refreshButton: {padding: 8},
  refreshText: {color: '#5DB97A', fontSize: 14, fontWeight: '600'},
  content: {flex: 1},
  contentContainer: {padding: 16},
  section: {marginBottom: 24},
  sectionTitle: {color: '#B8D4C0', fontSize: 12, fontWeight: '800', letterSpacing: 1, marginBottom: 12},
  card: {
    backgroundColor: '#162B22',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#2A4237',
  },
  statusRow: {flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8},
  statusLabel: {color: '#7A9680', fontSize: 14, fontWeight: '600'},
  statusValue: {color: '#E8F5EC', fontSize: 14, fontWeight: '700'},
  statusGood: {color: '#5DB97A'},
  statusBad: {color: '#E57373'},
  methodsList: {color: '#7A9680', fontSize: 11, marginTop: 8, fontFamily: 'monospace'},
  testCard: {marginBottom: 12},
  testHeader: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8},
  testName: {color: '#E8F5EC', fontSize: 16, fontWeight: '700'},
  testPath: {color: '#7A9680', fontSize: 11, marginBottom: 12, fontFamily: 'monospace'},
  statusBadge: {paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6},
  successBadge: {backgroundColor: '#1A4D2E'},
  errorBadge: {backgroundColor: '#4D1A1A'},
  statusText: {color: '#E8F5EC', fontSize: 10, fontWeight: '800'},
  infoRow: {flexDirection: 'row', marginVertical: 4},
  infoLabel: {color: '#7A9680', fontSize: 13, minWidth: 120},
  infoValue: {color: '#E8F5EC', fontSize: 13, flex: 1, fontFamily: 'monospace'},
  goodValue: {color: '#5DB97A'},
  badValue: {color: '#E57373'},
  errorText: {color: '#E57373', fontSize: 12, marginTop: 8, fontFamily: 'monospace'},
  loadingText: {color: '#7A9680', fontSize: 13, fontStyle: 'italic'},
  logHeader: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12},
  clearButton: {paddingHorizontal: 12, paddingVertical: 6, backgroundColor: '#1A3328', borderRadius: 6},
  clearText: {color: '#7A9680', fontSize: 11, fontWeight: '600'},
  logContainer: {
    backgroundColor: '#0A1812',
    borderRadius: 8,
    padding: 12,
    maxHeight: 400,
    borderWidth: 1,
    borderColor: '#1A3328',
  },
  logEntry: {marginBottom: 8},
  logTime: {color: '#5A736A', fontSize: 10, fontFamily: 'monospace'},
  logMessage: {color: '#B8D4C0', fontSize: 12, fontFamily: 'monospace', marginTop: 2},
  logError: {color: '#E57373'},
  logSuccess: {color: '#5DB97A'},
  emptyText: {color: '#5A736A', fontSize: 12, fontStyle: 'italic', textAlign: 'center'},
  loadingOverlay: {
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#162B22',
    borderRadius: 12,
    marginTop: 16,
  },
  loadingOverlayText: {color: '#7A9680', marginTop: 12, fontSize: 13},
});
