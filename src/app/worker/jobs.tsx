
import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    RefreshControl,
    SafeAreaView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { Colors, Radius, Spacing } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';

type LocalizedText = string | { en?: string; hi?: string; mr?: string };

interface Job {
    _id: string;
    jobTitle?: LocalizedText;
    companyName?: string;
    location?: LocalizedText;
    skills?: LocalizedText;
    salary?: number | string;
    salaryUnit?: string;
    isUrgent?: boolean;
    vacancies?: number;
    availablePositions?: number;
    jobType?: string;
    experience?: string;
    createdAt?: string;
}

function displayText(value?: LocalizedText): string {
    if (!value) return '';
    if (typeof value === 'string') return value;
    return value.en || value.hi || value.mr || '';
}

function formatSalary(salary?: number | string, unit?: string): string {
    if (salary === undefined || salary === null || salary === '') {
        return 'Salary not specified';
    }

    const amount = Number(salary);
    const formatted = Number.isFinite(amount)
        ? amount.toLocaleString('en-IN')
        : String(salary);

    const period: Record<string, string> = {
        hour: '/ hour',
        day: '/ day',
        week: '/ week',
        month: '/ month',
    };

    return `₹${formatted}${unit ? ` ${period[unit] || ''}` : ''}`;
}

export default function WorkerJobsScreen() {
    const { session } = useAuth();

    const [jobs, setJobs] = useState<Job[]>([]);
    const [search, setSearch] = useState('');
    const [locationSearch, setLocationSearch] = useState('');
    const [urgentOnly, setUrgentOnly] = useState(false);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState('');

    const loadJobs = useCallback(async (isRefresh = false) => {
        if (isRefresh) {
            setRefreshing(true);
        } else {
            setLoading(true);
        }

        setError('');

        try {
            const data = await api.get<Job[]>('/jobs', session?.token);
            setJobs(Array.isArray(data) ? data : []);
        } catch (err) {
            setError(
                err instanceof Error ? err.message : 'Unable to load jobs. Please try again.',
            );
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [session?.token]);

    useEffect(() => {
        loadJobs();
    }, [loadJobs]);

    const filteredJobs = useMemo(() => {
        const searchText = search.trim().toLowerCase();
        const locationText = locationSearch.trim().toLowerCase();

        return jobs.filter((job) => {
            const title = displayText(job.jobTitle).toLowerCase();
            const location = displayText(job.location).toLowerCase();
            const skills = displayText(job.skills).toLowerCase();
            const company = (job.companyName || '').toLowerCase();

            const matchesSearch =
                !searchText ||
                title.includes(searchText) ||
                location.includes(searchText) ||
                skills.includes(searchText) ||
                company.includes(searchText);

            const matchesLocation =
                !locationText || location.includes(locationText);

            const matchesUrgency = !urgentOnly || job.isUrgent === true;

            return matchesSearch && matchesLocation && matchesUrgency;
        });
    }, [jobs, search, locationSearch, urgentOnly]);

    const renderJob = ({ item }: { item: Job }) => {
        const title = displayText(item.jobTitle) || 'Job opportunity';
        const location = displayText(item.location) || 'Location not specified';
        const skills = displayText(item.skills);
        const vacancies = item.availablePositions ?? item.vacancies;

        return (
            <View style={styles.jobCard}>
                <View style={styles.cardTop}>
                    <View style={styles.jobIcon}>
                        <Text style={styles.jobIconText}>💼</Text>
                    </View>

                    <View style={styles.titleContainer}>
                        <Text style={styles.jobTitle} numberOfLines={2}>
                            {title}
                        </Text>
                        {!!item.companyName && (
                            <Text style={styles.companyName} numberOfLines={1}>
                                {item.companyName}
                            </Text>
                        )}
                    </View>

                    {item.isUrgent && (
                        <View style={styles.urgentBadge}>
                            <Text style={styles.urgentText}>URGENT</Text>
                        </View>
                    )}
                </View>

                <View style={styles.detailRow}>
                    <Text style={styles.detailIcon}>📍</Text>
                    <Text style={styles.detailText} numberOfLines={2}>
                        {location}
                    </Text>
                </View>

                <View style={styles.detailRow}>
                    <Text style={styles.detailIcon}>💰</Text>
                    <Text style={styles.salaryText}>
                        {formatSalary(item.salary, item.salaryUnit)}
                    </Text>
                </View>

                {item.jobType ? (
                    <View style={styles.detailRow}>
                        <Text style={styles.detailIcon}>🕒</Text>
                        <Text style={styles.detailText}>{item.jobType}</Text>
                    </View>
                ) : null}

                {item.experience ? (
                    <Text style={styles.mutedText}>
                        Experience: {item.experience}
                    </Text>
                ) : null}

                {skills ? (
                    <View style={styles.skillsContainer}>
                        <Text style={styles.skillsLabel}>Skills</Text>
                        <Text style={styles.skillsText} numberOfLines={2}>
                            {skills}
                        </Text>
                    </View>
                ) : null}

                {typeof vacancies === 'number' && (
                    <Text style={styles.vacancyText}>
                        {vacancies} {vacancies === 1 ? 'position' : 'positions'} available
                    </Text>
                )}
            </View>
        );
    };

    return (
        <SafeAreaView style={styles.safeArea}>
            <View style={styles.header}>
                <Text style={styles.heading}>Find Jobs</Text>
                <Text style={styles.subtitle}>
                    Discover work opportunities near you.
                </Text>
            </View>

            <View style={styles.searchSection}>
                <TextInput
                    value={search}
                    onChangeText={setSearch}
                    placeholder="Search jobs, skills or company..."
                    placeholderTextColor={Colors.light.textMuted}
                    style={styles.searchInput}
                    returnKeyType="search"
                />

                <TextInput
                    value={locationSearch}
                    onChangeText={setLocationSearch}
                    placeholder="Filter by location..."
                    placeholderTextColor={Colors.light.textMuted}
                    style={styles.searchInput}
                    returnKeyType="search"
                />

              <TouchableOpacity
    style={[styles.filterButton, urgentOnly && styles.filterButtonActive]}
    onPress={() => setUrgentOnly(!urgentOnly)}
    activeOpacity={0.8}
>
                    <Text
                        style={[
                            styles.filterButtonText,
                            urgentOnly && styles.filterButtonTextActive,
                        ]}
                    >
                        {urgentOnly ? '✓ ' : ''}Urgent jobs only
                    </Text>
                </TouchableOpacity>
            </View>

            <View style={styles.resultsHeader}>
                <Text style={styles.resultsText}>
                    {filteredJobs.length} jobs found
                </Text>
                <TouchableOpacity onPress={() => loadJobs(true)}>
                    <Text style={styles.refreshText}>Refresh</Text>
                </TouchableOpacity>
            </View>

            {loading ? (
                <View style={styles.centerState}>
                    <ActivityIndicator size="large" color={Colors.light.primary} />
                    <Text style={styles.stateText}>Loading available jobs...</Text>
                </View>
            ) : error ? (
                <View style={styles.centerState}>
                    <Text style={styles.errorTitle}>Couldn't load jobs</Text>
                    <Text style={styles.stateText}>{error}</Text>
                    <TouchableOpacity
                        style={styles.retryButton}
                        onPress={() => loadJobs()}
                    >
                        <Text style={styles.retryButtonText}>Try again</Text>
                    </TouchableOpacity>
                </View>
            ) : (
                <FlatList
                    data={filteredJobs}
                    keyExtractor={(item) => item._id}
                    renderItem={renderJob}
                    contentContainerStyle={
                        filteredJobs.length === 0 ? styles.emptyList : styles.listContent
                    }
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={() => loadJobs(true)}
                            tintColor={Colors.light.primary}
                        />
                    }
                    ListEmptyComponent={
                        <View style={styles.centerState}>
                            <Text style={styles.emptyTitle}>No jobs found</Text>
                            <Text style={styles.stateText}>
                                Try changing your search or location filters.
                            </Text>
                        </View>
                    }
                />
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: Colors.light.background,
    },
    header: {
        paddingHorizontal: Spacing.four,
        paddingTop: Spacing.four,
        paddingBottom: Spacing.three,
    },
    heading: {
        fontSize: 26,
        fontWeight: '800',
        color: Colors.light.text,
    },
    subtitle: {
        fontSize: 14,
        color: Colors.light.textSecondary,
        marginTop: 5,
    },
    searchSection: {
        paddingHorizontal: Spacing.four,
        gap: Spacing.two,
    },
    searchInput: {
        height: 48,
        backgroundColor: Colors.light.surface,
        borderWidth: 1,
        borderColor: Colors.light.border,
        borderRadius: Radius.md,
        paddingHorizontal: Spacing.three,
        color: Colors.light.text,
        fontSize: 14,
    },
    filterButton: {
        alignSelf: 'flex-start',
        borderWidth: 1,
        borderColor: Colors.light.border,
        borderRadius: Radius.full,
        paddingHorizontal: Spacing.three,
        paddingVertical: Spacing.two,
        backgroundColor: Colors.light.surface,
    },
    filterButtonActive: {
        backgroundColor: Colors.light.primaryLight,
        borderColor: Colors.light.primary,
    },
    filterButtonText: {
        color: Colors.light.textSecondary,
        fontSize: 13,
        fontWeight: '600',
    },
    filterButtonTextActive: {
        color: Colors.light.primary,
    },
    resultsHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: Spacing.four,
        paddingVertical: Spacing.three,
    },
    resultsText: {
        color: Colors.light.textSecondary,
        fontSize: 13,
        fontWeight: '600',
    },
    refreshText: {
        color: Colors.light.primary,
        fontSize: 13,
        fontWeight: '700',
    },
    listContent: {
        paddingHorizontal: Spacing.four,
        paddingBottom: 100,
    },
    emptyList: {
        flexGrow: 1,
        justifyContent: 'center',
        paddingHorizontal: Spacing.four,
    },
    jobCard: {
        backgroundColor: Colors.light.surface,
        borderRadius: Radius.lg,
        borderWidth: 1,
        borderColor: Colors.light.border,
        padding: Spacing.four,
        marginBottom: Spacing.three,
    },
    cardTop: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginBottom: Spacing.three,
    },
    jobIcon: {
        width: 44,
        height: 44,
        borderRadius: Radius.md,
        backgroundColor: Colors.light.primaryLight,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: Spacing.three,
    },
    jobIconText: {
        fontSize: 20,
    },
    titleContainer: {
        flex: 1,
    },
    jobTitle: {
        fontSize: 16,
        fontWeight: '800',
        color: Colors.light.text,
    },
    companyName: {
        fontSize: 12,
        color: Colors.light.textSecondary,
        marginTop: 4,
    },
    urgentBadge: {
        backgroundColor: Colors.light.dangerLight,
        paddingHorizontal: 8,
        paddingVertical: 5,
        borderRadius: Radius.full,
        marginLeft: 6,
    },
    urgentText: {
        color: Colors.light.danger,
        fontSize: 9,
        fontWeight: '800',
    },
    detailRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 8,
    },
    detailIcon: {
        width: 24,
        fontSize: 14,
    },
    detailText: {
        flex: 1,
        color: Colors.light.textSecondary,
        fontSize: 13,
    },
    salaryText: {
        color: Colors.light.success,
        fontSize: 14,
        fontWeight: '800',
    },
    mutedText: {
        color: Colors.light.textSecondary,
        fontSize: 12,
        marginTop: 9,
    },
    skillsContainer: {
        backgroundColor: Colors.light.surfaceSecondary,
        borderRadius: Radius.md,
        padding: Spacing.three,
        marginTop: Spacing.three,
    },
    skillsLabel: {
        color: Colors.light.text,
        fontWeight: '700',
        fontSize: 11,
        marginBottom: 4,
    },
    skillsText: {
        color: Colors.light.textSecondary,
        fontSize: 12,
    },
    vacancyText: {
        color: Colors.light.primary,
        fontSize: 12,
        fontWeight: '700',
        marginTop: Spacing.three,
    },
    centerState: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: Spacing.six,
    },
    stateText: {
        color: Colors.light.textSecondary,
        textAlign: 'center',
        fontSize: 13,
        marginTop: Spacing.two,
    },
    errorTitle: {
        color: Colors.light.danger,
        fontWeight: '800',
        fontSize: 17,
    },
    emptyTitle: {
        color: Colors.light.text,
        fontWeight: '800',
        fontSize: 17,
    },
    retryButton: {
        backgroundColor: Colors.light.primary,
        paddingHorizontal: Spacing.five,
        paddingVertical: Spacing.three,
        borderRadius: Radius.md,
        marginTop: Spacing.four,
    },
    retryButtonText: {
        color: Colors.light.white,
        fontWeight: '700',
    },
});
