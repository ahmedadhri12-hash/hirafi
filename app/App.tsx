import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import {
  Alert,
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

type Contact = {
  id: string;
  name: string;
  phone: string;
};

const STORAGE_KEY = 'hirafi.contacts';
const MAX_CONTACTS = 20;

function isContact(value: unknown): value is Contact {
  if (typeof value !== 'object' || value === null) return false;
  const contact = value as Record<string, unknown>;
  return (
    typeof contact.id === 'string' &&
    typeof contact.name === 'string' &&
    typeof contact.phone === 'string'
  );
}

export default function App() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [storageReady, setStorageReady] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadContacts() {
      try {
        const storedContacts = await AsyncStorage.getItem(STORAGE_KEY);
        const parsed: unknown = storedContacts ? JSON.parse(storedContacts) : [];
        if (!Array.isArray(parsed) || !parsed.every(isContact)) {
          throw new Error('Stored contacts have an invalid format.');
        }
        if (active) {
          setContacts(parsed);
          setStorageReady(true);
        }
      } catch (loadError) {
        console.error('Failed to load Hirafi contacts:', loadError);
        if (active) {
          setError('Could not load contacts from this device. Your saved data is unchanged.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadContacts();
    return () => {
      active = false;
    };
  }, []);

  async function addContact() {
    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();

    if (!trimmedName) {
      setError('Enter a name to continue.');
      return;
    }
    if (!/^\d{10}$/.test(trimmedPhone)) {
      setError('Enter a 10-digit phone number.');
      return;
    }
    if (contacts.length >= MAX_CONTACTS) {
      setError(`You can save up to ${MAX_CONTACTS} contacts.`);
      return;
    }

    const nextContacts = [
      ...contacts,
      { id: `${Date.now()}-${Math.random()}`, name: trimmedName, phone: trimmedPhone },
    ];

    setBusy(true);
    setError('');
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(nextContacts));
      setContacts(nextContacts);
      setName('');
      setPhone('');
      Keyboard.dismiss();
    } catch (saveError) {
      console.error('Failed to save Hirafi contact:', saveError);
      setError('Could not save this contact. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function deleteContact(id: string) {
    const nextContacts = contacts.filter((contact) => contact.id !== id);
    setBusy(true);
    setError('');
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(nextContacts));
      setContacts(nextContacts);
    } catch (deleteError) {
      console.error('Failed to delete Hirafi contact:', deleteError);
      setError('Could not delete this contact. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  function confirmDelete(contact: Contact) {
    Alert.alert('Delete contact?', `Remove ${contact.name} from your list?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => void deleteContact(contact.id) },
    ]);
  }

  const formDisabled = loading || !storageReady || busy || contacts.length >= MAX_CONTACTS;

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Text style={styles.brand}>hirafi</Text>
          <Text style={styles.tagline}>تجمع الحرفيين..</Text>
          <Text style={styles.headerCaption}>Your people, all in one place.</Text>
        </View>

        <View style={styles.main}>
          <View style={styles.titleRow}>
            <View>
              <Text style={styles.heading}>Your contacts</Text>
              <Text style={styles.subheading}>Names and phone numbers, saved on this device.</Text>
            </View>
            <View style={styles.counter}>
              <Text style={styles.counterText}>{contacts.length}/{MAX_CONTACTS}</Text>
            </View>
          </View>

          <View style={styles.formCard}>
            <Text style={styles.formTitle}>Add a contact</Text>
            <Text style={styles.label}>NAME</Text>
            <TextInput
              accessibilityLabel="Name"
              autoCapitalize="words"
              editable={!formDisabled}
              onChangeText={setName}
              onSubmitEditing={() => void addContact()}
              placeholder="e.g. Amal Hassan"
              placeholderTextColor="#9AA49D"
              returnKeyType="next"
              style={styles.input}
              value={name}
            />
            <Text style={styles.label}>PHONE NUMBER</Text>
            <TextInput
              accessibilityLabel="Phone number"
              autoComplete="tel"
              editable={!formDisabled}
              keyboardType="number-pad"
              maxLength={10}
              onChangeText={(value) => setPhone(value.replace(/\D/g, ''))}
              onSubmitEditing={() => void addContact()}
              placeholder="10 digits"
              placeholderTextColor="#9AA49D"
              returnKeyType="done"
              style={styles.input}
              value={phone}
            />
            <Pressable
              accessibilityRole="button"
              disabled={formDisabled}
              onPress={() => void addContact()}
              style={({ pressed }) => [
                styles.addButton,
                (formDisabled || pressed) && styles.addButtonMuted,
              ]}
            >
              <Text style={styles.addButtonText}>
                {contacts.length >= MAX_CONTACTS ? 'Contact limit reached' : '＋  Add contact'}
              </Text>
            </Pressable>
          </View>

          {error ? (
            <Text accessibilityRole="alert" style={styles.error}>
              {error}
            </Text>
          ) : null}

          <View style={styles.listHeadingRow}>
            <Text style={styles.listHeading}>Saved contacts</Text>
            <Text style={styles.listCount}>{contacts.length} saved</Text>
          </View>

          {loading ? (
            <Text style={styles.emptyText}>Loading your contacts…</Text>
          ) : contacts.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>No contacts yet</Text>
              <Text style={styles.emptyText}>Add a name and number above to get started.</Text>
            </View>
          ) : (
            <View style={styles.contactList}>
              {contacts.map((contact, index) => (
                <View key={contact.id} style={styles.contactCard}>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>
                      {contact.name.trim().charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <View style={styles.contactDetails}>
                    <Text style={styles.contactName}>{contact.name}</Text>
                    <Text style={styles.contactPhone}>{contact.phone}</Text>
                  </View>
                  <Pressable
                    accessibilityLabel={`Delete ${contact.name}`}
                    accessibilityRole="button"
                    disabled={busy}
                    onPress={() => confirmDelete(contact)}
                    style={styles.deleteButton}
                  >
                    <Text style={styles.deleteText}>Delete</Text>
                  </Pressable>
                  {index < contacts.length - 1 ? <View style={styles.separator} /> : null}
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F5F7F2',
  },
  content: {
    flexGrow: 1,
    paddingBottom: 36,
  },
  header: {
    backgroundColor: '#175B45',
    paddingHorizontal: 24,
    paddingTop: 64,
    paddingBottom: 30,
  },
  brand: {
    color: '#FFFFFF',
    fontSize: 36,
    fontWeight: '800',
    letterSpacing: -1.5,
  },
  tagline: {
    color: '#D5E9DD',
    fontSize: 15,
    marginTop: 2,
  },
  headerCaption: {
    color: '#E8F1EB',
    fontSize: 14,
    marginTop: 20,
  },
  main: {
    alignSelf: 'center',
    maxWidth: 560,
    paddingHorizontal: 20,
    paddingTop: 26,
    width: '100%',
  },
  titleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  heading: {
    color: '#1D2D24',
    fontSize: 23,
    fontWeight: '700',
  },
  subheading: {
    color: '#65736A',
    fontSize: 13,
    marginTop: 5,
  },
  counter: {
    backgroundColor: '#E2EEE5',
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  counterText: {
    color: '#175B45',
    fontSize: 13,
    fontWeight: '700',
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E7ECE6',
    borderRadius: 16,
    borderWidth: 1,
    padding: 18,
  },
  formTitle: {
    color: '#24352B',
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 17,
  },
  label: {
    color: '#64736A',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: 7,
  },
  input: {
    backgroundColor: '#FAFBF9',
    borderColor: '#DDE5DD',
    borderRadius: 10,
    borderWidth: 1,
    color: '#1D2D24',
    fontSize: 16,
    height: 50,
    marginBottom: 15,
    paddingHorizontal: 13,
  },
  addButton: {
    alignItems: 'center',
    backgroundColor: '#175B45',
    borderRadius: 10,
    justifyContent: 'center',
    marginTop: 1,
    minHeight: 50,
  },
  addButtonMuted: {
    opacity: 0.55,
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  error: {
    color: '#A52B2B',
    fontSize: 13,
    marginTop: 12,
  },
  listHeadingRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
    marginTop: 28,
  },
  listHeading: {
    color: '#24352B',
    fontSize: 17,
    fontWeight: '700',
  },
  listCount: {
    color: '#7A867D',
    fontSize: 13,
  },
  emptyCard: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderColor: '#E7ECE6',
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingVertical: 28,
  },
  emptyTitle: {
    color: '#34463A',
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 6,
  },
  emptyText: {
    color: '#758178',
    fontSize: 13,
    textAlign: 'center',
  },
  contactList: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E7ECE6',
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
  },
  contactCard: {
    alignItems: 'center',
    flexDirection: 'row',
    minHeight: 74,
  },
  avatar: {
    alignItems: 'center',
    backgroundColor: '#E8F1EB',
    borderRadius: 20,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  avatarText: {
    color: '#175B45',
    fontSize: 16,
    fontWeight: '700',
  },
  contactDetails: {
    flex: 1,
    marginLeft: 12,
  },
  contactName: {
    color: '#25362C',
    fontSize: 15,
    fontWeight: '600',
  },
  contactPhone: {
    color: '#758178',
    fontSize: 13,
    marginTop: 4,
  },
  deleteButton: {
    paddingHorizontal: 8,
    paddingVertical: 10,
  },
  deleteText: {
    color: '#A52B2B',
    fontSize: 13,
    fontWeight: '600',
  },
  separator: {
    backgroundColor: '#EEF1ED',
    bottom: 0,
    height: 1,
    left: 52,
    position: 'absolute',
    right: 0,
  },
});
