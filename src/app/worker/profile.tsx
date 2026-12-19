
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { Colors, Radius, Spacing } from '../../constants/theme';

type WorkerProfileData = {
    _id: string;
    name?: string;
    phone?: string;
    skills?: string;
    location?: string;
    address?: string;
    city?: string;
    state?: string;
    pincode?: string;
    about?: string;
    experienceYears?: number;
    experienceDetails?: string;
    gender?: string;
};

export default function WorkerProfileScreen() {
    const { session, logout } = useAuth();

    const user = session?.user as WorkerProfileData | undefined;
    const token = session?.token;

    const [name, setName] = useState(user?.name ?? '');
    const [skills, setSkills] = useState(user?.skills ?? '');
    const [location, setLocation] = useState(user?.location ?? '');
    const [address, setAddress] = useState(user?.address ?? '');
    const [city, setCity] = useState(user?.city ?? '');
    const [state, setState] = useState(user?.state ?? '');
    const [pincode, setPincode] = useState(user?.pincode ?? '');
    const [about, setAbout] = useState(user?.about ?? '');
    const [experienceYears, setExperienceYears] = useState(
        String(user?.experienceYears ?? ''),
    );
    const [experienceDetails, setExperienceDetails] = useState(
        user?.experienceDetails ?? '',
    );

    const [editing, setEditing] = useState(false);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        setName(user?.name ?? '');
        setSkills(user?.skills ?? '');
        setLocation(user?.location ?? '');
        setAddress(user?.address ?? '');
        setCity(user?.city ?? '');
        setState(user?.state ?? '');
        setPincode(user?.pincode ?? '');
        setAbout(user?.about ?? '');
        setExperienceYears(String(user?.experienceYears ?? ''));
        setExperienceDetails(user?.experienceDetails ?? '');
    }, [user]);

    const saveProfile = async () => {
        if (!token || !user?._id) {
            Alert.alert('Session unavailable', 'Please sign in again.');
            return;
        }

        if (!name.trim()) {
            Alert.alert('Required field', 'Please enter your name.');
            return;
        }

        const years = experienceYears.trim()
            ? Number(experienceYears)
            : undefined;

        if (
            years !== undefined &&
            (!Number.isFinite(years) || years < 0 || years > 80)
        ) {
            Alert.alert('Invalid experience', 'Enter a valid number of years.');
            return;
        }

        setSaving(true);

        try {
            await api.put(`/workers/update/${user._id}`, {
                name: name.trim(),
                skills: skills.trim(),
                location: location.trim(),
                address: address.trim(),
                city: city.trim(),
                state: state.trim(),
                pincode: pincode.trim(),
                about: about.trim(),
                experienceYears: years,
                experienceDetails: experienceDetails.trim(),
            }, token);

            Alert.alert('Profile updated', 'Your changes have been saved.');
            setEditing(false);
        } catch (error) {
            Alert.alert(
                'Update failed',
                error instanceof Error
                    ? error.message
                    : 'Could not update your profile.',
            );
        } finally {
            setSaving(false);
        }
    };

    const handleLogout = () => {
        Alert.alert(
            'Logout',
            'Are you sure you want to log out?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Logout',
                    style: 'destructive',
                    onPress: async () => {
                        await logout();
                        router.replace('/');
                    },
                },
            ],
        );
    };

    const Field = ({
        label,
        value,
        onChangeText,
        multiline = false,
        keyboardType,
        placeholder,
    }: {
        label: string;
        value: string;
        onChangeText: (value: string) => void;
        multiline?: boolean;
        keyboardType?: 'default' | 'numeric';
        placeholder?: string;
    }) => (
        <View style={styles.field}>
            <Text style={styles.fieldLabel}>{label}</Text>
            <TextInput
                value={value}
                onChangeText={onChangeText}
                editable={editing}
                multiline={multiline}
                keyboardType={keyboardType ?? 'default'}
                placeholder={placeholder ?? `Enter ${label.toLowerCase()}`}
                placeholderTextColor={Colors.light.textMuted}
                style={[
                    styles.input,
                    multiline && styles.multilineInput,
                    !editing && styles.readOnlyInput,
                ]}
            />
        </View>
    );

    if (!user) {
        return (
            <View style={styles.loading}>
                <ActivityIndicator color={Colors.light.primary} />
                <Text style={styles.loadingText}>Loading profile...</Text>
            </View>
        );
    }

    return (
        <KeyboardAvoidingView
            style={styles.screen}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
            <ScrollView
                contentContainerStyle={styles.content}
                keyboardShouldPersistTaps="handled"
            >
                <View style={styles.header}>
                    <View>
                        <Text style={styles.heading}>My Profile</Text>
                        <Text style={styles.subtitle}>
                            Manage your personal information
                        </Text>
                    </View>

                    <View style={styles.avatar}>
                        <Text style={styles.avatarText}>
                            {(name || 'W').trim().charAt(0).toUpperCase()}
                        </Text>
                    </View>
                </View>

                <View style={styles.identityCard}>
                    <Text style={styles.profileName}>{user.name || 'Worker'}</Text>
                    <Text style={styles.phone}>{user.phone || 'Phone unavailable'}</Text>
                    <Text style={styles.roleLabel}>WORKER ACCOUNT</Text>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Personal Information</Text>

                    <Field label="Full Name" value={name} onChangeText={setName} />

                    <Field
                        label="Phone Number"
                        value={user.phone || ''}
                        onChangeText={() => { }}
                    />

                    <Field
                        label="Skills"
                        value={skills}
                        onChangeText={setSkills}
                        multiline
                    />
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Location</Text>

                    <Field
                        label="Location"
                        value={location}
                        onChangeText={setLocation}
                    />

                    <Field
                        label="Address"
                        value={address}
                        onChangeText={setAddress}
                        multiline
                    />

                    <Field label="City" value={city} onChangeText={setCity} />
                    <Field label="State" value={state} onChangeText={setState} />

                    <Field
                        label="Pincode"
                        value={pincode}
                        onChangeText={setPincode}
                        keyboardType="numeric"
                    />
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>About & Experience</Text>

                    <Field
                        label="About Me"
                        value={about}
                        onChangeText={setAbout}
                        multiline
                        placeholder="Tell employers about yourself"
                    />

                    <Field
                        label="Years of Experience"
                        value={experienceYears}
                        onChangeText={setExperienceYears}
                        keyboardType="numeric"
                    />

                    <Field
                        label="Experience Details"
                        value={experienceDetails}
                        onChangeText={setExperienceDetails}
                        multiline
                        placeholder="Describe your previous work experience"
                    />
                </View>

                {editing ? (
                    <View style={styles.actionRow}>
                        <Pressable
                            style={[styles.actionButton, styles.cancelButton]}
                            onPress={() => {
                                setName(user.name ?? '');
                                setSkills(user.skills ?? '');
                                setLocation(user.location ?? '');
                                setAddress(user.address ?? '');
                                setCity(user.city ?? '');
                                setState(user.state ?? '');
                                setPincode(user.pincode ?? '');
                                setAbout(user.about ?? '');
                                setExperienceYears(String(user.experienceYears ?? ''));
                                setExperienceDetails(user.experienceDetails ?? '');
                                setEditing(false);
                            }}
                        >
                            <Text style={styles.cancelText}>Cancel</Text>
                        </Pressable>

                        <Pressable
                            style={[styles.actionButton, styles.saveButton]}
                            onPress={saveProfile}
                            disabled={saving}
                        >
                            {saving ? (
                                <ActivityIndicator color="#FFFFFF" />
                            ) : (
                                <Text style={styles.saveText}>Save Changes</Text>
                            )}
                        </Pressable>
                    </View>
                ) : (
                    <Pressable
                        style={styles.editButton}
                        onPress={() => setEditing(true)}
                    >
                        <Text style={styles.editButtonText}>Edit Profile</Text>
                    </Pressable>
                )}

                <Pressable
                    style={styles.verificationButton}
                    onPress={() => router.push('/worker/verification')}
                >
                    <Text style={styles.verificationText}>
                        Account Verification →
                    </Text>
                </Pressable>

                <Pressable style={styles.logoutButton} onPress={handleLogout}>
                    <Text style={styles.logoutText}>Log Out</Text>
                </Pressable>

                <Text style={styles.version}>HireMate · Version 1.0.0</Text>
            </ScrollView>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: Colors.light.background,
    },
    content: {
        padding: Spacing.four,
        paddingBottom: 40,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: Spacing.four,
    },
    heading: {
        fontSize: 26,
        fontWeight: '800',
        color: Colors.light.text,
    },
    subtitle: {
        color: Colors.light.textSecondary,
        fontSize: 13,
        marginTop: 4,
    },
    avatar: {
        width: 54,
        height: 54,
        borderRadius: Radius.full,
        backgroundColor: Colors.light.primaryLight,
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarText: {
        fontSize: 24,
        fontWeight: '800',
        color: Colors.light.primary,
    },
    identityCard: {
        padding: 20,
        borderRadius: Radius.xl,
        backgroundColor: Colors.light.primary,
        marginBottom: 18,
    },
    profileName: {
        color: '#FFFFFF',
        fontSize: 21,
        fontWeight: '800',
    },
    phone: {
        color: '#FFFFFF',
        opacity: 0.85,
        marginTop: 5,
    },
    roleLabel: {
        color: '#FFFFFF',
        opacity: 0.8,
        fontSize: 10,
        fontWeight: '800',
        letterSpacing: 1.2,
        marginTop: 16,
    },
    section: {
        padding: 16,
        backgroundColor: Colors.light.surface,
        borderRadius: Radius.lg,
        borderWidth: 1,
        borderColor: Colors.light.border,
        marginBottom: 14,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '800',
        color: Colors.light.text,
        marginBottom: 14,
    },
    field: {
        marginBottom: 13,
    },
    fieldLabel: {
        color: Colors.light.textSecondary,
        fontSize: 12,
        fontWeight: '700',
        marginBottom: 6,
    },
    input: {
        minHeight: 46,
        borderWidth: 1,
        borderColor: Colors.light.border,
        borderRadius: Radius.md,
        paddingHorizontal: 12,
        paddingVertical: 10,
        color: Colors.light.text,
        fontSize: 14,
        backgroundColor: Colors.light.surface,
    },
    readOnlyInput: {
        backgroundColor: Colors.light.surfaceSecondary,
        color: Colors.light.textSecondary,
    },
    multilineInput: {
        minHeight: 82,
        textAlignVertical: 'top',
    },
    actionRow: {
        flexDirection: 'row',
        gap: 10,
        marginTop: 4,
    },
    actionButton: {
        flex: 1,
        padding: 15,
        borderRadius: Radius.md,
        alignItems: 'center',
    },
    cancelButton: {
        backgroundColor: Colors.light.surfaceSecondary,
    },
    cancelText: {
        color: Colors.light.text,
        fontWeight: '700',
    },
    saveButton: {
        backgroundColor: Colors.light.primary,
    },
    saveText: {
        color: '#FFFFFF',
        fontWeight: '700',
    },
    editButton: {
        backgroundColor: Colors.light.primary,
        padding: 16,
        borderRadius: Radius.md,
        alignItems: 'center',
    },
    editButtonText: {
        color: '#FFFFFF',
        fontWeight: '700',
    },
    verificationButton: {
        padding: 16,
        borderRadius: Radius.md,
        borderWidth: 1,
        borderColor: Colors.light.primary,
        alignItems: 'center',
        marginTop: 12,
    },
    verificationText: {
        color: Colors.light.primary,
        fontWeight: '700',
    },
    logoutButton: {
        padding: 16,
        borderRadius: Radius.md,
        backgroundColor: Colors.light.dangerLight,
        alignItems: 'center',
        marginTop: 14,
    },
    logoutText: {
        color: Colors.light.danger,
        fontWeight: '800',
    },
    version: {
        textAlign: 'center',
        color: Colors.light.textMuted,
        fontSize: 11,
        marginTop: 22,
    },
    loading: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: Colors.light.background,
    },
    loadingText: {
        marginTop: 10,
        color: Colors.light.textSecondary,
    },
});
