import React, { useEffect, useRef } from 'react';
import { View, Text, Image, Animated, StyleSheet } from 'react-native';

interface SplashScreenViewProps {
  onFinish: () => void;
}

export const SplashScreenView: React.FC<SplashScreenViewProps> = ({ onFinish }) => {
  const opacity = useRef(new Animated.Value(1)).current;
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(progress, {
      toValue: 1,
      duration: 1500,
      useNativeDriver: false,
    }).start();

    const timer = setTimeout(() => {
      Animated.timing(opacity, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start(() => onFinish());
    }, 1550);

    return () => clearTimeout(timer);
  }, [onFinish, opacity, progress]);

  const progressWidth = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <Animated.View style={[styles.container, { opacity }]}>
      <View style={styles.center}>
        <View style={styles.emblemRing}>
          <Image
            source={require('../../assets/icon.png')}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>
        <Text style={styles.monogram}>RADHESH &amp; RUDRESH</Text>
        <Text style={styles.tagline}>Marbles, Tiles &amp; Master Artisans</Text>
      </View>

      <View style={styles.bottom}>
        <View style={styles.track}>
          <Animated.View style={[styles.fill, { width: progressWidth }]} />
        </View>
        <Text style={styles.loadingText}>CURATING LUXURY SURFACES...</Text>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 999,
    backgroundColor: '#0F172A',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 64,
    paddingHorizontal: 32,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 14,
  },
  emblemRing: {
    width: 112,
    height: 112,
    borderRadius: 28,
    backgroundColor: '#ffffff',
    borderWidth: 2,
    borderColor: '#D4AF37',
    padding: 10,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#D4AF37',
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 10,
  },
  logo: {
    width: '100%',
    height: '100%',
  },
  monogram: {
    color: '#D4AF37',
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: 2,
    marginTop: 6,
  },
  tagline: {
    color: '#E2E8F0',
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  bottom: {
    width: '100%',
    alignItems: 'center',
    gap: 10,
  },
  track: {
    width: '72%',
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(212,175,55,0.2)',
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    backgroundColor: '#D4AF37',
    borderRadius: 2,
  },
  loadingText: {
    color: '#94A3B8',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.5,
  },
});
