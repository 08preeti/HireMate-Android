
import React, { useCallback, useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    RefreshControl,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    View,
    Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { Colors, Spacing, Radius } from '../../constants/theme';
import { confirmAction } from '../../utils/confirm';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { getAuthToken } from '../../services/tokenStorage';

type Worker = {
    _id: string;
    name: string;
    phone?: string;
    skills?: string;
    location?: string;
    verified?: boolean;
    verificationStatus?: string;
    rating?: number | string;
};

type Job = {
    _id: string;
    jobTitle?: string | { en?: string };
    companyName?: string;
    location?: string | { en?: string };
    salary?: number | string;
    salaryUnit?: string;
    skills?: string | { en?: string };
    isUrgent?: boolean;
    status?: string;
};

type Application = {
    _id: string;
    status?: string;
    job?: Job;
    createdAt?: string;
};

type NotificationItem = {
    _id: string;
    title: string;
    message: string;
    isRead: boolean;
    createdAt: string;
};

type Verification = {
    status?: string;
    verified?: boolean;
    missingFields?: string[];
    rejectionReason?: string;
};

type NotificationsResponse = {
    notifications?: NotificationItem[];
    unreadCount?: number;
};

function displayText(value?: string | { en?: string } | null): string {
    if (!value) return '';
    if (typeof value === 'string') return value;
    return value.en ?? '';
}

function formatSalary(job: Job): string {
    if (job.salary === undefined || job.salary === null || job.salary === '') {
        return 'Salary not specified';
    }

    const unit = job.salaryUnit ? ` / ${job.salaryUnit}` : '';
    return `₹${job.salary}${unit}`;
}

function statusLabel(status?: string): string {
    if (!status) return 'Pending';
    return status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function WorkerDashboard() {
    const router = useRouter();
    const { session, logout } = useAuth();

    const worker =
        session?.role === 'worker'
            ? (session.user as Worker)
            : null;

    const [jobs, setJobs] = useState<Job[]>([]);
    const [applications, setApplications] = useState<Application[]>([]);
    const [notifications, setNotifications] = useState<NotificationItem[]>([]);
    const [verification, setVerification] = useState<Verification | null>(null);

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState('');

    const loadDashboard = useCallback(async (showLoader = true) => {
        if (!worker) {
            setLoading(false);
            return;
        }

        if (showLoader) setLoading(true);
        setError('');

        try {
            const token = await getAuthToken();

            if (!token) {
                await logout();
                router.replace('/');
                return;
            }

            const results = await Promise.allSettled([
                api.get<Job[]>('/jobs', token),
                worker.phone
                    ? api.get<Application[]>(
                        `/workers/my-jobs/${encodeURIComponent(worker.phone)}`,
                        token,
                    )
                    : Promise.resolve([] as Application[]),
                api.get<NotificationsResponse>(
                    '/notifications?filter=all&page=1&limit=5',
                    token,
                ),
                api.get<Verification>('/workers/verification', token),
            ]);

            if (results[0].status === 'fulfilled') {
                setJobs(Array.isArray(results[0].value) ? results[0].value : []);
            }

            if (results[1].status === 'fulfilled') {
                setApplications(
                    Array.isArray(results[1].value) ? results[1].value : [],
                );
            }

            if (results[2].status === 'fulfilled') {
                setNotifications(results[2].value.notifications ?? []);
            }

            if (results[3].status === 'fulfilled') {
                setVerification(results[3].value);
            }

            const allFailed = results.every(
                (result) => result.status === 'rejected',
            );

            if (allFailed) {
                setError('Unable to load dashboard data. Please check your connection.');
            }
        } catch (err) {
            setError(
                err instanceof Error ? err.message : 'Something went wrong.',
            );
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [worker, logout, router]);

    useEffect(() => {
        void loadDashboard();
    }, [loadDashboard]);

    const onRefresh = () => {
        setRefreshing(true);
        void loadDashboard(false);
    };

    const handleLogout = () => {
        confirmAction(
            'Log out',
            'Are you sure you want to log out of HireMate?',
            async () => {
                await logout();
                if (router.canDismiss()) router.dismissAll();
                router.replace('/');
            },
            'Log out',
        );
    };

    if (!worker && !loading) {
        return (
            <SafeAreaView style={styles.centered}>
                <Text style={styles.errorTitle}>Worker session not found</Text>
                <Pressable
                    style={styles.primaryButton}
                    onPress={() => router.replace('/worker/login')}
                >
                    <Text style={styles.primaryButtonText}>Go to Worker Login</Text>
                </Pressable>
            </SafeAreaView>
        );
    }

    if (loading) {
        return (
            <SafeAreaView style={styles.centered}>
                <ActivityIndicator size="large" color={Colors.light.primary} />
                <Text style={styles.loadingText}>Loading your dashboard...</Text>
            </SafeAreaView>
        );
    }

    const availableJobs = jobs.filter(
        (job) => !job.status || job.status === 'active',
    );

    const pendingApplications = applications.filter(
        (app) => app.status === 'pending',
    );

    const activeApplications = applications.filter((app) =>
        ['accepted', 'confirmed', 'on_the_way', 'arrived'].includes(
            app.status ?? '',
        ),
    );

    const completedApplications = applications.filter(
        (app) => app.status === 'completed',
    );

    const verificationStatus =
        verification?.verified || worker?.verified
            ? 'Verified'
            : statusLabel(verification?.status ?? worker?.verificationStatus);

    const isVerified = verification?.verified || worker?.verified;

    return (
        <SafeAreaView style={styles.safeArea}>
            <StatusBar barStyle="dark-content" />

            <ScrollView
                contentContainerStyle={styles.scrollContent}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        tintColor={Colors.light.primary}
                    />
                }
                showsVerticalScrollIndicator={false}
            >
                <View style={styles.header}>
                    <View>
                        <Text style={styles.brand}>HireMate</Text>
                        <Text style={styles.headerSubtitle}>Worker Dashboard</Text>
                    </View>

                    <Pressable style={styles.logoutButton} onPress={handleLogout}>
                        <Text style={styles.logoutText}>Log out</Text>
                    </Pressable>
                </View>

                <View style={styles.welcomeSection}>
                    <Text style={styles.greeting}>Welcome back,</Text>
                    <Text style={styles.workerName}>{worker?.name || 'Worker'}</Text>
                    <Text style={styles.welcomeSubtitle}>
                        Find work opportunities and manage your applications.
                    </Text>
                </View>

                {error ? (
                    <View style={styles.errorCard}>
                        <Text style={styles.errorText}>{error}</Text>
                        <Pressable onPress={() => void loadDashboard()}>
                            <Text style={styles.retryText}>Try again</Text>
                        </Pressable>
                    </View>
                ) : null}

                <View style={styles.verificationCard}>
                    <View style={styles.cardHeadingRow}>
                        <Text style={styles.cardTitle}>Account verification</Text>
                        <View
                            style={[
                                styles.statusBadge,
                                isVerified ? styles.verifiedBadge : styles.pendingBadge,
                            ]}
                        >
                            <Text
                                style={[
                                    styles.statusBadgeText,
                                    isVerified ? styles.verifiedText : styles.pendingText,
                                ]}
                            >
                                {verificationStatus}
                            </Text>
                        </View>
                    </View>

                    <Text style={styles.cardDescription}>
                        {isVerified
                            ? 'Your worker account is verified. You can access available job opportunities.'
                            : 'Complete your verification to unlock available job opportunities and worker actions.'}
                    </Text>

                    {!isVerified && verification?.missingFields?.length ? (
                        <Text style={styles.missingText}>
                            Missing: {verification.missingFields.join(', ')}
                        </Text>
                    ) : null}
                </View>

                <Text style={styles.sectionTitle}>Your activity</Text>

                <View style={styles.statsGrid}>
                    <View style={styles.statCard}>
                        <Text style={styles.statNumber}>{applications.length}</Text>
                        <Text style={styles.statLabel}>Applications</Text>
                    </View>

                    <View style={styles.statCard}>
                        <Text style={styles.statNumber}>{pendingApplications.length}</Text>
                        <Text style={styles.statLabel}>Pending</Text>
                    </View>

                    <View style={styles.statCard}>
                        <Text style={styles.statNumber}>{activeApplications.length}</Text>
                        <Text style={styles.statLabel}>Active work</Text>
                    </View>

                    <View style={styles.statCard}>
                        <Text style={styles.statNumber}>{completedApplications.length}</Text>
                        <Text style={styles.statLabel}>Completed</Text>
                    </View>
                </View>

                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Available jobs</Text>
                    <Text style={styles.countText}>{availableJobs.length} found</Text>
                </View>

                {!isVerified ? (
                    <View style={styles.emptyCard}>
                        <Text style={styles.emptyTitle}>Verification required</Text>
                        <Text style={styles.emptyDescription}>
                            Available jobs will appear here after your account is verified.
                        </Text>
                    </View>
                ) : availableJobs.length === 0 ? (
                    <View style={styles.emptyCard}>
                        <Text style={styles.emptyTitle}>No jobs available right now</Text>
                        <Text style={styles.emptyDescription}>
                            Pull down to refresh and check for new opportunities.
                        </Text>
                    </View>
                ) : (
                    availableJobs.slice(0, 5).map((job) => (
                        <View key={job._id} style={styles.jobCard}>
                            <View style={styles.cardHeadingRow}>
                                <Text style={styles.jobTitle}>
                                    {displayText(job.jobTitle) || 'Untitled job'}
                                </Text>
                                {job.isUrgent ? (
                                    <Text style={styles.urgentBadge}>Urgent</Text>
                                ) : null}
                            </View>

                            <Text style={styles.companyName}>
                                {job.companyName || 'Company not specified'}
                            </Text>

                            <Text style={styles.jobDetail}>
                                Location: {displayText(job.location) || 'Not specified'}
                            </Text>

                            <Text style={styles.jobSalary}>{formatSalary(job)}</Text>

                            {job.skills ? (
                                <Text style={styles.jobDetail}>
                                    Skills: {displayText(job.skills)}
                                </Text>
                            ) : null}
                        </View>
                    ))
                )}

                <Text style={styles.sectionTitle}>Recent applications</Text>

                {applications.length === 0 ? (
                    <View style={styles.emptyCard}>
                        <Text style={styles.emptyTitle}>No applications yet</Text>
                        <Text style={styles.emptyDescription}>
                            Your job applications will appear here.
                        </Text>
                    </View>
                ) : (
                    applications.slice(0, 5).map((application) => (
                        <View key={application._id} style={styles.applicationCard}>
                            <Text style={styles.jobTitle}>
                                {displayText(application.job?.jobTitle) || 'Job application'}
                            </Text>
                            <Text style={styles.jobDetail}>
                                {application.job?.companyName || 'Company not specified'}
                            </Text>
                            <Text style={styles.applicationStatus}>
                                Status: {statusLabel(application.status)}
                            </Text>
                        </View>
                    ))
                )}

                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Recent notifications</Text>
                    {notifications.length > 0 ? (
                        <Text style={styles.countText}>
                            {notifications.filter((item) => !item.isRead).length} unread
                        </Text>
                    ) : null}
                </View>

                {notifications.length === 0 ? (
                    <View style={styles.emptyCard}>
                        <Text style={styles.emptyDescription}>
                            You're all caught up. New notifications will appear here.
                        </Text>
                    </View>
                ) : (
                    notifications.map((notification) => (
                        <View key={notification._id} style={styles.notificationCard}>
                            <View style={styles.cardHeadingRow}>
                                <Text style={styles.notificationTitle}>
                                    {notification.title}
                                </Text>
                                {!notification.isRead ? (
                                    <View style={styles.unreadDot} />
                                ) : null}
                            </View>
                            <Text style={styles.notificationMessage}>
                                {notification.message}
                            </Text>
                        </View>
                    ))
                )}

                <Text style={styles.sectionTitle}>Worker Tools</Text>
                <View style={styles.statsGrid}>
                    <Pressable style={styles.statCard} onPress={() => router.push('/worker/job-offers' as never)}>
                        <Text style={[styles.statLabel, { color: Colors.light.primary, fontWeight: '700', fontSize: 14 }]}>Job Offers</Text>
                        <Text style={styles.statLabel}>Confirm or decline offers</Text>
                    </Pressable>
                    <Pressable style={styles.statCard} onPress={() => router.push('/worker/my-applications' as never)}>
                        <Text style={[styles.statLabel, { color: Colors.light.primary, fontWeight: '700', fontSize: 14 }]}>My Applications</Text>
                        <Text style={styles.statLabel}>Track all applications</Text>
                    </Pressable>
                    <Pressable style={styles.statCard} onPress={() => router.push('/worker/active-work' as never)}>
                        <Text style={[styles.statLabel, { color: Colors.light.primary, fontWeight: '700', fontSize: 14 }]}>Active Work</Text>
                        <Text style={styles.statLabel}>Ongoing jobs & status</Text>
                    </Pressable>
                    <Pressable style={styles.statCard} onPress={() => router.push('/worker/work-history' as never)}>
                        <Text style={[styles.statLabel, { color: Colors.light.primary, fontWeight: '700', fontSize: 14 }]}>Work History</Text>
                        <Text style={styles.statLabel}>Completed & ratings</Text>
                    </Pressable>
                    <Pressable style={styles.statCard} onPress={() => router.push('/worker/ai-suggestions' as never)}>
                        <Text style={[styles.statLabel, { color: Colors.light.primary, fontWeight: '700', fontSize: 14 }]}>AI Suggestions</Text>
                        <Text style={styles.statLabel}>Career tips & matches</Text>
                    </Pressable>
                    <Pressable style={styles.statCard} onPress={() => router.push('/worker/navigate' as never)}>
                        <Text style={[styles.statLabel, { color: Colors.light.primary, fontWeight: '700', fontSize: 14 }]}>Job Navigation</Text>
                        <Text style={styles.statLabel}>Route & live GPS</Text>
                    </Pressable>
                    <Pressable style={styles.statCard} onPress={() => router.push('/worker/verification')}>
                        <Text style={[styles.statLabel, { color: Colors.light.primary, fontWeight: '700', fontSize: 14 }]}>Verification</Text>
                        <Text style={styles.statLabel}>Upload ID & docs</Text>
                    </Pressable>
                    <Pressable style={styles.statCard} onPress={() => router.push('/worker/reports' as never)}>
                        <Text style={[styles.statLabel, { color: Colors.light.primary, fontWeight: '700', fontSize: 14 }]}>Reports & Safety</Text>
                        <Text style={styles.statLabel}>Track or file reports</Text>
                    </Pressable>
                    <Pressable style={styles.statCard} onPress={() => router.push('/worker/settings' as never)}>
                        <Text style={[styles.statLabel, { color: Colors.light.primary, fontWeight: '700', fontSize: 14 }]}>Settings</Text>
                        <Text style={styles.statLabel}>Alerts & account</Text>
                    </Pressable>
                    <Pressable style={styles.statCard} onPress={() => router.push('/worker/help' as never)}>
                        <Text style={[styles.statLabel, { color: Colors.light.primary, fontWeight: '700', fontSize: 14 }]}>Help & Support</Text>
                        <Text style={styles.statLabel}>FAQs & contact</Text>
                    </Pressable>
                </View>

                <Pressable style={styles.refreshButton} onPress={onRefresh}>
                    <Text style={styles.refreshButtonText}>Refresh dashboard</Text>
                </Pressable>

                <Text style={styles.footer}>HireMate · Find work. Build your future.</Text>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: Colors.light.background,
    },
    scrollContent: {
        paddingHorizontal: 18,
        paddingTop: 12,
        paddingBottom: 36,
        maxWidth: 800,
        width: '100%',
        alignSelf: 'center',
    },
    centered: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: Colors.light.background,
        padding: 24,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 26,
    },
    brand: {
        color: Colors.light.primary,
        fontSize: 25,
        fontWeight: '800',
    },
    headerSubtitle: {
        color: Colors.light.textSecondary,
        fontSize: 12,
        marginTop: 2,
    },
    logoutButton: {
        paddingHorizontal: 14,
        paddingVertical: 9,
        borderRadius: Radius.full,
        borderWidth: 1,
        borderColor: Colors.light.border,
        backgroundColor: Colors.light.surface,
    },
    logoutText: {
        color: Colors.light.textSecondary,
        fontWeight: '600',
        fontSize: 13,
    },
    welcomeSection: {
        marginBottom: 22,
    },
    greeting: {
        color: Colors.light.textSecondary,
        fontSize: 15,
    },
    workerName: {
        color: Colors.light.text,
        fontSize: 29,
        fontWeight: '800',
        marginTop: 3,
    },
    welcomeSubtitle: {
        color: Colors.light.textSecondary,
        fontSize: 13,
        marginTop: 7,
        lineHeight: 19,
    },
    verificationCard: {
        backgroundColor: Colors.light.surface,
        borderRadius: Radius.lg,
        padding: 17,
        borderWidth: 1,
        borderColor: Colors.light.border,
        marginBottom: 25,
    },
    cardHeadingRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 10,
    },
    cardTitle: {
        color: Colors.light.text,
        fontSize: 16,
        fontWeight: '700',
    },
    statusBadge: {
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: Radius.full,
    },
    verifiedBadge: {
        backgroundColor: Colors.light.successLight,
    },
    pendingBadge: {
        backgroundColor: Colors.light.warningLight,
    },
    statusBadgeText: {
        fontSize: 11,
        fontWeight: '700',
    },
    verifiedText: {
        color: Colors.light.success,
    },
    pendingText: {
        color: Colors.light.warning,
    },
    cardDescription: {
        color: Colors.light.textSecondary,
        fontSize: 13,
        lineHeight: 19,
        marginTop: 10,
    },
    missingText: {
        color: Colors.light.danger,
        fontSize: 12,
        marginTop: 8,
    },
    sectionTitle: {
        color: Colors.light.text,
        fontSize: 18,
        fontWeight: '800',
        marginBottom: 13,
        marginTop: 5,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 22,
        marginBottom: 13,
    },
    countText: {
        color: Colors.light.textSecondary,
        fontSize: 12,
    },
    statsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
        marginBottom: 20,
    },
    statCard: {
        width: '48%',
        flexGrow: 1,
        backgroundColor: Colors.light.surface,
        borderWidth: 1,
        borderColor: Colors.light.border,
        borderRadius: Radius.md,
        padding: 15,
    },
    statNumber: {
        color: Colors.light.primary,
        fontSize: 25,
        fontWeight: '800',
    },
    statLabel: {
        color: Colors.light.textSecondary,
        fontSize: 12,
        marginTop: 4,
    },
    jobCard: {
        backgroundColor: Colors.light.surface,
        borderRadius: Radius.lg,
        borderWidth: 1,
        borderColor: Colors.light.border,
        padding: 16,
        marginBottom: 11,
    },
    jobTitle: {
        color: Colors.light.text,
        fontSize: 15,
        fontWeight: '700',
        flex: 1,
    },
    urgentBadge: {
        color: Colors.light.danger,
        backgroundColor: Colors.light.dangerLight,
        fontSize: 10,
        fontWeight: '700',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: Radius.full,
    },
    companyName: {
        color: Colors.light.primary,
        fontSize: 13,
        fontWeight: '600',
        marginTop: 7,
    },
    jobDetail: {
        color: Colors.light.textSecondary,
        fontSize: 12,
        marginTop: 7,
        lineHeight: 18,
    },
    jobSalary: {
        color: Colors.light.success,
        fontSize: 14,
        fontWeight: '700',
        marginTop: 9,
    },
    applicationCard: {
        backgroundColor: Colors.light.surface,
        borderRadius: Radius.md,
        borderWidth: 1,
        borderColor: Colors.light.border,
        padding: 15,
        marginBottom: 10,
    },
    applicationStatus: {
        color: Colors.light.primary,
        fontSize: 12,
        fontWeight: '700',
        marginTop: 8,
    },
    notificationCard: {
        backgroundColor: Colors.light.surface,
        borderRadius: Radius.md,
        borderWidth: 1,
        borderColor: Colors.light.border,
        padding: 14,
        marginBottom: 9,
    },
    notificationTitle: {
        color: Colors.light.text,
        fontSize: 13,
        fontWeight: '700',
        flex: 1,
    },
    notificationMessage: {
        color: Colors.light.textSecondary,
        fontSize: 12,
        lineHeight: 18,
        marginTop: 6,
    },
    unreadDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: Colors.light.primary,
    },
    emptyCard: {
        backgroundColor: Colors.light.surface,
        borderRadius: Radius.md,
        borderWidth: 1,
        borderColor: Colors.light.border,
        padding: 18,
        marginBottom: 12,
    },
    emptyTitle: {
        color: Colors.light.text,
        fontSize: 14,
        fontWeight: '700',
    },
    emptyDescription: {
        color: Colors.light.textSecondary,
        fontSize: 12,
        lineHeight: 18,
        marginTop: 5,
    },
    errorCard: {
        backgroundColor: Colors.light.dangerLight,
        borderRadius: Radius.md,
        padding: 14,
        marginBottom: 18,
    },
    errorText: {
        color: Colors.light.danger,
        fontSize: 13,
    },
    retryText: {
        color: Colors.light.primary,
        fontWeight: '700',
        marginTop: 8,
    },
    errorTitle: {
        color: Colors.light.text,
        fontSize: 18,
        fontWeight: '700',
        marginBottom: 18,
    },
    loadingText: {
        color: Colors.light.textSecondary,
        marginTop: 12,
        fontSize: 13,
    },
    primaryButton: {
        backgroundColor: Colors.light.primary,
        paddingHorizontal: 20,
        paddingVertical: 12,
        borderRadius: Radius.md,
    },
    primaryButtonText: {
        color: Colors.light.white,
        fontWeight: '700',
    },
    refreshButton: {
        backgroundColor: Colors.light.primary,
        borderRadius: Radius.md,
        paddingVertical: 14,
        alignItems: 'center',
        marginTop: 22,
    },
    refreshButtonText: {
        color: Colors.light.white,
        fontWeight: '700',
        fontSize: 14,
    },
    footer: {
        color: Colors.light.textMuted,
        textAlign: 'center',
        fontSize: 11,
        marginTop: 24,
    },
});


