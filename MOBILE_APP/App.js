import React, {useState, useEffect} from 'react';
import {
  SafeAreaView, ScrollView, View, Text, StyleSheet, Pressable,
  Image, ActivityIndicator, StatusBar, Alert,
} from 'react-native';
import {launchCamera, launchImageLibrary} from 'react-native-image-picker';
import {analyzeImageAPI, checkAPIStatus, getAPIInfo} from './src/services/apiService';
import DebugScreen from './src/screens/DebugScreen';

export default function App() {
  const [photo, setPhoto] = useState(null);
  const [loading, setLoading] = useState(false);
  const [stage, setStage] = useState('');
  const [result, setResult] = useState(null);
  const [apiReady, setApiReady] = useState(false);
  const [showDebug, setShowDebug] = useState(false);

  if (showDebug) {
    return <DebugScreen onBack={() => setShowDebug(false)} />;
  }

  // Check API status on app start
  useEffect(() => {
    const init = async () => {
      try {
        setStage('Checking API connection...');
        console.log('App starting, checking API...');
        const apiInfo = getAPIInfo();
        console.log('API Info:', apiInfo);
        
        const isOnline = await checkAPIStatus();
        setApiReady(isOnline);
        setStage('');
        
        if (isOnline) {
          console.log('✓ API is online and ready');
        } else {
          console.warn('✗ API is offline or unreachable');
          Alert.alert(
            'API Unavailable',
            'Could not connect to PlantDocAI API. Please check your internet connection.',
            [
              {text: 'Continue Anyway', onPress: () => setApiReady(true)},
              {text: 'Retry', onPress: init},
            ]
          );
        }
      } catch (error) {
        console.error('Failed to initialize:', error);
        setStage('');
        setApiReady(true); // Allow to continue
      }
    };
    init();
  }, []);

  const chooseImage = async () => {
    if (!apiReady) {
      Alert.alert('Please wait', 'API is still initializing...');
      return;
    }
    const response = await launchImageLibrary({
      mediaType: 'photo', selectionLimit: 1, quality: 0.9,
    });
    handlePickerResponse(response);
  };

  const takePhoto = async () => {
    if (!apiReady) {
      Alert.alert('Please wait', 'API is still initializing...');
      return;
    }
    const response = await launchCamera({
      mediaType: 'photo', saveToPhotos: false, quality: 0.9,
    });
    handlePickerResponse(response);
  };

  const handlePickerResponse = response => {
    if (response.didCancel) return;
    if (response.errorCode) {
      Alert.alert('Unable to open image', response.errorMessage || 'Please try again.');
      return;
    }
    const asset = response.assets && response.assets[0];
    if (!asset?.uri) {
      Alert.alert('Image unavailable', 'Please choose another image.');
      return;
    }
    setPhoto(asset);
    setResult(null);
  };

  const runAnalysis = async () => {
    if (!photo?.uri || !apiReady) return;
    setLoading(true);
    setResult(null);
    setStage('Uploading image...');
    console.log('Starting analysis...');
    try {
      setStage('Analyzing with AI...');
      const output = await analyzeImageAPI(photo);
      console.log('Analysis output:', output);
      
      if (output.status === 'error') {
        throw new Error(output.message || 'Analysis failed');
      }
      
      setResult(output);
    } catch (error) {
      console.error('Analysis error:', error);
      console.error('Error stack:', error.stack);
      Alert.alert(
        'Analysis Failed', 
        `Could not analyze image:\n\n${error.message}\n\nPlease try:\n• Checking your internet connection\n• Another image\n• Better lighting`,
        [{ text: 'OK' }]
      );
    } finally {
      setLoading(false);
      setStage('');
    }
  };

  const reset = () => {
    setPhoto(null);
    setResult(null);
    setStage('');
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor="#F5F8F2" />
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <View style={styles.logo}><Text style={styles.logoText}>✿</Text></View>
          <View style={{flex: 1}}>
            <Text style={styles.brand}>PlantDoc <Text style={styles.brandAI}>AI</Text></Text>
            <Text style={styles.tagline}>SMART PLANT DISEASE DETECTION</Text>
          </View>
          <Pressable onPress={() => setShowDebug(true)} style={styles.debugButton}>
            <Text style={styles.debugButtonText}>⚙</Text>
          </Pressable>
          <View style={styles.demoPill}>
            <Text style={styles.demoText}>{apiReady ? 'ONLINE' : 'CONNECTING'}</Text>
          </View>
        </View>

        <View style={styles.hero}>
          <Text style={styles.eyebrow}>YOUR DIGITAL CROP COMPANION</Text>
          <Text style={styles.heading}>Protect your crops{'\n'}with <Text style={styles.headingGreen}>AI.</Text></Text>
          <Text style={styles.subheading}>
            Upload a leaf photo to identify its plant and check for possible diseases. Powered by cloud AI!
          </Text>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Analyze a leaf</Text>
          <Text style={styles.stepText}>01 / IMAGE</Text>
        </View>

        {!photo ? (
          <View style={styles.uploadCard}>
            <View style={styles.uploadIcon}><Text style={styles.uploadGlyph}>＋</Text></View>
            <Text style={styles.uploadTitle}>Upload leaf image</Text>
            <Text style={styles.uploadSubtitle}>Choose a clear photo of a single plant leaf</Text>
            <View style={styles.actions}>
              <Pressable style={styles.primaryButton} onPress={chooseImage} disabled={!tfReady}>
                <Text style={styles.primaryButtonText}>▧  Choose photo</Text>
              </Pressable>
              <Pressable style={styles.secondaryButton} onPress={takePhoto} disabled={!tfReady}>
                <Text style={styles.secondaryButtonText}>◎  Camera</Text>
              </Pressable>
            </View>
            <Text style={styles.hint}>
              {apiReady ? 'JPG, PNG or other phone-supported image formats' : 'Connecting to API...'}
            </Text>
          </View>
        ) : (
          <View style={styles.previewCard}>
            <Image source={{uri: photo.uri}} style={styles.previewImage} resizeMode="cover" />
            <View style={styles.previewFooter}>
              <View style={{flex: 1}}>
                <Text style={styles.previewName} numberOfLines={1}>{photo.fileName || 'Selected leaf image'}</Text>
                <Text style={styles.previewMeta}>Image ready for analysis</Text>
              </View>
              <Pressable onPress={reset} style={styles.removeButton}>
                <Text style={styles.removeText}>Remove</Text>
              </Pressable>
            </View>
            {!loading && (
              <Pressable style={styles.primaryButtonFull} onPress={runAnalysis}>
                <Text style={styles.primaryButtonText}>Analyze image  →</Text>
              </Pressable>
            )}
          </View>
        )}

        {(loading || !apiReady) && (
          <View style={styles.loadingCard}>
            <ActivityIndicator size="large" color="#2F7D4A" />
            <Text style={styles.loadingTitle}>
              {apiReady ? 'Analyzing your image' : 'Connecting to API'}
            </Text>
            <Text style={styles.loadingStage}>{stage}</Text>
            <Text style={styles.loadingNote}>
              {apiReady ? 'Processing on cloud servers...' : 'First launch may take a moment...'}
            </Text>
          </View>
        )}

        {result && (
          <View style={styles.resultSection}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Analysis result</Text>
              <Text style={styles.stepText}>02 / RESULT</Text>
            </View>
            <View style={styles.resultCard}>
              <View style={styles.resultTop}>
                <Text style={styles.resultLabel}>DETECTION SUMMARY</Text>
                <View style={[styles.statusPill, result.status === 'healthy' ? styles.healthyPill : result.status === 'diseased' ? styles.diseasedPill : styles.rejectedPill]}>
                  <Text style={[styles.statusText, result.status === 'healthy' ? styles.healthyText : result.status === 'diseased' ? styles.diseasedText : styles.rejectedText]}>
                    {result.status === 'healthy' ? 'HEALTHY' : result.status === 'diseased' ? 'DISEASE DETECTED' : 'NOT A PLANT LEAF'}
                  </Text>
                </View>
              </View>
              {result.status === 'not_plant' ? (
                <>
                  <Text style={styles.resultHeading}>Leaf not recognized</Text>
                  <Text style={styles.resultDescription}>{result.message}</Text>
                </>
              ) : (
                <>
                  <View style={styles.plantInfoSection}>
                    <Text style={styles.plantLabel}>PLANT IDENTIFIED</Text>
                    <Text style={styles.resultHeading}>{result.cropDisplayName || result.cropName}</Text>
                    {result.plantClassification && (
                      <Text style={styles.plantConfidence}>
                        {(result.plantClassification.confidence * 100).toFixed(1)}% confidence
                      </Text>
                    )}
                  </View>
                  
                  <View style={styles.divider} />
                  
                  <View style={styles.diseaseInfoSection}>
                    <Text style={styles.diseaseLabel}>CONDITION DETECTED</Text>
                    <Text style={styles.diseaseHeading}>
                      {result.status === 'healthy' 
                        ? '✓ Healthy' 
                        : result.condition}
                    </Text>
                    <Text style={styles.resultDescription}>
                      {result.status === 'healthy' 
                        ? 'This plant appears to be healthy! No diseases detected.' 
                        : `Disease identified with ${(result.confidence * 100).toFixed(1)}% confidence.`}
                    </Text>
                  </View>
                  
                  <View style={styles.confidenceHeader}>
                    <Text style={styles.confidenceLabel}>Overall confidence</Text>
                    <Text style={styles.confidenceValue}>{(result.confidence * 100).toFixed(1)}%</Text>
                  </View>
                  <View style={styles.progressTrack}>
                    <View style={[styles.progressFill, {width: `${result.confidence * 100}%`}]} />
                  </View>
                </>
              )}
              <View style={styles.demoWarning}>
                <Text style={styles.demoWarningText}>
                  ✓  Analyzed using cloud AI (Hugging Face Spaces + MobileNetV2)
                </Text>
              </View>
            </View>
            <Pressable style={styles.secondaryButtonWide} onPress={reset}>
              <Text style={styles.secondaryButtonText}>Analyze another image</Text>
            </Pressable>
          </View>
        )}

        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>How it works</Text>
          <View style={styles.infoRow}><Text style={styles.infoNumber}>1</Text><Text style={styles.infoText}>Verify that the image contains a plant leaf.</Text></View>
          <View style={styles.infoRow}><Text style={styles.infoNumber}>2</Text><Text style={styles.infoText}>Identify the crop species (9 supported plants).</Text></View>
          <View style={styles.infoRow}><Text style={styles.infoNumber}>3</Text><Text style={styles.infoText}>Analyze with crop-specific disease model.</Text></View>
        </View>

        <Text style={styles.footer}>PLANTDOC AI  •  CLOUD POWERED</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: '#F5F8F2'},
  container: {padding: 22, paddingBottom: 36},
  header: {flexDirection: 'row', alignItems: 'center', marginBottom: 34},
  logo: {width: 43, height: 43, borderRadius: 14, backgroundColor: '#E2F0E3', alignItems: 'center', justifyContent: 'center', marginRight: 11},
  logoText: {fontSize: 27, color: '#2F7D4A'},
  brand: {fontSize: 20, fontWeight: '800', color: '#193B28', letterSpacing: -0.5},
  brandAI: {color: '#438A53'},
  tagline: {fontSize: 8, letterSpacing: 1.15, color: '#819184', fontWeight: '700', marginTop: 2},
  debugButton: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#E2F0E3',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  debugButtonText: {fontSize: 20, color: '#438A53'},
  demoPill: {backgroundColor: '#E6F4E7', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20},
  demoText: {fontSize: 9, fontWeight: '800', color: '#347B49', letterSpacing: 0.8},
  hero: {marginBottom: 30},
  eyebrow: {fontSize: 9, fontWeight: '800', color: '#6A9872', letterSpacing: 1.5, marginBottom: 12},
  heading: {fontSize: 37, lineHeight: 43, fontWeight: '800', color: '#183B28', letterSpacing: -1.2},
  headingGreen: {color: '#438A53'},
  subheading: {fontSize: 14, lineHeight: 22, color: '#718174', marginTop: 12, maxWidth: 310},
  sectionHeader: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 13},
  sectionTitle: {fontSize: 17, fontWeight: '800', color: '#203D2A'},
  stepText: {fontSize: 9, fontWeight: '800', letterSpacing: 1, color: '#9AA89B'},
  uploadCard: {backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#DCE8DC', borderStyle: 'dashed', borderRadius: 20, padding: 24, alignItems: 'center'},
  uploadIcon: {width: 58, height: 58, borderRadius: 20, backgroundColor: '#EAF4E9', alignItems: 'center', justifyContent: 'center', marginBottom: 15},
  uploadGlyph: {fontSize: 31, color: '#438A53', fontWeight: '300'},
  uploadTitle: {fontSize: 17, fontWeight: '800', color: '#25452F'},
  uploadSubtitle: {fontSize: 12, color: '#829084', marginTop: 6, textAlign: 'center'},
  actions: {flexDirection: 'row', width: '100%', marginTop: 22, gap: 9},
  primaryButton: {flex: 1, backgroundColor: '#347B49', borderRadius: 12, paddingVertical: 14, alignItems: 'center'},
  primaryButtonFull: {backgroundColor: '#347B49', borderRadius: 12, paddingVertical: 15, alignItems: 'center', marginTop: 16},
  primaryButtonText: {color: '#FFFFFF', fontSize: 13, fontWeight: '800'},
  secondaryButton: {flex: 1, backgroundColor: '#EFF5EF', borderRadius: 12, paddingVertical: 14, alignItems: 'center'},
  secondaryButtonText: {color: '#356C43', fontSize: 13, fontWeight: '800'},
  hint: {fontSize: 10, color: '#A0AAA1', marginTop: 17},
  previewCard: {backgroundColor: '#FFFFFF', borderRadius: 18, padding: 12, borderWidth: 1, borderColor: '#E5ECE4'},
  previewImage: {width: '100%', height: 235, borderRadius: 12, backgroundColor: '#EDF1EC'},
  previewFooter: {flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4, paddingTop: 13},
  previewName: {fontSize: 13, fontWeight: '700', color: '#294532'},
  previewMeta: {fontSize: 11, color: '#8B998D', marginTop: 3},
  removeButton: {padding: 9},
  removeText: {fontSize: 11, fontWeight: '700', color: '#B65C50'},
  loadingCard: {marginTop: 18, backgroundColor: '#FFFFFF', borderRadius: 16, padding: 22, alignItems: 'center'},
  loadingTitle: {fontSize: 16, fontWeight: '800', color: '#294532', marginTop: 12},
  loadingStage: {fontSize: 13, color: '#438A53', marginTop: 6, fontWeight: '700'},
  loadingNote: {fontSize: 11, color: '#97A197', marginTop: 7},
  resultSection: {marginTop: 27},
  resultCard: {backgroundColor: '#FFFFFF', borderRadius: 18, padding: 19, borderWidth: 1, borderColor: '#E4EBE2'},
  resultTop: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8},
  resultLabel: {fontSize: 9, fontWeight: '800', color: '#94A194', letterSpacing: 1.1},
  statusPill: {paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20},
  healthyPill: {backgroundColor: '#E6F4E7'},
  diseasedPill: {backgroundColor: '#FCEAE5'},
  rejectedPill: {backgroundColor: '#F0F0ED'},
  statusText: {fontSize: 9, fontWeight: '900', letterSpacing: 0.4},
  healthyText: {color: '#347B49'},
  diseasedText: {color: '#B64D3E'},
  rejectedText: {color: '#737B73'},
  plantInfoSection: {marginTop: 19, marginBottom: 8},
  plantLabel: {fontSize: 9, fontWeight: '800', color: '#94A194', letterSpacing: 1.1},
  resultHeading: {fontSize: 25, fontWeight: '800', color: '#203D2A', marginTop: 8},
  plantConfidence: {fontSize: 12, color: '#438A53', marginTop: 4, fontWeight: '600'},
  divider: {height: 1, backgroundColor: '#E8EFE6', marginVertical: 16},
  diseaseInfoSection: {marginBottom: 8},
  diseaseLabel: {fontSize: 9, fontWeight: '800', color: '#94A194', letterSpacing: 1.1},
  diseaseHeading: {fontSize: 19, fontWeight: '800', color: '#2F5A3D', marginTop: 8},
  resultDescription: {fontSize: 13, color: '#7C897E', marginTop: 5, lineHeight: 20},
  confidenceHeader: {flexDirection: 'row', justifyContent: 'space-between', marginTop: 23, marginBottom: 9},
  confidenceLabel: {fontSize: 11, fontWeight: '700', color: '#78877A'},
  confidenceValue: {fontSize: 13, fontWeight: '900', color: '#347B49'},
  progressTrack: {height: 8, borderRadius: 10, backgroundColor: '#EAF0E9', overflow: 'hidden'},
  progressFill: {height: '100%', borderRadius: 10, backgroundColor: '#4D995D'},
  demoWarning: {marginTop: 19, padding: 11, backgroundColor: '#E6F4E7', borderRadius: 9},
  demoWarningText: {fontSize: 10, lineHeight: 15, color: '#347B49'},
  secondaryButtonWide: {marginTop: 12, backgroundColor: '#EAF2E9', borderRadius: 12, paddingVertical: 15, alignItems: 'center'},
  infoCard: {backgroundColor: '#EAF2E8', borderRadius: 17, padding: 18, marginTop: 26},
  infoTitle: {fontSize: 14, fontWeight: '800', color: '#294B32', marginBottom: 13},
  infoRow: {flexDirection: 'row', alignItems: 'center', marginTop: 9},
  infoNumber: {width: 23, height: 23, borderRadius: 8, backgroundColor: '#D4E7D2', textAlign: 'center', textAlignVertical: 'center', color: '#347B49', fontSize: 11, fontWeight: '900', overflow: 'hidden'},
  infoText: {fontSize: 11, color: '#607663', marginLeft: 10, flex: 1},
  footer: {textAlign: 'center', fontSize: 9, letterSpacing: 1.4, color: '#A2ADA2', fontWeight: '800', marginTop: 27},
});
