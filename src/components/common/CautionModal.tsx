import React, { useEffect, useState } from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

type Props = {
  userId: string;
  onDismiss?: () => void; // optional callback after closing
};

const storageKey = (userId: string) => `ms_caution_last_shown_${userId}`;
const todayStamp = () => new Date().toDateString(); // local “day” boundary

export const CautionModal: React.FC<Props> = ({ userId, onDismiss }) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const checkLastShown = async () => {
      try {
        const lastShown = await AsyncStorage.getItem(storageKey(userId));
        if (lastShown !== todayStamp()) {
          setVisible(true);
        }
      } catch {
        // if storage read fails, fail open (show it)
        setVisible(true);
      }
    };
    if (userId) checkLastShown();
  }, [userId]);

  const closeForToday = async () => {
    try {
      await AsyncStorage.setItem(storageKey(userId), todayStamp());
    } catch {
      // ignore write error—still close
    }
    setVisible(false);
    onDismiss?.();
  };

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={closeForToday}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.title}>Important Notice</Text>
          <Text style={styles.body}>
            The Virtual Payment System by <Text style={styles.brand}>Mobile Solutions</Text> is intended
            solely for authorized business use to enhance customer safety and experience. Any misuse,
            unauthorized transactions, or illegal activity is strictly prohibited. Mobile Solutions is not
            responsible for losses resulting from misuse or violations of our terms. By continuing, you
            acknowledge this notice.
          </Text>

          <View style={styles.actions}>
            <TouchableOpacity style={[styles.btn, styles.primary]} onPress={closeForToday}>
              <Text style={styles.primaryText}>I Understand</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.btn, styles.ghost]} onPress={closeForToday}>
              <Text style={styles.ghostText}>Don’t show again today</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 10,
  },
  brand: { fontWeight: '700', color: '#2563eb' },
  body: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
  },
  actions: {
    marginTop: 16,
    gap: 10,
  },
  btn: {
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  primary: { backgroundColor: '#2563eb' },
  primaryText: { color: 'white', fontWeight: '700' },
  ghost: { backgroundColor: '#eef2ff' },
  ghostText: { color: '#1f2937', fontWeight: '600' },
});
