import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Switch,
  StyleSheet,
  RefreshControl,
  Alert,
} from 'react-native';
import { useMobileApp } from '../context/MobileAppContext';
import { AppIcon } from '../components/AppIcons';

interface WorkerJob {
  id: string;
  bookingId?: string;
  type: string;
  customerName: string;
  siteAddress: string;
  date: string;
  timeSlot: string;
  totalAmount: number;
  status: string;
  jobDescription?: string;
}

export const WorkerPanelScreen: React.FC = () => {
  const { apiBaseUrl, addInAppNotification, setAccountMenuOpen } = useMobileApp();
  const [isOnline, setIsOnline] = useState(true);
  const [jobs, setJobs] = useState<WorkerJob[]>([]);
  const [loading, setLoading] = useState(true);

  const loadJobs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${apiBaseUrl.replace(/\/+$/, '')}/api/partner/jobs?type=Worker`);
      const json = await res.json();
      if (json.success && Array.isArray(json.jobs)) {
        setJobs(json.jobs);
      }
    } catch (err) {
      console.warn('Worker jobs load error:', err);
    } finally {
      setLoading(false);
    }
  }, [apiBaseUrl]);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  const toggleOnline = async (val: boolean) => {
    setIsOnline(val);
    try {
      await fetch(`${apiBaseUrl.replace(/\/+$/, '')}/api/partner/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isOnline: val }),
      });
    } catch {}
  };

  const updateJobStatus = async (jobId: string, newStatus: string) => {
    try {
      const res = await fetch(`${apiBaseUrl.replace(/\/+$/, '')}/api/partner/jobs`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobId, newStatus, partnerType: 'Worker' }),
      });
      const json = await res.json();
      if (json.success) {
        setJobs((prev) => prev.map((j) => (j.id === jobId ? { ...j, status: newStatus } : j)));
        addInAppNotification({
          title: `Job ${newStatus}`,
          message: `Job ${jobId} updated to ${newStatus}.`,
          type: 'booking',
        });
      } else {
        Alert.alert('Update Failed', json.message || 'Could not update job');
      }
    } catch {
      Alert.alert('Network Error', 'Failed to update job status');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Worker / Artisan Panel</Text>
          <Text style={styles.subtitle}>Manage site bookings &amp; availability</Text>
        </View>
        <View style={styles.onlineRow}>
          <Text style={[styles.onlineTxt, { color: isOnline ? '#059669' : '#6b7280' }]}>
            {isOnline ? 'Online' : 'Offline'}
          </Text>
          <Switch
            value={isOnline}
            onValueChange={toggleOnline}
            trackColor={{ true: '#10b981', false: '#d1d5db' }}
          />
          <TouchableOpacity
            onPress={() => setAccountMenuOpen(true)}
            style={{ padding: 6, borderRadius: 10, backgroundColor: '#F1F5F9', marginLeft: 4 }}
          >
            <AppIcon name="user" size={16} color="#0F172A" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={loadJobs} tintColor="#ec4899" />}
      >
        {jobs.length === 0 ? (
          <View style={styles.emptyBox}>
            <AppIcon name="hardhat" size={36} color="#cbd5e1" />
            <Text style={styles.emptyText}>
              {loading ? 'Loading jobs...' : 'No site jobs assigned yet.'}
            </Text>
          </View>
        ) : (
          jobs.map((job) => (
            <View key={job.id} style={styles.jobCard}>
              <View style={styles.jobTop}>
                <Text style={styles.jobType}>{job.type}</Text>
                <View style={styles.statusBadge}>
                  <Text style={styles.statusText}>{job.status}</Text>
                </View>
              </View>
              <Text style={styles.jobDesc}>{job.jobDescription || 'Stone & Tile Installation'}</Text>
              <Text style={styles.jobMeta}>📍 {job.siteAddress}</Text>
              <Text style={styles.jobMeta}>
                🗓 {job.date} • {job.timeSlot}
              </Text>

              <View style={styles.jobBottom}>
                <Text style={styles.jobPay}>₹{(job.totalAmount || 0).toLocaleString('en-IN')}</Text>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {job.status === 'Requested' && (
                    <TouchableOpacity
                      style={styles.acceptBtn}
                      onPress={() => updateJobStatus(job.id, 'Accepted')}
                    >
                      <Text style={styles.btnText}>Accept Job</Text>
                    </TouchableOpacity>
                  )}
                  {job.status === 'Accepted' && (
                    <TouchableOpacity
                      style={styles.startBtn}
                      onPress={() => updateJobStatus(job.id, 'In Progress')}
                    >
                      <Text style={styles.btnText}>Start Work</Text>
                    </TouchableOpacity>
                  )}
                  {job.status === 'In Progress' && (
                    <TouchableOpacity
                      style={styles.completeBtn}
                      onPress={() => updateJobStatus(job.id, 'Completed')}
                    >
                      <Text style={styles.btnText}>Complete</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  title: { fontSize: 16, fontWeight: '900', color: '#111827' },
  subtitle: { fontSize: 11, color: '#6b7280', fontWeight: '600' },
  onlineRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  onlineTxt: { fontSize: 12, fontWeight: '800' },
  listContent: { padding: 14, paddingBottom: 96, gap: 12 },
  emptyBox: { backgroundColor: '#fff', borderRadius: 16, padding: 32, alignItems: 'center', gap: 6 },
  emptyText: { fontSize: 12.5, color: '#6b7280' },
  jobCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    gap: 5,
  },
  jobTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  jobType: { fontSize: 14, fontWeight: '900', color: '#111827', flex: 1, marginRight: 8 },
  statusBadge: { backgroundColor: '#fdf2f8', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  statusText: { fontSize: 10.5, fontWeight: '800', color: '#ec4899' },
  jobDesc: { fontSize: 12, color: '#4b5563' },
  jobMeta: { fontSize: 11.5, color: '#6b7280' },
  jobBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    paddingTop: 10,
    marginTop: 6,
  },
  jobPay: { fontSize: 15, fontWeight: '900', color: '#111827' },
  acceptBtn: { backgroundColor: '#ec4899', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  startBtn: { backgroundColor: '#2563eb', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  completeBtn: { backgroundColor: '#059669', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  btnText: { color: '#fff', fontSize: 11.5, fontWeight: '800' },
});
