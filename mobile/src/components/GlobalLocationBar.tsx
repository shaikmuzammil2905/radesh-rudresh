import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useMobileApp } from '../context/MobileAppContext';

export const GlobalLocationBar: React.FC = () => {
  const { currentUser, detectedAddress, detectingLocation, detectCurrentLocation } = useMobileApp();
  const activeLocation = currentUser?.address || detectedAddress;

  return (
    <View style={styles.bar}>
      <Text style={styles.text} numberOfLines={1}>
        📍 {detectingLocation ? 'Detecting your location...' : activeLocation || 'Tap Auto-Detect for location'}
      </Text>
      <TouchableOpacity onPress={detectCurrentLocation}>
        <Text style={styles.btn}>{detectingLocation ? 'Updating...' : 'Auto-Detect'}</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFBEB',
    borderBottomWidth: 1,
    borderBottomColor: '#FDE68A',
    paddingHorizontal: 14,
    paddingVertical: 7,
    gap: 8,
  },
  text: {
    flex: 1,
    fontSize: 11.5,
    color: '#78350F',
    fontWeight: '600',
  },
  btn: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#B45309',
    textDecorationLine: 'underline',
  },
});
