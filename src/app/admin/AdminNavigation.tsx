
import React from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { router, type Href } from 'expo-router';

import { useAdminAuth } from '../../context/AdminAuthContext';

interface NavigationItem {
  label: string;
  route: Href;
  permission: string;
  superOnly?: boolean;
}

const SECTIONS: {
  title: string;
  items: NavigationItem[];
}[] = [
  {
    title: 'Workspace',
    items: [
      {
        label: 'Overview',
        route: '/admin/dashboard',
        permission: 'dashboard.view',
      },
      {
        label: 'Workers',
        route: '/admin/workers',
        permission: 'users.view',
      },
      {
        label: 'Employers',
        route: '/admin/employers',
        permission: 'users.view',
      },
      {
        label: 'Jobs',
        route: '/admin/jobs',
        permission: 'jobs.view',
      },
      {
        label: 'Applications',
        route: '/admin/applications',
        permission: 'applications.view',
      },
      {
        label: 'Work',
        route: '/admin/work',
        permission: 'work.view',
      },
    ],
  },
  {
    title: 'Trust & Safety',
    items: [
      {
        label: 'Reports',
        route: '/admin/reports',
        permission: 'reports.manage',
      },
      {
        label: 'Audit logs',
        route: '/admin/audit-logs',
        permission: 'audit.view',
      },
    ],
  },
  {
    title: 'Engagement',
    items: [
      {
        label: 'Announcements',
        route: '/admin/announcements',
        permission: 'announcements.manage',
      },
      {
        label: 'JARVIS',
        route: '/admin/jarvis',
        permission: 'jarvis.view',
      },
      {
        label: 'Analytics',
        route: '/admin/analytics',
        permission: 'analytics.view',
      },
    ],
  },
  {
    title: 'System',
    items: [
      {
        label: 'Platform settings',
        route: '/admin/settings',
        permission: 'settings.manage',
      },
      {
        label: 'Staff admins',
        route: '/admin/admins',
        permission: 'admins.manage',
        superOnly: true,
      },
      {
        label: 'My account',
        route: '/admin/account',
        permission: 'account.view',
      },
      {
        label: 'Security & sessions',
        route: '/admin/security' as Href,
        permission: 'account.view',
      },
    ],
  },
];

interface Props {
  visible: boolean;
  onClose: () => void;
}

export default function AdminNavigation({
  visible,
  onClose,
}: Props) {
  const { admin } = useAdminAuth();

  const isSuperAdmin =
    admin?.accountType === 'super_admin';

  const permissions = admin?.permissions ?? [];

  const navigate = (route: Href) => {
    onClose();
    router.push(route);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <TouchableOpacity
          style={styles.backdrop}
          activeOpacity={1}
          onPress={onClose}
        />

        <View style={styles.drawer}>
          <View style={styles.header}>
            <View style={styles.brandRow}>
              <View style={styles.logo}>
                <Text style={styles.logoText}>H</Text>
              </View>

              <View>
                <Text style={styles.brand}>HireMate</Text>
                <Text style={styles.brandCaption}>
                  ADMINISTRATION
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={onClose}
              style={styles.closeButton}
            >
              <Text style={styles.closeText}>✕</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.adminCard}>
            <Text style={styles.adminName}>
              {admin?.name ?? 'Administrator'}
            </Text>
            <Text style={styles.adminRole}>
              {isSuperAdmin ? 'Super Admin' : 'Staff Admin'}
            </Text>
          </View>

          <ScrollView
            style={styles.navigation}
            showsVerticalScrollIndicator={false}
          >
            {SECTIONS.map((section) => {
              const visibleItems = section.items.filter(
                (item) =>
                  permissions.includes(item.permission) &&
                  (!item.superOnly || isSuperAdmin),
              );

              if (!visibleItems.length) return null;

              return (
                <View
                  key={section.title}
                  style={styles.section}
                >
                  <Text style={styles.sectionTitle}>
                    {section.title}
                  </Text>

                  {visibleItems.map((item) => (
                    <TouchableOpacity
                      key={item.label}
                      style={styles.menuItem}
                      onPress={() => navigate(item.route)}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.menuItemText}>
                        {item.label}
                      </Text>
                      <Text style={styles.arrow}>›</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              );
            })}
          </ScrollView>

          <View style={styles.footer}>
            <Text style={styles.footerText}>
              HireMate Admin Portal
            </Text>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'rgba(15, 23, 42, 0.35)',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
  },
  drawer: {
    width: '84%',
    maxWidth: 340,
    height: '100%',
    backgroundColor: '#FFFFFF',
    paddingTop: 52,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  logo: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0F172A',
  },
  logoText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 20,
  },
  brand: {
    color: '#111827',
    fontSize: 16,
    fontWeight: '800',
  },
  brandCaption: {
    color: '#64748B',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginTop: 3,
  },
  closeButton: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    color: '#475569',
    fontSize: 17,
  },
  adminCard: {
    margin: 16,
    padding: 14,
    borderRadius: 11,
    backgroundColor: '#F1F5F9',
  },
  adminName: {
    color: '#111827',
    fontSize: 14,
    fontWeight: '700',
  },
  adminRole: {
    color: '#64748B',
    fontSize: 12,
    marginTop: 4,
  },
  navigation: {
    flex: 1,
    paddingHorizontal: 13,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    color: '#94A3B8',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginHorizontal: 10,
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  menuItem: {
    minHeight: 45,
    paddingHorizontal: 12,
    borderRadius: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  menuItemText: {
    color: '#334155',
    fontSize: 14,
    fontWeight: '600',
  },
  arrow: {
    color: '#94A3B8',
    fontSize: 22,
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    padding: 16,
  },
  footerText: {
    color: '#94A3B8',
    fontSize: 11,
    textAlign: 'center',
  },
});


